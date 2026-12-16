import { describe, expect, it } from "vitest";
import {
  computeWeekGridBounds,
  formatGridHour,
  formatWeekRange,
  formatWeekdayHeader,
  getDayMinutes,
  getMinBlockExtentMin,
  getMinuteOfDay,
  getWeekBlockLineCount,
  getWeekDays,
  layoutWeekBlocks,
} from "./agenda-week";

const day = (iso: string) => Date.parse(`${iso}T00:00:00Z`);
const iso = (value: number) => new Date(value).toISOString().slice(0, 10);
const NBSP = "\u00a0";

describe("jours de la semaine", () => {
  it("du lundi au dimanche, quel que soit le jour donné (S-035)", () => {
    expect(getWeekDays(day("2026-12-15")).map(iso)).toEqual([
      "2026-12-14",
      "2026-12-15",
      "2026-12-16",
      "2026-12-17",
      "2026-12-18",
      "2026-12-19",
      "2026-12-20",
    ]);
    expect(getWeekDays(day("2026-12-20")).map(iso)[0]).toBe("2026-12-14");
    expect(getWeekDays(day("2026-12-14")).map(iso)[6]).toBe("2026-12-20");
  });

  it("à cheval sur deux années", () => {
    expect(getWeekDays(day("2027-01-01")).map(iso)).toEqual([
      "2026-12-28",
      "2026-12-29",
      "2026-12-30",
      "2026-12-31",
      "2027-01-01",
      "2027-01-02",
      "2027-01-03",
    ]);
  });
});

describe("titre de la semaine", () => {
  it("même mois : « 14 – 20 décembre 2026 »", () => {
    expect(formatWeekRange(day("2026-12-16"), "fr")).toEqual({ start: "14", end: "20 décembre 2026" });
    expect(formatWeekRange(day("2026-12-16"), "ar")).toEqual({ start: "14", end: "20 دجنبر 2026" });
  });

  it("deux mois : « 30 novembre – 6 décembre 2026 »", () => {
    expect(formatWeekRange(day("2026-12-02"), "fr")).toEqual({
      start: "30 novembre",
      end: "6 décembre 2026",
    });
  });

  it("deux années : « 28 décembre 2026 – 3 janvier 2027 »", () => {
    expect(formatWeekRange(day("2027-01-03"), "fr")).toEqual({
      start: "28 décembre 2026",
      end: "3 janvier 2027",
    });
    expect(formatWeekRange(day("2026-12-28"), "ar")).toEqual({
      start: "28 دجنبر 2026",
      end: "3 يناير 2027",
    });
  });

  it("en-tête de colonne : jour abrégé et numéro, chiffres occidentaux", () => {
    expect(formatWeekdayHeader(day("2026-12-14"), "fr")).toEqual({ weekday: "lun.", dayNumber: "14" });
    expect(formatWeekdayHeader(day("2026-12-14"), "ar").dayNumber).toBe("14");
  });

  it("colonne des heures : « 9 h » (fr), « 09:00 » (ar)", () => {
    expect(formatGridHour(9 * 60, "fr")).toBe(`9${NBSP}h`);
    expect(formatGridHour(9 * 60, "ar")).toBe("09:00");
    expect(formatGridHour(14 * 60, "ar")).toBe("14:00");
  });
});

describe("minutes depuis minuit", () => {
  it("heure du Maroc (GMT) et d'un fuseau décalé", () => {
    expect(getMinuteOfDay(new Date("2026-12-15T09:30:00Z"), "Africa/Casablanca")).toBe(570);
    expect(getMinuteOfDay(new Date("2026-12-15T09:30:00Z"), "Europe/Paris")).toBe(630);
    expect(getMinuteOfDay(new Date("2026-12-15T23:30:00Z"), "Europe/Paris")).toBe(30);
  });

  it("début et fin d'un rendez-vous ; une fin après minuit est ramenée à minuit", () => {
    const at = (time: string) => new Date(`2026-12-15T${time}:00Z`);
    expect(getDayMinutes({ startsAt: at("10:00"), endsAt: at("10:15") }, "Africa/Casablanca")).toEqual({
      startMinute: 600,
      endMinute: 615,
    });
    expect(
      getDayMinutes({ startsAt: at("23:30"), endsAt: new Date("2026-12-16T00:30:00Z") }, "Africa/Casablanca"),
    ).toEqual({ startMinute: 1410, endMinute: 1440 });
  });
});

describe("bornes de la grille (CA3)", () => {
  it("ni plage ni rendez-vous : 8 h à 20 h, heure de 4 em", () => {
    expect(computeWeekGridBounds({ availabilities: [], appointments: [] })).toEqual({
      startMinute: 480,
      endMinute: 1200,
      hourHeightEm: 4,
    });
  });

  it("plages de toute la semaine type : du premier début à la dernière fin", () => {
    expect(
      computeWeekGridBounds({
        availabilities: [
          { startLocal: "09:00", endLocal: "12:00" },
          { startLocal: "14:00", endLocal: "19:00" },
        ],
        appointments: [],
      }),
    ).toEqual({ startMinute: 540, endMinute: 1140, hourHeightEm: 4 });
  });

  it("heures entières : avant le plus tôt des débuts, après la plus tardive des fins", () => {
    expect(
      computeWeekGridBounds({
        availabilities: [{ startLocal: "09:30", endLocal: "18:15" }],
        appointments: [],
      }),
    ).toMatchObject({ startMinute: 540, endMinute: 1140 });
  });

  it("un rendez-vous avant la première plage (ou après la dernière) élargit la grille", () => {
    expect(
      computeWeekGridBounds({
        availabilities: [{ startLocal: "09:00", endLocal: "12:00" }],
        appointments: [
          { startMinute: 7 * 60 + 30, endMinute: 8 * 60 + 30 },
          { startMinute: 20 * 60, endMinute: 21 * 60 + 10 },
        ],
      }),
    ).toEqual({ startMinute: 420, endMinute: 22 * 60, hourHeightEm: 4 });
  });

  it("semaine sans plage : les rendez-vous seuls", () => {
    expect(
      computeWeekGridBounds({ availabilities: [], appointments: [{ startMinute: 600, endMinute: 660 }] }),
    ).toEqual({ startMinute: 600, endMinute: 660, hourHeightEm: 4 });
  });

  it("un rendez-vous de moins de 30 min double la hauteur d'une heure (8 em) ; 30 min, non", () => {
    const availabilities = [{ startLocal: "09:00", endLocal: "12:00" }];
    expect(
      computeWeekGridBounds({ availabilities, appointments: [{ startMinute: 600, endMinute: 615 }] })
        .hourHeightEm,
    ).toBe(8);
    expect(
      computeWeekGridBounds({ availabilities, appointments: [{ startMinute: 600, endMinute: 630 }] })
        .hourHeightEm,
    ).toBe(4);
  });

  it("fin de journée à 24:00 acceptée", () => {
    expect(
      computeWeekGridBounds({
        availabilities: [{ startLocal: "20:00", endLocal: "24:00" }],
        appointments: [],
      }),
    ).toMatchObject({ startMinute: 1200, endMinute: 1440 });
  });
});

describe("nombre de lignes d'un bloc (maquette 2.4, critère 7 bis)", () => {
  it("heure de 4 em : moins de 45 min → 1 ligne, 45 à 59 min → 2, 60 min et plus → 3", () => {
    const lines = (minutes: number) => getWeekBlockLineCount(minutes, 4);
    expect([30, 40, 44].map(lines)).toEqual([1, 1, 1]);
    expect([45, 50, 59].map(lines)).toEqual([2, 2, 2]);
    expect([60, 90, 120].map(lines)).toEqual([3, 3, 3]);
  });

  it("heure de 8 em : moins de 25 min → 1 ligne, 25 à 29 min → 2, 30 min et plus → 3", () => {
    const lines = (minutes: number) => getWeekBlockLineCount(minutes, 8);
    expect([5, 15, 20, 24].map(lines)).toEqual([1, 1, 1, 1]);
    expect([25, 29].map(lines)).toEqual([2, 2]);
    expect([30, 45, 60].map(lines)).toEqual([3, 3, 3]);
  });

  it("une durée nulle tient sur une ligne", () => {
    expect(getWeekBlockLineCount(0, 4)).toBe(1);
    expect(getWeekBlockLineCount(0, 8)).toBe(1);
  });
});

describe("blocs qui se chevauchent (CA5)", () => {
  const extent = getMinBlockExtentMin(4);

  it("hauteur minimale de 24 px : 22,5 min (heure de 4 em), 11,25 min (8 em)", () => {
    expect(getMinBlockExtentMin(4)).toBe(22.5);
    expect(getMinBlockExtentMin(8)).toBe(11.25);
  });

  it("blocs séparés : une colonne chacun", () => {
    expect(
      layoutWeekBlocks(
        [
          { id: "b", startMinute: 600, endMinute: 660, isCancelled: false },
          { id: "a", startMinute: 540, endMinute: 600, isCancelled: false },
        ],
        extent,
      ),
    ).toEqual([
      { id: "a", column: 0, columnCount: 1 },
      { id: "b", column: 0, columnCount: 1 },
    ]);
  });

  it("deux blocs à la même heure, un annulé et un actif : l'actif en premier, la largeur partagée", () => {
    expect(
      layoutWeekBlocks(
        [
          { id: "annule", startMinute: 1020, endMinute: 1080, isCancelled: true },
          { id: "actif", startMinute: 1020, endMinute: 1080, isCancelled: false },
        ],
        extent,
      ),
    ).toEqual([
      { id: "actif", column: 0, columnCount: 2 },
      { id: "annule", column: 1, columnCount: 2 },
    ]);
  });

  it("trois blocs qui se chevauchent : trois colonnes", () => {
    expect(
      layoutWeekBlocks(
        [
          { id: "a", startMinute: 600, endMinute: 660, isCancelled: false },
          { id: "b", startMinute: 600, endMinute: 660, isCancelled: true },
          { id: "c", startMinute: 630, endMinute: 690, isCancelled: true },
        ],
        extent,
      ),
    ).toEqual([
      { id: "a", column: 0, columnCount: 3 },
      { id: "b", column: 1, columnCount: 3 },
      { id: "c", column: 2, columnCount: 3 },
    ]);
  });

  it("de proche en proche : une colonne libérée est reprise, le groupe garde son nombre de colonnes", () => {
    expect(
      layoutWeekBlocks(
        [
          { id: "a", startMinute: 540, endMinute: 600, isCancelled: false },
          { id: "b", startMinute: 570, endMinute: 630, isCancelled: false },
          { id: "c", startMinute: 600, endMinute: 660, isCancelled: false },
        ],
        extent,
      ),
    ).toEqual([
      { id: "a", column: 0, columnCount: 2 },
      { id: "b", column: 1, columnCount: 2 },
      { id: "c", column: 0, columnCount: 2 },
    ]);
  });

  it("deux groupes séparés le même jour : chacun son nombre de colonnes", () => {
    expect(
      layoutWeekBlocks(
        [
          { id: "a", startMinute: 540, endMinute: 600, isCancelled: false },
          { id: "b", startMinute: 540, endMinute: 600, isCancelled: true },
          { id: "c", startMinute: 840, endMinute: 900, isCancelled: false },
        ],
        extent,
      ),
    ).toEqual([
      { id: "a", column: 0, columnCount: 2 },
      { id: "b", column: 1, columnCount: 2 },
      { id: "c", column: 0, columnCount: 1 },
    ]);
  });

  it("étendue affichée : un bloc de 5 min, agrandi à 24 px, chevauche le suivant", () => {
    // 10 h 00 – 10 h 05 occupe 22,5 min à l'écran (heure de 4 em) : il touche le bloc de 10 h 15.
    expect(
      layoutWeekBlocks(
        [
          { id: "court", startMinute: 600, endMinute: 605, isCancelled: false },
          { id: "suivant", startMinute: 615, endMinute: 675, isCancelled: false },
        ],
        extent,
      ),
    ).toEqual([
      { id: "court", column: 0, columnCount: 2 },
      { id: "suivant", column: 1, columnCount: 2 },
    ]);
    // Avec une heure de 8 em (11,25 min), ils ne se touchent plus.
    expect(
      layoutWeekBlocks(
        [
          { id: "court", startMinute: 600, endMinute: 605, isCancelled: false },
          { id: "suivant", startMinute: 615, endMinute: 675, isCancelled: false },
        ],
        getMinBlockExtentMin(8),
      ).map((placement) => placement.columnCount),
    ).toEqual([1, 1]);
  });

  it("blocs de 15 min qui se suivent : jamais côte à côte (heure de 8 em)", () => {
    const blocks = [0, 15, 30, 45].map((offset) => ({
      id: `b${offset}`,
      startMinute: 480 + offset,
      endMinute: 495 + offset,
      isCancelled: false,
    }));
    expect(
      layoutWeekBlocks(blocks, getMinBlockExtentMin(8)).every((placement) => placement.columnCount === 1),
    ).toBe(true);
  });
});
