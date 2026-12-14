import { describe, expect, it } from "vitest";
import { formatTimeForClient } from "./format-time";
import { computeFreeSlots } from "./free-slots";
import { WEEKDAYS_FROM_MONDAY } from "./slot-settings";

// Cas ajoutés par la QA (ticket 003) : changements d'heure dans le fuseau du client ou du professionnel.
// Valeurs recalculées hors de ce module, avec deux sources : `Intl.DateTimeFormat` (offset affiché) et la
// base de fuseaux de Windows (.NET `TimeZoneInfo`), qui concordent.
const NBSP = "\u00a0";
const fr = (hours: number, minutes = "00") => `${hours}${NBSP}h${NBSP}${minutes}`;
const SUNDAY = 0;

function clientView(iso: string, clientTimeZone: string) {
  return formatTimeForClient({
    instant: new Date(iso),
    clientTimeZone,
    professionalTimeZone: "Africa/Casablanca",
    locale: "fr",
  });
}

describe("changement d'heure chez le client, professionnel au Maroc (QA)", () => {
  it("D-01 : Paris passe à l'heure d'été le 28 mars 2027 ; les créneaux de 0 h, 1 h, 2 h au Maroc tombent à 1 h, 3 h, 4 h", () => {
    const slots = computeFreeSlots({
      timeZone: "Africa/Casablanca",
      durationMin: 60,
      weeklyAvailability: [{ weekday: SUNDAY, startLocal: "00:00", endLocal: "03:00", mode: "VIDEO" }],
      appointments: [],
      now: new Date("2027-03-22T12:00:00Z"),
      horizonDays: 7,
    });
    expect(slots.map((slot) => slot.startsAt.toISOString())).toEqual([
      "2027-03-28T00:00:00.000Z",
      "2027-03-28T01:00:00.000Z",
      "2027-03-28T02:00:00.000Z",
    ]);
    expect(slots.map((slot) => clientView(slot.startsAt.toISOString(), "Europe/Paris").client.time)).toEqual([
      fr(1),
      fr(3),
      fr(4),
    ]);
  });

  it("D-02 : Montréal passe à l'heure d'été le 14 mars 2027 (6 h UTC = 1 h ; 7 h UTC = 3 h)", () => {
    expect(clientView("2027-03-14T06:00:00Z", "America/Montreal").client.time).toBe(fr(1));
    expect(clientView("2027-03-14T07:00:00Z", "America/Montreal").client.time).toBe(fr(3));
  });

  it("D-03 : Montréal revient à l'heure d'hiver le 7 novembre 2027 (1 h 30 deux fois, heure du Maroc différente)", () => {
    const first = clientView("2027-11-07T05:30:00Z", "America/Montreal");
    const second = clientView("2027-11-07T06:30:00Z", "America/Montreal");
    expect([first.client.time, first.professional?.time]).toEqual([fr(1, "30"), fr(5, "30")]);
    expect([second.client.time, second.professional?.time]).toEqual([fr(1, "30"), fr(6, "30")]);
  });

  it("D-04 : Paris revient à l'heure d'hiver le 31 octobre 2027 (2 h 30 deux fois)", () => {
    expect(clientView("2027-10-31T00:30:00Z", "Europe/Paris").client.time).toBe(fr(2, "30"));
    expect(clientView("2027-10-31T01:30:00Z", "Europe/Paris").client.time).toBe(fr(2, "30"));
  });

  it("D-05 : la veille à Montréal le dimanche 28 mars, 0 h 30 au Maroc (samedi 20 h 30, déjà à l'heure d'été)", () => {
    const view = clientView("2027-03-28T00:30:00Z", "America/Montreal");
    expect(view.client.time).toBe(fr(20, "30"));
    expect(view.professional?.dayOffset).toBe(-1);
  });
});

describe("changement d'heure chez le professionnel (QA)", () => {
  it("D-06 : professionnel à Toronto, plage 1 h – 4 h le 14 mars 2027 = 2 heures réelles (1 h et 3 h)", () => {
    const slots = computeFreeSlots({
      timeZone: "America/Toronto",
      durationMin: 60,
      weeklyAvailability: [{ weekday: SUNDAY, startLocal: "01:00", endLocal: "04:00", mode: "VIDEO" }],
      appointments: [],
      now: new Date("2027-03-08T12:00:00Z"),
      horizonDays: 7,
    });
    expect(slots.map((slot) => slot.startsAt.toISOString())).toEqual([
      "2027-03-14T06:00:00.000Z",
      "2027-03-14T07:00:00.000Z",
    ]);
  });

  it("D-07 : professionnel à Toronto, plage 1 h – 3 h le 7 novembre 2027 = 3 heures réelles", () => {
    const slots = computeFreeSlots({
      timeZone: "America/Toronto",
      durationMin: 60,
      weeklyAvailability: [{ weekday: SUNDAY, startLocal: "01:00", endLocal: "03:00", mode: "IN_PERSON" }],
      appointments: [],
      now: new Date("2027-11-01T12:00:00Z"),
      horizonDays: 7,
    });
    expect(slots.map((slot) => slot.startsAt.toISOString())).toEqual([
      "2027-11-07T05:00:00.000Z",
      "2027-11-07T06:00:00.000Z",
      "2027-11-07T07:00:00.000Z",
    ]);
  });

  it("D-08 : professionnel très à l'est (Auckland, UTC+13) : le dernier jour est le sien, pas le jour UTC", () => {
    // Maintenant : 18 janvier 2027 12 h UTC = mardi 19, 1 h à Auckland. Horizon d'un jour : 19 janvier 12 h UTC
    // = mercredi 20, 1 h à Auckland. La plage du mercredi 0 h – 1 h (19 janvier 11 h UTC) est dans l'horizon,
    // alors que le 20 janvier n'a pas encore commencé en UTC.
    const slots = computeFreeSlots({
      timeZone: "Pacific/Auckland",
      durationMin: 60,
      weeklyAvailability: [{ weekday: 3, startLocal: "00:00", endLocal: "01:00", mode: "VIDEO" }],
      appointments: [],
      now: new Date("2027-01-18T12:00:00Z"),
      minNoticeMin: 0,
      horizonDays: 1,
    });
    expect(slots.map((slot) => slot.startsAt.toISOString())).toEqual(["2027-01-19T11:00:00.000Z"]);
  });
});

describe("semaine du lundi (S-012, QA)", () => {
  it("D-09 : l'ordre d'affichage va du lundi au dimanche, sept jours distincts", () => {
    expect(WEEKDAYS_FROM_MONDAY).toEqual([1, 2, 3, 4, 5, 6, 0]);
  });
});
