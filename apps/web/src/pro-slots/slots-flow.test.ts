import { describe, expect, it } from "vitest";
import {
  SLOTS_FIELDS,
  type SlotsDraft,
  type SlotsServices,
  draftFromSaved,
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
    async saveSchedule(schedule) {
      saved.push(schedule);
      return save(schedule);
    },
    logError: (message, details) => logs.push({ message, details }),
  };
  return { services, saved, logs };
}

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
    expect(await runSlotsStep(valid, services)).toEqual({ kind: "saved" });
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
    const outcome = await runSlotsStep({ ...valid, ranges: [] }, services);
    expect(outcome).toEqual({
      kind: "state",
      state: { draft: { ...valid, ranges: [] }, issues: [], isEmpty: true, isSaveFailed: false },
    });
    expect(saved).toEqual([]);
  });

  it("plage fautive : erreurs renvoyées, rien n'est enregistré", async () => {
    const { services, saved } = fakeServices();
    const draft: SlotsDraft = {
      ...valid,
      ranges: [{ key: "x", weekday: 3, start: "14:00", end: "12:00", mode: "VIDEO", presetId: null }],
    };
    const outcome = await runSlotsStep(draft, services);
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
    const outcome = await runSlotsStep(draft, services);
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
    const outcome = await runSlotsStep(draft, services);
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
    const outcome = await runSlotsStep(valid, services);
    expect(outcome).toEqual({
      kind: "state",
      state: { draft: valid, issues: [], isEmpty: false, isSaveFailed: true },
    });
    expect(logs).toEqual([
      { message: "P3 : créneaux non enregistrés", details: { error: "TypeError", ranges: "2" } },
    ]);
  });
});
