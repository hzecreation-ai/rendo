import type { CalendarDay } from "@rdv/domain";
import { type AppLocale, formatFullDate } from "@rdv/i18n";

/**
 * Date de l'abonnement montrée au professionnel, en toutes lettres : « 4 février 2027 » / « 4 فبراير 2027 ». Un jour du
 * calendrier n'a pas de fuseau : lu en UTC (ADR 008, point 4).
 */
export function formatSubscriptionDate(day: CalendarDay, locale: AppLocale): string {
  const date = new Date(day);
  return formatFullDate(
    { year: date.getUTCFullYear(), month: date.getUTCMonth() + 1, dayOfMonth: date.getUTCDate() },
    locale,
  );
}
