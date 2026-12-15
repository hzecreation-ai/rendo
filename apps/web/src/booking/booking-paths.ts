import { formatSlotParam } from "@rdv/domain";

/**
 * Adresses de C1 et de C2 (ticket 014 ; réponse de l'architecte du 2026-12-15 au ticket 015) : construites ici
 * seulement. Le lien est déjà de la bonne forme (lettres, chiffres, tirets) : rien à encoder.
 */

/** C1 sur un jour donné : `/{slug}?jour=2026-12-16`. */
export function bookingDayPath(slug: string, isoDate: string): string {
  return `/${slug}?jour=${isoDate}`;
}

/** C2 pour une heure : `/{slug}/reserver?creneau=2026-12-16T09:00Z` (pas de mode : le serveur le retrouve). */
export function bookingSlotPath(slug: string, startsAt: Date): string {
  return `/${slug}/reserver?creneau=${formatSlotParam(startsAt)}`;
}
