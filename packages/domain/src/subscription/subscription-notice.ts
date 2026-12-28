import {
  type CalendarDay,
  DAY_MS,
  MINUTE_MS,
  getCalendarDay,
  zonedWallTimeToInstant,
} from "../slots/zoned-time";
import { DUE_SOON_DAYS } from "./subscription-display";
import { SUBSCRIPTION_TIME_ZONE, type SubscriptionStatus } from "./subscription-status";

/**
 * E-mails d'abonnement liés aux dates (ticket 059-h ; ADR 010, partie 6) : lequel part aujourd'hui, et quand un essai
 * raté se reprend. La tâche planifiée n'en décide rien elle-même. Fonctions pures.
 */

/** Genres décidés par les dates, **dans l'ordre d'envoi** : le plus pressé d'abord quand le plafond du jour limite. */
export const DATED_SUBSCRIPTION_NOTICE_KINDS = [
  "REMINDER_1",
  "SUSPENDED_UNPAID",
  "GRACE",
  "REMINDER_7",
  "OPENED",
] as const;
export type DatedSubscriptionNoticeKind = (typeof DATED_SUBSCRIPTION_NOTICE_KINDS)[number];

<<<<<<< HEAD
/** E-mails d'abonnement qui portent les consignes de paiement ; leur `eventKey` est l'échéance. */
export const PAYMENT_INSTRUCTIONS_NOTICE_KINDS = [
  "REMINDER_7",
  "REMINDER_1",
  "GRACE",
  "SUSPENDED_UNPAID",
] as const satisfies readonly DatedSubscriptionNoticeKind[];
=======
/** Première relance : à tant de jours de l'échéance, ou moins. */
const FIRST_REMINDER_DAYS = 7;
>>>>>>> develop

/** Heure du premier envoi de la journée, au Maroc (besoin US-P4, CA1). */
export const SUBSCRIPTION_NOTICE_START_HOUR = 9;

/**
 * E-mails d'abonnement par jour au plus : la moitié des 100 e-mails quotidiens gratuits de Resend, pour laisser passer
 * les codes de connexion.
 */
export const MAX_SUBSCRIPTION_NOTICES_PER_DAY = 50;

/** Essais au plus pour un même e-mail (contrainte de la base). */
export const MAX_SUBSCRIPTION_NOTICE_ATTEMPTS = 3;

/** Attente entre deux essais : une panne d'une heure du service d'e-mail n'en consomme qu'un. */
export const SUBSCRIPTION_NOTICE_RETRY_DELAY_MIN = 2 * 60;

/**
 * Âge au-delà duquel un envoi interrompu n'est plus repris. Deux reprises au plus tiennent ainsi en 22 heures : la clé,
 * gardée 24 heures par Resend à partir du premier essai, vaut encore à la dernière.
 */
export const INTERRUPTED_NOTICE_RETRY_WITHIN_MIN = 11 * 60;

/** E-mail déjà réservé, envoyé ou raté, tel que la base le garde. */
export interface PastSubscriptionNotice {
  kind: string;
  eventKey: string;
  status: "PLANNED" | "SENT" | "FAILED";
  attempts: number;
  lastAttemptAt: Date | null;
}

export interface SubscriptionNoticeFacts {
  status: Pick<SubscriptionStatus, "state" | "dueOn">;
  /** Jour d'ouverture de l'abonnement. */
  startsOn: CalendarDay;
  profileCreatedAt: Date;
  /** E-mails d'abonnement de ce professionnel. Vide : la réponse ne dépend que des dates. */
  notices: readonly PastSubscriptionNotice[];
}

export interface DueSubscriptionNotice {
  kind: DatedSubscriptionNoticeKind;
  /** Ce qui rend l'e-mail unique, « AAAA-MM-JJ » : l'échéance, ou le jour d'ouverture pour `OPENED`. */
  eventKey: string;
}

const today = (now: Date): CalendarDay => getCalendarDay(now, SUBSCRIPTION_TIME_ZONE);

/** Clé d'un e-mail lié à un jour, « AAAA-MM-JJ ». */
export const toSubscriptionEventKey = (day: CalendarDay): string => new Date(day).toISOString().slice(0, 10);

/** Vrai à partir de 9 h, heure du Maroc, jusqu'à la fin de la journée. */
export function isSubscriptionNoticeTime(now: Date): boolean {
  return (
    now >= zonedWallTimeToInstant(today(now), SUBSCRIPTION_NOTICE_START_HOUR * 60, SUBSCRIPTION_TIME_ZONE)
  );
}

/** Début de la journée marocaine de `now` : le plafond et le quota se comptent à partir de là. */
export function getSubscriptionDayStart(now: Date): Date {
  return zonedWallTimeToInstant(today(now), 0, SUBSCRIPTION_TIME_ZONE);
}

/**
 * Un e-mail sur la situation peut partir bientôt (ticket 059-m, CA18) : grâce, suspendu pour impayé, ou à 7 jours ou
 * moins de l'échéance. Ne regarde pas ceux déjà partis. Jamais pour un compte suspendu à la main ou en suppression.
 */
export function mayDatedNoticeFollow(
  { state, dueOn }: Pick<SubscriptionStatus, "state" | "dueOn">,
  now: Date,
): boolean {
  if (state === "GRACE" || state === "SUSPENDED_UNPAID") return true;
  return (
    (state === "TRIAL" || state === "ACTIVE") &&
    dueOn !== null &&
    dueOn - today(now) <= FIRST_REMINDER_DAYS * DAY_MS
  );
}

/** E-mail de la situation du jour, déjà parti ou non. */
function getNoticeOfTheDay(
  { status: { state, dueOn }, startsOn, profileCreatedAt }: SubscriptionNoticeFacts,
  now: Date,
): DueSubscriptionNotice | null {
  if (dueOn === null) return null;
  const eventKey = toSubscriptionEventKey(dueOn);
  if (state === "GRACE" || state === "SUSPENDED_UNPAID") return { kind: state, eventKey };
  if (state !== "TRIAL" && state !== "ACTIVE") return null;

  const daysLeft = (dueOn - today(now)) / DAY_MS;
  if (daysLeft <= 1) return { kind: "REMINDER_1", eventKey };
<<<<<<< HEAD
  if (daysLeft <= DUE_SOON_DAYS) return { kind: "REMINDER_7", eventKey };
=======
  if (daysLeft <= FIRST_REMINDER_DAYS) return { kind: "REMINDER_7", eventKey };
>>>>>>> develop
  // « Vous avez 30 jours gratuits » : vrai pendant l'essai seulement, et pour un compte plus ancien que l'ouverture.
  const isOlderThanOpening = getCalendarDay(profileCreatedAt, SUBSCRIPTION_TIME_ZONE) < startsOn;
  return state === "TRIAL" && isOlderThanOpening
    ? { kind: "OPENED", eventKey: toSubscriptionEventKey(startsOn) }
    : null;
}

/**
 * Un essai est-il permis maintenant ? Trois au plus, deux heures au moins entre deux. Après deux échecs, le dernier
 * essai attend le lendemain : une panne ou un quota épuisé dure rarement plus d'un jour. Un envoi interrompu
 * (`PLANNED`) ne peut pas attendre autant : au-delà de 11 heures, le reprendre risquerait un doublon.
 */
function canAttempt({ status, attempts, lastAttemptAt }: PastSubscriptionNotice, now: Date): boolean {
  if (status === "SENT" || attempts >= MAX_SUBSCRIPTION_NOTICE_ATTEMPTS || lastAttemptAt === null)
    return false;
  const elapsedMin = (now.getTime() - lastAttemptAt.getTime()) / MINUTE_MS;
  if (elapsedMin < SUBSCRIPTION_NOTICE_RETRY_DELAY_MIN) return false;
  if (status === "PLANNED") return elapsedMin <= INTERRUPTED_NOTICE_RETRY_WITHIN_MIN;
  const isLastAttempt = attempts === MAX_SUBSCRIPTION_NOTICE_ATTEMPTS - 1;
  return !isLastAttempt || today(lastAttemptAt) < today(now);
}

/**
 * E-mail à envoyer maintenant à un professionnel, ou `null`. Au plus un : celui de la situation du jour, sans
 * rattrapage après une panne de la tâche. L'heure de la journée se vérifie à part (`isSubscriptionNoticeTime`).
 */
export function getDueSubscriptionNotice(
  facts: SubscriptionNoticeFacts,
  now: Date,
): DueSubscriptionNotice | null {
  const due = getNoticeOfTheDay(facts, now);
  if (due === null) return null;
  const isSame = (notice: PastSubscriptionNotice) =>
    notice.kind === due.kind && notice.eventKey === due.eventKey;

  // Échéance changée dans la journée : un autre e-mail lié aux dates est déjà parti, ou peut l'être ; pas de second.
  const hasOtherToday = facts.notices.some(
    (notice) =>
      !isSame(notice) &&
      DATED_SUBSCRIPTION_NOTICE_KINDS.some((kind) => kind === notice.kind) &&
      notice.status !== "FAILED" &&
      notice.lastAttemptAt !== null &&
      today(notice.lastAttemptAt) === today(now),
  );
  if (hasOtherToday) return null;

  const previous = facts.notices.find(isSame);
  return previous === undefined || canAttempt(previous, now) ? due : null;
}
