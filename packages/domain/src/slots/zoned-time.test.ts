import { describe, expect, it } from "vitest";
import { getCalendarDay, getWeekday, parseLocalTime, zonedWallTimeToInstant } from "./zoned-time";

const day = (isoDate: string): number => Date.parse(`${isoDate}T00:00:00Z`);

describe("parseLocalTime", () => {
  it("lit les heures « HH:MM » en minutes depuis minuit", () => {
    expect(parseLocalTime("00:00")).toBe(0);
    expect(parseLocalTime("09:30")).toBe(570);
    expect(parseLocalTime("23:59")).toBe(1439);
  });

  it("accepte « 24:00 » comme minuit à la fin du jour", () => {
    expect(parseLocalTime("24:00")).toBe(1440);
  });

  it.each(["9:30", "24:01", "12:60", "", "12h30", "25:00"])("refuse « %s »", (value) => {
    expect(() => parseLocalTime(value)).toThrow(RangeError);
  });
});

describe("getCalendarDay et getWeekday", () => {
  it("donne le jour vu dans le fuseau, pas le jour UTC", () => {
    // 2027-01-19 03:00 UTC = lundi 18 janvier 22 h à Montréal.
    const instant = new Date("2027-01-19T03:00:00Z");
    expect(getCalendarDay(instant, "America/Toronto")).toBe(day("2027-01-18"));
    expect(getCalendarDay(instant, "Africa/Casablanca")).toBe(day("2027-01-19"));
    expect(getWeekday(day("2027-01-18"))).toBe(1);
    expect(getWeekday(day("2027-01-17"))).toBe(0);
  });
});

describe("zonedWallTimeToInstant", () => {
  it("convertit une heure du Maroc (UTC+0 toute l'année, y compris pendant le ramadan 2027)", () => {
    expect(zonedWallTimeToInstant(day("2027-02-15"), 17 * 60, "Africa/Casablanca").toISOString()).toBe(
      "2027-02-15T17:00:00.000Z",
    );
  });

  it("convertit une heure de Paris en hiver (UTC+1) et en été (UTC+2)", () => {
    expect(zonedWallTimeToInstant(day("2027-01-19"), 18 * 60, "Europe/Paris").toISOString()).toBe(
      "2027-01-19T17:00:00.000Z",
    );
    expect(zonedWallTimeToInstant(day("2027-07-06"), 19 * 60, "Europe/Paris").toISOString()).toBe(
      "2027-07-06T17:00:00.000Z",
    );
  });

  it("convertit minuit à la fin du jour (1440) en minuit du lendemain", () => {
    expect(zonedWallTimeToInstant(day("2027-01-19"), 1440, "Africa/Casablanca").toISOString()).toBe(
      "2027-01-20T00:00:00.000Z",
    );
  });

  it("avance une heure sautée au passage à l'heure d'été (2 h 30 à Paris → 3 h 30)", () => {
    expect(zonedWallTimeToInstant(day("2027-03-28"), 150, "Europe/Paris").toISOString()).toBe(
      "2027-03-28T01:30:00.000Z",
    );
  });

  it("prend la première des deux heures au retour à l'heure d'hiver (2 h 30 à Paris)", () => {
    expect(zonedWallTimeToInstant(day("2027-10-31"), 150, "Europe/Paris").toISOString()).toBe(
      "2027-10-31T00:30:00.000Z",
    );
  });
});
