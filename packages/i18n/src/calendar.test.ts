import { describe, expect, it } from "vitest";
import { formatDayName, formatDayTitle, formatMonthYear, formatWeekdayShort } from "./calendar";

// Mercredi 16 décembre 2026.
const WEDNESDAY = { year: 2026, month: 12, dayOfMonth: 16, weekday: 3 };

describe("jours et mois (ticket 014)", () => {
  it("jour abrégé des cases : « mer. » / « أربعاء » (sans article)", () => {
    expect(formatWeekdayShort(WEDNESDAY, "fr")).toBe("mer.");
    expect(formatWeekdayShort(WEDNESDAY, "ar")).toBe("أربعاء");
    expect(
      [0, 1, 2, 3, 4, 5, 6].map((weekday) => formatWeekdayShort({ ...WEDNESDAY, weekday }, "fr")),
    ).toEqual(["dim.", "lun.", "mar.", "mer.", "jeu.", "ven.", "sam."]);
  });

  it("nom lu du jour : « mercredi 16 décembre » / « الأربعاء 16 دجنبر »", () => {
    expect(formatDayName(WEDNESDAY, "fr")).toBe("mercredi 16 décembre");
    expect(formatDayName(WEDNESDAY, "ar")).toBe("الأربعاء 16 دجنبر");
  });

  it("titre du jour : majuscule en français, « 1er » pour le premier du mois", () => {
    expect(formatDayTitle(WEDNESDAY, "fr")).toBe("Mercredi 16 décembre");
    expect(formatDayTitle({ year: 2027, month: 1, dayOfMonth: 1, weekday: 5 }, "fr")).toBe(
      "Vendredi 1er janvier",
    );
    expect(formatDayTitle({ year: 2027, month: 1, dayOfMonth: 1, weekday: 5 }, "ar")).toBe("الجمعة 1 يناير");
  });

  it("mois et année, noms de mois en usage au Maroc", () => {
    expect(formatMonthYear(WEDNESDAY, "fr")).toBe("Décembre 2026");
    expect(formatMonthYear(WEDNESDAY, "ar")).toBe("دجنبر 2026");
    const arabicMonths = Array.from({ length: 12 }, (_, index) =>
      formatMonthYear({ ...WEDNESDAY, month: index + 1 }, "ar").replace(" 2026", ""),
    );
    expect(arabicMonths).toEqual([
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
    ]);
  });

  it("valeur hors limites : erreur", () => {
    expect(() => formatWeekdayShort({ ...WEDNESDAY, weekday: 7 }, "fr")).toThrow(RangeError);
    expect(() => formatMonthYear({ ...WEDNESDAY, month: 0 }, "fr")).toThrow(RangeError);
  });
});
