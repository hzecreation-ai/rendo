// Langue du rendez-vous (tickets 018 et 021-e ; architecture, partie 5.2, précisée le 2026-12-16).
//
// C'est la `locale` du rappel `DAY_BEFORE`, posée à la réservation (langue de la page C2, ticket 015). Les rappels
// `DAY_BEFORE` et `HOUR_BEFORE` sont toujours créés avec le rendez-vous (`SKIPPED` s'ils sont trop tard) : la ligne
// `DAY_BEFORE` existe donc toujours, unique par rendez-vous et type. Pas de colonne `Appointment.locale`, qui
// doublerait cette valeur.
//
// Utilisée par l'écran C4 (langue de la page quand le client n'a pas choisi la sienne, ticket 021-e) et par
// l'écran P6 (aperçu du message d'annulation, `locale` du `Reminder` d'annulation recopiée, ticket 018).
//
// Cloisonnement (ticket 002, CA4) : ne lit que la langue d'un rappel, ni `Client` ni `Appointment`. L'appelant a
// déjà vérifié son droit sur ce rendez-vous (lien personnel valide, ou rendez-vous du professionnel connecté).
import type { DbClient } from "./client";
import type { Locale } from "./generated/prisma/client";

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * Langue du rendez-vous (`fr` ou `ar`), ou `null` si elle est inconnue (identifiant mal formé, rendez-vous inconnu
 * ou sans rappel `DAY_BEFORE`, ce qui n'arrive pas pour un rendez-vous pris par C2).
 */
export async function getAppointmentLocale(db: DbClient, appointmentId: string): Promise<Locale | null> {
  if (!UUID_PATTERN.test(appointmentId)) return null;
  const reminder = await db.reminder.findUnique({
    where: { appointmentId_kind: { appointmentId, kind: "DAY_BEFORE" } },
    select: { locale: true },
  });
  return reminder?.locale ?? null;
}
