import { safeProReturnPath } from "../auth/pro-return-path";

/**
 * Adresse demandée d'une page `/pro/…` (ticket 040-a, CA5), passée à la page par le relais (`proxy.ts`) dans cet
 * en-tête interne : une page Next ne connaît pas sa propre adresse. Le relais l'écrase toujours (une valeur envoyée
 * par le navigateur ne passe jamais) ; elle n'est utilisée que si `safeProReturnPath` l'accepte.
 */
export const PRO_REQUEST_PATH_HEADER = "x-rdv-pro-request-path";

/** En-têtes de la requête, avec l'adresse demandée (chemin et paramètres) écrite par le relais. */
export function withProRequestPath(
  requestHeaders: Headers,
  url: { pathname: string; search: string },
): Headers {
  const forwarded = new Headers(requestHeaders);
  forwarded.set(PRO_REQUEST_PATH_HEADER, `${url.pathname}${url.search}`);
  return forwarded;
}

/** Adresse de la page `/pro/…` en cours, si elle peut servir d'adresse de retour ; sinon `null`. */
export function proRequestPathOf(requestHeaders: Pick<Headers, "get">): string | null {
  return safeProReturnPath(requestHeaders.get(PRO_REQUEST_PATH_HEADER));
}
