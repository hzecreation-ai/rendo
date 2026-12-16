import type { Locale } from "../locale/locale";
import { getUtcOffsetMinutes } from "../time/time-zone";
import { type CalendarDay, DAY_MS, MINUTE_MS, getCalendarDay, parseLocalTime } from "../slots/zoned-time";

/**
 * Affichage Semaine de l'agenda (écran P5, ticket 016-b ; maquette p5-agenda, partie 2.4 ; ADR 008, point 4) :
 * jours de la semaine, titre, bornes de la grille et place des blocs qui se chevauchent. Fonctions pures. Les
 * heures sont calculées par le serveur dans le fuseau du professionnel (ADR 006) ; le navigateur ne fait que les
 * placer.
 */

const MINUTES_PER_HOUR = 60;
const MINUTES_PER_DAY = 24 * MINUTES_PER_HOUR;

/** Grille vide (ni plage ni rendez-vous) : de 8 h à 20 h (maquette, partie 2.4). */
const DEFAULT_GRID_START_MIN = 8 * MINUTES_PER_HOUR;
const DEFAULT_GRID_END_MIN = 20 * MINUTES_PER_HOUR;

/** Hauteur d'une heure dans la grille, en em : 4, ou 8 si la semaine a un rendez-vous de moins de 30 min. */
export const WEEK_HOUR_HEIGHT_EM = 4;
export const WEEK_HOUR_HEIGHT_DOUBLED_EM = 8;
const SHORT_APPOINTMENT_MIN = 30;

/** Hauteur minimale d'un bloc, en em (24 px à la taille de texte normale ; CA4). */
export const WEEK_BLOCK_MIN_HEIGHT_EM = 1.5;

/** Nombre de lignes d'un bloc de la grille : 1, 2 ou 3 (maquette, partie 2.4, règle du 2026-12-16). */
export type WeekBlockLineCount = 1 | 2 | 3;

/**
 * Durées (en minutes réelles du rendez-vous) à partir desquelles un bloc a 2 puis 3 lignes, selon la hauteur
 * d'heure (maquette, partie 2.4). Seuils du designer, avec une marge pour l'arabe : il faut environ 39 px pour
 * 2 lignes et 56 px pour 3 (texte de 0,8125 em, marges intérieures, 4 px d'écart entre blocs).
 */
const LINE_THRESHOLDS_MIN = {
  normal: { twoLinesFrom: 45, threeLinesFrom: 60 },
  doubled: { twoLinesFrom: 25, threeLinesFrom: 30 },
} as const;

/**
 * Nombre de lignes d'un bloc (maquette, partie 2.4 ; critères 7 et 7 bis), pour qu'aucune ligne ne soit coupée :
 * heure de 4 em, moins de 45 min → 1, 45 à 59 min → 2, 60 min et plus → 3 ; heure de 8 em, moins de 25 min → 1,
 * 25 à 29 min → 2, 30 min et plus → 3. La durée est celle du rendez-vous, pas la hauteur mesurée : un même
 * rendez-vous a toujours la même forme.
 * - 1 ligne : icône du statut, heure de début, nom ;
 * - 2 lignes : icône du statut et heure de début ; icône du mode et nom ;
 * - 3 lignes : heure (ou début – fin) ; icône du mode et nom ; icône et mot court du statut.
 */
export function getWeekBlockLineCount(durationMin: number, hourHeightEm: number): WeekBlockLineCount {
  const thresholds =
    hourHeightEm >= WEEK_HOUR_HEIGHT_DOUBLED_EM ? LINE_THRESHOLDS_MIN.doubled : LINE_THRESHOLDS_MIN.normal;
  if (durationMin >= thresholds.threeLinesFrom) return 3;
  if (durationMin >= thresholds.twoLinesFrom) return 2;
  return 1;
}

/** À partir de cette durée, le bloc montre le début et la fin (« 10 h 00 – 12 h 00 », CA4). */
export const WEEK_TIME_RANGE_FROM_MIN = 90;

/** Les sept jours de la semaine (lundi à dimanche, S-035) qui contient `day`. */
export function getWeekDays(day: CalendarDay): CalendarDay[] {
  const daysSinceMonday = (new Date(day).getUTCDay() + 6) % 7;
  const monday = day - daysSinceMonday * DAY_MS;
  return Array.from({ length: 7 }, (_, index) => monday + index * DAY_MS);
}

/** Minutes depuis minuit, dans le fuseau donné, de l'heure murale d'un instant (9 h 30 → 570). */
export function getMinuteOfDay(instant: Date, timeZone: string): number {
  const day = getCalendarDay(instant, timeZone);
  const wallClockMs = instant.getTime() + getUtcOffsetMinutes(timeZone, instant) * MINUTE_MS;
  return Math.floor((wallClockMs - day) / MINUTE_MS);
}

/**
 * Place d'un rendez-vous dans la colonne de son jour : minutes de début et de fin depuis minuit (heure du
 * professionnel). Une fin le lendemain (jamais en V1 : une plage ne passe pas minuit) est ramenée à minuit.
 */
export function getDayMinutes(
  appointment: { startsAt: Date; endsAt: Date },
  timeZone: string,
): { startMinute: number; endMinute: number } {
  const startMinute = getMinuteOfDay(appointment.startsAt, timeZone);
  const durationMin = Math.round((appointment.endsAt.getTime() - appointment.startsAt.getTime()) / MINUTE_MS);
  return { startMinute, endMinute: Math.min(startMinute + Math.max(durationMin, 0), MINUTES_PER_DAY) };
}

export interface WeekGridBounds {
  /** Première heure de la grille, en minutes depuis minuit (toujours une heure entière). */
  startMinute: number;
  /** Fin de la grille, en minutes depuis minuit (heure entière). */
  endMinute: number;
  /** Hauteur d'une heure, en em. */
  hourHeightEm: number;
}

/**
 * Bornes de la grille de la semaine (CA3 ; ADR 008, point 4) : de l'heure entière qui précède le plus tôt des
 * débuts à l'heure entière qui suit la plus tardive des fins, en comptant les plages de **toute** la semaine type
 * et les rendez-vous de la semaine affichée (annulés compris) ; 8 h à 20 h s'il n'y a ni plage ni rendez-vous.
 * Une heure fait 4 em, 8 em si un rendez-vous de la semaine dure moins de 30 min.
 */
export function computeWeekGridBounds(input: {
  availabilities: readonly { startLocal: string; endLocal: string }[];
  appointments: readonly { startMinute: number; endMinute: number }[];
}): WeekGridBounds {
  const spans = [
    ...input.availabilities.map((range) => ({
      startMinute: parseLocalTime(range.startLocal),
      endMinute: parseLocalTime(range.endLocal),
    })),
    ...input.appointments,
  ];
  const hasShort = input.appointments.some(
    (appointment) => appointment.endMinute - appointment.startMinute < SHORT_APPOINTMENT_MIN,
  );
  const hourHeightEm = hasShort ? WEEK_HOUR_HEIGHT_DOUBLED_EM : WEEK_HOUR_HEIGHT_EM;
  if (spans.length === 0) {
    return { startMinute: DEFAULT_GRID_START_MIN, endMinute: DEFAULT_GRID_END_MIN, hourHeightEm };
  }
  const earliest = Math.min(...spans.map((span) => span.startMinute));
  const latest = Math.max(...spans.map((span) => span.endMinute));
  const startMinute = Math.floor(earliest / MINUTES_PER_HOUR) * MINUTES_PER_HOUR;
  // Au moins une heure, même pour un rendez-vous de durée nulle à une heure pile.
  const endMinute = Math.min(
    Math.max(Math.ceil(latest / MINUTES_PER_HOUR) * MINUTES_PER_HOUR, startMinute + MINUTES_PER_HOUR),
    MINUTES_PER_DAY,
  );
  return { startMinute, endMinute, hourHeightEm };
}

/** Durée qu'occupe à l'écran la hauteur minimale d'un bloc (24 px) : 22,5 min (heure de 4 em), 11,25 min (8 em). */
export function getMinBlockExtentMin(hourHeightEm: number): number {
  return (WEEK_BLOCK_MIN_HEIGHT_EM / hourHeightEm) * MINUTES_PER_HOUR;
}

export interface WeekBlockInput {
  id: string;
  startMinute: number;
  endMinute: number;
  isCancelled: boolean;
}

export interface WeekBlockPlacement {
  id: string;
  /** Colonne du bloc dans son groupe (0 = la première, côté début de ligne). */
  column: number;
  /** Nombre de colonnes du groupe : le bloc prend 1 / `columnCount` de la largeur. */
  columnCount: number;
}

/**
 * Blocs d'un même jour qui se chevauchent (CA5 ; ADR 008, point 4) : regroupés de proche en proche ; dans chaque
 * groupe, une colonne par bloc, attribuée par début croissant, l'actif avant l'annulé (une colonne libérée est
 * reprise) ; chaque bloc reçoit sa colonne et le nombre de colonnes de son groupe. Le chevauchement se calcule sur
 * l'étendue **affichée** : un bloc court occupe au moins `minExtentMin` (hauteur minimale de 24 px). Ainsi deux
 * blocs ne se cachent jamais. Rend les placements dans l'ordre d'attribution.
 */
export function layoutWeekBlocks(
  blocks: readonly WeekBlockInput[],
  minExtentMin: number,
): WeekBlockPlacement[] {
  const ordered = [...blocks]
    .map((block) => ({
      ...block,
      shownEnd: Math.max(block.endMinute, block.startMinute + minExtentMin),
    }))
    .sort(
      (a, b) =>
        a.startMinute - b.startMinute ||
        Number(a.isCancelled) - Number(b.isCancelled) ||
        a.endMinute - b.endMinute ||
        (a.id < b.id ? -1 : a.id > b.id ? 1 : 0),
    );

  const placements: WeekBlockPlacement[] = [];
  let group: { placement: WeekBlockPlacement; shownEnd: number }[] = [];
  let groupEnd = Number.NEGATIVE_INFINITY;
  // Fin affichée du dernier bloc de chaque colonne du groupe en cours.
  let columnEnds: number[] = [];

  const closeGroup = () => {
    for (const member of group) member.placement.columnCount = columnEnds.length;
    group = [];
    columnEnds = [];
  };

  for (const block of ordered) {
    if (block.startMinute >= groupEnd) {
      closeGroup();
      groupEnd = Number.NEGATIVE_INFINITY;
    }
    let column = columnEnds.findIndex((end) => end <= block.startMinute);
    if (column === -1) {
      column = columnEnds.length;
      columnEnds.push(block.shownEnd);
    } else {
      columnEnds[column] = block.shownEnd;
    }
    const placement: WeekBlockPlacement = { id: block.id, column, columnCount: 1 };
    placements.push(placement);
    group.push({ placement, shownEnd: block.shownEnd });
    groupEnd = Math.max(groupEnd, block.shownEnd);
  }
  closeGroup();
  return placements;
}

/** Langue passée à `Intl` : arabe du Maroc (mois « دجنبر ») avec chiffres occidentaux. */
const INTL_LOCALES: Record<Locale, string> = { fr: "fr", ar: "ar-MA-u-nu-latn" };

/** Espace insécable : « 9 h » ne se coupe pas. */
const NO_BREAK_SPACE = "\u00a0";

function dateParts(day: CalendarDay, locale: Locale) {
  const parts = new Intl.DateTimeFormat(INTL_LOCALES[locale], {
    weekday: "short",
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  }).formatToParts(day);
  const part = (type: Intl.DateTimeFormatPartTypes) => parts.find((item) => item.type === type)?.value ?? "";
  return { weekday: part("weekday"), day: part("day"), month: part("month"), year: part("year") };
}

/**
 * Début et fin du titre de la semaine (clé `proAgenda.weekRange`, « {start} – {end} ») : « 14 » et « 20 décembre
 * 2026 » ; d'un mois à l'autre, « 30 novembre » et « 6 décembre 2026 » ; d'une année à l'autre, « 28 décembre
 * 2026 » et « 3 janvier 2027 ». Un jour du calendrier n'a pas de fuseau : mis en forme en UTC (ADR 008, point 4),
 * le même résultat sur le serveur et dans le navigateur.
 */
export function formatWeekRange(day: CalendarDay, locale: Locale): { start: string; end: string } {
  const [monday] = getWeekDays(day);
  const first = dateParts(monday!, locale);
  const last = dateParts(monday! + 6 * DAY_MS, locale);
  const end = `${last.day} ${last.month} ${last.year}`;
  if (first.year !== last.year) return { start: `${first.day} ${first.month} ${first.year}`, end };
  if (first.month !== last.month) return { start: `${first.day} ${first.month}`, end };
  return { start: first.day, end };
}

/** En-tête court d'une colonne de la grille : jour abrégé et numéro (« lun. » et « 14 »). */
export function formatWeekdayHeader(
  day: CalendarDay,
  locale: Locale,
): { weekday: string; dayNumber: string } {
  const parts = dateParts(day, locale);
  return { weekday: parts.weekday, dayNumber: parts.day };
}

/** Heure de la colonne des heures (décorative) : « 9 h » (fr), « 09:00 » (ar). */
export function formatGridHour(minuteOfDay: number, locale: Locale): string {
  const hour = Math.floor(minuteOfDay / MINUTES_PER_HOUR);
  return locale === "ar" ? `${String(hour).padStart(2, "0")}:00` : `${hour}${NO_BREAK_SPACE}h`;
}
