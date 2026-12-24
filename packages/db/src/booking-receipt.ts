// Page « Rendez-vous réservé » (écran C3, ticket 015 ; architecture, partie 9.3).
//
// Exception au cloisonnement (ticket 002, CA4), du même type que `findAccessLink…` : aucune session ici. La page lit
// un rendez-vous à partir de son identifiant, **signé par le serveur** dans un témoin d'une heure posé à la
// réservation (vérifié par l'appelant), **et** du professionnel du lien (`/{slug}`). Elle ne renvoie que ce que C3
// affiche.
import type { DbClient } from "./client";
import type { AppointmentMode, ReminderStatus } from "./generated/prisma/client";

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Ce que C3 montre d'une réservation. */
export type BookingReceipt = {
  startsAt: Date;
  mode: AppointmentMode;
  /** Numéro enregistré sur la fiche, redit au client (CA7 bis). */
  phoneE164: string;
  /** État du rappel « la veille » : `PLANNED` ou `SKIPPED` à la réservation (CA7 bis) ; `null` s'il n'existe pas. */
  dayBeforeReminderStatus: ReminderStatus | null;
};

/**
 * Réservation montrée sur C3, ou `null` : identifiant inconnu ou mal formé, rendez-vous d'un autre professionnel,
 * annulé ou supprimé (la page renvoie alors à C1, sans dire pourquoi).
 */
export async function findBookingReceipt(
  db: DbClient,
  professionalId: string,
  appointmentId: string,
): Promise<BookingReceipt | null> {
  if (!UUID_PATTERN.test(professionalId) || !UUID_PATTERN.test(appointmentId)) return null;
  const appointment = await db.appointment.findFirst({
    where: { id: appointmentId, professionalId, status: { not: "CANCELLED" } },
    select: {
      startsAt: true,
      mode: true,
      client: { select: { phoneE164: true } },
      reminders: { where: { kind: "DAY_BEFORE" }, select: { status: true } },
    },
  });
  if (!appointment) return null;
  return {
    startsAt: appointment.startsAt,
    mode: appointment.mode,
    phoneE164: appointment.client.phoneE164,
    dayBeforeReminderStatus: appointment.reminders[0]?.status ?? null,
  };
}

/**
 * Numéro de la réservation, pour l'écrire d'avance dans le champ de C6 (ticket 027-x, CA5), ou `null` : identifiant
 * inconnu ou mal formé, rendez-vous annulé ou supprimé. Même exception au cloisonnement que `findBookingReceipt`,
 * sans professionnel (C6 est commun à tous) : l'appelant a vérifié la **signature** du témoin qui porte l'identifiant.
 * Ne rend **que** le numéro : ni nom, ni professionnel, ni heure.
 */
export async function findBookingReceiptPhone(db: DbClient, appointmentId: string): Promise<string | null> {
  if (!UUID_PATTERN.test(appointmentId)) return null;
  const appointment = await db.appointment.findFirst({
    where: { id: appointmentId, status: { not: "CANCELLED" } },
    select: { client: { select: { phoneE164: true } } },
  });
  return appointment?.client.phoneE164 ?? null;
}
