import type { AppointmentMode } from "../appointments/appointment-status";
import { type CalendarDay, DAY_MS, getCalendarDay } from "../slots/zoned-time";
import {
  SUBSCRIPTION_TIME_ZONE,
  type SubscriptionPlanFacts,
  type SubscriptionState,
  type SubscriptionStatus,
  getPlanSummary,
  isBookingOpen,
  isVideoBookingOpen,
} from "./subscription-status";

/**
 * Ce que les écrans montrent de l'abonnement (ticket 059-j) : quand la page et le bandeau existent, quand le lien ne
 * sert plus. Aucun écran ne compare lui-même des dates ou des états. Fonctions pures.
 */

/** Jours avant l'échéance où l'on prévient : premier e-mail des consignes, début du bandeau de l'agenda. */
export const DUE_SOON_DAYS = 7;

/** Derniers jours de visio où l'agenda prévient, dernier jour compris (ticket 059-r, CA5 bis). */
export const VIDEO_LAST_DAYS = 7;

/**
 * Vrai si aucun client ne peut réserver par le lien : réservations fermées, ou visio fermée sans aucune plage sur
 * place. Seule règle de la page fermée du client (059-i) et de « Votre lien » (059-j).
 */
export function isBookingPageClosed(
  status: Pick<SubscriptionStatus, "state" | "isVideoIncluded">,
  availabilities: readonly { mode: AppointmentMode }[],
): boolean {
  if (!isBookingOpen(status.state)) return true;
  return !isVideoBookingOpen(status) && availabilities.every(({ mode }) => mode === "VIDEO");
}

/** Vrai si le professionnel voit « Votre abonnement » : abonnement ouvert, ou compte suspendu à la main avant. */
export function isSubscriptionShown(state: SubscriptionState): boolean {
  return state !== "NOT_OPEN" && state !== "DELETING";
}

/** Vrai de l'échéance − 7 jours à l'échéance comprise, pendant l'essai ou un abonnement actif. */
export function isDueSoon({ state, dueOn }: Pick<SubscriptionStatus, "state" | "dueOn">, now: Date): boolean {
  if (dueOn === null || (state !== "TRIAL" && state !== "ACTIVE")) return false;
  return getCalendarDay(now, SUBSCRIPTION_TIME_ZONE) >= dueOn - DUE_SOON_DAYS * DAY_MS;
}

/**
 * Vrai si la seule cause est l'absence de plage sur place, sans visio dans la formule (ticket 059-r, CA5) : les clients
 * pourraient réserver, et le professionnel peut y remédier. Faux pour un compte suspendu, dont les textes l'emportent.
 */
export function isMissingInPersonSlots(
  status: Pick<SubscriptionStatus, "state" | "isVideoIncluded">,
  availabilities: readonly { mode: AppointmentMode }[],
): boolean {
  return isBookingOpen(status.state) && isBookingPageClosed(status, availabilities);
}

/**
 * Dernier jour, compris, où un client peut réserver en visio, si une période sans visio déjà payée suit (ticket 059-r,
 * CA4). `null` sinon : une échéance sans paiement derrière ne dit pas la formule suivante.
 */
export function getVideoEndsOn(status: SubscriptionPlanFacts): CalendarDay | null {
  if (!isVideoBookingOpen(status)) return null;
  const summary = getPlanSummary(status);
  return summary?.kind === "PLAN" && summary.next ? summary.next.planEndsOn : null;
}

/** Vrai les derniers jours de visio, si sa fin est connue. */
export function isVideoEndingSoon(status: SubscriptionPlanFacts, now: Date): boolean {
  const endsOn = getVideoEndsOn(status);
  return endsOn !== null && getCalendarDay(now, SUBSCRIPTION_TIME_ZONE) > endsOn - VIDEO_LAST_DAYS * DAY_MS;
}
