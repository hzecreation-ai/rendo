import { describe, expect, it } from "vitest";
import {
  type DraftRange,
  MINUTES_PER_DAY,
  applyPreset,
  checkWeeklySchedule,
  findChangedVideoRanges,
  END_OF_DAY,
  formatTimeChoice,
  timeChoices,
  formatClockTime,
  formatTimeRange,
  isQuarterHour,
  isRangeShorterThan,
  matchPresets,
  nextRangeTimes,
  parseTimeInput,
  presetTimes,
  rangeMinutes,
  removePreset,
  setAllModes,
  sortDraftRanges,
  toTimeInput,
} from "./weekly-schedule";

const NBSP = " ";
const LRI = "⁦";
const PDI = "⁩";
const WJ = "\u2060";

let counter = 0;
const newKey = () => `k${(counter += 1)}`;

/** Plage d'essai : lundi (1) par défaut, en visio, sans proposition. */
function range(start: string, end: string, extra: Partial<DraftRange> = {}): DraftRange {
  return { key: newKey(), weekday: 1, start, end, mode: "VIDEO", presetId: null, ...extra };
}

describe("parseTimeInput", () => {
  it("lit « HH:MM » et « HH:MM:SS » en secondes", () => {
    expect(parseTimeInput("09:15")).toBe(9 * 3600 + 15 * 60);
    expect(parseTimeInput(" 23:45 ")).toBe(23 * 3600 + 45 * 60);
    expect(parseTimeInput("00:00")).toBe(0);
    expect(parseTimeInput("09:15:30")).toBe(9 * 3600 + 15 * 60 + 30);
  });

  it("refuse une heure vide ou mal formée", () => {
    for (const value of ["", "9:00", "24:00", "12:60", "ab:cd", "09h00", "09:00:00.5"]) {
      expect(parseTimeInput(value), value).toBeNull();
    }
  });
});

describe("isQuarterHour", () => {
  it("accepte 00, 15, 30 et 45 minutes, sans secondes", () => {
    for (const value of ["09:00", "09:15", "09:30", "09:45"])
      expect(isQuarterHour(parseTimeInput(value)!)).toBe(true);
    for (const value of ["09:07", "09:59", "09:15:01"])
      expect(isQuarterHour(parseTimeInput(value)!)).toBe(false);
  });
});

describe("rangeMinutes", () => {
  it("donne les minutes d'une plage valide, minuit en fin de journée compris", () => {
    expect(rangeMinutes({ start: "09:00", end: "12:30" })).toEqual({ startMin: 540, endMin: 750 });
    expect(rangeMinutes({ start: "22:00", end: "24:00" })).toEqual({
      startMin: 1320,
      endMin: MINUTES_PER_DAY,
    });
    expect(rangeMinutes({ start: "00:00", end: "24:00" })).toEqual({ startMin: 0, endMin: MINUTES_PER_DAY });
  });

  it("rend null pour une plage incomplète ou à l'envers", () => {
    expect(rangeMinutes({ start: "", end: "12:00" })).toBeNull();
    expect(rangeMinutes({ start: "12:00", end: "12:00" })).toBeNull();
    expect(rangeMinutes({ start: "14:00", end: "12:00" })).toBeNull();
    // « 00:00 » en fin n'est plus minuit (décision 37) : c'est le début du jour, donc avant tout début.
    expect(rangeMinutes({ start: "22:00", end: "00:00" })).toBeNull();
  });
});

describe("toTimeInput", () => {
  it("écrit « HH:MM », minuit en fin de journée « 00:00 »", () => {
    expect(toTimeInput(9 * 60 + 5)).toBe("09:05");
    expect(toTimeInput(MINUTES_PER_DAY)).toBe(END_OF_DAY);
  });
});

describe("listes d'heures (décision 37)", () => {
  it("début de 00:00 à 23:45, fin de 00:15 à 24:00, au quart d'heure (96 choix)", () => {
    const starts = timeChoices("start");
    const ends = timeChoices("end");
    expect(starts).toHaveLength(96);
    expect(ends).toHaveLength(96);
    expect([starts[0], starts[1], starts.at(-1)]).toEqual(["00:00", "00:15", "23:45"]);
    expect([ends[0], ends.at(-2), ends.at(-1)]).toEqual(["00:15", "23:45", "24:00"]);
  });

  it("textes des choix : « 9 h », « 14 h 30 », « 24 h » ; arabe « 09:00 », « 24:00 »", () => {
    expect(formatTimeChoice("09:00", "start", "fr")).toBe(`9${NBSP}h`);
    expect(formatTimeChoice("14:30", "start", "fr")).toBe(`14${NBSP}h${NBSP}30`);
    expect(formatTimeChoice("24:00", "end", "fr")).toBe(`24${NBSP}h`);
    expect(formatTimeChoice("24:00", "end", "ar")).toBe("24:00");
    expect(formatTimeChoice("09:00", "start", "ar")).toBe("09:00");
    expect(formatTimeChoice("24:00", "start", "fr")).toBeNull();
    expect(formatTimeChoice("", "end", "fr")).toBeNull();
  });
});

describe("checkWeeklySchedule", () => {
  it("aucune plage : noRange", () => {
    expect(checkWeeklySchedule([])).toEqual({ ok: false, isEmpty: true, issues: [] });
  });

  it("accepte des plages valides, minuit en fin de journée enregistré « 24:00 », rangées lundi d'abord", () => {
    const result = checkWeeklySchedule([
      range("00:00", "24:00", { weekday: 0, mode: "IN_PERSON" }),
      range("14:00", "18:00"),
      range("09:00", "12:00"),
      range("12:00", "14:00"),
      range("22:00", "24:00", { weekday: 6 }),
    ]);
    expect(result).toEqual({
      ok: true,
      ranges: [
        { weekday: 1, startLocal: "09:00", endLocal: "12:00", mode: "VIDEO" },
        { weekday: 1, startLocal: "12:00", endLocal: "14:00", mode: "VIDEO" },
        { weekday: 1, startLocal: "14:00", endLocal: "18:00", mode: "VIDEO" },
        { weekday: 6, startLocal: "22:00", endLocal: "24:00", mode: "VIDEO" },
        { weekday: 0, startLocal: "00:00", endLocal: "24:00", mode: "IN_PERSON" },
      ],
    });
  });

  it("cherche les erreurs dans l'ordre : heure vide, quart d'heure, fin pas après le début", () => {
    const empty = range("", "12:00");
    const notQuarter = range("09:07", "08:00", { weekday: 2 });
    const reversed = range("14:00", "12:00", { weekday: 3 });
    const equal = range("10:00", "10:00", { weekday: 4 });
    const result = checkWeeklySchedule([equal, reversed, notQuarter, empty]);
    expect(result).toEqual({
      ok: false,
      isEmpty: false,
      issues: [
        { key: empty.key, weekday: 1, code: "timeRequired" },
        { key: notQuarter.key, weekday: 2, code: "quarterHour" },
        { key: reversed.key, weekday: 3, code: "endBeforeStart" },
        { key: equal.key, weekday: 4, code: "endBeforeStart" },
      ],
    });
  });

  it("une heure de fin hors quart d'heure ou vide est signalée", () => {
    const first = range("09:00", "09:50");
    const second = range("10:00", "", { weekday: 2 });
    const result = checkWeeklySchedule([first, second]);
    expect(result.ok ? [] : result.issues.map((issue) => issue.code)).toEqual([
      "quarterHour",
      "timeRequired",
    ]);
  });

  it("chevauchement dans un même jour : la plage placée après à l'écran, avec celle qu'elle chevauche", () => {
    const morning = range("09:00", "12:00");
    const late = range("11:00", "13:00");
    const otherDay = range("11:00", "13:00", { weekday: 2 });
    const result = checkWeeklySchedule([morning, late, otherDay]);
    expect(result).toEqual({
      ok: false,
      isEmpty: false,
      issues: [{ key: late.key, weekday: 1, code: "overlap", overlappedKey: morning.key }],
    });
  });

  it("une plage contenue dans une autre, ou la journée entière avec une autre plage : chevauchement", () => {
    const whole = range("00:00", "24:00", { weekday: 0 });
    const inside = range("10:00", "11:00", { weekday: 0 });
    const result = checkWeeklySchedule([whole, inside]);
    expect(result.ok ? null : result.issues[0]).toMatchObject({ code: "overlap", overlappedKey: whole.key });
  });

  it("chaque plage est comparée à toutes les plages valides placées avant elle (9–12, 10–13, 12 h 30–14)", () => {
    const first = range("09:00", "12:00");
    const second = range("10:00", "13:00");
    const third = range("12:30", "14:00");
    const result = checkWeeklySchedule([first, second, third]);
    expect(result.ok ? [] : result.issues).toEqual([
      { key: second.key, weekday: 1, code: "overlap", overlappedKey: first.key },
      { key: third.key, weekday: 1, code: "overlap", overlappedKey: second.key },
    ]);
  });

  it("une plage en erreur n'est pas comptée pour les chevauchements", () => {
    const wrong = range("12:00", "09:00");
    const fine = range("10:00", "11:00");
    const result = checkWeeklySchedule([wrong, fine]);
    expect(result.ok ? [] : result.issues).toEqual([{ key: wrong.key, weekday: 1, code: "endBeforeStart" }]);
  });
});

describe("isRangeShorterThan", () => {
  it("vrai seulement pour une plage valide plus courte que la durée", () => {
    expect(isRangeShorterThan({ start: "12:00", end: "12:30" }, 60)).toBe(true);
    expect(isRangeShorterThan({ start: "12:00", end: "13:00" }, 60)).toBe(false);
    expect(isRangeShorterThan({ start: "12:00", end: "13:30" }, 60)).toBe(false);
    expect(isRangeShorterThan({ start: "12:00", end: "" }, 60)).toBe(false);
    expect(isRangeShorterThan({ start: "23:30", end: "24:00" }, 30)).toBe(false);
  });
});

describe("propositions", () => {
  it("heures définies une seule fois (S-011)", () => {
    expect(presetTimes("weekdayDaytime")).toEqual([
      { start: "09:00", end: "12:00" },
      { start: "14:00", end: "18:00" },
    ]);
    expect(presetTimes("weekdayEvening")).toEqual([{ start: "18:00", end: "21:00" }]);
    expect(presetTimes("saturdayMorning")).toEqual([{ start: "09:00", end: "13:00" }]);
  });

  it("cocher « En semaine, en journée » ajoute 10 plages en visio, du lundi au vendredi", () => {
    const { ranges, isPartlySkipped } = applyPreset([], "weekdayDaytime", newKey);
    expect(isPartlySkipped).toBe(false);
    expect(
      ranges.map(({ weekday, start, end, mode, presetId }) => [weekday, start, end, mode, presetId]),
    ).toEqual(
      [1, 2, 3, 4, 5].flatMap((weekday) => [
        [weekday, "09:00", "12:00", "VIDEO", "weekdayDaytime"],
        [weekday, "14:00", "18:00", "VIDEO", "weekdayDaytime"],
      ]),
    );
  });

  it("les trois propositions se cumulent sans conflit", () => {
    let ranges: DraftRange[] = [];
    for (const presetId of ["weekdayEvening", "weekdayDaytime", "saturdayMorning"] as const) {
      const applied = applyPreset(ranges, presetId, newKey);
      expect(applied.isPartlySkipped).toBe(false);
      ranges = applied.ranges;
    }
    expect(ranges).toHaveLength(16);
    expect(checkWeeklySchedule(ranges).ok).toBe(true);
    // Rangées par jour puis par heure.
    expect(ranges.slice(0, 3).map((item) => item.start)).toEqual(["09:00", "14:00", "18:00"]);
    expect(ranges.at(-1)).toMatchObject({ weekday: 6, start: "09:00" });
  });

  it("une plage qui chevaucherait une plage déjà là n'est pas ajoutée ; les autres le sont", () => {
    const mine = range("10:00", "11:00", { weekday: 2, mode: "IN_PERSON" });
    const incomplete = range("", "", { weekday: 3 });
    const { ranges, isPartlySkipped } = applyPreset([mine, incomplete], "weekdayDaytime", newKey);
    expect(isPartlySkipped).toBe(true);
    expect(ranges.filter((item) => item.weekday === 2).map((item) => item.start)).toEqual(["10:00", "14:00"]);
    expect(ranges.filter((item) => item.weekday === 3)).toHaveLength(3);
    expect(ranges).toHaveLength(11);
  });

  it("décocher retire seulement les plages de la proposition qui n'ont pas changé, quel que soit leur mode", () => {
    const applied = applyPreset([], "saturdayMorning", newKey).ranges;
    const changed = { ...applied[0]!, mode: "IN_PERSON" as const };
    const mine = range("15:00", "16:00", { weekday: 6 });
    expect(removePreset([changed, mine], "saturdayMorning")).toEqual([mine]);
  });

  it("au chargement, une proposition dont toutes les plages sont là est cochée et ses plages lui sont rattachées", () => {
    const saturday = range("09:00", "13:00", { weekday: 6, mode: "IN_PERSON" });
    const evening = [1, 2, 3, 4, 5].map((weekday) => range("18:00", "21:00", { weekday }));
    const partialDaytime = [1, 2, 3, 4].map((weekday) => range("09:00", "12:00", { weekday }));
    const { ranges, checkedPresets } = matchPresets([saturday, ...evening, ...partialDaytime]);
    expect(checkedPresets).toEqual(["weekdayEvening", "saturdayMorning"]);
    expect(ranges.filter((item) => item.presetId === "weekdayEvening")).toHaveLength(5);
    expect(ranges.find((item) => item.key === saturday.key)?.presetId).toBe("saturdayMorning");
    expect(ranges.filter((item) => item.presetId === null)).toHaveLength(4);
  });
});

describe("nextRangeTimes (« Ajouter une plage »)", () => {
  it("jour vide : 9 h – 12 h", () => {
    expect(nextRangeTimes([range("09:00", "12:00", { weekday: 2 })], 1)).toEqual({
      start: "09:00",
      end: "12:00",
    });
  });

  it("après la dernière plage, pour 3 h", () => {
    expect(nextRangeTimes([range("14:00", "18:00"), range("09:00", "12:00")], 1)).toEqual({
      start: "18:00",
      end: "21:00",
    });
  });

  it("sans dépasser minuit (fin « 00:00 »)", () => {
    expect(nextRangeTimes([range("19:00", "22:30")], 1)).toEqual({ start: "22:30", end: "24:00" });
  });

  it("moins d'un quart d'heure avant minuit, ou fin à minuit : 9 h – 12 h", () => {
    expect(nextRangeTimes([range("20:00", "24:00")], 1)).toEqual({ start: "09:00", end: "12:00" });
    expect(nextRangeTimes([range("20:00", "23:50")], 1)).toEqual({ start: "09:00", end: "12:00" });
  });

  it("ignore les fins vides", () => {
    expect(nextRangeTimes([range("10:00", "")], 1)).toEqual({ start: "09:00", end: "12:00" });
  });
});

describe("écriture des heures", () => {
  it("français : « 9 h », « 14 h 30 », minuit en fin de journée « 24 h »", () => {
    expect(formatClockTime(9 * 60, "fr")).toBe(`9${NBSP}h`);
    expect(formatClockTime(14 * 60 + 30, "fr")).toBe(`14${NBSP}h${NBSP}30`);
    expect(formatClockTime(MINUTES_PER_DAY, "fr")).toBe(`24${NBSP}h`);
    expect(formatClockTime(0, "fr")).toBe(`0${NBSP}h`);
  });

  it("arabe : « 09:00 », « 24:00 »", () => {
    expect(formatClockTime(9 * 60, "ar")).toBe("09:00");
    expect(formatClockTime(MINUTES_PER_DAY, "ar")).toBe("24:00");
  });

  it("plages : « 9 h – 12 h », « 22 h – 24 h » ; en arabe isolées de gauche à droite", () => {
    expect(formatTimeRange({ start: "09:00", end: "12:00" }, "fr")).toBe(
      `9${NBSP}h${NBSP}–${WJ}${NBSP}12${NBSP}h`,
    );
    expect(formatTimeRange({ start: "22:00", end: "24:00" }, "fr")).toBe(
      `22${NBSP}h${NBSP}–${WJ}${NBSP}24${NBSP}h`,
    );
    expect(formatTimeRange({ start: "00:00", end: "24:00" }, "ar")).toBe(
      `${LRI}00:00${NBSP}–${WJ}${NBSP}24:00${PDI}`,
    );
    expect(formatTimeRange({ start: "12:15", end: "13:45" }, "ar")).toBe(
      `${LRI}12:15${NBSP}–${WJ}${NBSP}13:45${PDI}`,
    );
  });

  it("une plage ne se coupe jamais en fin de ligne : tiret collé (espaces insécables, gluon), aucune autre espace", () => {
    for (const locale of ["fr", "ar"] as const) {
      for (const range of [
        { start: "09:00", end: "12:00" },
        { start: "14:30", end: "18:45" },
        { start: "22:00", end: "24:00" },
      ]) {
        const text = formatTimeRange(range, locale);
        expect(text, `${locale} ${range.start}`).not.toMatch(/[ \t\n]/);
        expect(text).toContain(`${NBSP}–${WJ}${NBSP}`);
      }
    }
  });

  it("heures incomplètes : écrites telles qu'elles sont", () => {
    expect(formatTimeRange({ start: "", end: "12:00" }, "fr")).toBe(`–${WJ}${NBSP}12${NBSP}h`);
    expect(formatTimeRange({ start: "09:00", end: "" }, "fr")).toBe(`9${NBSP}h${NBSP}–`);
  });
});

describe("rangement et modes", () => {
  it("range par jour (lundi d'abord) puis par heure ; les plages sans début restent après, dans leur ordre", () => {
    const sunday = range("08:00", "09:00", { weekday: 0 });
    const blankA = range("", "10:00");
    const late = range("15:00", "16:00");
    const early = range("08:00", "09:00");
    const blankB = range("", "", {});
    expect(sortDraftRanges([sunday, blankA, late, early, blankB]).map((item) => item.key)).toEqual([
      early.key,
      late.key,
      blankA.key,
      blankB.key,
      sunday.key,
    ]);
  });

  it("« Tout sur place » change toutes les plages", () => {
    const ranges = [range("09:00", "10:00"), range("10:00", "11:00", { mode: "IN_PERSON" })];
    expect(setAllModes(ranges, "IN_PERSON").map((item) => item.mode)).toEqual(["IN_PERSON", "IN_PERSON"]);
    expect(setAllModes(ranges, "VIDEO").map((item) => item.mode)).toEqual(["VIDEO", "VIDEO"]);
  });
});

// Ticket 059-r : formule sans visio.
describe("plages en visio fermées", () => {
  const range = (key: string, start: string, end: string, mode: "VIDEO" | "IN_PERSON", weekday = 1) => ({
    key,
    weekday,
    start,
    end,
    mode,
    presetId: null,
  });

  it("chevauchement signalé sur la plage sur place, dans l'ordre de l'écran pour le reste", () => {
    const ranges = [range("p", "10:00", "15:00", "IN_PERSON"), range("v", "14:00", "18:00", "VIDEO")];
    const issuesOf = (isVideoClosed: boolean) => {
      const found = checkWeeklySchedule(ranges, { isVideoClosed });
      return found.ok ? [] : found.issues.map(({ key, overlappedKey }) => [key, overlappedKey]);
    };
    expect(issuesOf(true)).toEqual([["p", "v"]]);
    expect(issuesOf(false)).toEqual([["v", "p"]]);
    // Deux plages sur place : la seconde, comme toujours.
    const inPerson = checkWeeklySchedule(
      [range("a", "09:00", "11:00", "IN_PERSON"), range("b", "10:00", "12:00", "IN_PERSON")],
      { isVideoClosed: true },
    );
    expect(inPerson.ok ? [] : inPerson.issues.map(({ key }) => key)).toEqual(["b"]);
  });

  it("proposition cochée : plages sur place, sans celles qui chevauchent une plage fermée", () => {
    let count = 0;
    const applied = applyPreset(
      [range("v", "09:00", "12:00", "VIDEO")],
      "weekdayDaytime",
      () => `k${(count += 1)}`,
      "IN_PERSON",
    );
    expect(applied.isPartlySkipped).toBe(true);
    expect(applied.ranges).toHaveLength(10);
    expect(applied.ranges.filter(({ mode }) => mode === "VIDEO").map(({ key }) => key)).toEqual(["v"]);
  });

  it("plage en visio nouvelle ou modifiée : repérée ; identique ou sur place : non", () => {
    const saved = [
      { weekday: 1, startLocal: "14:00", endLocal: "24:00", mode: "VIDEO" as const },
      { weekday: 2, startLocal: "09:00", endLocal: "12:00", mode: "IN_PERSON" as const },
    ];
    expect(
      findChangedVideoRanges(
        [
          range("same", "14:00", "24:00", "VIDEO"),
          range("moved", "15:00", "24:00", "VIDEO"),
          range("otherDay", "14:00", "24:00", "VIDEO", 3),
          range("wasInPerson", "09:00", "12:00", "VIDEO", 2),
          range("inPerson", "09:00", "12:00", "IN_PERSON", 4),
        ],
        saved,
      ),
    ).toEqual(["moved", "otherDay", "wasInPerson"]);
  });
});
