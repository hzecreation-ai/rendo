import type { AppointmentMode } from "../appointments/appointment-status";
import { DAY_MS, getCalendarDay } from "../slots/zoned-time";
import {
  SUBSCRIPTION_TIME_ZONE,
  type SubscriptionState,
  type SubscriptionStatus,
  isBookingOpen,
  isVideoBookingOpen,
} from "./subscription-status";

/**
 * Ce que les écrans montrent de l'abonnement (ticket 059-j) : quand la page et le bandeau existent, quand le lien ne
 * sert plus. Aucun écran ne compare lui-même des dates ou des états. Fonctions pures.
 */

/** Jours avant l'échéance où l'on prévient : premier e-mail des consignes, début du bandeau de l'agenda. */
export const DUE_SOON_DAYS = 7;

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
