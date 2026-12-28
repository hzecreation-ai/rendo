import { DEFAULT_PROFESSIONAL_TIME_ZONE } from "../slots/slot-settings";
import { type CalendarDay, DAY_MS, getCalendarDay } from "../slots/zoned-time";
import type { SubscriptionPlan } from "./subscription-settings";

/**
 * Règle de l'abonnement (ticket 059-a ; besoin 10.2 et 10.3 ; ADR 010, partie 2). L'état n'est stocké nulle part :
 * il se calcule à chaque lecture, à partir des dates et du registre. Fonctions pures.
 *
 * Tous les jours sont des jours du calendrier marocain. Le calcul tient deux valeurs : l'échéance (dernier jour
 * couvert, compris) et le jour de référence (jour du mois visé par les échéances au mois ou à l'année).
 *
 * Il tient aussi la suite des formules, sans ou avec visio (ticket 059-q ; besoin 10.3 bis ; ADR 010, partie 2 ter).
 * La formule ne change jamais une échéance.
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
  /** Formule payée pour la période que ce paiement ajoute. */
  plan: SubscriptionPlan;
  months: SubscriptionMonths;
  /** Jour où le paiement a été reçu : il décide s'il l'a été à temps. */
  receivedOn: CalendarDay;
}

export interface SubscriptionExtension extends SubscriptionEntryBase {
  kind: "EXTENSION";
  days: number;
}

/** Visio activée en cours de période : du jour où la ligne est notée à l'échéance, sans changer celle-ci. */
export interface SubscriptionVideoActivation extends SubscriptionEntryBase {
  kind: "VIDEO_ACTIVATED";
}

/** Ligne du registre, réduite à ce que lit le calcul : ni montant, ni note, ni motif. */
export type SubscriptionEntry = SubscriptionPayment | SubscriptionExtension | SubscriptionVideoActivation;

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

/** Jour où la visio s'ouvre ou se ferme, à 0 h : le dernier jour d'avant est la veille. */
export interface SubscriptionVideoChange {
  startsOn: CalendarDay;
  isVideoIncluded: boolean;
}

export interface SubscriptionStatus {
  state: SubscriptionState;
  /** Échéance : dernier jour couvert, compris. `null` tant que l'abonnement n'est pas ouvert. */
  dueOn: CalendarDay | null;
  /** Dernier jour de grâce : les réservations ferment le lendemain à 0 h. `null` comme l'échéance. */
  graceEndsOn: CalendarDay | null;
  /** Il existe au moins un paiement non annulé. */
  hasValidPayment: boolean;
  /**
   * Formule du jour. `null` avant l'ouverture et pendant l'essai, même déjà suivi d'un paiement, ainsi que dans la
   * grâce ou la suspension qui suivent un essai sans paiement. Pour savoir si la visio est comprise, lire
   * `isVideoIncluded`.
   */
  plan: SubscriptionPlan | null;
  /**
   * La visio est comprise ce jour-là. Ne dit pas si un client peut réserver (compte suspendu, par exemple) :
   * c'est `isVideoBookingOpen`.
   */
  isVideoIncluded: boolean;
  /**
   * Prochaine ouverture ou fermeture de la visio déjà connue, d'après les périodes payées. `null` si rien ne change :
   * la fin de la dernière période payée n'est pas un changement, car on ne connaît pas encore la formule suivante.
   */
  nextVideoChange: SubscriptionVideoChange | null;
}

/** Période d'une seule formule ; elle dure jusqu'à la suivante. `null` : l'essai, visio comprise. */
interface PlanPeriod {
  startsOn: CalendarDay;
  plan: SubscriptionPlan | null;
}

/** Ce que les lignes font avancer ensemble : échéance, jour de référence (1 à 31) et suite des formules. */
interface Term {
  dueOn: CalendarDay;
  referenceDay: number;
  /** Jamais vide, par premier jour croissant. */
  planPeriods: readonly PlanPeriod[];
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

const isVideoPlan = (plan: SubscriptionPlan | null): boolean => plan !== "WITHOUT_VIDEO";

/** Période en cours un jour donné : la dernière commencée. */
function getPlanPeriodOn(periods: readonly PlanPeriod[], day: CalendarDay): PlanPeriod {
  return periods.reduce((current, period) => (period.startsOn <= day ? period : current));
}

/** Tout ce qui est sans visio à partir de `day` passe avec visio, périodes payées d'avance comprises. */
function activateVideo(periods: readonly PlanPeriod[], day: CalendarDay): PlanPeriod[] {
  const past = periods.filter((period) => period.startsOn < day);
  const later = periods.filter((period) => period.startsOn >= day);
  const isClosedBefore = past.at(-1)?.plan === "WITHOUT_VIDEO";
  return [
    ...past,
    ...(isClosedBefore ? [{ startsOn: day, plan: "WITH_VIDEO" as const }] : []),
    ...later.map((period) =>
      period.plan === "WITHOUT_VIDEO" ? { ...period, plan: "WITH_VIDEO" as const } : period,
    ),
  ];
}

function applyEntry(term: Term, entry: SubscriptionEntry): Term {
  const recordedOn = getCalendarDay(entry.recordedAt, SUBSCRIPTION_TIME_ZONE);
  const graceEndsOn = getGraceEnd(term.dueOn);
  if (entry.kind === "PAYMENT") {
    // C'est la date de réception qui départage, pas celle où le paiement est noté (besoin 10.3, règle 2).
    if (entry.receivedOn <= graceEndsOn) {
      return {
        ...term,
        dueOn: addMonths(term.dueOn, entry.months, term.referenceDay),
        planPeriods: [...term.planPeriods, { startsOn: addDays(term.dueOn, 1), plan: entry.plan }],
      };
    }
    const referenceDay = getDayOfMonth(recordedOn);
    return {
      dueOn: addMonths(recordedOn, entry.months, referenceDay),
      referenceDay,
      planPeriods: [...term.planPeriods, { startsOn: recordedOn, plan: entry.plan }],
    };
  }
  if (entry.kind === "VIDEO_ACTIVATED") {
    // Échéance dépassée : il ne reste aucun jour à ouvrir (cas refusé à l'enregistrement, voir `canActivateVideo`).
    if (recordedOn > term.dueOn) return term;
    return { ...term, planPeriods: activateVideo(term.planPeriods, recordedOn) };
  }
  // Une prolongation continue la formule en cours : rien à ajouter à la suite des formules.
  const dueOn = addDays(recordedOn <= graceEndsOn ? term.dueOn : recordedOn, entry.days);
  return { ...term, dueOn, referenceDay: getDayOfMonth(dueOn) };
}

function computeTerm(
  profileCreatedAt: Date,
  startsOn: CalendarDay,
  validEntries: readonly SubscriptionEntry[],
): Term {
  const trialStartsOn = Math.max(getCalendarDay(profileCreatedAt, SUBSCRIPTION_TIME_ZONE), startsOn);
  const trialEndsOn = addDays(trialStartsOn, TRIAL_DAYS);
  const trial: Term = {
    dueOn: trialEndsOn,
    referenceDay: getDayOfMonth(trialEndsOn),
    planPeriods: [{ startsOn: trialStartsOn, plan: null }],
  };
  return [...validEntries].sort((a, b) => a.number - b.number).reduce(applyEntry, trial);
}

/** Formule du jour et prochain changement. Sans période (abonnement pas ouvert), tout est ouvert. */
function getPlanStatus(
  periods: readonly PlanPeriod[] | null,
  today: CalendarDay,
): Pick<SubscriptionStatus, "plan" | "isVideoIncluded" | "nextVideoChange"> {
  if (periods === null) return { plan: null, isVideoIncluded: true, nextVideoChange: null };
  const { plan } = getPlanPeriodOn(periods, today);
  const isVideoIncluded = isVideoPlan(plan);
  const next = periods.find(
    (period) => period.startsOn > today && isVideoPlan(period.plan) !== isVideoIncluded,
  );
  return {
    plan,
    isVideoIncluded,
    nextVideoChange: next ? { startsOn: next.startsOn, isVideoIncluded: !isVideoIncluded } : null,
  };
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
  const term =
    facts.startsOn === null || !(today >= facts.startsOn) // `!(>=)` : une date illisible (NaN) compte comme pas ouverte.
      ? null
      : computeTerm(facts.profileCreatedAt, facts.startsOn, validEntries);
  const dueOn = term?.dueOn ?? null;

  let state: SubscriptionState;
  if (facts.isDeletionRequested) state = "DELETING";
  else if (facts.isManuallySuspended) state = "SUSPENDED_MANUALLY";
  else if (dueOn === null) state = "NOT_OPEN";
  else state = getStateFromDates(dueOn, today, hasValidPayment);

  return {
    state,
    dueOn,
    graceEndsOn: dueOn === null ? null : getGraceEnd(dueOn),
    hasValidPayment,
    ...getPlanStatus(term?.planPeriods ?? null, today),
  };
}

/** Ce qu'il faut d'un état calculé pour dire la formule. */
export type SubscriptionPlanFacts = Pick<
  SubscriptionStatus,
  "state" | "dueOn" | "hasValidPayment" | "isVideoIncluded" | "nextVideoChange"
>;

/** Formule à montrer aujourd'hui. `next` : formule suivante déjà payée ; `planEndsOn` : dernier jour, compris, d'avant. */
export type SubscriptionPlanSummary =
  | { kind: "TRIAL" }
  | {
      kind: "PLAN";
      plan: SubscriptionPlan;
      next: { plan: SubscriptionPlan; planEndsOn: CalendarDay } | null;
    };

const toPlan = (isVideoIncluded: boolean): SubscriptionPlan =>
  isVideoIncluded ? "WITH_VIDEO" : "WITHOUT_VIDEO";

/**
 * Formule à montrer (ticket 059-l, CA10). Ne lit pas `plan`, vide pendant un essai déjà suivi d'un paiement alors que
 * la visio y est comprise. `null` avant l'ouverture et sans paiement valable, sauf pendant l'essai (`TRIAL`).
 */
export function getPlanSummary(status: SubscriptionPlanFacts): SubscriptionPlanSummary | null {
  const { state, dueOn, hasValidPayment, isVideoIncluded, nextVideoChange } = status;
  if (dueOn === null) return null;
  if (!hasValidPayment) return state === "TRIAL" ? { kind: "TRIAL" } : null;
  return {
    kind: "PLAN",
    plan: toPlan(isVideoIncluded),
    next: nextVideoChange && {
      plan: toPlan(nextVideoChange.isVideoIncluded),
      planEndsOn: addDays(nextVideoChange.startsOn, -1),
    },
  };
}

/** Ce que l'e-mail « paiement reçu » dit de la formule payée (textes : `buildSubscriptionPaidEmail` de `@rdv/i18n`). */
export type PaidPlanLine =
  | { kind: "VIDEO" }
  | { kind: "VIDEO_LATER"; /** Premier jour où la visio est ouverte. */ videoStartsOn: CalendarDay }
  | { kind: "BASIC_LATER"; /** Dernier jour, compris, où elle l'est. */ videoEndsOn: CalendarDay }
  | { kind: "BASIC_NOW" };

/**
 * Phrase de formule d'un paiement déjà noté (ticket 059-m, CA14), d'après le registre jusqu'à lui : une ligne notée
 * depuis n'y change rien. `null` si ce n'est pas un paiement valable, ou si l'abonnement n'est pas ouvert.
 */
export function getPaidPlanLine(facts: SubscriptionFacts, entryId: string, now: Date): PaidPlanLine | null {
  const payment = facts.entries.find(({ id }) => id === entryId);
  if (payment?.kind !== "PAYMENT" || payment.voidedAt !== null || facts.startsOn === null) return null;
  const entries = facts.entries.filter(
    ({ number, voidedAt }) => voidedAt === null && number <= payment.number,
  );
  const { planPeriods } = computeTerm(facts.profileCreatedAt, facts.startsOn, entries);
  const today = getCalendarDay(now, SUBSCRIPTION_TIME_ZONE);
  if (payment.plan === "WITHOUT_VIDEO") {
    const { isVideoIncluded, nextVideoChange } = getPlanStatus(planPeriods, today);
    return isVideoIncluded && nextVideoChange
      ? { kind: "BASIC_LATER", videoEndsOn: addDays(nextVideoChange.startsOn, -1) }
      : { kind: "BASIC_NOW" };
  }
  // La dernière période sans visio, si elle n'est pas finie : la visio ouvre avec la période qui la suit.
  const lastBasic = planPeriods.findLastIndex(({ plan }) => plan === "WITHOUT_VIDEO");
  const videoStartsOn = lastBasic === -1 ? undefined : planPeriods[lastBasic + 1]?.startsOn;
  return videoStartsOn !== undefined && videoStartsOn > today
    ? { kind: "VIDEO_LATER", videoStartsOn }
    : { kind: "VIDEO" };
}

/** Vrai si un client peut prendre un nouveau rendez-vous. Seul point de décision (ADR 010, partie 3). */
export function isBookingOpen(state: SubscriptionState): boolean {
  return state !== "SUSPENDED_UNPAID" && state !== "SUSPENDED_MANUALLY" && state !== "DELETING";
}

/**
 * Vrai si un client peut prendre un nouveau rendez-vous **en visio** à l'instant où `status` a été calculé. Seul
 * point de décision (ADR 010, partie 2 ter).
 *
 * Compte le jour où le client réserve, pas celui du rendez-vous (besoin 10.3 bis, règle 6). Cette règle attend la
 * confirmation du porteur (2026-12-28) : elle ne tient qu'ici, le reste du calcul n'en dépend pas.
 */
export function isVideoBookingOpen(status: Pick<SubscriptionStatus, "state" | "isVideoIncluded">): boolean {
  return isBookingOpen(status.state) && status.isVideoIncluded;
}
