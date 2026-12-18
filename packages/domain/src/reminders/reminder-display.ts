/**
 * Ce que le professionnel voit de ses messages WhatsApp (ticket 021-f ; maquette `p6-rendez-vous.md`, parties 2.4
 * à 2.6) : réponse du client, ordre des messages, raison d'un message « Pas envoyé », phrase d'un échec, et
 * étiquette « Message en échec » de l'agenda. Règles pures : l'écran (`apps/web`) écrit les textes par clés.
 */
import type { AppointmentStatus, CancelledBy } from "../appointments/appointment-status";
import { getReminderDeadline } from "./reminder-dispatch";
import type { ReminderKind, ReminderStatus } from "./reminder-schedule";

/** Réponse du client, en tête de la carte « Messages WhatsApp ». */
export type ClientReply =
  { kind: "NONE" } | { kind: "CONFIRMED"; at: Date } | { kind: "CANCELLED"; at: Date };

export interface ClientReplyInput {
  status: AppointmentStatus;
  cancelledBy: CancelledBy | null;
  confirmedAt: Date | null;
  cancelledAt: Date | null;
}

/**
 * Dernière réponse du client : son annulation (elle passe avant une confirmation plus ancienne), sinon sa
 * confirmation, sinon aucune. Une annulation par le professionnel n'est pas une réponse du client : seule une
 * confirmation donnée avant reste montrée.
 */
export function getClientReply(input: ClientReplyInput): ClientReply {
  if (input.status === "CANCELLED" && input.cancelledBy === "CLIENT" && input.cancelledAt) {
    return { kind: "CANCELLED", at: input.cancelledAt };
  }
  if (input.confirmedAt) return { kind: "CONFIRMED", at: input.confirmedAt };
  return { kind: "NONE" };
}

/** Rang d'affichage : le message d'annulation d'abord, puis le rappel de la veille, puis celui d'une heure avant. */
const MESSAGE_ORDER: Readonly<Record<ReminderKind, number>> = {
  CANCELLED_BY_PROFESSIONAL: 0,
  DAY_BEFORE: 1,
  HOUR_BEFORE: 2,
};

/** Messages dans l'ordre de la carte (partie 2.4) ; un message absent de la base n'est pas affiché. */
export function sortProMessages<T extends { kind: ReminderKind }>(messages: readonly T[]): T[] {
  return [...messages].sort((a, b) => MESSAGE_ORDER[a.kind] - MESSAGE_ORDER[b.kind]);
}

/** Raison d'un message « Pas envoyé » (`SKIPPED`), déduite à l'affichage (partie 2.5). */
export type MessageSkipReason = "CANCELLED" | "BOOKED_LATE" | "LATE";

export interface MessageSkipInput {
  kind: ReminderKind;
  dueAt: Date;
  appointment: { startsAt: Date; createdAt: Date; status: AppointmentStatus; cancelledAt: Date | null };
}

/**
 * Le modèle ne garde pas la raison d'un `SKIPPED` ; elle se déduit :
 * - heure d'envoi déjà passée à la réservation (`dueAt` avant `createdAt`) → réservé moins de 24 heures avant ;
 * - rendez-vous annulé avant la limite d'envoi du message (`getReminderDeadline`) → annulé avant : la tâche
 *   planifiée ne saute pour retard qu'à partir de cette limite (021-c, CA6), donc un rappel sauté plus tôt sur un
 *   rendez-vous annulé l'a été par l'annulation ;
 * - sinon → parti trop tard (tâche planifiée longtemps arrêtée, 021-c, CA6).
 */
export function getMessageSkipReason(input: MessageSkipInput): MessageSkipReason {
  const { kind, dueAt, appointment } = input;
  if (dueAt.getTime() < appointment.createdAt.getTime()) return "BOOKED_LATE";
  if (
    kind !== "CANCELLED_BY_PROFESSIONAL" &&
    appointment.status === "CANCELLED" &&
    (appointment.cancelledAt === null ||
      appointment.cancelledAt.getTime() < getReminderDeadline(kind, appointment.startsAt).getTime())
  ) {
    return "CANCELLED";
  }
  return "LATE";
}

/** Phrase d'un message en échec : numéro sans WhatsApp, ou autre cause. */
export type MessageFailureKind = "NO_WHATSAPP" | "OTHER";

/** `Reminder.errorCode` → phrase à montrer (`NOT_ON_WHATSAPP` de 021-c ; tout le reste : « autre »). */
export function getMessageFailureKind(errorCode: string | null): MessageFailureKind {
  return errorCode === "NOT_ON_WHATSAPP" ? "NO_WHATSAPP" : "OTHER";
}

/** Ligne sous l'état d'un message : quand il partira, quand il est parti, ou pourquoi il n'est pas parti. */
export type MessageDetail =
  | { kind: "PLANNED_AT"; at: Date }
  | { kind: "PLANNED_SOON" }
  | { kind: "SENT_AT"; at: Date }
  | { kind: "FAILED"; failure: MessageFailureKind }
  | { kind: "SKIPPED"; reason: MessageSkipReason }
  | { kind: "NONE" };

export interface ProMessageInput {
  kind: ReminderKind;
  status: ReminderStatus;
  dueAt: Date;
  sentAt: Date | null;
  errorCode: string | null;
}

/** Détail d'un message (partie 2.4) ; le message d'annulation prévu « part dans quelques minutes ». */
export function getMessageDetail(
  message: ProMessageInput,
  appointment: MessageSkipInput["appointment"],
): MessageDetail {
  switch (message.status) {
    case "PLANNED":
      return message.kind === "CANCELLED_BY_PROFESSIONAL"
        ? { kind: "PLANNED_SOON" }
        : { kind: "PLANNED_AT", at: message.dueAt };
    case "SENT":
    case "DELIVERED":
    case "READ":
      return message.sentAt ? { kind: "SENT_AT", at: message.sentAt } : { kind: "NONE" };
    case "FAILED":
      return { kind: "FAILED", failure: getMessageFailureKind(message.errorCode) };
    case "SKIPPED":
      return {
        kind: "SKIPPED",
        reason: getMessageSkipReason({ kind: message.kind, dueAt: message.dueAt, appointment }),
      };
  }
}

/**
 * Étiquette « Message en échec » (agenda P5 et sous le nom sur P6 ; avis PO du 2026-12-16, S-045) : un message
 * `FAILED`, seulement pour un rendez-vous à venir (début pas encore atteint) et non annulé.
 */
export function isMessageFailureShown(
  appointment: { status: AppointmentStatus; startsAt: Date; hasFailedMessage: boolean },
  now: Date,
): boolean {
  return (
    appointment.hasFailedMessage &&
    (appointment.status === "BOOKED" || appointment.status === "CONFIRMED") &&
    now.getTime() < appointment.startsAt.getTime()
  );
}
