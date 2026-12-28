import { DEFAULT_PROFESSIONAL_TIME_ZONE } from "../slots/slot-settings";
import { type CalendarDay, DAY_MS, getCalendarDay } from "../slots/zoned-time";

/**
 * Règle de l'abonnement (ticket 059-a ; besoin 10.2 et 10.3 ; ADR 010, partie 2). L'état n'est stocké nulle part :
 * il se calcule à chaque lecture, à partir des dates et du registre. Fonctions pures.
 *
 * Tous les jours sont des jours du calendrier marocain. Le calcul tient deux valeurs : l'échéance (dernier jour
 * couvert, compris) et le jour de référence (jour du mois visé par les échéances au mois ou à l'année).
 */

/** Durée de l'essai : l'échéance est le jour de départ + 30 jours (le jour de départ est offert). */
export const TRIAL_DAYS = 30;

/** Durée de la grâce : de l'échéance + 1 à l'échéance + 7 compris. */
export const GRACE_DAYS = 7;

/** Fuseau de tous les jours de l'abonnement, quel que soit celui du professionnel. */
export const SUBSCRIPTION_TIME_ZONE = DEFAULT_PROFESSIONAL_TIME_ZONE;

/** Durées qu'un paiement peut couvrir, en mois. */
export const SUBSCRIPTION_MONTHS_CHOICES = [1, 12] as const;
export type SubscriptionMonths = (typeof SUBSCRIPTION_MONTHS_CHOICES)[number];

export type SubscriptionState =
  "NOT_OPEN" | "TRIAL" | "ACTIVE" | "GRACE" | "SUSPENDED_UNPAID" | "SUSPENDED_MANUALLY" | "DELETING";

interface SubscriptionEntryBase {
  id: string;
  /** Numéro d'ordre donné par la base : ordre dans lequel les lignes ont été notées. */
  number: number;
  /** Instant où la ligne a été notée. */
  recordedAt: Date;
  /** Instant de l'annulation, ou `null` si la ligne est valable. */
  voidedAt: Date | null;
}

export interface SubscriptionPayment extends SubscriptionEntryBase {
  kind: "PAYMENT";
  months: SubscriptionMonths;
  /** Jour où le paiement a été reçu : il décide s'il l'a été à temps. */
  receivedOn: CalendarDay;
}

export interface SubscriptionExtension extends SubscriptionEntryBase {
  kind: "EXTENSION";
  days: number;
}

/** Ligne du registre, réduite à ce que lit le calcul : ni montant, ni note, ni motif. */
export type SubscriptionEntry = SubscriptionPayment | SubscriptionExtension;

/** Ce qu'il faut savoir d'un professionnel pour calculer son abonnement. */
export interface SubscriptionFacts {
  /** Enregistrement du profil (`Professional.createdAt`). */
  profileCreatedAt: Date;
  /** Jour d'ouverture de l'abonnement, ou `null` s'il n'est pas réglé. Un jour à venir compte comme pas ouvert. */
  startsOn: CalendarDay | null;
  /** Toutes les lignes du registre, annulées comprises, dans n'importe quel ordre. */
  entries: readonly SubscriptionEntry[];
  /** Une suspension à la main est ouverte. */
  isManuallySuspended: boolean;
  /** Le professionnel a demandé la suppression de son compte. */
  isDeletionRequested: boolean;
}

export interface SubscriptionStatus {
  state: SubscriptionState;
  /** Échéance : dernier jour couvert, compris. `null` tant que l'abonnement n'est pas ouvert. */
  dueOn: CalendarDay | null;
  /** Dernier jour de grâce : les réservations ferment le lendemain à 0 h. `null` comme l'échéance. */
  graceEndsOn: CalendarDay | null;
  /** Il existe au moins un paiement non annulé. */
  hasValidPayment: boolean;
}

/** Échéance et jour de référence (1 à 31), tenus ensemble pendant le calcul. */
interface Term {
  dueOn: CalendarDay;
  referenceDay: number;
}

const addDays = (day: CalendarDay, days: number): CalendarDay => day + days * DAY_MS;
const getDayOfMonth = (day: CalendarDay): number => new Date(day).getUTCDate();
const getGraceEnd = (dueOn: CalendarDay): CalendarDay => addDays(dueOn, GRACE_DAYS);

/** *m* mois plus tard, au jour de référence, ou au dernier jour du mois si ce jour n'y existe pas. */
function addMonths(day: CalendarDay, months: number, referenceDay: number): CalendarDay {
  const date = new Date(day);
  const year = date.getUTCFullYear();
  const month = date.getUTCMonth() + months;
  const lastDayOfMonth = new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
  return Date.UTC(year, month, Math.min(referenceDay, lastDayOfMonth));
}

function applyEntry(term: Term, entry: SubscriptionEntry): Term {
  const recordedOn = getCalendarDay(entry.recordedAt, SUBSCRIPTION_TIME_ZONE);
  const graceEndsOn = getGraceEnd(term.dueOn);
  if (entry.kind === "PAYMENT") {
    // C'est la date de réception qui départage, pas celle où le paiement est noté (besoin 10.3, règle 2).
    if (entry.receivedOn <= graceEndsOn) {
      return { ...term, dueOn: addMonths(term.dueOn, entry.months, term.referenceDay) };
    }
    const referenceDay = getDayOfMonth(recordedOn);
    return { dueOn: addMonths(recordedOn, entry.months, referenceDay), referenceDay };
  }
  const dueOn = addDays(recordedOn <= graceEndsOn ? term.dueOn : recordedOn, entry.days);
  return { dueOn, referenceDay: getDayOfMonth(dueOn) };
}

function computeDueOn(
  profileCreatedAt: Date,
  startsOn: CalendarDay,
  validEntries: readonly SubscriptionEntry[],
): CalendarDay {
  const trialStartsOn = Math.max(getCalendarDay(profileCreatedAt, SUBSCRIPTION_TIME_ZONE), startsOn);
  const trialEndsOn = addDays(trialStartsOn, TRIAL_DAYS);
  const trial: Term = { dueOn: trialEndsOn, referenceDay: getDayOfMonth(trialEndsOn) };
  return [...validEntries].sort((a, b) => a.number - b.number).reduce(applyEntry, trial).dueOn;
}

function getStateFromDates(dueOn: CalendarDay, today: CalendarDay, hasValidPayment: boolean) {
  if (today <= dueOn) return hasValidPayment ? "ACTIVE" : "TRIAL";
  return today <= getGraceEnd(dueOn) ? "GRACE" : "SUSPENDED_UNPAID";
}

/**
 * État de l'abonnement à l'instant `now`, dont on ne retient que le jour au Maroc. Ordre de priorité : suppression,
 * suspension à la main, pas ouvert, dates. L'échéance est rendue dans tous les états dès que l'abonnement est ouvert.
 */
export function getSubscriptionStatus(facts: SubscriptionFacts, now: Date): SubscriptionStatus {
  const today = getCalendarDay(now, SUBSCRIPTION_TIME_ZONE);
  const validEntries = facts.entries.filter((entry) => entry.voidedAt === null);
  const hasValidPayment = validEntries.some((entry) => entry.kind === "PAYMENT");
  const dueOn =
    facts.startsOn === null || !(today >= facts.startsOn) // `!(>=)` : une date illisible (NaN) compte comme pas ouverte.
      ? null
      : computeDueOn(facts.profileCreatedAt, facts.startsOn, validEntries);

  let state: SubscriptionState;
  if (facts.isDeletionRequested) state = "DELETING";
  else if (facts.isManuallySuspended) state = "SUSPENDED_MANUALLY";
  else if (dueOn === null) state = "NOT_OPEN";
  else state = getStateFromDates(dueOn, today, hasValidPayment);

  return { state, dueOn, graceEndsOn: dueOn === null ? null : getGraceEnd(dueOn), hasValidPayment };
}

/** Vrai si un client peut prendre un nouveau rendez-vous. Seul point de décision (ADR 010, partie 3). */
export function isBookingOpen(state: SubscriptionState): boolean {
  return state !== "SUSPENDED_UNPAID" && state !== "SUSPENDED_MANUALLY" && state !== "DELETING";
}
