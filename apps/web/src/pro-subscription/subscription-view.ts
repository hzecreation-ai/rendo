import {
  type AppointmentMode,
  type CalendarDay,
  type SubscriptionStatus,
  getPlanSummary,
  getVideoEndsOn,
  isDueSoon,
  isMissingInPersonSlots,
  isVideoEndingSoon,
} from "@rdv/domain";

/**
 * Textes de « Votre abonnement » et du bandeau de l'agenda, choisis d'après l'état calculé par `@rdv/domain`
 * (ticket 059-j ; avis du PO du 2026-12-28, partie 2, et « deux formules », partie 3). Ni prix, ni consignes, ni
 * motif de suspension : cette vue ne les reçoit pas.
 */

/** Mot de l'état : étiquette de la page et valeur de la ligne des Réglages. Le même pour les deux suspensions. */
export type SubscriptionStatusKey = "trial" | "active" | "grace" | "suspended";

export type SubscriptionTextKey =
  | "trial.until"
  | "trial.next"
  | "active.until"
  | "active.next"
  | "grace.trialEnded"
  | "grace.ended"
  | "grace.next"
  | "suspended.text"
  | "suspended.kept"
  | "suspended.reopen"
  | "suspended.manual"
  | "plan.trial"
  | "plan.video"
  | "plan.basic"
  | "plan.videoThenBasic"
  | "plan.basicThenVideo"
  | "plan.addVideo"
  | "howToPay.text"
  | "howToPay.plans"
  | "howToPay.before"
  | "howToPay.sent"
  | "howToPay.contact";

/** Une phrase : sa clé, et ce qu'elle cite (une date, ou une adresse e-mail écrite en texte). */
export interface SubscriptionLine {
  key: SubscriptionTextKey;
  day?: { name: "date" | "graceEnd" | "videoEnd" | "basicEnd"; value: CalendarDay };
  address?: "contact" | "email";
}

export interface SubscriptionView {
  status: SubscriptionStatusKey;
  /** Phrases de la première carte ; la première est mise en avant. */
  situation: SubscriptionLine[];
  /** Phrases de « Comment payer » ; `null` : la carte n'existe pas (payer ne rouvrirait rien). */
  howToPay: SubscriptionLine[] | null;
}

/** Mot de l'état, ou `null` si l'abonnement ne se montre pas. */
export function getSubscriptionStatusKey({
  state,
}: Pick<SubscriptionStatus, "state">): SubscriptionStatusKey | null {
  switch (state) {
    case "TRIAL":
      return "trial";
    case "ACTIVE":
      return "active";
    case "GRACE":
      return "grace";
    case "SUSPENDED_UNPAID":
    case "SUSPENDED_MANUALLY":
      return "suspended";
    default:
      return null;
  }
}

/** Formule, juste après la date : le prochain changement seulement, et rien sans paiement après l'essai. */
function planLines(status: SubscriptionStatus): SubscriptionLine[] {
  const summary = getPlanSummary(status);
  if (summary === null) return [];
  if (summary.kind === "TRIAL") return [{ key: "plan.trial" }];
  const { plan, next } = summary;
  if (plan === "WITH_VIDEO") {
    return next
      ? [{ key: "plan.videoThenBasic", day: { name: "videoEnd", value: next.planEndsOn } }]
      : [{ key: "plan.video" }];
  }
  if (next) return [{ key: "plan.basicThenVideo", day: { name: "basicEnd", value: next.planEndsOn } }];
  // Pendant la grâce, il n'y a plus de période où ajouter la visio.
  return status.state === "ACTIVE"
    ? [{ key: "plan.basic" }, { key: "plan.addVideo", address: "contact" }]
    : [{ key: "plan.basic" }];
}

const KEPT_LINES: SubscriptionLine[] = [{ key: "suspended.text" }, { key: "suspended.kept" }];

/**
 * Page « Votre abonnement », ou `null` si elle n'existe pas (CA6). `hasSentInstructions` : un e-mail avec les
 * consignes est parti pour cette échéance (CA3).
 */
export function getSubscriptionView(
  status: SubscriptionStatus,
  hasSentInstructions: boolean,
  now: Date,
): SubscriptionView | null {
  const statusKey = getSubscriptionStatusKey(status);
  if (statusKey === null) return null;
  // Aucune date, même une fois l'abonnement ouvert : elle ferait croire que payer rouvre.
  if (status.state === "SUSPENDED_MANUALLY") {
    return {
      status: statusKey,
      situation: [...KEPT_LINES, { key: "suspended.manual", address: "contact" }],
      howToPay: null,
    };
  }
  const { dueOn, graceEndsOn } = status;
  if (dueOn === null || graceEndsOn === null) return null;

  const isRunning = status.state === "TRIAL" || status.state === "ACTIVE";
  const howToPay: SubscriptionLine[] = [{ key: "howToPay.text" }, { key: "howToPay.plans" }];
  if (isRunning && !isDueSoon(status, now)) howToPay.push({ key: "howToPay.before", address: "email" });
  else if (hasSentInstructions) howToPay.push({ key: "howToPay.sent", address: "email" });
  howToPay.push({ key: "howToPay.contact", address: "contact" });

  const date = { name: "date", value: dueOn } as const;
  const plan = planLines(status);
  const situations: Record<SubscriptionStatusKey, SubscriptionLine[]> = {
    trial: [{ key: "trial.until", day: date }, ...plan, { key: "trial.next" }],
    active: [{ key: "active.until", day: date }, ...plan, { key: "active.next" }],
    grace: [
      { key: status.hasValidPayment ? "grace.ended" : "grace.trialEnded", day: date },
      ...plan,
      { key: "grace.next", day: { name: "graceEnd", value: graceEndsOn } },
    ],
    suspended: [...KEPT_LINES, { key: "suspended.reopen" }],
  };
  return { status: statusKey, situation: situations[statusKey], howToPay };
}

/**
 * Bandeau de l'agenda. Information jusqu'à l'échéance comprise, avertissement ensuite (maquette P12). `videoEnds` et
 * `noInPerson` (ticket 059-r) mènent à « Vos créneaux », les autres à « Votre abonnement ».
 */
export interface SubscriptionBannerView {
  variant: "info" | "warning";
  key: SubscriptionStatusKey | "videoEnds" | "noInPerson";
  day?: { name: "date" | "graceEnd" | "videoEnd"; value: CalendarDay };
}

/** Bandeau de l'abonnement : de l'échéance − 7 jours à l'échéance, en grâce et pendant toute suspension (CA4). */
export function getSubscriptionBanner(status: SubscriptionStatus, now: Date): SubscriptionBannerView | null {
  const key = getSubscriptionStatusKey(status);
  if (key === null) return null;
  if (key === "suspended") return { variant: "warning", key };
  if (key === "grace") {
    return status.graceEndsOn === null
      ? null
      : { variant: "warning", key, day: { name: "graceEnd", value: status.graceEndsOn } };
  }
  return status.dueOn !== null && isDueSoon(status, now)
    ? { variant: "info", key, day: { name: "date", value: status.dueOn } }
    : null;
}

/**
 * Le seul bandeau de l'agenda (ticket 059-r, CA5 et CA5 bis) : suspension, grâce ou échéance d'abord ; sinon, aucune
 * plage sur place alors que la visio est fermée, ou fin prochaine de la visio s'il existe une plage en visio.
 */
export function getAgendaBanner(
  status: SubscriptionStatus,
  availabilities: readonly { mode: AppointmentMode }[],
  now: Date,
): SubscriptionBannerView | null {
  const subscriptionBanner = getSubscriptionBanner(status, now);
  if (subscriptionBanner) return subscriptionBanner;
  if (isMissingInPersonSlots(status, availabilities)) return { variant: "warning", key: "noInPerson" };
  const videoEndsOn = getVideoEndsOn(status);
  return videoEndsOn !== null &&
    isVideoEndingSoon(status, now) &&
    availabilities.some(({ mode }) => mode === "VIDEO")
    ? { variant: "info", key: "videoEnds", day: { name: "videoEnd", value: videoEndsOn } }
    : null;
}
