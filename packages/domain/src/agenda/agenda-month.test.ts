import { describe, expect, it } from "vitest";
import {
  countAppointmentsByDay,
  formatMonthListDay,
  formatMonthTitle,
  formatMonthWeekdays,
  getMonthWeeks,
} from "./agenda-month";
import { formatAgendaDate } from "./agenda-request";

const day = (iso: string) => Date.parse(`${iso}T00:00:00Z`);
const iso = (value: number | null) => (value === null ? null : formatAgendaDate(value));

describe("getMonthWeeks (grille du mois, lundi à dimanche)", () => {
  it("décembre 2026 : commence un mardi, 5 lignes, cases hors du mois vides", () => {
    const weeks = getMonthWeeks(day("2026-12-17"));
    expect(weeks).toHaveLength(5);
    expect(weeks.every((week) => week.length === 7)).toBe(true);
    expect(weeks[0]!.map(iso)).toEqual([
      null,
      "2026-12-01",
      "2026-12-02",
      "2026-12-03",
      "2026-12-04",
      "2026-12-05",
      "2026-12-06",
    ]);
    expect(weeks[4]!.map(iso)).toEqual([
      "2026-12-28",
      "2026-12-29",
      "2026-12-30",
      "2026-12-31",
      null,
      null,
      null,
    ]);
    expect(weeks.flat().filter((cell) => cell !== null)).toHaveLength(31);
  });

  it("août 2027 : commence un dimanche, 6 lignes", () => {
    const weeks = getMonthWeeks(day("2027-08-01"));
    expect(weeks).toHaveLength(6);
    expect(weeks[0]!.map(iso)).toEqual([null, null, null, null, null, null, "2027-08-01"]);
    expect(iso(weeks[5]![1]!)).toBe("2027-08-31");
  });

  it("février 2027 (28 jours, commence un lundi) : 4 lignes pleines", () => {
    const weeks = getMonthWeeks(day("2027-02-10"));
    expect(weeks).toHaveLength(4);
    expect(iso(weeks[0]![0]!)).toBe("2027-02-01");
    expect(iso(weeks[3]![6]!)).toBe("2027-02-28");
    expect(weeks.flat()).not.toContain(null);
  });

  it("février 2028 (bissextile) : 29 jours, le 29 est un mardi", () => {
    const weeks = getMonthWeeks(day("2028-02-29"));
    const days = weeks.flat().filter((cell) => cell !== null);
    expect(days).toHaveLength(29);
    expect(weeks[4]!.map(iso)).toEqual(["2028-02-28", "2028-02-29", null, null, null, null, null]);
  });
});

describe("countAppointmentsByDay (nombre de rendez-vous du jour, heure du professionnel)", () => {
  // Jeu de données compté à la main : les heures de début de rendez-vous NON annulés (la base exclut déjà les
  // annulés), passés compris. Maroc : UTC+0 ; Paris : UTC+1 en décembre.
  const starts = [
    "2026-12-01T09:00:00Z",
    "2026-12-15T08:00:00Z",
    "2026-12-15T10:00:00Z",
    "2026-12-15T16:00:00Z",
    "2026-12-15T23:30:00Z", // 23 h 30 au Maroc : encore le 15 ; 0 h 30 le 16 à Paris
    "2026-12-31T22:00:00Z",
  ].map((value) => new Date(value));

  it("Maroc : le 1er = 1, le 15 = 4, le 31 = 1, les autres jours n'ont rien", () => {
    const counts = countAppointmentsByDay(starts, "Africa/Casablanca");
    expect(Object.fromEntries([...counts].map(([key, value]) => [iso(key), value]))).toEqual({
      "2026-12-01": 1,
      "2026-12-15": 4,
      "2026-12-31": 1,
    });
    expect(counts.get(day("2026-12-16"))).toBeUndefined();
  });

  it("regroupe dans le fuseau du professionnel, jamais en UTC", () => {
    const counts = countAppointmentsByDay(starts, "Europe/Paris");
    expect(counts.get(day("2026-12-15"))).toBe(3);
    expect(counts.get(day("2026-12-16"))).toBe(1);
    expect(counts.get(day("2026-12-31"))).toBe(1);
  });

  it("aucun rendez-vous : aucun nombre", () => {
    expect(countAppointmentsByDay([], "Africa/Casablanca").size).toBe(0);
  });
});

describe("textes du mois", () => {
  it("titre : « Décembre 2026 » (majuscule en français), « دجنبر 2026 »", () => {
    expect(formatMonthTitle(day("2026-12-15"), "fr")).toEqual({ month: "Décembre", year: "2026" });
    expect(formatMonthTitle(day("2026-12-15"), "ar")).toEqual({ month: "دجنبر", year: "2026" });
    expect(formatMonthTitle(day("2027-02-01"), "fr")).toEqual({ month: "Février", year: "2027" });
  });

  it("en-têtes : nom entier lu, nom court écrit ; en arabe une lettre par jour", () => {
    const fr = formatMonthWeekdays("fr");
    expect(fr.map((item) => item.long)).toEqual([
      "lundi",
      "mardi",
      "mercredi",
      "jeudi",
      "vendredi",
      "samedi",
      "dimanche",
    ]);
    expect(fr[0]!.short).toBe("lun.");
    const ar = formatMonthWeekdays("ar");
    expect(ar.map((item) => item.short)).toEqual(["ن", "ث", "ر", "خ", "ج", "س", "ح"]);
    expect(ar[6]!.long).toBe("الأحد");
  });

  it("ligne du mois en liste : « mardi 15 », « الثلاثاء 15 »", () => {
    expect(formatMonthListDay(day("2026-12-15"), "fr")).toBe("mardi 15");
    expect(formatMonthListDay(day("2026-12-15"), "ar")).toBe("الثلاثاء 15");
  });
});
