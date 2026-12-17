// Langue d'un rendez-vous (architecture 5.2, précision du 2026-12-16 ; tickets 018 et 021-e).
//
// La langue du rendez-vous est celle de la page C2 quand le client a réservé. Elle n'a pas de colonne sur
// `Appointment` : c'est la `locale` du rappel `DAY_BEFORE`, toujours créé à la réservation (`SKIPPED` s'il est trop
// tard), unique par rendez-vous et type. Une seule fonction la lit, partagée par l'écran P6 (aperçu du message
// d'annulation, et langue du message d'annulation qui la recopie) et par C4 (021-e).
//
// Elle ne lit ni `Client` ni `Appointment` (seulement `Reminder`), donc sans filtre du professionnel : l'appelant
// a déjà vérifié à qui est le rendez-vous (session du professionnel, ou jeton du lien personnel).
import type { DbClient } from "./client";
import type { Locale } from "./generated/prisma/client";

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Ce qu'il faut pour lire un rappel : le client de la base, ou une transaction en cours. */
export type AppointmentLocaleReader = Pick<DbClient, "reminder">;

/**
 * Langue du rendez-vous (`fr` ou `ar`), ou `null` si elle est inconnue (identifiant mal formé ou inconnu, rendez-vous
 * sans rappel de la veille : créé hors de C2, par exemple par le jeu de démonstration).
 */
export async function getAppointmentLocale(
  db: AppointmentLocaleReader,
  appointmentId: string,
): Promise<Locale | null> {
  if (!UUID_PATTERN.test(appointmentId)) return null;
  const reminder = await db.reminder.findUnique({
    where: { appointmentId_kind: { appointmentId, kind: "DAY_BEFORE" } },
    select: { locale: true },
  });
  return reminder?.locale ?? null;
}
