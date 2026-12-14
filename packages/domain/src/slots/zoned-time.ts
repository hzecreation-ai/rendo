import { getUtcOffsetMinutes } from "../time/time-zone";

export const MINUTE_MS = 60_000;
export const DAY_MS = 24 * 60 * MINUTE_MS;
const MINUTES_PER_DAY = 24 * 60;

/**
 * Une date du calendrier (sans heure), représentée par l'instant de minuit UTC de ce jour-là.
 * Exemple : le 19 janvier 2027 = `Date.UTC(2027, 0, 19)`.
 */
export type CalendarDay = number;

/** Jour du calendrier vu dans un fuseau à un instant donné. */
export function getCalendarDay(instant: Date, timeZone: string): CalendarDay {
  const wallClockMs = instant.getTime() + getUtcOffsetMinutes(timeZone, instant) * MINUTE_MS;
  return Math.floor(wallClockMs / DAY_MS) * DAY_MS;
}

/** Jour de la semaine d'un jour du calendrier (0 = dimanche … 6 = samedi). */
export function getWeekday(day: CalendarDay): number {
  return new Date(day).getUTCDay();
}

/**
 * Lit une heure locale « HH:MM » et la rend en minutes depuis minuit.
 * « 24:00 » est accepté et vaut minuit à la fin du jour (1440). Lève une `RangeError` sinon.
 */
export function parseLocalTime(value: string): number {
  const match = /^([01]\d|2[0-3]):([0-5]\d)$/.exec(value);
  if (match) {
    return Number(match[1]) * 60 + Number(match[2]);
  }
  if (value === "24:00") {
    return MINUTES_PER_DAY;
  }
  throw new RangeError(`Heure locale invalide : « ${value} » (attendu « HH:MM »)`);
}

/**
 * Convertit une heure murale (jour + minutes depuis minuit, jusqu'à 1440) d'un fuseau en instant UTC.
 *
 * Cas des changements d'heure, comme `Temporal` (option « compatible ») :
 * - heure qui n'existe pas (passage à l'heure d'été, ex. 2 h 30 à Paris le dernier dimanche de mars) :
 *   on avance du saut (3 h 30 heure d'été) ;
 * - heure qui existe deux fois (retour à l'heure d'hiver) : on prend la première.
 */
export function zonedWallTimeToInstant(day: CalendarDay, minutesOfDay: number, timeZone: string): Date {
  const wallClockMs = day + minutesOfDay * MINUTE_MS;
  // Décalages de part et d'autre (un jour avant, un jour après) : un seul changement d'heure au plus entre les deux.
  const offsetBeforeMin = getUtcOffsetMinutes(timeZone, new Date(wallClockMs - DAY_MS));
  const offsetAfterMin = getUtcOffsetMinutes(timeZone, new Date(wallClockMs + DAY_MS));
  const matchingInstants = [offsetBeforeMin, offsetAfterMin]
    .map((offsetMin) => wallClockMs - offsetMin * MINUTE_MS)
    .filter((candidateMs, index, all) => all.indexOf(candidateMs) === index)
    .filter(
      (candidateMs) =>
        candidateMs + getUtcOffsetMinutes(timeZone, new Date(candidateMs)) * MINUTE_MS === wallClockMs,
    );
  if (matchingInstants.length === 0) {
    // Heure sautée : on garde le décalage d'avant le saut, ce qui avance l'heure murale de la durée du saut.
    return new Date(wallClockMs - offsetBeforeMin * MINUTE_MS);
  }
  return new Date(Math.min(...matchingInstants));
}
