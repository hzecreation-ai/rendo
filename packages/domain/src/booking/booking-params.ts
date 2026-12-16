/**
 * Paramètres des adresses communes à C1 et C2 (ticket 014 ; réponse de l'architecte du 2026-12-15 à la
 * question 4 du ticket 015) :
 * - une heure de C1 mène à `/{slug}/reserver?creneau=2026-12-16T09:00Z` (instant de début en UTC, à la minute ;
 *   pas de mode dans l'adresse, le serveur le retrouve) ;
 * - le jour choisi : `/{slug}?jour=2026-12-16` (date du Maroc) ;
 * - retour d'échec de C2 : `&erreur=creneau-pris` ou `&erreur=creneau-indisponible`, valeur inconnue ignorée.
 * Aucune donnée du client dans ces adresses.
 */

/** Raison du retour de C2 vers C1. */
export type BookingReturnError = "SLOT_TAKEN" | "SLOT_UNAVAILABLE";

/** Valeur de `erreur=` dans l'adresse, pour chaque raison. */
export const BOOKING_ERROR_PARAMS: Readonly<Record<BookingReturnError, string>> = {
  SLOT_TAKEN: "creneau-pris",
  SLOT_UNAVAILABLE: "creneau-indisponible",
};

const SLOT_PARAM_PATTERN = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})Z$/;
const DATE_PARAM_PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/;

function pad(value: number, length = 2): string {
  return String(value).padStart(length, "0");
}

/** Une seule valeur texte (Next.js donne un tableau si le paramètre est répété : on n'en garde aucun). */
function singleValue(value: unknown): string | null {
  return typeof value === "string" ? value : null;
}

/** Instant de début d'un créneau, tel qu'il s'écrit dans `?creneau=` : « 2026-12-16T09:00Z ». */
export function formatSlotParam(startsAt: Date): string {
  return (
    `${pad(startsAt.getUTCFullYear(), 4)}-${pad(startsAt.getUTCMonth() + 1)}-${pad(startsAt.getUTCDate())}` +
    `T${pad(startsAt.getUTCHours())}:${pad(startsAt.getUTCMinutes())}Z`
  );
}

/** Lit `?creneau=` ; `null` si la valeur n'est pas un instant valide écrit comme `formatSlotParam`. */
export function parseSlotParam(value: unknown): Date | null {
  const match = SLOT_PARAM_PATTERN.exec(singleValue(value) ?? "");
  if (!match) return null;
  const [year, month, day, hours, minutes] = match.slice(1).map(Number) as [
    number,
    number,
    number,
    number,
    number,
  ];
  const instant = new Date(Date.UTC(year, month - 1, day, hours, minutes));
  // Date impossible (31 février, 25 h…) : `Date.UTC` la décalerait sans prévenir.
  return formatSlotParam(instant) === match[0] ? instant : null;
}

/** Lit `?jour=` ; rend la date « AAAA-MM-JJ » si elle existe dans le calendrier, sinon `null`. */
export function parseDateParam(value: unknown): string | null {
  const text = singleValue(value) ?? "";
  const match = DATE_PARAM_PATTERN.exec(text);
  if (!match) return null;
  const [year, month, day] = match.slice(1).map(Number) as [number, number, number];
  const date = new Date(Date.UTC(year, month - 1, day));
  const isSameDate =
    date.getUTCFullYear() === year && date.getUTCMonth() === month - 1 && date.getUTCDate() === day;
  return isSameDate ? text : null;
}

/** Lit `?erreur=` ; une valeur inconnue est ignorée (`null`). */
export function parseBookingErrorParam(value: unknown): BookingReturnError | null {
  const text = singleValue(value);
  const entry = Object.entries(BOOKING_ERROR_PARAMS).find(([, param]) => param === text);
  return entry ? (entry[0] as BookingReturnError) : null;
}
