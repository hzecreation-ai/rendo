/** En-têtes d'une requête (objet `Headers` du serveur, ou tout objet qui sait les lire). */
type HeaderReader = { get(name: string): string | null };

/** Agent utilisateur d'un téléphone : `Mobi` (Chrome, Firefox, Safari d'iPhone), `iPhone`, `iPod`, Android mobile. */
const MOBILE_USER_AGENT = /Mobi|iPhone|iPod|Android.*Mobile/;

/**
 * Classe d'appareil (ADR 008, point 1) : vrai pour un téléphone, lu dans les en-têtes avant le rendu, pour ouvrir
 * l'agenda sur « Jour » sans clignotement. Vrai si l'indice `Sec-CH-UA-Mobile` vaut `?1` (navigateurs Chromium,
 * en https) **ou** si l'agent utilisateur est celui d'un téléphone (Safari ne donne pas l'indice). L'iPad, qui se
 * présente comme un Mac, et les tablettes Android (sans « Mobile ») comptent comme des ordinateurs.
 */
export function isMobileDevice(headers: HeaderReader): boolean {
  if (headers.get("sec-ch-ua-mobile")?.trim() === "?1") return true;
  return MOBILE_USER_AGENT.test(headers.get("user-agent") ?? "");
}
