import { describe, expect, it } from "vitest";
import { computeFreeSlots, type FreeSlot, type WeeklyAvailabilityRange } from "../slots/free-slots";
import { buildSlotPicker, calendarDateOf, isMoroccoTimeZone, periodOf } from "./slot-picker";

const CASABLANCA = "Africa/Casablanca";
const HOUR_MS = 60 * 60 * 1000;

/** Créneau libre d'une heure, en visio par défaut. */
function slot(iso: string, mode: FreeSlot["mode"] = "VIDEO"): FreeSlot {
  const startsAt = new Date(iso);
  return { startsAt, endsAt: new Date(startsAt.getTime() + HOUR_MS), mode };
}

describe("buildSlotPicker : bande de jours (CA1 ter)", () => {
  // Mardi 15 décembre 2026, 14 h au Maroc (GMT, UTC+0).
  const now = new Date("2026-12-15T14:00:00Z");

  it("commence aujourd'hui (date du Maroc) et finit au dernier jour de l'horizon de 30 jours", () => {
    const picker = buildSlotPicker({ freeSlots: [slot("2026-12-16T09:00:00Z")], timeZone: CASABLANCA, now });
    expect(picker.days[0]).toMatchObject({ isoDate: "2026-12-15", weekday: 2, dayOfMonth: 15, month: 12 });
    expect(picker.days.at(-1)?.isoDate).toBe("2027-01-14");
    expect(picker.days).toHaveLength(31);
    // Jours consécutifs, sans trou ni doublon (passage d'année compris).
    expect(picker.days.map((day) => day.isoDate)).toContain("2027-01-01");
    expect(new Set(picker.days.map((day) => day.isoDate)).size).toBe(31);
  });

  it("compte les heures libres de chaque jour ; un jour sans heure vaut 0", () => {
    const picker = buildSlotPicker({
      freeSlots: [slot("2026-12-16T09:00:00Z"), slot("2026-12-16T10:00:00Z"), slot("2026-12-18T09:00:00Z")],
      timeZone: CASABLANCA,
      now,
    });
    const counts = Object.fromEntries(picker.days.slice(0, 4).map((day) => [day.isoDate, day.freeSlotCount]));
    expect(counts).toEqual({ "2026-12-15": 0, "2026-12-16": 2, "2026-12-17": 0, "2026-12-18": 1 });
  });

  it("le jour choisi à l'ouverture est le premier qui a au moins une heure libre, même lointain", () => {
    const picker = buildSlotPicker({
      freeSlots: [slot("2027-01-08T09:00:00Z"), slot("2027-01-04T15:00:00Z", "IN_PERSON")],
      timeZone: CASABLANCA,
      now,
    });
    expect(picker.selectedDay?.isoDate).toBe("2027-01-04");
    expect(picker.periods).toEqual([
      {
        period: "AFTERNOON",
        slots: [{ startsAt: new Date("2027-01-04T15:00:00Z"), mode: "IN_PERSON", minutesOfDay: 900 }],
      },
    ]);
  });

  it("jour demandé dans la bande : choisi, même s'il n'a plus d'heure libre (retour de C2, CA5 bis)", () => {
    const freeSlots = [slot("2026-12-16T09:00:00Z"), slot("2026-12-18T09:00:00Z")];
    expect(
      buildSlotPicker({ freeSlots, timeZone: CASABLANCA, now, requestedDate: "2026-12-18" }).selectedDay
        ?.isoDate,
    ).toBe("2026-12-18");
    const emptyDay = buildSlotPicker({ freeSlots, timeZone: CASABLANCA, now, requestedDate: "2026-12-17" });
    expect(emptyDay.selectedDay?.isoDate).toBe("2026-12-17");
    expect(emptyDay.periods).toEqual([]);
  });

  it("jour demandé hors de la bande (passé, trop loin) : le premier jour libre", () => {
    const freeSlots = [slot("2026-12-16T09:00:00Z")];
    for (const requestedDate of ["2026-12-14", "2027-01-15", "2030-01-01"]) {
      expect(
        buildSlotPicker({ freeSlots, timeZone: CASABLANCA, now, requestedDate }).selectedDay?.isoDate,
      ).toBe("2026-12-16");
    }
  });

  it("aucune heure libre sur 30 jours : aucun jour choisi, aucune heure (CA5), même avec un jour demandé", () => {
    const picker = buildSlotPicker({ freeSlots: [], timeZone: CASABLANCA, now, requestedDate: "2026-12-16" });
    expect(picker.selectedDay).toBeNull();
    expect(picker.periods).toEqual([]);
    expect(picker.days).toHaveLength(31);
  });

  it("horizon réglable", () => {
    const picker = buildSlotPicker({ freeSlots: [], timeZone: CASABLANCA, now, horizonDays: 2 });
    expect(picker.days.map((day) => day.isoDate)).toEqual(["2026-12-15", "2026-12-16", "2026-12-17"]);
  });
});

describe("buildSlotPicker : heures du jour choisi (CA4, CA10)", () => {
  it("rangées en matin, après-midi, soir ; les moments vides n'apparaissent pas ; mode de chaque heure", () => {
    const now = new Date("2026-12-15T05:00:00Z");
    const picker = buildSlotPicker({
      freeSlots: [
        slot("2026-12-15T18:00:00Z"),
        slot("2026-12-15T09:00:00Z"),
        slot("2026-12-15T11:30:00Z", "IN_PERSON"),
        slot("2026-12-15T19:00:00Z", "IN_PERSON"),
      ],
      timeZone: CASABLANCA,
      now,
    });
    expect(picker.periods.map((group) => group.period)).toEqual(["MORNING", "EVENING"]);
    expect(picker.periods[0]?.slots.map((item) => [item.minutesOfDay, item.mode])).toEqual([
      [540, "VIDEO"],
      [690, "IN_PERSON"],
    ]);
    expect(picker.periods[1]?.slots.map((item) => [item.minutesOfDay, item.mode])).toEqual([
      [1080, "VIDEO"],
      [1140, "IN_PERSON"],
    ]);
  });

  it("limites des moments : 11 h 59 le matin, 12 h l'après-midi, 17 h 59 l'après-midi, 18 h le soir", () => {
    expect([0, 719, 720, 1079, 1080, 1439].map(periodOf)).toEqual([
      "MORNING",
      "MORNING",
      "AFTERNOON",
      "AFTERNOON",
      "EVENING",
      "EVENING",
    ]);
  });

  it("50 heures le même jour : toutes rendues, dans l'ordre", () => {
    const now = new Date("2026-12-15T00:00:00Z");
    const weekly: WeeklyAvailabilityRange[] = [
      { weekday: 6, startLocal: "08:00", endLocal: "20:30", mode: "VIDEO" },
    ];
    const freeSlots = computeFreeSlots({
      timeZone: CASABLANCA,
      durationMin: 15,
      weeklyAvailability: weekly,
      appointments: [],
      now,
    });
    const picker = buildSlotPicker({ freeSlots, timeZone: CASABLANCA, now });
    expect(picker.selectedDay?.isoDate).toBe("2026-12-19");
    const all = picker.periods.flatMap((group) => group.slots.map((item) => item.minutesOfDay));
    expect(all).toHaveLength(50);
    expect(all).toEqual([...all].sort((a, b) => a - b));
  });
});

describe("buildSlotPicker : heure du Maroc, quel que soit le fuseau du client (CA2, CA9)", () => {
  it("23 h 30 à Paris (22 h 30 au Maroc) : la bande commence au jour du Maroc", () => {
    // Le calcul ne reçoit jamais le fuseau du navigateur : seul compte celui du professionnel.
    const now = new Date("2026-12-15T22:30:00Z");
    const picker = buildSlotPicker({ freeSlots: [slot("2026-12-16T09:00:00Z")], timeZone: CASABLANCA, now });
    expect(picker.days[0]?.isoDate).toBe("2026-12-15");
  });

  it("autre fuseau du professionnel : jours et heures dans ce fuseau", () => {
    // 23 h 30 UTC = 0 h 30 le lendemain à Paris (UTC+1 en hiver).
    const now = new Date("2026-12-15T23:30:00Z");
    const picker = buildSlotPicker({
      freeSlots: [slot("2026-12-16T08:00:00Z")],
      timeZone: "Europe/Paris",
      now,
    });
    expect(picker.days[0]?.isoDate).toBe("2026-12-16");
    expect(picker.periods[0]?.slots[0]?.minutesOfDay).toBe(9 * 60);
  });
});

describe("isMoroccoTimeZone (CA10)", () => {
  it("vrai seulement pour Africa/Casablanca et Africa/El_Aaiun", () => {
    expect(isMoroccoTimeZone("Africa/Casablanca")).toBe(true);
    expect(isMoroccoTimeZone("Africa/El_Aaiun")).toBe(true);
    for (const other of ["Europe/Paris", "UTC", "Africa/Algiers", "Etc/GMT", ""]) {
      expect(isMoroccoTimeZone(other), other).toBe(false);
    }
  });
});

describe("date du calendrier d'un instant (ticket 015)", () => {
  it("prend le jour du fuseau, pas celui de l'UTC", () => {
    expect(calendarDateOf(new Date("2026-12-16T09:00:00Z"), "Africa/Casablanca")).toEqual({
      isoDate: "2026-12-16",
      year: 2026,
      month: 12,
      dayOfMonth: 16,
      weekday: 3,
    });
    expect(calendarDateOf(new Date("2026-12-16T23:30:00Z"), "Europe/Paris").isoDate).toBe("2026-12-17");
  });
});
