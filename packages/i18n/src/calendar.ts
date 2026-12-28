import type { AppLocale } from "./locales";

/**
 * Noms des jours et des mois (ticket 014, « Jours et mois » : formats, pas de clés). Écrits ici plutôt que tirés
 * de `Intl` : le résultat ne dépend ni du serveur ni de la version de sa base de langues, et l'arabe garde les noms
 * de mois en usage au Maroc (`principes.md` 3.2 : « دجنبر », jamais « كانون ») et des jours sans article dans
 * les cases (à confirmer par le relecteur natif).
 */

/** Une date du calendrier ; `weekday` : 0 = dimanche … 6 = samedi ; `month` : 1 = janvier … 12. */
export interface CalendarDateParts {
  year: number;
  month: number;
  dayOfMonth: number;
  weekday: number;
}

/** Jours abrégés des cases de la bande, du dimanche au samedi. */
const WEEKDAYS_SHORT: Record<AppLocale, readonly string[]> = {
  fr: ["dim.", "lun.", "mar.", "mer.", "jeu.", "ven.", "sam."],
  ar: ["أحد", "اثنين", "ثلاثاء", "أربعاء", "خميس", "جمعة", "سبت"],
};

/** Jours en entier (nom lu de chaque case, titre du jour), du dimanche au samedi. */
const WEEKDAYS_LONG: Record<AppLocale, readonly string[]> = {
  fr: ["dimanche", "lundi", "mardi", "mercredi", "jeudi", "vendredi", "samedi"],
  ar: ["الأحد", "الاثنين", "الثلاثاء", "الأربعاء", "الخميس", "الجمعة", "السبت"],
};

/** Mois, de janvier à décembre ; en arabe, les noms en usage au Maroc. */
const MONTHS: Record<AppLocale, readonly string[]> = {
  fr: [
    "janvier",
    "février",
    "mars",
    "avril",
    "mai",
    "juin",
    "juillet",
    "août",
    "septembre",
    "octobre",
    "novembre",
    "décembre",
  ],
  ar: [
    "يناير",
    "فبراير",
    "مارس",
    "أبريل",
    "ماي",
    "يونيو",
    "يوليوز",
    "غشت",
    "شتنبر",
    "أكتوبر",
    "نونبر",
    "دجنبر",
  ],
};

function pick(list: readonly string[], index: number): string {
  const value = list[index];
  if (value === undefined) throw new RangeError(`Valeur hors limites : ${index}`);
  return value;
}

function capitalize(text: string): string {
  return text.charAt(0).toLocaleUpperCase("fr") + text.slice(1);
}

/** Jour abrégé : « mer. » / « أربعاء ». */
export function formatWeekdayShort(date: CalendarDateParts, locale: AppLocale): string {
  return pick(WEEKDAYS_SHORT[locale], date.weekday);
}

/** Numéro du jour dans le mois, en chiffres occidentaux dans les deux langues ; « 1er » en français. */
function dayNumber(date: CalendarDateParts, locale: AppLocale): string {
  return locale === "fr" && date.dayOfMonth === 1 ? "1er" : String(date.dayOfMonth);
}

/** Les trois mots d'une date, en minuscules : jour de la semaine, numéro du jour, mois (ticket 024). */
export interface CalendarDateWords {
  weekday: string;
  day: string;
  month: string;
}

/** « mardi », « 22 », « décembre » / « الثلاثاء », « 22 », « دجنبر » ; « 1er » en français. */
export function calendarDateWords(date: CalendarDateParts, locale: AppLocale): CalendarDateWords {
  return {
    weekday: pick(WEEKDAYS_LONG[locale], date.weekday),
    day: dayNumber(date, locale),
    month: pick(MONTHS[locale], date.month - 1),
  };
}

/** Nom complet d'un jour, en minuscules : « mercredi 16 décembre » / « الأربعاء 16 دجنبر ». */
export function formatDayName(date: CalendarDateParts, locale: AppLocale): string {
  const { weekday, day, month } = calendarDateWords(date, locale);
  return `${weekday} ${day} ${month}`;
}

/** Titre d'un jour : « Mercredi 16 décembre » / « الأربعاء 16 دجنبر ». */
export function formatDayTitle(date: CalendarDateParts, locale: AppLocale): string {
  return locale === "fr" ? capitalize(formatDayName(date, locale)) : formatDayName(date, locale);
}

/** Mois et année : « Décembre 2026 » / « دجنبر 2026 ». */
export function formatMonthYear(date: CalendarDateParts, locale: AppLocale): string {
  const month = pick(MONTHS[locale], date.month - 1);
  return `${locale === "fr" ? capitalize(month) : month} ${date.year}`;
}

/** Date entière sans jour de la semaine : « 4 février 2027 » / « 4 فبراير 2027 » (ticket 059-d). */
export function formatFullDate(date: Omit<CalendarDateParts, "weekday">, locale: AppLocale): string {
  const { day, month } = calendarDateWords({ ...date, weekday: 0 }, locale);
  return `${day} ${month} ${date.year}`;
}
