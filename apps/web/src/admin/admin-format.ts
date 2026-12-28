import { type CalendarDay, SUBSCRIPTION_TIME_ZONE, formatTimeOfDay, getCalendarDay } from "@rdv/domain";
import { formatFullDate } from "@rdv/i18n";

/** « 4 février 2027 », « 1er mars 2027 ». Un jour du calendrier n'a pas de fuseau : lu en UTC (ADR 008, point 4). */
export function formatAdminDate(day: CalendarDay): string {
  const date = new Date(day);
  return formatFullDate(
    { year: date.getUTCFullYear(), month: date.getUTCMonth() + 1, dayOfMonth: date.getUTCDate() },
    "fr",
  );
}

/** Jour d'un instant, au Maroc : « 4 février 2027 ». */
export function formatAdminDay(instant: Date): string {
  return formatAdminDate(getCalendarDay(instant, SUBSCRIPTION_TIME_ZONE));
}

/** Jour et heure d'un instant, au Maroc : « 16 février 2027, 10 h 12 ». */
export function formatAdminMoment(instant: Date): string {
  return `${formatAdminDay(instant)}, ${formatTimeOfDay(instant, SUBSCRIPTION_TIME_ZONE, "fr")}`;
}

/** Nombre entier, milliers séparés par une fine insécable : « 2 760 ». */
export function formatAdminCount(count: number): string {
  return String(count).replace(/\B(?=(\d{3})+$)/g, "\u202F");
}

/**
 * Prix en DH, **toujours avec deux décimales** (CA12) : un prix saisi en dirhams au lieu de centimes se voit alors cent
 * fois trop petit. Milliers séparés par une fine insécable.
 */
export function formatAdminPrice(centimes: number): string {
  return `${formatAdminCount(Math.floor(centimes / 100))},${String(centimes % 100).padStart(2, "0")}\u00A0DH`;
}

/** Prix prêt pour un champ de saisie : « 1234,50 », toujours deux décimales comme `formatAdminPrice`. */
export function formatAmountInput(centimes: number): string {
  return `${Math.floor(centimes / 100)},${String(centimes % 100).padStart(2, "0")}`;
}
