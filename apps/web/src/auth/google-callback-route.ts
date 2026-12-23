import { isGoogleCallbackRequest } from "./google";

/**
 * Règle de la route `/api/auth/[...all]` (ticket 013 ; décision de l'architecte du 2026-12-23) : Better Auth ne sert
 * que le retour de Google (`GET /api/auth/callback/google`), et seulement quand les clés Google sont posées. Tout le
 * reste répond 404, comme avant ce ticket : les écrans appellent Better Auth par leurs actions serveur.
 */
export async function routeAuthRequest(
  request: Request,
  {
    isGoogleAvailable,
    handle,
  }: { isGoogleAvailable: boolean; handle: (request: Request) => Promise<Response> },
): Promise<Response> {
  if (!isGoogleAvailable || !isGoogleCallbackRequest(request.method, new URL(request.url).pathname)) {
    return new Response(null, { status: 404, headers: { "Cache-Control": "no-store" } });
  }
  return handle(request);
}
