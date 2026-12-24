import {
  googleOriginCookieValue,
  isGoogleCallbackRequest,
  parseGoogleOrigin,
  rewriteUnknownOriginLocation,
} from "./google";

/** Statuts de redirection dont l'adresse `Location` peut être réécrite. */
const REDIRECT_STATUSES = new Set([301, 302, 303, 307, 308]);

/**
 * Règle de la route `/api/auth/[...all]` (ticket 013 ; décision de l'architecte du 2026-12-23) : Better Auth ne sert
 * que le retour de Google (`GET /api/auth/callback/google`), et seulement quand les clés Google sont posées. Tout le
 * reste répond 404, comme avant ce ticket : les écrans appellent Better Auth par leurs actions serveur.
 *
 * BUG-026 : quand Better Auth ne connaît plus l'écran de départ (ligne d'état consommée ou effacée, `state` absent),
 * il renvoie vers l'adresse repère (`googleUnknownOriginErrorURL`) ; elle est alors réécrite d'après le cookie
 * d'origine (P1 ou C6). Une réponse où l'écran de départ est connu n'est jamais touchée : l'état de Better Auth
 * l'emporte sur le cookie. La route ne touche **jamais** au cookie d'origine (décision de l'architecte, partie 8 de la
 * fiche) : il expire seul après une heure et il est remplacé à chaque départ, pour qu'un retour rejoué (« précédent »,
 * rechargement) revienne encore sur le bon écran. Les `Set-Cookie` de Better Auth sont tous gardés (nouvelle réponse
 * construite sur une copie des en-têtes).
 */
export async function routeAuthRequest(
  request: Request,
  {
    isGoogleAvailable,
    isClientGoogleVisible,
    baseURL,
    handle,
  }: {
    isGoogleAvailable: boolean;
    /** Connexion Google du client ouverte au moment du retour (`isClientGoogleLoginVisible`). */
    isClientGoogleVisible: boolean;
    /** Adresse publique du site (`resolveBaseURL`), la même que celle donnée à Better Auth. */
    baseURL: string;
    handle: (request: Request) => Promise<Response>;
  },
): Promise<Response> {
  if (!isGoogleAvailable || !isGoogleCallbackRequest(request.method, new URL(request.url).pathname)) {
    return new Response(null, { status: 404, headers: { "Cache-Control": "no-store" } });
  }
  const response = await handle(request);
  const headers = new Headers(response.headers);
  const location = response.headers.get("location");
  if (REDIRECT_STATUSES.has(response.status) && location !== null) {
    const rewritten = rewriteUnknownOriginLocation(location, {
      baseURL,
      origin: parseGoogleOrigin(googleOriginCookieValue(request.headers.get("cookie"))),
      isClientGoogleVisible,
    });
    if (rewritten !== null) headers.set("location", rewritten);
  }
  return new Response(response.body, { status: response.status, statusText: response.statusText, headers });
}
