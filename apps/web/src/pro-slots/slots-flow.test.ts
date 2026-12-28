import { describe, expect, it } from "vitest";
import {
  OPEN_VIDEO,
  SLOTS_FIELDS,
  type SlotsDraft,
  type SlotsServices,
  type SlotsVideo,
  type SlotsVideoAccess,
  draftFromSaved,
  newRangeMode,
  readSlotsForm,
  runSlotsStep,
} from "./slots-flow";

// Ticket 010 : décisions de l'écran P3, sans base (services factices).

let counter = 0;
const newKey = () => `t${(counter += 1)}`;

interface FormRange {
  key: string;
  weekday: number | string;
  start: string;
  end: string;
  mode: string;
  origin?: string;
}

function form(options: {
  durationMin?: string;
  ranges?: FormRange[];
  presets?: string[];
  isEnhanced?: boolean;
  context?: string;
}): FormData {
  const data = new FormData();
  if (options.durationMin !== undefined) data.set(SLOTS_FIELDS.durationMin, options.durationMin);
  for (const range of options.ranges ?? []) {
    data.append(SLOTS_FIELDS.range, range.key);
    data.set(SLOTS_FIELDS.weekday(range.key), String(range.weekday));
    data.set(SLOTS_FIELDS.start(range.key), range.start);
    data.set(SLOTS_FIELDS.end(range.key), range.end);
    data.set(SLOTS_FIELDS.mode(range.key), range.mode);
    data.set(SLOTS_FIELDS.origin(range.key), range.origin ?? "");
  }
  for (const preset of options.presets ?? []) data.append(SLOTS_FIELDS.preset, preset);
  if (options.isEnhanced !== false) data.set(SLOTS_FIELDS.enhanced, "1");
  if (options.context) data.set(SLOTS_FIELDS.context, options.context);
  return data;
}

function fakeServices(save: SlotsServices["saveSchedule"] = async () => {}) {
  const saved: Parameters<SlotsServices["saveSchedule"]>[0][] = [];
  const logs: { message: string; details: Record<string, string> }[] = [];
  const services: SlotsServices = {
    readVideoAccess: async () => null,
    async saveSchedule(schedule) {
      saved.push(schedule);
      return save(schedule);
    },
    logError: (message, details) => logs.push({ message, details }),
  };
  return { services, saved, logs };
}

/** Formule avec visio, essai ou abonnement pas ouvert. */
const open = { access: { video: OPEN_VIDEO, saved: [] }, shownVideo: OPEN_VIDEO };
const untouched = { refusedKeys: [], video: OPEN_VIDEO };

describe("P3 : lecture du formulaire", () => {
  it("lit la durée, les plages dans l'ordre de l'écran et le contexte", () => {
    const { draft, context } = readSlotsForm(
      form({
        durationMin: "45",
        ranges: [
          { key: "b", weekday: 2, start: "14:00", end: "18:00", mode: "IN_PERSON" },
          { key: "a", weekday: 1, start: "09:00", end: "12:00", mode: "VIDEO", origin: "weekdayDaytime" },
        ],
        presets: ["weekdayDaytime"],
        context: "settings",
      }),
      newKey,
    );
    expect(context).toBe("settings");
    expect(draft).toEqual({
      durationMin: 45,
      checkedPresets: ["weekdayDaytime"],
      ranges: [
        { key: "b", weekday: 2, start: "14:00", end: "18:00", mode: "IN_PERSON", presetId: null },
        { key: "a", weekday: 1, start: "09:00", end: "12:00", mode: "VIDEO", presetId: "weekdayDaytime" },
      ],
    });
  });

  it("écarte ce qui ne peut venir que d'un navigateur contourné ; durée hors choix → 60 min", () => {
    const { draft, context } = readSlotsForm(
      form({
        durationMin: "17",
        ranges: [
          { key: "ok", weekday: 0, start: "09:00", end: "10:00", mode: "VIDEO" },
          { key: "ok", weekday: 1, start: "09:00", end: "10:00", mode: "VIDEO" },
          { key: "bad day", weekday: 1, start: "09:00", end: "10:00", mode: "VIDEO" },
          { key: "seven", weekday: 7, start: "09:00", end: "10:00", mode: "VIDEO" },
          { key: "half", weekday: "1.5", start: "09:00", end: "10:00", mode: "VIDEO" },
          { key: "phone", weekday: 1, start: "09:00", end: "10:00", mode: "PHONE" },
        ],
        presets: ["unknown"],
        context: "admin",
      }),
      newKey,
    );
    expect(draft.durationMin).toBe(60);
    expect(draft.ranges.map((range) => range.key)).toEqual(["ok"]);
    expect(draft.checkedPresets).toEqual([]);
    expect(context).toBe("setup");
  });

  it("une plage dont les heures ont changé perd son rattachement à la proposition", () => {
    const { draft } = readSlotsForm(
      form({
        ranges: [
          { key: "a", weekday: 6, start: "09:00", end: "12:00", mode: "VIDEO", origin: "saturdayMorning" },
        ],
      }),
      newKey,
    );
    expect(draft.ranges[0]?.presetId).toBeNull();
  });

  it("borne la longueur des heures reçues", () => {
    const { draft } = readSlotsForm(
      form({ ranges: [{ key: "a", weekday: 1, start: "9".repeat(5000), end: "10:00", mode: "VIDEO" }] }),
      newKey,
    );
    expect(draft.ranges[0]?.start.length).toBeLessThanOrEqual(16);
  });

  it("sans JavaScript : les cases cochées ajoutent leurs plages, les cases décochées retirent les leurs", () => {
    const { draft } = readSlotsForm(
      form({
        isEnhanced: false,
        ranges: [
          {
            key: "sat",
            weekday: 6,
            start: "09:00",
            end: "13:00",
            mode: "IN_PERSON",
            origin: "saturdayMorning",
          },
          { key: "mine", weekday: 2, start: "10:00", end: "11:00", mode: "IN_PERSON" },
        ],
        presets: ["weekdayDaytime"],
      }),
      newKey,
    );
    // Samedi décoché : retiré ; mardi 9 h – 12 h chevaucherait 10 h – 11 h : pas ajouté.
    expect(draft.ranges.map((range) => [range.weekday, range.start, range.mode])).toEqual([
      [1, "09:00", "VIDEO"],
      [1, "14:00", "VIDEO"],
      [2, "10:00", "IN_PERSON"],
      [2, "14:00", "VIDEO"],
      [3, "09:00", "VIDEO"],
      [3, "14:00", "VIDEO"],
      [4, "09:00", "VIDEO"],
      [4, "14:00", "VIDEO"],
      [5, "09:00", "VIDEO"],
      [5, "14:00", "VIDEO"],
    ]);
  });

  it("avec JavaScript : les cases ne changent rien de plus (la semaine reçue est déjà à jour)", () => {
    const { draft } = readSlotsForm(form({ presets: ["weekdayEvening"] }), newKey);
    expect(draft.ranges).toEqual([]);
    expect(draft.checkedPresets).toEqual(["weekdayEvening"]);
  });
});

describe("P3 : plages enregistrées à l'ouverture", () => {
  it("fin « 24:00 » gardée telle quelle (décision 37), cases retrouvées, rangées lundi d'abord", () => {
    const draft = draftFromSaved(
      [
        { weekday: 0, startLocal: "22:00", endLocal: "24:00", mode: "VIDEO" },
        { weekday: 6, startLocal: "09:00", endLocal: "13:00", mode: "IN_PERSON" },
      ],
      30,
    );
    expect(draft).toEqual({
      durationMin: 30,
      checkedPresets: ["saturdayMorning"],
      ranges: [
        {
          key: "s1",
          weekday: 6,
          start: "09:00",
          end: "13:00",
          mode: "IN_PERSON",
          presetId: "saturdayMorning",
        },
        { key: "s0", weekday: 0, start: "22:00", end: "24:00", mode: "VIDEO", presetId: null },
      ],
    });
  });

  it("durée enregistrée hors des choix : 60 min proposée", () => {
    expect(draftFromSaved([], 50).durationMin).toBe(60);
  });
});

describe("P3 : enregistrement", () => {
  const valid: SlotsDraft = {
    durationMin: 30,
    checkedPresets: [],
    ranges: [
      { key: "a", weekday: 1, start: "09:00", end: "12:00", mode: "VIDEO", presetId: null },
      { key: "b", weekday: 0, start: "00:00", end: "24:00", mode: "IN_PERSON", presetId: null },
    ],
  };

  it("semaine correcte : enregistrée (minuit en fin de journée « 24:00 »)", async () => {
    const { services, saved } = fakeServices();
    expect(await runSlotsStep(valid, services, open)).toEqual({ kind: "saved" });
    expect(saved).toEqual([
      {
        durationMin: 30,
        ranges: [
          { weekday: 1, startLocal: "09:00", endLocal: "12:00", mode: "VIDEO" },
          { weekday: 0, startLocal: "00:00", endLocal: "24:00", mode: "IN_PERSON" },
        ],
      },
    ]);
  });

  it("aucune plage : noRange, rien n'est enregistré", async () => {
    const { services, saved } = fakeServices();
    const outcome = await runSlotsStep({ ...valid, ranges: [] }, services, open);
    expect(outcome).toEqual({
      kind: "state",
      state: {
        draft: { ...valid, ranges: [] },
        issues: [],
        isEmpty: true,
        isSaveFailed: false,
        ...untouched,
      },
    });
    expect(saved).toEqual([]);
  });

  it("plage fautive : erreurs renvoyées, rien n'est enregistré", async () => {
    const { services, saved } = fakeServices();
    const draft: SlotsDraft = {
      ...valid,
      ranges: [{ key: "x", weekday: 3, start: "14:00", end: "12:00", mode: "VIDEO", presetId: null }],
    };
    const outcome = await runSlotsStep(draft, services, open);
    expect(outcome.kind === "state" ? outcome.state.issues : null).toEqual([
      { key: "x", weekday: 3, code: "endBeforeStart" },
    ]);
    expect(saved).toEqual([]);
  });

  it("navigateur contourné : heure hors quart d'heure ou fin « 00:00 » refusées par le serveur", async () => {
    const { services, saved } = fakeServices();
    const draft: SlotsDraft = {
      ...valid,
      ranges: [
        { key: "q", weekday: 1, start: "09:07", end: "12:00", mode: "VIDEO", presetId: null },
        { key: "z", weekday: 2, start: "22:00", end: "00:00", mode: "VIDEO", presetId: null },
      ],
    };
    const outcome = await runSlotsStep(draft, services, open);
    expect(outcome.kind === "state" ? outcome.state.issues.map((issue) => issue.code) : null).toEqual([
      "quarterHour",
      "endBeforeStart",
    ]);
    expect(saved).toEqual([]);
  });

  it("plus de 200 plages : refusé avec le message de secours, rien n'est enregistré ni tronqué", async () => {
    const ranges = Array.from({ length: 201 }, (_, index) => ({
      key: `r${index}`,
      weekday: 1,
      start: "09:00",
      end: "12:00",
      mode: "VIDEO",
    }));
    const { draft } = readSlotsForm(form({ ranges }), newKey);
    expect(draft.ranges).toHaveLength(201);
    const { services, saved, logs } = fakeServices();
    const outcome = await runSlotsStep(draft, services, open);
    expect(outcome.kind === "state" ? outcome.state.isSaveFailed : null).toBe(true);
    expect(saved).toEqual([]);
    expect(logs).toEqual([{ message: "P3 : trop de plages reçues", details: { ranges: "201" } }]);
    // Une liste énorme n'est pas lue en entier.
    const many = readSlotsForm(
      form({ ranges: [...ranges, ...ranges.map((r) => ({ ...r, key: r.key + "b" }))] }),
      newKey,
    );
    expect(many.draft.ranges).toHaveLength(201);
  });

  it("échec de la base : encadré, tout est gardé, journal sans message d'erreur", async () => {
    const { services, logs } = fakeServices(async () => {
      throw new TypeError("contrainte violée : ligne (…) refusée");
    });
    const outcome = await runSlotsStep(valid, services, open);
    expect(outcome).toEqual({
      kind: "state",
      state: { draft: valid, issues: [], isEmpty: false, isSaveFailed: true, ...untouched },
    });
    expect(logs).toEqual([
      { message: "P3 : créneaux non enregistrés", details: { error: "TypeError", ranges: "2" } },
    ]);
  });
});

// Ticket 059-r, CA1 à CA3 : formule relue à l'enregistrement.
describe("P3 sans visio", () => {
  const video: SlotsVideo = { isClosed: true, hasClosedRanges: true, isMissingInPerson: false };
  const saved: SlotsVideoAccess["saved"] = [
    { weekday: 1, startLocal: "14:00", endLocal: "18:00", mode: "VIDEO" },
    { weekday: 0, startLocal: "20:00", endLocal: "24:00", mode: "VIDEO" },
    { weekday: 2, startLocal: "09:00", endLocal: "12:00", mode: "IN_PERSON" },
  ];
  const closed = { access: { video, saved }, shownVideo: OPEN_VIDEO };
  const range = (
    key: string,
    weekday: number,
    start: string,
    end: string,
    mode: "VIDEO" | "IN_PERSON",
  ): SlotsDraft["ranges"][number] => ({ key, weekday, start, end, mode, presetId: null });
  const kept = [range("s0", 1, "14:00", "18:00", "VIDEO"), range("s1", 0, "20:00", "24:00", "VIDEO")];
  const draftOf = (...ranges: SlotsDraft["ranges"]): SlotsDraft => ({
    durationMin: 60,
    checkedPresets: [],
    ranges,
  });

  it("plages en visio enregistrées, inchangées : gardées, avec les plages sur place", async () => {
    const { services, saved: written } = fakeServices();
    const draft = draftOf(range("n", 1, "09:00", "12:00", "IN_PERSON"), ...kept);
    expect(await runSlotsStep(draft, services, closed)).toEqual({ kind: "saved" });
    expect(written[0]?.ranges).toEqual([
      { weekday: 1, startLocal: "09:00", endLocal: "12:00", mode: "IN_PERSON" },
      { weekday: 1, startLocal: "14:00", endLocal: "18:00", mode: "VIDEO" },
      { weekday: 0, startLocal: "20:00", endLocal: "24:00", mode: "VIDEO" },
    ]);
  });

  it("seulement des plages en visio enregistrées : l'enregistrement reste possible", async () => {
    const { services } = fakeServices();
    expect(await runSlotsStep(draftOf(...kept), services, closed)).toEqual({ kind: "saved" });
  });

  it.each([
    ["nouvelle", range("n", 3, "09:00", "12:00", "VIDEO")],
    ["début changé", range("n", 1, "13:00", "18:00", "VIDEO")],
    ["fin changée", range("n", 1, "14:00", "17:00", "VIDEO")],
    ["autre jour", range("n", 3, "14:00", "18:00", "VIDEO")],
    ["sur place passée en visio", range("n", 2, "09:00", "12:00", "VIDEO")],
  ])("plage en visio refusée, rien n'est enregistré, saisie gardée : %s", async (_name, refused) => {
    const { services, saved: written } = fakeServices();
    const draft = draftOf(range("p", 5, "09:00", "12:00", "IN_PERSON"), refused);
    expect(await runSlotsStep(draft, services, closed)).toEqual({
      kind: "state",
      state: { draft, issues: [], isEmpty: false, isSaveFailed: false, refusedKeys: ["n"], video },
    });
    expect(written).toEqual([]);
  });

  it("chevauchement : signalé sur la plage sur place, même placée avant la plage fermée", async () => {
    const { services } = fakeServices();
    const draft = draftOf(range("p", 1, "12:00", "15:00", "IN_PERSON"), kept[0]!);
    const outcome = await runSlotsStep(draft, services, closed);
    expect(outcome.kind === "state" ? outcome.state.issues : null).toEqual([
      { key: "p", weekday: 1, code: "overlap", overlappedKey: "s0" },
    ]);
  });

  it("formule illisible : rien n'est enregistré, l'écran garde son affichage", async () => {
    const { services, saved: written } = fakeServices();
    const outcome = await runSlotsStep(draftOf(...kept), services, { access: null, shownVideo: video });
    expect(outcome).toMatchObject({ kind: "state", state: { isSaveFailed: true, refusedKeys: [], video } });
    expect(written).toEqual([]);
  });

  it("sans JavaScript, une proposition cochée ajoute des plages sur place", () => {
    const { draft } = readSlotsForm(
      form({ isEnhanced: false, presets: ["saturdayMorning"] }),
      newKey,
      newRangeMode(video),
    );
    expect(draft.ranges.map(({ weekday, mode }) => [weekday, mode])).toEqual([[6, "IN_PERSON"]]);
    expect(newRangeMode(OPEN_VIDEO)).toBe("VIDEO");
  });
});
