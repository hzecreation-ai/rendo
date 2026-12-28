/**
 * Adresses de l'administration vues du relais (`proxy.ts`) et de la configuration de Next.js (ticket 059-k, CA6 ;
 * ADR 010, partie 4). Pour toute autre personne que l'administrateur, une adresse sous `/admin` doit répondre comme une
 * adresse inconnue **de même forme**, au caractère près. Or le site a deux pages « introuvable » : celle des adresses
 * d'un seul niveau (lien de professionnel inconnu, langue du visiteur) et celle des autres (deux langues). Une page qui
 * appelle `notFound()` ne rend que la première.
 *
 * Le relais dit donc à Next.js, par un en-tête **de la requête**, d'aller chercher une adresse vraiment inconnue
 * (`rewrites` de `next.config.ts`). Une réécriture faite par le relais lui-même laisserait un en-tête visible dans la
 * réponse. La protection reste `requireAdmin`, dans chaque page et chaque action : le relais ne fait que la présentation.
 *
 * Aucun import ici : ce fichier est lu par `next.config.ts`.
 */

export const ADMIN_HOME_PATH = "/admin";
/** Écran A1, saisie du code. */
export const ADMIN_VERIFICATION_PATH = "/admin/verification";

/** Posé par le relais : la personne n'est pas l'administrateur. */
export const ADMIN_HIDDEN_HEADER = "x-rdv-admin-hidden";
/**
 * Posé par le relais : administration en français seulement, quel que soit le choix de langue du navigateur (lu par
 * `i18n/request.ts`). Un navigateur qui l'enverrait ailleurs ne choisirait que la langue de sa propre page.
 */
export const ADMIN_LOCALE_HEADER = "x-rdv-admin-locale";

export function isAdminPath(pathname: string): boolean {
  return pathname === ADMIN_HOME_PATH || pathname.startsWith(`${ADMIN_HOME_PATH}/`);
}

/**
 * En-têtes de la requête vus par la page. Pour une adresse cachée, l'en-tête de langue forgé par un navigateur n'est
 * **pas** retiré : il agirait aussi sur une adresse inconnue, et les deux doivent répondre de la même façon.
 */
export function withAdminVisibility(requestHeaders: Headers, isAdmin: boolean): Headers {
  const forwarded = new Headers(requestHeaders);
  forwarded.delete(ADMIN_HIDDEN_HEADER);
  if (isAdmin) forwarded.set(ADMIN_LOCALE_HEADER, "fr");
  else forwarded.set(ADMIN_HIDDEN_HEADER, "1");
  return forwarded;
}

const whenHidden = [{ type: "header" as const, key: ADMIN_HIDDEN_HEADER, value: "1" }];

/** Réécritures faites avant de chercher une page, seulement si le relais a posé l'en-tête. */
export const HIDDEN_ADMIN_REWRITES = [
  // Un seul niveau : écrite ainsi, l'adresse échappe à la page `/admin` et arrive à celle des liens de professionnels,
  // où « admin » est un lien réservé, donc toujours inconnu.
  { source: ADMIN_HOME_PATH, has: whenHidden, destination: "/%61dmin" },
  // Plusieurs niveaux : une adresse qui ne correspond à aucune page. `:path+` y est repris, sinon Next.js l'ajouterait
  // aux paramètres de l'adresse.
  {
    source: `${ADMIN_HOME_PATH}/:path+`,
    has: whenHidden,
    destination: "/introuvable/introuvable/:path+",
  },
];
