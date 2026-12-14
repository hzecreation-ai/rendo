import { describe, expect, it } from "vitest";
import { formatTimeForClient } from "./format-time";
import { computeFreeSlots, type WeeklyAvailabilityRange } from "./free-slots";

// Cas de référence du ticket 003 (CA2), calculés à la main et recopiés dans la partie « Réalisation ».
// Professionnel à Casablanca (UTC+0 toute l'année depuis le 2026-09-20), plage du mardi 17 h – 19 h en visio
// et plage du lundi 10 h – 12 h sur place, rendez-vous de 60 min.
const PROFESSIONAL_TIME_ZONE = "Africa/Casablanca";
const WEEKLY_AVAILABILITY: WeeklyAvailabilityRange[] = [
  { weekday: 2, startLocal: "17:00", endLocal: "19:00", mode: "VIDEO" },
  { weekday: 1, startLocal: "10:00", endLocal: "12:00", mode: "IN_PERSON" },
];
const NBSP = " ";
const fr = (hours: number) => `${hours}${NBSP}h${NBSP}00`;

function firstSlotsFrom(now: string) {
  return computeFreeSlots({
    timeZone: PROFESSIONAL_TIME_ZONE,
    durationMin: 60,
    weeklyAvailability: WEEKLY_AVAILABILITY,
    appointments: [],
    now: new Date(now),
  });
}

function clientTime(instant: Date, clientTimeZone: string, locale: "fr" | "ar" = "fr") {
  return formatTimeForClient({
    instant,
    clientTimeZone,
    professionalTimeZone: PROFESSIONAL_TIME_ZONE,
    locale,
  });
}

describe("cas de référence (CA2)", () => {
  it("hiver : mardi 19 janvier 2027, 17 h au Maroc = 17:00 UTC = 18 h à Paris = 12 h à Montréal", () => {
    const slots = firstSlotsFrom("2027-01-18T08:00:00Z");
    // Lundi 18 : 10 h et 11 h sont à moins de 4 h de 8 h → retirés. Premier créneau : mardi 17 h.
    expect(slots[0]).toEqual({
      startsAt: new Date("2027-01-19T17:00:00Z"),
      endsAt: new Date("2027-01-19T18:00:00Z"),
      mode: "VIDEO",
    });
    const instant = slots[0]!.startsAt;

    const paris = clientTime(instant, "Europe/Paris");
    expect([paris.client.time, paris.professional?.time]).toEqual([fr(18), fr(17)]);
    const parisAr = clientTime(instant, "Europe/Paris", "ar");
    expect([parisAr.client.time, parisAr.professional?.time]).toEqual(["18:00", "17:00"]);

    const montreal = clientTime(instant, "America/Montreal");
    expect([montreal.client.time, montreal.professional?.time]).toEqual([fr(12), fr(17)]);
    const toronto = clientTime(instant, "America/Toronto");
    expect(toronto.client.time).toBe(fr(12));

    const morocco = clientTime(instant, "Africa/Casablanca");
    expect([morocco.client.time, morocco.professional]).toEqual([fr(17), null]);
  });

  it("entre les deux changements d'heure : mardi 16 mars 2027, 17 h au Maroc = 18 h à Paris = 13 h à Montréal", () => {
    // Montréal est passé à l'heure d'été le 14 mars (UTC-4), Paris n'y passe que le 28 mars (encore UTC+1).
    const slots = firstSlotsFrom("2027-03-15T08:00:00Z");
    const tuesday = slots.find((slot) => slot.mode === "VIDEO")!;
    expect(tuesday.startsAt.toISOString()).toBe("2027-03-16T17:00:00.000Z");
    expect(clientTime(tuesday.startsAt, "Europe/Paris").client.time).toBe(fr(18));
    expect(clientTime(tuesday.startsAt, "America/Toronto").client.time).toBe(fr(13));
  });

  it("été : mardi 6 juillet 2027, 17 h au Maroc = 17:00 UTC = 19 h à Paris = 13 h à Montréal", () => {
    const slots = firstSlotsFrom("2027-07-05T08:00:00Z");
    const tuesday = slots.find((slot) => slot.mode === "VIDEO")!;
    expect(tuesday.startsAt.toISOString()).toBe("2027-07-06T17:00:00.000Z");
    const paris = clientTime(tuesday.startsAt, "Europe/Paris");
    expect([paris.client.time, paris.professional?.time]).toEqual([fr(19), fr(17)]);
    expect(clientTime(tuesday.startsAt, "America/Montreal").client.time).toBe(fr(13));
  });

  it("ramadan 2027 : lundi 15 février, 10 h sur place au Maroc = 10:00 UTC (plus de changement d'heure)", () => {
    const slots = firstSlotsFrom("2027-02-14T08:00:00Z");
    expect(slots[0]).toEqual({
      startsAt: new Date("2027-02-15T10:00:00Z"),
      endsAt: new Date("2027-02-15T11:00:00Z"),
      mode: "IN_PERSON",
    });
    expect(clientTime(slots[0]!.startsAt, "Europe/Paris").client.time).toBe(fr(11));
  });
});
