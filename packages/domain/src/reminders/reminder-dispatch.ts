/**
 * Envoi des messages WhatsApp dus par la tâche planifiée (ticket 021-c ; architecture, parties 6.1, 8.1 et 10 ;
 * ADR 004 et 006). Règles pures : la tâche (`apps/jobs`) lit la base, appelle ces fonctions, puis écrit le résultat.
 *
 * - Avant **chaque** envoi, y compris un nouvel essai, le rendez-vous est revérifié (CA4) : un rappel d'un
 *   rendez-vous annulé n'est jamais envoyé ; le message d'annulation, lui, part même si le rendez-vous est annulé
 *   (c'est sa raison d'être).
 * - Un message dû depuis plus longtemps que sa raison d'être n'est plus envoyé (CA6) : `SKIPPED`.
 * - Professionnel en cours de suppression (ticket 054) : plus aucun rappel ; le message d'annulation part encore.
 * - Échec : nouvel essai au passage suivant, 3 tentatives au plus sur 30 minutes, puis `FAILED` (CA5) ; numéro
 *   sans WhatsApp ou refus de Meta : `FAILED` sans nouvel essai. **Un envoi dont on ne connaît pas l'issue**
 *   (délai dépassé, réponse illisible, tâche interrompue pendant l'envoi) **ne part jamais deux fois** :
 *   `FAILED` sans nouvel essai, le professionnel le voit et peut prévenir son client lui-même.
 */
import type { AppointmentStatus } from "../appointments/appointment-status";
import type { Locale } from "../locale/locale";
import { formatAgendaDay } from "../agenda/agenda-appointments";
import { formatTimeOfDay } from "../slots/format-time";
import { getCalendarDay } from "../slots/zoned-time";
import { REMINDER_OFFSET_MIN, type ReminderKind } from "./reminder-schedule";

const MINUTE_MS = 60_000;

/** Nombre de tentatives d'envoi d'un message, au plus (vérifié aussi par la base : `attempts` de 0 à 3). */
export const MAX_REMINDER_ATTEMPTS = 3;

/** Fenêtre des nouveaux essais, comptée depuis l'heure où le message est dû (architecture, partie 8.1). */
export const REMINDER_RETRY_WINDOW_MIN = 30;

/**
 * Fuseau des heures écrites dans les messages : toujours l'heure du Maroc, quel que soit le fuseau du client
 * (décisions 25 et 26 du porteur ; ticket 021-c, CA2).
 */
export const MESSAGE_TIME_ZONE = "Africa/Casablanca";

/**
 * Marque posée dans `Reminder.errorCode` (statut toujours `PLANNED`) pendant qu'un envoi est en cours. Une ligne
 * ainsi marquée n'est jamais reprise pour un nouvel envoi ; si la tâche s'arrête pendant l'envoi, le passage
 * suivant la passe à `FAILED` avec `OUTCOME_UNKNOWN` (on ne sait pas si Meta a reçu le message).
 */
export const REMINDER_SENDING_MARK = "SENDING";

/**
 * Au-delà de ce délai depuis le choix du message (`Reminder.lastAttemptAt`), un envoi encore marqué « en cours » est
 * un envoi interrompu : un envoi vivant reprend son message sous verrou quelques millisecondes après l'avoir choisi,
 * et sa transaction est arrêtée d'office au bout d'une minute.
 */
export const INTERRUPTED_SEND_AFTER_MIN = 2;

/** Mêmes valeurs que les erreurs typées du service WhatsApp (`@rdv/integrations`, ticket 021-a). */
export type ReminderSendErrorKind = "NOT_ON_WHATSAPP" | "RATE_LIMITED" | "REJECTED" | "UNAVAILABLE";

/** Cause d'un échec, rangée dans `Reminder.errorCode`. */
export type ReminderErrorCode = ReminderSendErrorKind | "OUTCOME_UNKNOWN";

/**
 * Heure à partir de laquelle le message ne sert plus à rien (CA6) :
 * - rappel « une heure avant » et message d'annulation : le début du rendez-vous ;
 * - rappel de la veille : l'heure du rappel « une heure avant » ; au-delà, le client recevrait deux rappels
 *   presque en même temps (cas d'une tâche longtemps arrêtée).
 */
export function getReminderDeadline(kind: ReminderKind, startsAt: Date): Date {
  if (kind === "DAY_BEFORE") {
    return new Date(startsAt.getTime() - REMINDER_OFFSET_MIN.HOUR_BEFORE * MINUTE_MS);
  }
  return startsAt;
}

export interface ReminderDispatchInput {
  kind: ReminderKind;
  appointment: { status: AppointmentStatus; startsAt: Date };
  /**
   * Vrai si le professionnel a demandé la suppression de son compte (`Professional.deletionRequestedAt`, ticket
   * 054, CA2) : plus aucun rappel ne part ; seul le message d'annulation part encore. Faux si absent.
   */
  isAccountDeletionRequested?: boolean;
}

export type ReminderSkipReason = "APPOINTMENT_CANCELLED" | "ACCOUNT_DELETION_REQUESTED" | "TOO_LATE";

export type ReminderDispatchDecision = { action: "SEND" } | { action: "SKIP"; reason: ReminderSkipReason };

/** Envoyer ou sauter ce message, à l'instant `now` (revérifié avant chaque tentative, CA4 et CA6). */
export function decideReminderDispatch(input: ReminderDispatchInput, now: Date): ReminderDispatchDecision {
  const { kind, appointment, isAccountDeletionRequested = false } = input;
  if (kind !== "CANCELLED_BY_PROFESSIONAL" && !isActiveStatus(appointment.status)) {
    return { action: "SKIP", reason: "APPOINTMENT_CANCELLED" };
  }
  // Filet du ticket 054 : la demande de suppression saute déjà ces rappels ; un rappel resté prévu ne part pas.
  if (kind !== "CANCELLED_BY_PROFESSIONAL" && isAccountDeletionRequested) {
    return { action: "SKIP", reason: "ACCOUNT_DELETION_REQUESTED" };
  }
  if (now.getTime() >= getReminderDeadline(kind, appointment.startsAt).getTime()) {
    return { action: "SKIP", reason: "TOO_LATE" };
  }
  return { action: "SEND" };
}

function isActiveStatus(status: AppointmentStatus): boolean {
  return status === "BOOKED" || status === "CONFIRMED";
}

export interface ReminderSendFailure {
  kind: ReminderSendErrorKind;
  /** Vrai si le message a pu partir malgré l'erreur (délai dépassé, réponse illisible…). */
  isOutcomeUnknown: boolean;
}

export interface ReminderAttemptState {
  /** Tentatives faites, y compris celle qui vient d'échouer. */
  attempts: number;
  dueAt: Date;
}

export type ReminderFailureDecision =
  { status: "PLANNED"; errorCode: ReminderErrorCode } | { status: "FAILED"; errorCode: ReminderErrorCode };

/**
 * Suite d'un envoi manqué (CA5) : nouvel essai au passage suivant (`PLANNED`) seulement si l'erreur est passagère
 * (limite atteinte, panne annoncée par Meta), s'il reste une tentative et si la fenêtre de 30 minutes n'est pas
 * finie ; sinon `FAILED`. Issue inconnue : jamais de nouvel essai.
 */
export function decideAfterFailedAttempt(
  state: ReminderAttemptState,
  failure: ReminderSendFailure,
  now: Date,
): ReminderFailureDecision {
  if (failure.isOutcomeUnknown) return { status: "FAILED", errorCode: "OUTCOME_UNKNOWN" };
  const errorCode: ReminderErrorCode = failure.kind;
  const isPassing = failure.kind === "RATE_LIMITED" || failure.kind === "UNAVAILABLE";
  const windowEndsAt = state.dueAt.getTime() + REMINDER_RETRY_WINDOW_MIN * MINUTE_MS;
  if (isPassing && state.attempts < MAX_REMINDER_ATTEMPTS && now.getTime() < windowEndsAt) {
    return { status: "PLANNED", errorCode };
  }
  return { status: "FAILED", errorCode };
}

/** Date et heure du rendez-vous écrites dans le message, à l'heure du Maroc et dans la langue du rendez-vous. */
export interface MessageDateTime {
  /** Jour et date, en minuscules, sans année : « mercredi 16 décembre » / « الأربعاء 16 دجنبر ». */
  date: string;
  /** Heure de début seule : « 16 h 00 » / « 16:00 » (la mention « heure du Maroc, GMT » est ajoutée par `i18n`). */
  time: string;
}

/** CA2 : date et heure au Maroc, quel que soit le fuseau enregistré du client (décision 25). */
export function getMessageDateTime(startsAt: Date, locale: Locale): MessageDateTime {
  return {
    date: formatAgendaDay(getCalendarDay(startsAt, MESSAGE_TIME_ZONE), locale),
    time: formatTimeOfDay(startsAt, MESSAGE_TIME_ZONE, locale),
  };
}

/**
 * Valeur d'une variable de modèle WhatsApp : Meta refuse retours à la ligne, tabulations et plus de 4 espaces de
 * suite (`docs/design/maquettes/messages-whatsapp.md`, partie 1) ; tout blanc répété devient une seule espace.
 */
export function cleanTemplateVariable(value: string): string {
  return value.replace(/\s+/gu, " ").trim();
}

/** La purge quotidienne tourne pendant l'heure de 03:00 GMT (décision de l'architecte du 2026-12-16). */
export const DAILY_PURGE_HOUR_UTC = 3;

/** Ce passage de la tâche planifiée doit-il aussi lancer la purge quotidienne ? (passages de 03:00 à 03:59 GMT) */
export function isDailyPurgeTime(now: Date): boolean {
  return now.getUTCHours() === DAILY_PURGE_HOUR_UTC;
}
