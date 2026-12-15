// Lien de réservation du professionnel et son partage (écran P4 « Votre lien », ticket 011).
// Sans dépendance au serveur : le composant du navigateur s'en sert aussi.

/**
 * Adresse complète de la page C1 du professionnel (`https://rendo.ma/nadia-tazi`), à partir de l'origine du site
 * (`siteOrigin` de `seo/site.ts`, lue dans l'environnement : jamais d'adresse en dur, CA3).
 */
export function bookingLinkOf(origin: string, slug: string): string {
  return `${origin.replace(/\/+$/, "")}/${slug}`;
}

/** Le lien tel qu'il s'affiche à l'écran, sans « https:// » (maquette P4, critère 1) ; copié et partagé avec. */
export function displayedLinkOf(link: string): string {
  return link.replace(/^https?:\/\//i, "");
}

/** Adresse qui ouvre WhatsApp (appli sur téléphone, WhatsApp Web sur ordinateur) avec ce message prérempli. */
export function whatsAppShareUrl(message: string): string {
  return `https://wa.me/?text=${encodeURIComponent(message)}`;
}

/**
 * Coupe le message préparé autour du lien, pour l'écrire de gauche à droite même en arabe. Le lien est le
 * **dernier** passage du message qui lui est égal (décision du PO : le lien en dernier). Sans lien : tout avant.
 */
export function splitAroundLink(
  message: string,
  link: string,
): { before: string; link: string; after: string } {
  const index = message.lastIndexOf(link);
  if (index < 0) return { before: message, link: "", after: "" };
  return { before: message.slice(0, index), link, after: message.slice(index + link.length) };
}
