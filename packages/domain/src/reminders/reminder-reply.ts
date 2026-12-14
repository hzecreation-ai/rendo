/**
 * Réponse du client à un rappel WhatsApp (architecture 6.1 ; ADR 004 ; ticket 004, CA4).
 *
 * - « Je confirme » → `CONFIRMED` ;
 * - « J'annule » → `CANCELLED` par le client (le créneau redevient libre, les rappels restants sont sautés) ;
 * - réponse sur un rendez-vous déjà annulé ou passé → ignorée, avec une raison à noter.
 *
 * « Passé » s'entend ici dès l'heure de début : une fois le rendez-vous commencé, ni confirmer ni annuler
 * par le rappel n'a de sens (même borne que le message d'annulation, partie 5.2).
 */
import { hasStarted, type AppointmentStatusInput } from "../appointments/appointment-status";
import { planCancellation, type CancellationPlan } from "../appointments/cancellation";
import type { ExistingReminder } from "./reminder-schedule";

/** Bouton de réponse rapide du rappel. */
export type ReminderReply = "CONFIRM" | "CANCEL";

export type ReminderReplyIgnoredReason =
  "APPOINTMENT_CANCELLED" | "APPOINTMENT_PAST" | "ALREADY_CONFIRMED" | "TRANSITION_NOT_ALLOWED";

export type ReminderReplyOutcome =
  | { isApplied: true; status: "CONFIRMED"; confirmedAt: Date }
  | { isApplied: true; status: "CANCELLED"; cancellation: CancellationPlan }
  | { isApplied: false; reason: ReminderReplyIgnoredReason };

/** Décide de l'effet d'une réponse au rappel reçue à l'instant `now`, sans rien écrire. */
export function handleReminderReply(
  appointment: AppointmentStatusInput,
  reply: ReminderReply,
  now: Date,
  reminders: readonly ExistingReminder[],
): ReminderReplyOutcome {
  if (appointment.status === "CANCELLED") return { isApplied: false, reason: "APPOINTMENT_CANCELLED" };
  if (hasStarted(appointment, now)) return { isApplied: false, reason: "APPOINTMENT_PAST" };

  if (reply === "CONFIRM") {
    if (appointment.status === "CONFIRMED") return { isApplied: false, reason: "ALREADY_CONFIRMED" };
    if (appointment.status !== "BOOKED") return { isApplied: false, reason: "TRANSITION_NOT_ALLOWED" };
    return { isApplied: true, status: "CONFIRMED", confirmedAt: now };
  }

  const cancellation = planCancellation(appointment, "CLIENT", now, reminders);
  if (!cancellation.isAllowed) return { isApplied: false, reason: cancellation.reason };
  return { isApplied: true, status: "CANCELLED", cancellation: cancellation.plan };
}
