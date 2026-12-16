import type { Locale } from "../locale/locale";
import { DAY_MS, type CalendarDay, getCalendarDay } from "../slots/zoned-time";
import { getAgendaPeriod } from "./agenda-request";

/**
 * Affichage Mois de l'agenda (ticket 016-c ; maquette P5, parties 2.5 et 7 ; ADR 008, point 4) : semaines de la
 * grille, nombre de rendez-vous par jour, titre et en-têtes. Fonctions pures, sans base ni réseau. Un jour du
 * calendrier n'a pas de fuseau : tout ce qui s'écrit à partir d'un jour est mis en forme en UTC, le même résultat
 * sur le serveur et dans le navigateur.
 */

/** Jours dans une semaine de la grille (lundi à dimanche, S-012). */
const DAYS_PER_WEEK = 7;

/**
 * Semaines de la grille du mois qui contient `day` : une ligne par semaine, du lundi au dimanche ; `null` pour les
 * cases hors du mois (vides). 5 ou 6 lignes, 4 pour un février qui commence un lundi d'une année non bissextile.
 */
export function getMonthWeeks(day: CalendarDay): (CalendarDay | null)[][] {
  const { first, end } = getAgendaPeriod("month", day);
  const leadingBlanks = (new Date(first).getUTCDay() + 6) % 7;
  const cells: (CalendarDay | null)[] = Array.from({ length: leadingBlanks }, () => null);
  for (let current = first; current < end; current += DAY_MS) cells.push(current);
  while (cells.length % DAYS_PER_WEEK !== 0) cells.push(null);
  const weeks: (CalendarDay | null)[][] = [];
  for (let index = 0; index < cells.length; index += DAYS_PER_WEEK) {
    weeks.push(cells.slice(index, index + DAYS_PER_WEEK));
  }
  return weeks;
}

/**
 * Nombre de rendez-vous par jour du calendrier, à partir de leurs heures de début (rendez-vous non annulés, passés
 * compris : S-035). Le jour est celui du fuseau du professionnel (`getCalendarDay`), jamais calculé par la base.
 */
export function countAppointmentsByDay(
  starts: readonly Date[],
  timeZone: string,
): ReadonlyMap<CalendarDay, number> {
  const counts = new Map<CalendarDay, number>();
  for (const startsAt of starts) {
    const day = getCalendarDay(startsAt, timeZone);
    counts.set(day, (counts.get(day) ?? 0) + 1);
  }
  return counts;
}

/** Langue passée à `Intl` : arabe du Maroc (mois « دجنبر ») avec chiffres occidentaux. */
const INTL_LOCALES: Record<Locale, string> = { fr: "fr", ar: "ar-MA-u-nu-latn" };

function formatPart(
  day: CalendarDay,
  locale: Locale,
  options: Intl.DateTimeFormatOptions,
  type: Intl.DateTimeFormatPartTypes,
): string {
  const parts = new Intl.DateTimeFormat(INTL_LOCALES[locale], { ...options, timeZone: "UTC" }).formatToParts(
    day,
  );
  return parts.find((item) => item.type === type)?.value ?? "";
}

/**
 * Morceaux du titre du mois (clé `proAgenda.monthTitle`, « {month} {year} ») : « Décembre » et « 2026 » (majuscule
 * en tête en français), « دجنبر » et « 2026 ».
 */
export function formatMonthTitle(day: CalendarDay, locale: Locale): { month: string; year: string } {
  const month = formatPart(day, locale, { month: "long" }, "month");
  return {
    month: locale === "fr" ? month.charAt(0).toLocaleUpperCase("fr") + month.slice(1) : month,
    year: formatPart(day, locale, { year: "numeric" }, "year"),
  };
}

/**
 * Lettre de chaque jour en arabe, du lundi au dimanche (en-têtes de la grille sur téléphone ; à faire relire par un
 * locuteur natif, ticket 016-c).
 */
const ARABIC_WEEKDAY_LETTERS = ["ن", "ث", "ر", "خ", "ج", "س", "ح"] as const;

/** Un lundi quelconque (5 janvier 2026), point de départ des noms de jours. */
const A_MONDAY = Date.UTC(2026, 0, 5);

/**
 * En-têtes des sept colonnes, du lundi au dimanche : nom entier (« lundi », toujours lu ; écrit sur ordinateur) et
 * nom court (« lun. » ; en arabe une lettre, « ن ») écrit sur téléphone.
 */
export function formatMonthWeekdays(locale: Locale): { long: string; short: string }[] {
  return Array.from({ length: DAYS_PER_WEEK }, (_, index) => {
    const day = A_MONDAY + index * DAY_MS;
    return {
      long: formatPart(day, locale, { weekday: "long" }, "weekday"),
      short:
        locale === "ar"
          ? ARABIC_WEEKDAY_LETTERS[index]!
          : formatPart(day, locale, { weekday: "short" }, "weekday"),
    };
  });
}

/** Jour d'une ligne du mois en liste, sans le mois : « mardi 15 », « الثلاثاء 15 » (minuscule en tête). */
export function formatMonthListDay(day: CalendarDay, locale: Locale): string {
  const weekday = formatPart(day, locale, { weekday: "long" }, "weekday");
  return `${weekday} ${new Date(day).getUTCDate()}`;
}
