import { type CalendarDay, DAY_MS, getCalendarDay } from "../slots/zoned-time";
import {
  SUBSCRIPTION_MONTHS_CHOICES,
  SUBSCRIPTION_TIME_ZONE,
  type SubscriptionEntry,
  type SubscriptionFacts,
  type SubscriptionMonths,
  type SubscriptionStatus,
  getSubscriptionStatus,
} from "./subscription-status";

/**
 * Lignes du registre de l'abonnement (ticket 059-a ; ADR 010, partie 2 bis) : ligne annulable, aperçu du résultat
 * avant d'enregistrer, contrôle des saisies. Les refus selon l'état du compte (pas ouvert, en suppression…)
 * appartiennent à celui qui enregistre (059-f). Fonctions pures.
 */

/** Seule ligne annulable : la dernière notée parmi celles qui ne sont pas annulées, ou `null`. */
export function findVoidableEntry<Entry extends SubscriptionEntry>(entries: readonly Entry[]): Entry | null {
  return entries.reduce<Entry | null>((last, entry) => {
    if (entry.voidedAt !== null) return last;
    return last === null || entry.number > last.number ? entry : last;
  }, null);
}

// --- Aperçus « après » : la même règle que celle qui lit l'état, sur le registre tel qu'il serait. ---

/** Champs communs d'une ligne pas encore enregistrée : notée maintenant, donc la dernière du registre. */
function draftEntry(facts: SubscriptionFacts, now: Date) {
  const lastNumber = facts.entries.reduce((max, entry) => Math.max(max, entry.number), 0);
  return { id: "preview", number: lastNumber + 1, recordedAt: now, voidedAt: null };
}

/** État après un paiement noté maintenant. */
export function previewPayment(
  facts: SubscriptionFacts,
  payment: { months: SubscriptionMonths; receivedOn: CalendarDay },
  now: Date,
): SubscriptionStatus {
  const entry: SubscriptionEntry = {
    ...draftEntry(facts, now),
    kind: "PAYMENT",
    months: payment.months,
    receivedOn: payment.receivedOn,
  };
  return getSubscriptionStatus({ ...facts, entries: [...facts.entries, entry] }, now);
}

/** État après une prolongation notée maintenant. */
export function previewExtension(facts: SubscriptionFacts, days: number, now: Date): SubscriptionStatus {
  const entry: SubscriptionEntry = { ...draftEntry(facts, now), kind: "EXTENSION", days };
  return getSubscriptionStatus({ ...facts, entries: [...facts.entries, entry] }, now);
}

/** État après l'annulation de la dernière ligne valable, ou `null` s'il n'y a rien à annuler. */
export function previewVoidLastEntry(facts: SubscriptionFacts, now: Date): SubscriptionStatus | null {
  const voidable = findVoidableEntry(facts.entries);
  if (voidable === null) return null;
  return getSubscriptionStatus(
    { ...facts, entries: facts.entries.filter((entry) => entry !== voidable) },
    now,
  );
}

/** État après la levée de la suspension à la main : celui des dates, sans aucun jour rendu. */
export function previewReactivation(facts: SubscriptionFacts, now: Date): SubscriptionStatus {
  return getSubscriptionStatus({ ...facts, isManuallySuspended: false }, now);
}

// --- Contrôles des saisies. Le serveur les refait toujours. ---

export const EXTENSION_MIN_DAYS = 1;
export const EXTENSION_MAX_DAYS = 365;

/** Vrai pour les deux durées vendues : 1 mois et 12 mois. */
export function isSubscriptionMonths(value: number): value is SubscriptionMonths {
  return (SUBSCRIPTION_MONTHS_CHOICES as readonly number[]).includes(value);
}

/** Vrai pour un montant en centimes entier et supérieur à 0. */
export function isPaymentAmountValid(amountCentimes: number): boolean {
  return Number.isSafeInteger(amountCentimes) && amountCentimes > 0;
}

/** Vrai pour un nombre entier de jours offerts, de 1 à 365. */
export function isExtensionDaysValid(days: number): boolean {
  return Number.isInteger(days) && days >= EXTENSION_MIN_DAYS && days <= EXTENSION_MAX_DAYS;
}

/** Vrai si le motif contient autre chose que des espaces. */
export function isReasonFilled(reason: string): boolean {
  return reason.trim().length > 0;
}

export type ReceivedOnError = "dateInvalid" | "dateInFuture" | "dateBeforeAccount";

/**
 * Erreur de la date de réception : absente ou illisible, à venir, ou antérieure au jour de création du compte.
 * Aujourd'hui et le jour de la création sont acceptés (jours du Maroc).
 */
export function checkReceivedOn(
  receivedOn: CalendarDay | null,
  profileCreatedAt: Date,
  now: Date,
): ReceivedOnError | null {
  if (receivedOn === null || !Number.isInteger(receivedOn) || receivedOn % DAY_MS !== 0) return "dateInvalid";
  if (receivedOn > getCalendarDay(now, SUBSCRIPTION_TIME_ZONE)) return "dateInFuture";
  if (receivedOn < getCalendarDay(profileCreatedAt, SUBSCRIPTION_TIME_ZONE)) return "dateBeforeAccount";
  return null;
}
