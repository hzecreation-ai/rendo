import { safeProReturnPath } from "../auth/pro-return-path";

/**
 * Adresse demandée d'une page `/pro/…` (ticket 040-a, CA5), passée à la page par le relais (`proxy.ts`) dans cet
 * en-tête interne : une page Next ne connaît pas sa propre adresse. Le relais l'écrase toujours (une valeur envoyée
 * par le navigateur ne passe jamais) ; elle n'est utilisée que si `safeProReturnPath` l'accepte.
 */
export const PRO_REQUEST_PATH_HEADER = "x-rdv-pro-request-path";

/**
 * Méthode de la requête (BUG-058), écrite et toujours écrasée par le relais de la même façon. Elle ne donne aucun
 * droit : elle dit seulement si la page est affichée en réponse à un envoi de formulaire.
 */
export const PRO_REQUEST_METHOD_HEADER = "x-rdv-pro-request-method";

/** En-têtes de la requête, avec l'adresse demandée (chemin et paramètres) et la méthode, écrites par le relais. */
export function withProRequestPath(
  requestHeaders: Headers,
  url: { pathname: string; search: string },
  method: string,
): Headers {
  const forwarded = new Headers(requestHeaders);
  forwarded.set(PRO_REQUEST_PATH_HEADER, `${url.pathname}${url.search}`);
  forwarded.set(PRO_REQUEST_METHOD_HEADER, method);
  return forwarded;
}

/** Adresse de la page `/pro/…` en cours, si elle peut servir d'adresse de retour ; sinon `null`. */
export function proRequestPathOf(requestHeaders: Pick<Headers, "get">): string | null {
  return safeProReturnPath(requestHeaders.get(PRO_REQUEST_PATH_HEADER));
}

/** La page est affichée en réponse à un envoi de formulaire (son action a rendu un état), pas à une ouverture. */
export function isFormResponse(requestHeaders: Pick<Headers, "get">): boolean {
  return requestHeaders.get(PRO_REQUEST_METHOD_HEADER) === "POST";
}
