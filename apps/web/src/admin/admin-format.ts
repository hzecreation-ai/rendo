import type { CalendarDay } from "@rdv/domain";
import { formatFullDate } from "@rdv/i18n";

/** « 4 février 2027 », « 1er mars 2027 ». Un jour du calendrier n'a pas de fuseau : lu en UTC (ADR 008, point 4). */
export function formatAdminDate(day: CalendarDay): string {
  const date = new Date(day);
  return formatFullDate(
    { year: date.getUTCFullYear(), month: date.getUTCMonth() + 1, dayOfMonth: date.getUTCDate() },
    "fr",
  );
}

/**
 * Prix en DH, **toujours avec deux décimales** (CA12) : un prix saisi en dirhams au lieu de centimes se voit alors cent
 * fois trop petit. Milliers séparés par une fine insécable.
 */
export function formatAdminPrice(centimes: number): string {
  const dirhams = String(Math.floor(centimes / 100)).replace(/\B(?=(\d{3})+$)/g, "\u202F");
  return `${dirhams},${String(centimes % 100).padStart(2, "0")}\u00A0DH`;
}
