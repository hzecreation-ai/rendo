/**
 * Rappels à planifier pour un rendez-vous (architecture 6.1 ; ADR 004 et 006 ; ticket 004, CA2).
 *
 * Décision du porteur 17.6, validée par le PO le 2026-12-14 (`docs/sources.md`, S-005) :
 * « la veille » = 24 h avant l'instant du rendez-vous, « une heure avant » = 60 min avant ;
 * un rappel dont l'heure est déjà passée n'est pas envoyé (`SKIPPED`).
 */

/** Rappels envoyés avant le rendez-vous. */
export type ScheduledReminderKind = "DAY_BEFORE" | "HOUR_BEFORE";

/** Tous les messages WhatsApp liés à un rendez-vous (entité `Reminder`, partie 5.2). */
export type ReminderKind = ScheduledReminderKind | "CANCELLED_BY_PROFESSIONAL";

export type ReminderStatus = "PLANNED" | "SENT" | "DELIVERED" | "READ" | "FAILED" | "SKIPPED";

/** Délai entre l'envoi du rappel et le début du rendez-vous, en minutes. */
export const REMINDER_OFFSET_MIN: Readonly<Record<ScheduledReminderKind, number>> = {
  DAY_BEFORE: 24 * 60,
  HOUR_BEFORE: 60,
};

/** Réglage des rappels : la liste des rappels envoyés (leur nombre est la longueur de la liste). */
export interface ReminderSettings {
  kinds: readonly ScheduledReminderKind[];
}

/** Par défaut, deux rappels : la veille et une heure avant (décision 17.6). */
export const DEFAULT_REMINDER_SETTINGS: ReminderSettings = { kinds: ["DAY_BEFORE", "HOUR_BEFORE"] };

export interface PlannedReminder {
  kind: ScheduledReminderKind;
  dueAt: Date;
  status: "PLANNED" | "SKIPPED";
}

/**
 * Calcule les rappels d'un rendez-vous qui commence à `startsAt`, à l'instant `now`
 * (à la création ou au déplacement du rendez-vous).
 * Un rappel dû exactement maintenant reste planifié : la tâche planifiée l'enverra à son prochain passage.
 * Résultat trié par heure d'envoi ; un même type n'apparaît qu'une fois.
 */
export function planReminders(
  startsAt: Date,
  now: Date,
  settings: ReminderSettings = DEFAULT_REMINDER_SETTINGS,
): PlannedReminder[] {
  const kinds = [...new Set(settings.kinds)];
  return kinds
    .map((kind): PlannedReminder => {
      const dueAt = new Date(startsAt.getTime() - REMINDER_OFFSET_MIN[kind] * 60_000);
      const status = dueAt.getTime() < now.getTime() ? "SKIPPED" : "PLANNED";
      return { kind, dueAt, status };
    })
    .sort((a, b) => a.dueAt.getTime() - b.dueAt.getTime());
}

/** Rappel déjà enregistré pour un rendez-vous. */
export interface ExistingReminder {
  kind: ReminderKind;
  status: ReminderStatus;
}

/**
 * Rappels d'avant rendez-vous encore à envoyer (`PLANNED`) : ce sont eux qui passent à `SKIPPED`
 * quand le rendez-vous est annulé. Le message d'annulation n'est jamais concerné (partie 5.2).
 */
export function getRemindersToSkip(reminders: readonly ExistingReminder[]): ScheduledReminderKind[] {
  return reminders
    .filter((reminder) => reminder.status === "PLANNED")
    .map((reminder) => reminder.kind)
    .filter((kind): kind is ScheduledReminderKind => kind !== "CANCELLED_BY_PROFESSIONAL");
}
