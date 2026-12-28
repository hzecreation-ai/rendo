import { normalizeProfileText } from "../professional/profile";
import { type CalendarDay, DAY_MS, getCalendarDay } from "../slots/zoned-time";
import { toWesternDigits } from "../text/western-digits";
import { mayDatedNoticeFollow } from "./subscription-notice";
import { MAX_SUBSCRIPTION_AMOUNT_CENTIMES, type SubscriptionPlan } from "./subscription-settings";
import {
  SUBSCRIPTION_MONTHS_CHOICES,
  SUBSCRIPTION_TIME_ZONE,
  type SubscriptionEntry,
  type SubscriptionFacts,
  type SubscriptionMonths,
  type SubscriptionStatus,
  getSubscriptionStatus,
  isBookingOpen,
  isVideoBookingOpen,
} from "./subscription-status";

/**
 * Lignes du registre de l'abonnement (tickets 059-a et 059-q ; ADR 010, parties 2 bis et 2 ter) : ligne annulable, aperçu du résultat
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

/** État et formule après un paiement noté maintenant. */
export function previewPayment(
  facts: SubscriptionFacts,
  payment: { plan: SubscriptionPlan; months: SubscriptionMonths; receivedOn: CalendarDay },
  now: Date,
): SubscriptionStatus {
  const entry: SubscriptionEntry = {
    ...draftEntry(facts, now),
    kind: "PAYMENT",
    plan: payment.plan,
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

/** État et formule après l'activation de la visio, notée maintenant. L'échéance ne change pas. */
export function previewVideoActivation(facts: SubscriptionFacts, now: Date): SubscriptionStatus {
  const entry: SubscriptionEntry = { ...draftEntry(facts, now), kind: "VIDEO_ACTIVATED" };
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

/** État après une suspension à la main : l'échéance ne change pas. */
export function previewSuspension(facts: SubscriptionFacts, now: Date): SubscriptionStatus {
  return getSubscriptionStatus({ ...facts, isManuallySuspended: true }, now);
}

/** État après la levée de la suspension à la main : celui des dates, sans aucun jour rendu. */
export function previewReactivation(facts: SubscriptionFacts, now: Date): SubscriptionStatus {
  return getSubscriptionStatus({ ...facts, isManuallySuspended: false }, now);
}

/**
 * Vrai si le porteur peut activer la visio : abonnement actif, et au moins un jour sans visio d'aujourd'hui à
 * l'échéance (besoin US-A6 bis, CA1). En grâce ou suspendu, on note un paiement « Avec visio ».
 */
export function canActivateVideo(
  status: Pick<SubscriptionStatus, "state" | "isVideoIncluded" | "nextVideoChange">,
): boolean {
  // Visio comprise aujourd'hui : un changement à venir ne peut être que sa fermeture, avant l'échéance.
  return status.state === "ACTIVE" && (!status.isVideoIncluded || status.nextVideoChange !== null);
}

// --- Ce que l'écran a montré, et ce qu'il doit dire avant d'enregistrer (ticket 059-m). ---

/** Tout ce qu'un aperçu dit d'un état : deux états de même clé se lisent pareil. */
const toSituationKey = ({
  state,
  dueOn,
  hasValidPayment,
  isVideoIncluded,
  nextVideoChange,
}: SubscriptionStatus): string =>
  JSON.stringify([state, dueOn, hasValidPayment, isVideoIncluded, nextVideoChange?.startsOn ?? null]);

/**
 * Empreinte de l'effet d'une action, avant **et** après. L'écran la renvoie avec l'action : si celle calculée sous le
 * verrou diffère, la situation a changé et rien n'est enregistré. L'avant seul ne suffit pas : passé minuit, un compte
 * impayé garde le même état, mais son paiement donne une autre échéance.
 */
export function getShownEffectKey(before: SubscriptionStatus, after: SubscriptionStatus): string {
  return `${toSituationKey(before)}${toSituationKey(after)}`;
}

/**
 * Empreinte de l'effet d'une réactivation. L'écran dit aussi si un e-mail sur l'échéance peut partir (059-n) : à minuit,
 * cette réponse change parfois sans que la situation change.
 */
export function getReactivationEffectKey(
  before: SubscriptionStatus,
  after: SubscriptionStatus,
  now: Date,
): string {
  return `${getShownEffectKey(before, after)}${String(mayDatedNoticeFollow(after, now))}`;
}

/** L'action ferme les nouvelles réservations, ouvertes jusque-là. */
export function doesCloseBookings(before: SubscriptionStatus, after: SubscriptionStatus): boolean {
  return isBookingOpen(before.state) && !isBookingOpen(after.state);
}

/** L'action ferme la visio aux nouvelles réservations, qui restent ouvertes sur place. */
export function doesCloseVideoOnly(before: SubscriptionStatus, after: SubscriptionStatus): boolean {
  return isVideoBookingOpen(before) && isBookingOpen(after.state) && !isVideoBookingOpen(after);
}

// --- Contrôles des saisies. Le serveur les refait toujours. ---

export const EXTENSION_MIN_DAYS = 1;
export const EXTENSION_MAX_DAYS = 365;

/** Vrai pour les deux durées vendues : 1 mois et 12 mois. */
export function isSubscriptionMonths(value: number): value is SubscriptionMonths {
  return (SUBSCRIPTION_MONTHS_CHOICES as readonly number[]).includes(value);
}

/** Vrai pour un montant en centimes entier, de 1 à `MAX_SUBSCRIPTION_AMOUNT_CENTIMES` (100 000 DH). */
export function isPaymentAmountValid(amountCentimes: number): boolean {
  return (
    Number.isInteger(amountCentimes) &&
    amountCentimes > 0 &&
    amountCentimes <= MAX_SUBSCRIPTION_AMOUNT_CENTIMES
  );
}

/**
 * Montant tapé en dirhams, rendu en centimes : « 150 », « 1 234,5 », « 150.50 ». `null` s'il est vide ou illisible, plus
 * de deux décimales comprises. Un nombre énorme est rendu tel quel : `isPaymentAmountValid` le refuse.
 */
export function parseAmountCentimes(typed: string): number | null {
  const text = toWesternDigits(typed)
    .replace(/\s/gu, "")
    .replace(/[,\u066B]/u, ".");
  const parts = /^(\d+)(?:\.(\d{0,2}))?$/.exec(text);
  if (!parts) return null;
  return Number(parts[1]) * 100 + Number((parts[2] ?? "").padEnd(2, "0"));
}

/** `amountInvalid` : vide ou nul ; `amountUnreadable` : tapé, mais pas en chiffres avec deux décimales au plus. */
export type PaymentAmountError = "amountInvalid" | "amountUnreadable" | "amountTooHigh";

/** Erreur d'un montant tapé en dirhams. */
export function checkPaymentAmount(typed: string): PaymentAmountError | null {
  // `\p{Cf}` : caractères sans largeur ; un champ qui n'a qu'eux paraît vide.
  if (/^[\s\p{Cf}]*$/u.test(typed)) return "amountInvalid";
  const amountCentimes = parseAmountCentimes(typed);
  if (amountCentimes === null) return "amountUnreadable";
  if (amountCentimes === 0) return "amountInvalid";
  if (amountCentimes > MAX_SUBSCRIPTION_AMOUNT_CENTIMES) return "amountTooHigh";
  return null;
}

/** Vrai pour un nombre entier de jours offerts, de 1 à 365. */
export function isExtensionDaysValid(days: number): boolean {
  return Number.isInteger(days) && days >= EXTENSION_MIN_DAYS && days <= EXTENSION_MAX_DAYS;
}

/** Nombre de jours tapé, de 1 à 365, ou `null` : vide, illisible, à virgule ou hors des bornes. */
export function parseExtensionDays(typed: string): number | null {
  const text = toWesternDigits(typed).trim();
  const days = /^\d+$/.test(text) ? Number(text) : 0;
  return isExtensionDaysValid(days) ? days : null;
}

/** Vrai si le motif contient autre chose que des espaces. */
export function isReasonFilled(reason: string): boolean {
  return reason.trim().length > 0;
}

/** Longueur maximale d'une note ou d'un motif, une fois nettoyé (ticket 059-m, CA19). */
export const SUBSCRIPTION_TEXT_MAX_LENGTH = 500;

/** Note ou motif nettoyé (espaces insécables compris), ou `null` s'il ne reste rien de visible. */
export function cleanSubscriptionText(raw: string): string | null {
  const text = normalizeProfileText(raw);
  // `\p{Cf}` : caractères sans largeur, que ni `trim` ni la base ne tiennent pour vides.
  return isReasonFilled(text.replace(/\p{Cf}/gu, "")) ? text : null;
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
