import {
  APPOINTMENT_DURATION_CHOICES_MIN,
  type AppointmentMode,
  type CheckedRange,
  DEFAULT_APPOINTMENT_DURATION_MIN,
  type DraftRange,
  MAX_WEEKLY_RANGES,
  type RangeIssue,
  SLOT_PRESET_IDS,
  type SlotPresetId,
  applyPreset,
  checkWeeklySchedule,
  findChangedVideoRanges,
  matchPresets,
  presetTimes,
  removePreset,
  sortDraftRanges,
} from "@rdv/domain";

/**
 * Enregistrement de l'écran P3 « Vos créneaux » (ticket 010). Ce module décide de la réponse ; les services (base,
 * journal) lui sont fournis, pour être testé sans base (`slots-flow.test.ts`). L'action serveur de la page le
 * branche sur les vrais services. Il ne dépend que de `@rdv/domain` : le formulaire du navigateur y prend aussi les
 * noms de ses champs.
 *
 * Le serveur refait toujours toutes les vérifications du navigateur (`checkWeeklySchedule`).
 */

/** Semaine telle qu'elle est à l'écran. */
export interface SlotsDraft {
  durationMin: number;
  ranges: DraftRange[];
  checkedPresets: SlotPresetId[];
}

/** D'où l'écran est ouvert : la mise en route (P2 → P3 → P4) ou les Réglages (ticket 020). */
export type SlotsContext = "setup" | "settings";

/** Visio dans la formule du professionnel (ticket 059-r), d'après ce qui est enregistré et non ce qui est à l'écran. */
export interface SlotsVideo {
  /** Formule sans visio : une plage en visio est montrée fermée, une plage nouvelle est sur place. */
  isClosed: boolean;
  /** Des plages en visio sont enregistrées, et fermées. */
  hasClosedRanges: boolean;
  /** Aucune plage sur place : plus aucun client ne peut réserver. */
  isMissingInPerson: boolean;
}

/** Essai, abonnement pas ouvert, formule avec visio : P3 ordinaire (CA7). */
export const OPEN_VIDEO: SlotsVideo = { isClosed: false, hasClosedRanges: false, isMissingInPerson: false };

/** Mode d'une plage ajoutée, à la main ou par une proposition. */
export function newRangeMode({ isClosed }: Pick<SlotsVideo, "isClosed">): AppointmentMode {
  return isClosed ? "IN_PERSON" : "VIDEO";
}

export interface SlotsFormState {
  draft: SlotsDraft;
  /** Erreurs des plages, dans l'ordre des jours. */
  issues: RangeIssue[];
  /** « Enregistrer » sans aucune plage (`noRange`). */
  isEmpty: boolean;
  /** Échec de l'enregistrement (encadré) : tout ce qui a été réglé est gardé. */
  isSaveFailed: boolean;
  /** Plages en visio refusées, la formule étant devenue sans visio (`videoClosed`, ticket 059-r, CA3). */
  refusedKeys: string[];
  video: SlotsVideo;
}

/** Noms des champs du formulaire, partagés par le navigateur et le serveur. */
export const SLOTS_FIELDS = {
  durationMin: "durationMin",
  preset: "preset",
  /** Un champ caché par plage, dans l'ordre de l'écran ; sa valeur est le repère de la plage. */
  range: "range",
  weekday: (key: string) => `weekday.${key}`,
  start: (key: string) => `start.${key}`,
  end: (key: string) => `end.${key}`,
  mode: (key: string) => `mode.${key}`,
  origin: (key: string) => `origin.${key}`,
  /** Posé seulement quand le navigateur a pris la main (sans lui, le serveur applique les cases cochées). */
  enhanced: "enhanced",
  context: "context",
} as const;

const RANGE_KEY_PATTERN = /^[A-Za-z0-9_-]{1,40}$/;
const MODES: readonly AppointmentMode[] = ["VIDEO", "IN_PERSON"];
/** Taille maximale d'une heure reçue (« HH:MM », « HH:MM:SS » d'un navigateur contourné) : rien d'énorme ne passe. */
const TIME_FIELD_MAX_LENGTH = 16;

function isPresetId(value: unknown): value is SlotPresetId {
  return typeof value === "string" && (SLOT_PRESET_IDS as readonly string[]).includes(value);
}

function isDurationChoice(value: number): boolean {
  return (APPOINTMENT_DURATION_CHOICES_MIN as readonly number[]).includes(value);
}

function text(formData: FormData, name: string, maxLength = TIME_FIELD_MAX_LENGTH): string {
  const value = formData.get(name);
  return typeof value === "string" ? value.slice(0, maxLength) : "";
}

/**
 * Une plage garde le rattachement à sa proposition seulement si ses heures sont encore celles de la proposition
 * (la case se décoche dès qu'on change une heure ; décision PO du 2026-12-15).
 */
function keepsPresetTimes(range: DraftRange, presetId: SlotPresetId): boolean {
  return presetTimes(presetId).some((time) => time.start === range.start && time.end === range.end);
}

/**
 * Lit la semaine envoyée par le formulaire. Ce qui ne peut venir que d'un navigateur contourné (jour, mode ou
 * repère inconnus, plage en double, durée hors des choix) est écarté ou remplacé par la valeur par défaut.
 * `newKey`, `newMode` : repère et mode d'une plage ajoutée ici (case cochée sans JavaScript).
 */
export function readSlotsForm(
  formData: FormData,
  newKey: () => string,
  newMode: AppointmentMode = "VIDEO",
): { draft: SlotsDraft; context: SlotsContext } {
  const duration = Number(text(formData, SLOTS_FIELDS.durationMin));
  const durationMin = isDurationChoice(duration) ? duration : DEFAULT_APPOINTMENT_DURATION_MIN;

  const seen = new Set<string>();
  const ranges: DraftRange[] = [];
  for (const raw of formData.getAll(SLOTS_FIELDS.range)) {
    // Une plage de plus que la limite suffit pour refuser l'envoi (`runSlotsStep`) : rien n'est ignoré sans le dire.
    if (ranges.length > MAX_WEEKLY_RANGES) break;
    if (typeof raw !== "string" || !RANGE_KEY_PATTERN.test(raw) || seen.has(raw)) continue;
    seen.add(raw);
    const weekday = Number(text(formData, SLOTS_FIELDS.weekday(raw)));
    const mode = text(formData, SLOTS_FIELDS.mode(raw)) as AppointmentMode;
    if (!Number.isInteger(weekday) || weekday < 0 || weekday > 6 || !MODES.includes(mode)) continue;
    const range: DraftRange = {
      key: raw,
      weekday,
      start: text(formData, SLOTS_FIELDS.start(raw)),
      end: text(formData, SLOTS_FIELDS.end(raw)),
      mode,
      presetId: null,
    };
    const origin = text(formData, SLOTS_FIELDS.origin(raw), 40);
    if (isPresetId(origin) && keepsPresetTimes(range, origin)) range.presetId = origin;
    ranges.push(range);
  }

  const checkedPresets = SLOT_PRESET_IDS.filter((presetId) =>
    formData.getAll(SLOTS_FIELDS.preset).includes(presetId),
  );
  let draft: SlotsDraft = { durationMin, ranges, checkedPresets };
  // Sans JavaScript, cocher ou décocher une case n'a encore rien changé à la semaine : le serveur le fait.
  if (formData.get(SLOTS_FIELDS.enhanced) !== "1") draft = applyCheckedPresets(draft, newKey, newMode);

  const context: SlotsContext = formData.get(SLOTS_FIELDS.context) === "settings" ? "settings" : "setup";
  return { draft, context };
}

/** Semaine envoyée sans JavaScript : chaque case cochée ajoute ses plages, chaque case décochée retire les siennes. */
function applyCheckedPresets(draft: SlotsDraft, newKey: () => string, newMode: AppointmentMode): SlotsDraft {
  let ranges = draft.ranges;
  for (const presetId of SLOT_PRESET_IDS) {
    ranges = draft.checkedPresets.includes(presetId)
      ? applyPreset(ranges, presetId, newKey, newMode).ranges
      : removePreset(ranges, presetId);
  }
  return { ...draft, ranges: sortDraftRanges(ranges) };
}

/** Plages enregistrées, telles qu'elles s'affichent à l'ouverture de l'écran (cases cochées retrouvées). */
export function draftFromSaved(
  saved: ReadonlyArray<{ weekday: number; startLocal: string; endLocal: string; mode: AppointmentMode }>,
  durationMin: number,
): SlotsDraft {
  const ranges = sortDraftRanges(
    saved.map((availability, index) => ({
      key: `s${index}`,
      weekday: availability.weekday,
      start: availability.startLocal,
      end: availability.endLocal,
      mode: availability.mode,
      presetId: null,
    })),
  );
  const matched = matchPresets(ranges);
  return {
    durationMin: isDurationChoice(durationMin) ? durationMin : DEFAULT_APPOINTMENT_DURATION_MIN,
    ranges: matched.ranges,
    checkedPresets: matched.checkedPresets,
  };
}

/** Formule relue à l'enregistrement, avec les plages déjà enregistrées. */
export interface SlotsVideoAccess {
  video: SlotsVideo;
  saved: readonly CheckedRange[];
}

export interface SlotsServices {
  /** `null` : lecture impossible, déjà au journal. */
  readVideoAccess(): Promise<SlotsVideoAccess | null>;
  /** Remplace toute la semaine et la durée du professionnel connecté. */
  saveSchedule(schedule: { durationMin: number; ranges: CheckedRange[] }): Promise<void>;
  /** Journal du serveur : jamais le message d'une erreur de la base. */
  logError(message: string, details: Record<string, string>): void;
}

export type SlotsOutcome = { kind: "saved" } | { kind: "state"; state: SlotsFormState };

/**
 * Un envoi de P3 : vérification, puis enregistrement. Sans visio, une plage en visio nouvelle ou modifiée est refusée ;
 * une plage en visio déjà enregistrée est gardée telle quelle (ticket 059-r, CA3). Formule illisible (`access` vaut
 * `null`) : rien n'est enregistré, et l'écran garde l'affichage qu'il avait (`shownVideo`).
 */
export async function runSlotsStep(
  draft: SlotsDraft,
  services: SlotsServices,
  { access, shownVideo }: { access: SlotsVideoAccess | null; shownVideo: SlotsVideo },
): Promise<SlotsOutcome> {
  const video = access?.video ?? shownVideo;
  const notSaved = (reason: Partial<SlotsFormState>): SlotsOutcome => ({
    kind: "state",
    state: { draft, issues: [], isEmpty: false, isSaveFailed: false, refusedKeys: [], video, ...reason },
  });
  if (draft.ranges.length > MAX_WEEKLY_RANGES) {
    // Impossible depuis l'écran en pratique : refusé avec le message de secours, sans rien enregistrer ni tronquer.
    services.logError("P3 : trop de plages reçues", { ranges: String(draft.ranges.length) });
    return notSaved({ isSaveFailed: true });
  }
  const checked = checkWeeklySchedule(draft.ranges, { isVideoClosed: video.isClosed });
  if (!checked.ok) return notSaved({ issues: checked.issues, isEmpty: checked.isEmpty });
  if (access === null) return notSaved({ isSaveFailed: true });
  if (video.isClosed) {
    const refusedKeys = findChangedVideoRanges(draft.ranges, access.saved);
    if (refusedKeys.length > 0) return notSaved({ refusedKeys });
  }
  try {
    await services.saveSchedule({ durationMin: draft.durationMin, ranges: checked.ranges });
    return { kind: "saved" };
  } catch (error) {
    services.logError("P3 : créneaux non enregistrés", {
      error: error instanceof Error ? error.name : "inconnue",
      ranges: String(checked.ranges.length),
    });
    return notSaved({ isSaveFailed: true });
  }
}
