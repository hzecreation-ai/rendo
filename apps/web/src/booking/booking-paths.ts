import { BOOKING_ERROR_PARAMS, type BookingReturnError, formatSlotParam } from "@rdv/domain";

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

/** Retour de C2 vers C1 après un échec : `/{slug}?jour=2026-12-16&erreur=creneau-pris` (aucune donnée du client). */
export function bookingReturnPath(slug: string, isoDate: string, reason: BookingReturnError): string {
  return `${bookingDayPath(slug, isoDate)}&erreur=${BOOKING_ERROR_PARAMS[reason]}`;
}

/** C3 « Rendez-vous réservé » : `/{slug}/merci`, sans paramètre (la réservation est dans le témoin signé). */
export function bookingDonePath(slug: string): string {
  return `/${slug}/merci`;
}

/** Clé de la saisie de C2 gardée le temps de la visite (`sessionStorage` de l'onglet), une par professionnel. */
export function bookingDraftKey(slug: string): string {
  return `rdv-c2:${slug}`;
}
