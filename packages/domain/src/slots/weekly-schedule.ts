import type { AppointmentMode } from "../appointments/appointment-status";
import type { Locale } from "../locale/locale";
import { WEEKDAYS_FROM_MONDAY } from "./slot-settings";

/**
 * Semaine type du professionnel, telle qu'il la règle sur l'écran P3 « Vos créneaux » (ticket 010 ; décisions du
 * PO du 2026-12-15). Ce module ne connaît ni React ni la base : l'écran et le serveur s'en servent tous les deux,
 * pour que le navigateur et le serveur appliquent exactement les mêmes règles.
 *
 * Heures : celles du professionnel, dans son fuseau, sans aucune mention de fuseau (décisions 25 et 26). Une fin
 * à minuit, à la fin de la journée, s'écrit « 24:00 », à l'écran comme dans `WeeklyAvailability` (décision 37 : les
 * heures se choisissent dans une liste au quart d'heure ; « fin à 00:00 = minuit » n'existe plus).
 */

/** Minutes dans une journée. */
export const MINUTES_PER_DAY = 24 * 60;

/** Pas des heures (décision PO du 2026-12-15, [P]) : 00, 15, 30 ou 45 minutes. */
export const QUARTER_HOUR_MIN = 15;

/** Plage proposée par « Ajouter une plage » sur un jour vide, et quand la journée est déjà pleine. */
export const DEFAULT_NEW_RANGE = { start: "09:00", end: "12:00" } as const;

/** Longueur d'une plage ajoutée après la dernière plage du jour (maquette P3, partie 5). */
export const NEW_RANGE_LENGTH_MIN = 3 * 60;

/**
 * Nombre maximal de plages reçues par le serveur pour une semaine (rien d'énorme ne passe). Une journée ne peut
 * pas compter plus de 96 plages d'un quart d'heure sans chevauchement ; personne n'en règle autant.
 */
export const MAX_WEEKLY_RANGES = 200;

/** Propositions prêtes à cocher (S-011), dans l'ordre de l'écran. */
export const SLOT_PRESET_IDS = ["weekdayDaytime", "weekdayEvening", "saturdayMorning"] as const;

export type SlotPresetId = (typeof SLOT_PRESET_IDS)[number];

/** Heures d'une proposition, les mêmes pour chacun de ses jours. */
interface PresetDefinition {
  weekdays: readonly number[];
  times: ReadonlyArray<{ start: string; end: string }>;
}

const MONDAY_TO_FRIDAY = [1, 2, 3, 4, 5] as const;

/**
 * Heures des propositions, **définies une seule fois** (décision PO du 2026-12-15) : les textes `….detail` les
 * reçoivent en paramètres. 14 h – 18 h et 18 h – 21 h se touchent : les trois se cumulent sans conflit.
 */
const SLOT_PRESETS: Record<SlotPresetId, PresetDefinition> = {
  weekdayDaytime: {
    weekdays: MONDAY_TO_FRIDAY,
    times: [
      { start: "09:00", end: "12:00" },
      { start: "14:00", end: "18:00" },
    ],
  },
  weekdayEvening: { weekdays: MONDAY_TO_FRIDAY, times: [{ start: "18:00", end: "21:00" }] },
  saturdayMorning: { weekdays: [6], times: [{ start: "09:00", end: "13:00" }] },
};

/** Plage en cours de réglage, telle qu'elle est à l'écran (heures telles que tapées, éventuellement vides). */
export interface DraftRange {
  /** Repère stable de la plage à l'écran (jamais enregistré). */
  key: string;
  /** 0 = dimanche … 6 = samedi (`WeeklyAvailability.weekday`). */
  weekday: number;
  /** « HH:MM » tel que donné par le champ d'heure, ou vide. */
  start: string;
  /** « HH:MM » ; « 24:00 » = minuit, fin de la journée. */
  end: string;
  mode: AppointmentMode;
  /** Proposition qui a ajouté cette plage, tant que ses heures n'ont pas été changées. */
  presetId: SlotPresetId | null;
}

/** Plage vérifiée, prête à enregistrer dans `WeeklyAvailability`. */
export interface CheckedRange {
  weekday: number;
  /** « HH:MM ». */
  startLocal: string;
  /** « HH:MM », ou « 24:00 » pour minuit à la fin de la journée. */
  endLocal: string;
  mode: AppointmentMode;
}

/** Erreurs d'une plage, dans l'ordre où elles sont cherchées (décision PO du 2026-12-15). */
export type RangeErrorCode = "timeRequired" | "quarterHour" | "endBeforeStart" | "overlap";

export interface RangeIssue {
  key: string;
  weekday: number;
  code: RangeErrorCode;
  /** Pour `overlap` : la plage chevauchée (celle qui la précède à l'écran). */
  overlappedKey?: string;
}

export type WeeklyScheduleCheck =
  | { ok: true; ranges: CheckedRange[] }
  | {
      ok: false;
      /** Aucune plage du tout (`noRange`). */
      isEmpty: boolean;
      /** Une erreur par plage fautive, dans l'ordre des jours (lundi d'abord), puis dans l'ordre de l'écran. */
      issues: RangeIssue[];
    };

const TIME_INPUT_PATTERN = /^([01]\d|2[0-3]):([0-5]\d)(?::([0-5]\d))?$/;

/**
 * Heure « HH:MM » reçue d'une liste d'heures, en secondes depuis minuit, ou `null` si elle est vide ou mal formée.
 * Les secondes ne sont acceptées que pour être refusées ensuite par le contrôle du quart d'heure.
 */
export function parseTimeInput(value: string): number | null {
  const match = TIME_INPUT_PATTERN.exec(value.trim());
  if (!match) return null;
  return Number(match[1]) * 3600 + Number(match[2]) * 60 + Number(match[3] ?? 0);
}

/**
 * Fin d'une plage en secondes : « 24:00 » veut dire minuit, à la fin de la journée (« 00:00 » est le début du
 * jour).
 */
function parseEndInput(value: string): number | null {
  return value.trim() === END_OF_DAY ? MINUTES_PER_DAY * 60 : parseTimeInput(value);
}

/** Fin de journée (minuit), choix « 24 h » / « 24:00 » de la liste des fins. */
export const END_OF_DAY = "24:00";

/**
 * Choix des listes d'heures de P3 (décision 37) : début de 00:00 à 23:45, fin de 00:15 à 24:00, au quart d'heure
 * (96 choix chacune). Calculés là où on les affiche, à partir de rien d'autre que cette règle.
 */
export function timeChoices(kind: "start" | "end"): string[] {
  const offset = kind === "start" ? 0 : QUARTER_HOUR_MIN;
  return Array.from({ length: MINUTES_PER_DAY / QUARTER_HOUR_MIN }, (_, index) =>
    toTimeInput(offset + index * QUARTER_HOUR_MIN),
  );
}

/** Texte d'un choix de la liste : « 9 h », « 14 h 30 », « 24 h » ; en arabe « 09:00 », « 24:00 ». Sinon `null`. */
export function formatTimeChoice(value: string, kind: "start" | "end", locale: Locale): string | null {
  const seconds = kind === "end" ? parseEndInput(value) : parseTimeInput(value);
  return seconds === null ? null : formatClockTime(Math.floor(seconds / 60), locale);
}

/** Heure au quart d'heure près (00, 15, 30 ou 45 minutes, sans secondes). */
export function isQuarterHour(seconds: number): boolean {
  return seconds % (QUARTER_HOUR_MIN * 60) === 0;
}

/** Début et fin en minutes d'une plage dont les deux heures sont valides et dans le bon ordre, sinon `null`. */
export function rangeMinutes(
  range: Pick<DraftRange, "start" | "end">,
): { startMin: number; endMin: number } | null {
  const start = parseTimeInput(range.start);
  const end = parseEndInput(range.end);
  if (start === null || end === null || end <= start) return null;
  return { startMin: start / 60, endMin: end / 60 };
}

/** Heure « HH:MM » d'un nombre de minutes depuis minuit ; 1440 donne « 24:00 » (minuit, fin de la journée). */
export function toTimeInput(minutes: number): string {
  if (minutes >= MINUTES_PER_DAY) return END_OF_DAY;
  return `${String(Math.floor(minutes / 60)).padStart(2, "0")}:${String(minutes % 60).padStart(2, "0")}`;
}

/** Rang d'affichage d'un jour : lundi 0 … dimanche 6. */
function dayOrder(weekday: number): number {
  return (WEEKDAYS_FROM_MONDAY as readonly number[]).indexOf(weekday);
}

/** Les deux plages se chevauchent-elles ? Deux plages qui se touchent (12 h et 12 h) ne se chevauchent pas. */
function overlaps(a: { startMin: number; endMin: number }, b: { startMin: number; endMin: number }): boolean {
  return a.startMin < b.endMin && b.startMin < a.endMin;
}

/**
 * Contrôles de l'enregistrement (ticket 010, CA4 ; décision PO du 2026-12-15), faits à l'identique par le
 * navigateur et par le serveur. Pour chaque plage, dans cet ordre : heure vide → `timeRequired` ; heure hors
 * quart d'heure → `quarterHour` (impossible depuis les listes : seulement un navigateur contourné) ; fin pas après le
 * début (égalité comprise ; 00:00 – 24:00 est la journée entière) → `endBeforeStart` ; puis chevauchement avec une
 * plage du même jour placée avant elle à l'écran → `overlap`. Aucune plage → `isEmpty`.
 *
 * `isVideoClosed` (ticket 059-r) : les heures d'une plage en visio ne se changent plus à l'écran. Un chevauchement est
 * donc toujours signalé sur la plage sur place, même placée avant.
 */
export function checkWeeklySchedule(
  ranges: readonly DraftRange[],
  { isVideoClosed = false }: { isVideoClosed?: boolean } = {},
): WeeklyScheduleCheck {
  if (ranges.length === 0) return { ok: false, isEmpty: true, issues: [] };

  const issues: RangeIssue[] = [];
  const checked: Array<{ range: DraftRange; startMin: number; endMin: number }> = [];
  const inCheckOrder = isVideoClosed
    ? [
        ...ranges.filter((range) => range.mode === "VIDEO"),
        ...ranges.filter((range) => range.mode !== "VIDEO"),
      ]
    : ranges;
  for (const range of inCheckOrder) {
    const start = parseTimeInput(range.start);
    const end = parseEndInput(range.end);
    let code: RangeErrorCode | null = null;
    if (start === null || end === null) code = "timeRequired";
    else if (!isQuarterHour(start) || !isQuarterHour(end)) code = "quarterHour";
    else if (end <= start) code = "endBeforeStart";
    if (code !== null || start === null || end === null) {
      issues.push({ key: range.key, weekday: range.weekday, code: code ?? "timeRequired" });
      continue;
    }
    const current = { range, startMin: start / 60, endMin: end / 60 };
    const overlapped = checked.find(
      (earlier) => earlier.range.weekday === range.weekday && overlaps(earlier, current),
    );
    // Comparée à toutes les plages valides placées avant elle, chevauchantes comprises (revue + QA du 15/12/2026 :
    // 9–12, 10–13, 12 h 30–14 signale la 2ᵉ et la 3ᵉ dès le premier enregistrement).
    checked.push(current);
    if (overlapped) {
      issues.push({
        key: range.key,
        weekday: range.weekday,
        code: "overlap",
        overlappedKey: overlapped.range.key,
      });
    }
  }

  if (issues.length > 0) {
    const position = new Map(ranges.map((range, index) => [range.key, index]));
    issues.sort(
      (a, b) =>
        dayOrder(a.weekday) - dayOrder(b.weekday) || (position.get(a.key) ?? 0) - (position.get(b.key) ?? 0),
    );
    return { ok: false, isEmpty: false, issues };
  }

  return {
    ok: true,
    ranges: checked
      .map(({ range, startMin, endMin }) => ({
        weekday: range.weekday,
        startLocal: toTimeInput(startMin),
        endLocal: toTimeInput(endMin),
        mode: range.mode,
      }))
      .sort((a, b) => dayOrder(a.weekday) - dayOrder(b.weekday) || a.startLocal.localeCompare(b.startLocal)),
  };
}

/** Plage plus courte qu'un rendez-vous : aucun créneau possible (avertissement non bloquant, [P]). */
export function isRangeShorterThan(range: Pick<DraftRange, "start" | "end">, durationMin: number): boolean {
  const minutes = rangeMinutes(range);
  return minutes !== null && minutes.endMin - minutes.startMin < durationMin;
}

/** Heures d'une proposition, une fois chacune (pour les textes `….detail`). */
export function presetTimes(presetId: SlotPresetId): ReadonlyArray<{ start: string; end: string }> {
  return SLOT_PRESETS[presetId].times;
}

/** Toutes les plages d'une proposition, jour par jour. */
function presetRanges(presetId: SlotPresetId): Array<{ weekday: number; start: string; end: string }> {
  const { weekdays, times } = SLOT_PRESETS[presetId];
  return weekdays.flatMap((weekday) => times.map((time) => ({ weekday, ...time })));
}

/**
 * Range les plages par jour (lundi d'abord) puis par heure de début ; les plages sans heure de début valide
 * restent après les autres de leur jour, dans leur ordre. Utilisé après un geste qui ajoute plusieurs plages
 * (proposition cochée) et au chargement, jamais pendant la frappe.
 */
export function sortDraftRanges(ranges: readonly DraftRange[]): DraftRange[] {
  const startOf = (range: DraftRange) => parseTimeInput(range.start) ?? Number.POSITIVE_INFINITY;
  return ranges
    .map((range, index) => ({ range, index }))
    .sort(
      (a, b) =>
        dayOrder(a.range.weekday) - dayOrder(b.range.weekday) ||
        startOf(a.range) - startOf(b.range) ||
        a.index - b.index,
    )
    .map(({ range }) => range);
}

/**
 * Coche une proposition : ajoute ses plages, en visio (CA3) ou dans le mode donné (sur place sans visio,
 * 059-r), sauf celles qui chevaucheraient une plage déjà là (seules les plages aux heures valides comptent) ;
 * `isPartlySkipped` demande le message `preset.kept`.
 */
export function applyPreset(
  ranges: readonly DraftRange[],
  presetId: SlotPresetId,
  newKey: () => string,
  mode: AppointmentMode = "VIDEO",
): { ranges: DraftRange[]; isPartlySkipped: boolean } {
  const added: DraftRange[] = [];
  let isPartlySkipped = false;
  for (const candidate of presetRanges(presetId)) {
    const candidateMinutes = rangeMinutes(candidate);
    const isTaken = [...ranges, ...added].some((range) => {
      if (range.weekday !== candidate.weekday) return false;
      const minutes = rangeMinutes(range);
      return minutes !== null && candidateMinutes !== null && overlaps(minutes, candidateMinutes);
    });
    if (isTaken) {
      isPartlySkipped = true;
      continue;
    }
    added.push({ key: newKey(), ...candidate, mode, presetId });
  }
  return { ranges: sortDraftRanges([...ranges, ...added]), isPartlySkipped };
}

/**
 * Décoche une proposition : retire les plages qu'elle a ajoutées et dont les heures n'ont pas changé, quel que
 * soit leur mode.
 */
export function removePreset(ranges: readonly DraftRange[], presetId: SlotPresetId): DraftRange[] {
  return ranges.filter((range) => range.presetId !== presetId);
}

/**
 * Au chargement des plages enregistrées : une proposition est cochée si toutes ses plages sont là avec leurs
 * heures d'origine (quel que soit leur mode) ; ses plages sont alors rattachées à elle (la décocher les retire).
 */
export function matchPresets(ranges: readonly DraftRange[]): {
  ranges: DraftRange[];
  checkedPresets: SlotPresetId[];
} {
  let result = ranges.map((range) => ({ ...range, presetId: null as SlotPresetId | null }));
  const checkedPresets: SlotPresetId[] = [];
  for (const presetId of SLOT_PRESET_IDS) {
    const keys: string[] = [];
    const isComplete = presetRanges(presetId).every((wanted) => {
      const found = result.find(
        (range) =>
          range.presetId === null &&
          !keys.includes(range.key) &&
          range.weekday === wanted.weekday &&
          range.start === wanted.start &&
          range.end === wanted.end,
      );
      if (found) keys.push(found.key);
      return found !== undefined;
    });
    if (!isComplete) continue;
    checkedPresets.push(presetId);
    result = result.map((range) => (keys.includes(range.key) ? { ...range, presetId } : range));
  }
  return { ranges: result, checkedPresets };
}

/**
 * Heures de la plage créée par « Ajouter une plage » (maquette P3, partie 5 ; décision PO du 2026-12-15) : jour
 * vide → 9 h – 12 h ; sinon, de la fin de la dernière plage du jour, pour 3 h, sans dépasser minuit ; s'il reste
 * moins d'un quart d'heure avant minuit, 9 h – 12 h (un chevauchement éventuel est signalé à l'enregistrement).
 */
export function nextRangeTimes(
  ranges: readonly DraftRange[],
  weekday: number,
): { start: string; end: string } {
  const ends = ranges
    .filter((range) => range.weekday === weekday)
    .map((range) => parseEndInput(range.end))
    .filter((end): end is number => end !== null)
    .map((end) => Math.floor(end / 60));
  if (ends.length === 0) return { ...DEFAULT_NEW_RANGE };
  const lastEndMin = Math.max(...ends);
  if (MINUTES_PER_DAY - lastEndMin < QUARTER_HOUR_MIN) return { ...DEFAULT_NEW_RANGE };
  return {
    start: toTimeInput(lastEndMin),
    end: toTimeInput(Math.min(lastEndMin + NEW_RANGE_LENGTH_MIN, MINUTES_PER_DAY)),
  };
}

/** Isolement de gauche à droite (U+2066 … U+2069) : une plage arabe se lit début à gauche, partout. */
const LEFT_TO_RIGHT_ISOLATE = "\u2066";
const POP_DIRECTIONAL_ISOLATE = "\u2069";

/** Espace insécable : « 14 h 30 » n'est jamais coupé en fin de ligne. */
const NO_BREAK_SPACE = "\u00a0";

/**
 * Gluon de mots (U+2060) : le tiret demi-cadratin autorise une coupure juste après lui, même devant une espace
 * insécable (règles de coupure d'Unicode) ; le gluon l'interdit (recette PO du 2026-12-15). Invisible et non lu.
 */
const WORD_JOINER = "\u2060";

/**
 * Heure d'une plage écrite pour les textes (règle « Écriture des heures », décision PO du 2026-12-15) :
 * français « 9 h », « 14 h 30 » (minutes écrites seulement si elles ne sont pas 00) ; arabe « 09:00 » ; minuit en
 * fin de journée « 24 h » / « 24:00 », jamais « 0 h ».
 */
export function formatClockTime(minutes: number, locale: Locale): string {
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  if (locale === "ar") return `${String(hours).padStart(2, "0")}:${String(rest).padStart(2, "0")}`;
  const hoursText = `${hours}${NO_BREAK_SPACE}h`;
  return rest === 0 ? hoursText : `${hoursText}${NO_BREAK_SPACE}${String(rest).padStart(2, "0")}`;
}

/**
 * Plage écrite pour les textes : « 9 h – 12 h », « 22 h – 24 h » ; en arabe « 09:00 – 12:00 », isolée de gauche à
 * droite (début à gauche). Heures incomplètes ou à l'envers : écrites telles qu'elles ont été tapées.
 */
export function formatTimeRange(range: Pick<DraftRange, "start" | "end">, locale: Locale): string {
  const start = parseTimeInput(range.start);
  const end = parseEndInput(range.end);
  const startText = start === null ? range.start : formatClockTime(Math.floor(start / 60), locale);
  const endText = end === null ? range.end : formatClockTime(Math.floor(end / 60), locale);
  const text = `${startText}${NO_BREAK_SPACE}–${WORD_JOINER}${NO_BREAK_SPACE}${endText}`.replace(
    /^[\s\u2060]+|[\s\u2060]+$/g,
    "",
  );
  return locale === "ar" ? `${LEFT_TO_RIGHT_ISOLATE}${text}${POP_DIRECTIONAL_ISOLATE}` : text;
}

/** Nom de la clé `common.day.*` d'un jour (0 = dimanche). */
export const WEEKDAY_KEYS = [
  "sunday",
  "monday",
  "tuesday",
  "wednesday",
  "thursday",
  "friday",
  "saturday",
] as const;

export type WeekdayKey = (typeof WEEKDAY_KEYS)[number];

/** Toutes les plages dans le même mode (« Tout en visio », « Tout sur place »). */
export function setAllModes(ranges: readonly DraftRange[], mode: AppointmentMode): DraftRange[] {
  return ranges.map((range) => ({ ...range, mode }));
}

/**
 * Plages en visio nouvelles ou modifiées (ticket 059-r, CA3), refusées quand la formule est sans visio : celles qui n'ont
 * pas, parmi les plages enregistrées, une plage en visio du même jour et aux mêmes heures. Rend leurs repères.
 */
export function findChangedVideoRanges(
  ranges: readonly DraftRange[],
  saved: readonly CheckedRange[],
): string[] {
  const isSaved = (range: DraftRange) =>
    saved.some(
      ({ weekday, startLocal, endLocal, mode }) =>
        mode === "VIDEO" &&
        weekday === range.weekday &&
        parseTimeInput(startLocal) === parseTimeInput(range.start) &&
        parseEndInput(endLocal) === parseEndInput(range.end),
    );
  return ranges.filter((range) => range.mode === "VIDEO" && !isSaved(range)).map(({ key }) => key);
}
