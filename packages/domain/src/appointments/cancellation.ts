/**
 * Annulation d'un rendez-vous (architecture 5.2 et 6.1 ; ticket 004, CA3).
 *
 * - Le rendez-vous passe à `CANCELLED` et son créneau redevient libre.
 * - Les rappels encore à envoyer passent à `SKIPPED`.
 * - Annulation par le professionnel : un message `CANCELLED_BY_PROFESSIONAL` est créé `PLANNED`, dû à
 *   l'instant de l'annulation, **seulement si le rendez-vous n'a pas encore commencé** (règle de la
 *   partie 5.2). Ce message n'est jamais mis à `SKIPPED` par l'annulation.
 */
import {
  getRemindersToSkip,
  type ExistingReminder,
  type ScheduledReminderKind,
} from "../reminders/reminder-schedule";
import {
  hasStarted,
  transitionStatus,
  type AppointmentStatusInput,
  type CancelledBy,
} from "./appointment-status";

export interface CancellationMessage {
  kind: "CANCELLED_BY_PROFESSIONAL";
  dueAt: Date;
  status: "PLANNED";
}

export interface CancellationPlan {
  status: "CANCELLED";
  cancelledBy: CancelledBy;
  cancelledAt: Date;
  /** Rappels à passer à `SKIPPED`. */
  remindersToSkip: ScheduledReminderKind[];
  /** Message WhatsApp au client à créer, ou `null` s'il n'en faut pas. */
  cancellationMessage: CancellationMessage | null;
}

export type CancellationResult =
  { isAllowed: true; plan: CancellationPlan } | { isAllowed: false; reason: "TRANSITION_NOT_ALLOWED" };

/** Prépare l'annulation d'un rendez-vous à l'instant `now`, sans rien écrire. */
export function planCancellation(
  appointment: AppointmentStatusInput,
  cancelledBy: CancelledBy,
  now: Date,
  reminders: readonly ExistingReminder[],
): CancellationResult {
  const transition = transitionStatus(appointment, { type: "CANCEL", cancelledBy }, now);
  if (!transition.isAllowed) return { isAllowed: false, reason: transition.reason };

  const isMessageNeeded = cancelledBy === "PROFESSIONAL" && !hasStarted(appointment, now);
  return {
    isAllowed: true,
    plan: {
      status: "CANCELLED",
      cancelledBy,
      cancelledAt: now,
      remindersToSkip: getRemindersToSkip(reminders),
      cancellationMessage: isMessageNeeded
        ? { kind: "CANCELLED_BY_PROFESSIONAL", dueAt: now, status: "PLANNED" }
        : null,
    },
  };
}
