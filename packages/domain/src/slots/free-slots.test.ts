import { describe, expect, it } from "vitest";
import { computeFreeSlots, type FreeSlotsInput, type WeeklyAvailabilityRange } from "./free-slots";
import {
  APPOINTMENT_DURATION_CHOICES_MIN,
  BOOKING_HORIZON_DAYS,
  DEFAULT_APPOINTMENT_DURATION_MIN,
  DEFAULT_PROFESSIONAL_TIME_ZONE,
  MIN_BOOKING_NOTICE_MIN,
  WEEKDAYS_FROM_MONDAY,
} from "./slot-settings";

// Lundi 18 janvier 2027, 8 h au Maroc (UTC+0).
const MONDAY_8AM = new Date("2027-01-18T08:00:00Z");
const MONDAY = 1;
const TUESDAY = 2;
const WEDNESDAY = 3;

function range(
  weekday: number,
  startLocal: string,
  endLocal: string,
  mode: WeeklyAvailabilityRange["mode"] = "VIDEO",
): WeeklyAvailabilityRange {
  return { weekday, startLocal, endLocal, mode };
}

function compute(overrides: Partial<FreeSlotsInput>) {
  return computeFreeSlots({
    timeZone: "Africa/Casablanca",
    durationMin: 60,
    weeklyAvailability: [],
    appointments: [],
    now: MONDAY_8AM,
    ...overrides,
  });
}

/** Résumé lisible d'un créneau : « 2027-01-19T09:00 VIDEO ». */
const summary = (slots: ReturnType<typeof computeFreeSlots>) =>
  slots.map((slot) => `${slot.startsAt.toISOString().slice(0, 16)} ${slot.mode}`);

describe("valeurs par défaut fixées par le PO (CA6)", () => {
  it("regroupe durée, durées proposées, délai minimal, horizon, fuseau et premier jour de la semaine", () => {
    expect(DEFAULT_APPOINTMENT_DURATION_MIN).toBe(60);
    expect(APPOINTMENT_DURATION_CHOICES_MIN).toEqual([15, 30, 45, 60, 90, 120]);
    expect(MIN_BOOKING_NOTICE_MIN).toBe(240);
    expect(BOOKING_HORIZON_DAYS).toBe(30);
    expect(DEFAULT_PROFESSIONAL_TIME_ZONE).toBe("Africa/Casablanca");
    expect(WEEKDAYS_FROM_MONDAY[0]).toBe(MONDAY);
  });

  it("applique le délai de 4 h et l'horizon de 30 jours quand ils ne sont pas donnés", () => {
    const slots = compute({ weeklyAvailability: [range(MONDAY, "09:00", "14:00")] });
    // Lundi 18 : 12 h et 13 h seulement (8 h + 4 h) ; puis les lundis suivants jusqu'au 15 février (J+28).
    expect(summary(slots).filter((line) => line.startsWith("2027-01-18"))).toEqual([
      "2027-01-18T12:00 VIDEO",
      "2027-01-18T13:00 VIDEO",
    ]);
    expect(slots.at(-1)?.startsAt.toISOString()).toBe("2027-02-15T13:00:00.000Z");
  });
});

describe("computeFreeSlots", () => {
  it("découpe une plage selon la durée et rend des instants UTC triés", () => {
    const slots = compute({ weeklyAvailability: [range(TUESDAY, "09:00", "12:00")], horizonDays: 2 });
    expect(slots).toEqual([
      {
        startsAt: new Date("2027-01-19T09:00:00Z"),
        endsAt: new Date("2027-01-19T10:00:00Z"),
        mode: "VIDEO",
      },
      {
        startsAt: new Date("2027-01-19T10:00:00Z"),
        endsAt: new Date("2027-01-19T11:00:00Z"),
        mode: "VIDEO",
      },
      {
        startsAt: new Date("2027-01-19T11:00:00Z"),
        endsAt: new Date("2027-01-19T12:00:00Z"),
        mode: "VIDEO",
      },
    ]);
  });

  it("donne à chaque créneau le mode de sa plage : deux plages du même jour en modes différents (CA1)", () => {
    const slots = compute({
      weeklyAvailability: [range(TUESDAY, "14:00", "16:00", "IN_PERSON"), range(TUESDAY, "09:00", "11:00")],
      horizonDays: 2,
    });
    expect(summary(slots)).toEqual([
      "2027-01-19T09:00 VIDEO",
      "2027-01-19T10:00 VIDEO",
      "2027-01-19T14:00 IN_PERSON",
      "2027-01-19T15:00 IN_PERSON",
    ]);
  });

  it("garde un créneau qui finit exactement à la fin de la plage et jette le bout trop court", () => {
    const slots = compute({
      weeklyAvailability: [range(TUESDAY, "09:00", "10:30")],
      durationMin: 45,
      horizonDays: 2,
    });
    expect(summary(slots)).toEqual(["2027-01-19T09:00 VIDEO", "2027-01-19T09:45 VIDEO"]);
    const tooShort = compute({ weeklyAvailability: [range(TUESDAY, "09:00", "10:29")], durationMin: 45 });
    expect(summary(tooShort).slice(0, 1)).toEqual(["2027-01-19T09:00 VIDEO"]);
  });

  it("ne donne aucun créneau pour une plage plus courte que la durée", () => {
    expect(compute({ weeklyAvailability: [range(TUESDAY, "09:00", "09:45")] })).toEqual([]);
  });

  it("ne donne aucun créneau pour une plage vide ou à l'envers", () => {
    expect(
      compute({ weeklyAvailability: [range(TUESDAY, "10:00", "10:00"), range(TUESDAY, "12:00", "11:00")] }),
    ).toEqual([]);
  });

  it("ne donne aucun créneau quand aucune plage n'est définie (état vide)", () => {
    expect(compute({ weeklyAvailability: [] })).toEqual([]);
  });

  it("retire les créneaux pris par un rendez-vous non annulé, même décalé", () => {
    const slots = compute({
      weeklyAvailability: [range(TUESDAY, "09:00", "13:00")],
      horizonDays: 2,
      appointments: [
        {
          startsAt: new Date("2027-01-19T09:00:00Z"),
          endsAt: new Date("2027-01-19T10:00:00Z"),
          status: "BOOKED",
        },
        // Rendez-vous de 30 min à cheval sur deux créneaux (pris avant un changement de durée).
        {
          startsAt: new Date("2027-01-19T11:45:00Z"),
          endsAt: new Date("2027-01-19T12:15:00Z"),
          status: "CONFIRMED",
        },
      ],
    });
    expect(summary(slots)).toEqual(["2027-01-19T10:00 VIDEO"]);
  });

  it("rend libre le créneau d'un rendez-vous annulé", () => {
    const slots = compute({
      weeklyAvailability: [range(TUESDAY, "09:00", "10:00")],
      horizonDays: 2,
      appointments: [
        {
          startsAt: new Date("2027-01-19T09:00:00Z"),
          endsAt: new Date("2027-01-19T10:00:00Z"),
          status: "CANCELLED",
        },
      ],
    });
    expect(summary(slots)).toEqual(["2027-01-19T09:00 VIDEO"]);
  });

  it("ne retire pas un créneau qui touche un rendez-vous sans le chevaucher", () => {
    const slots = compute({
      weeklyAvailability: [range(TUESDAY, "09:00", "11:00")],
      horizonDays: 2,
      appointments: [
        {
          startsAt: new Date("2027-01-19T10:00:00Z"),
          endsAt: new Date("2027-01-19T11:00:00Z"),
          status: "BOOKED",
        },
      ],
    });
    expect(summary(slots)).toEqual(["2027-01-19T09:00 VIDEO"]);
  });

  it("ne donne aucun créneau libre quand tout est pris", () => {
    const slots = compute({
      weeklyAvailability: [range(TUESDAY, "09:00", "11:00")],
      horizonDays: 2,
      appointments: [
        {
          startsAt: new Date("2027-01-19T09:00:00Z"),
          endsAt: new Date("2027-01-19T11:00:00Z"),
          status: "BOOKED",
        },
      ],
    });
    expect(slots).toEqual([]);
  });

  it("garde un créneau qui commence exactement au délai minimal et retire celui juste avant", () => {
    const slots = compute({
      weeklyAvailability: [range(MONDAY, "11:30", "13:30", "IN_PERSON")],
      durationMin: 30,
      horizonDays: 1,
    });
    // 8 h + 4 h = 12 h : 11 h 30 est trop tôt, 12 h est gardé.
    expect(summary(slots)).toEqual([
      "2027-01-18T12:00 IN_PERSON",
      "2027-01-18T12:30 IN_PERSON",
      "2027-01-18T13:00 IN_PERSON",
    ]);
  });

  it("ne propose jamais un créneau passé, même sans délai minimal", () => {
    const slots = compute({
      weeklyAvailability: [range(MONDAY, "06:00", "10:00")],
      minNoticeMin: 0,
      horizonDays: 1,
    });
    expect(summary(slots)).toEqual(["2027-01-18T08:00 VIDEO", "2027-01-18T09:00 VIDEO"]);
  });

  it("va jusqu'au dernier jour de l'horizon, limite comprise", () => {
    // Horizon : lundi 18 janvier 8 h + 30 jours = mercredi 17 février 8 h.
    const slots = compute({ weeklyAvailability: [range(WEDNESDAY, "06:00", "10:00")] });
    expect(summary(slots).slice(-3)).toEqual([
      "2027-02-17T06:00 VIDEO",
      "2027-02-17T07:00 VIDEO",
      "2027-02-17T08:00 VIDEO",
    ]);
    expect(slots).toHaveLength(4 * 4 + 3);
  });

  it("ne donne aucun créneau avec un horizon de 0 jour", () => {
    expect(compute({ weeklyAvailability: [range(MONDAY, "00:00", "24:00")], horizonDays: 0 })).toEqual([]);
  });

  it("gère les plages qui touchent minuit (« 00:00 » de début, « 24:00 » ou « 00:00 » de fin)", () => {
    const slots = compute({
      weeklyAvailability: [
        range(TUESDAY, "22:00", "24:00"),
        range(WEDNESDAY, "00:00", "01:00", "IN_PERSON"),
        range(WEDNESDAY, "23:00", "00:00"),
      ],
      horizonDays: 3,
    });
    expect(summary(slots)).toEqual([
      "2027-01-19T22:00 VIDEO",
      "2027-01-19T23:00 VIDEO",
      "2027-01-20T00:00 IN_PERSON",
      "2027-01-20T23:00 VIDEO",
    ]);
    expect(slots[1]?.endsAt.toISOString()).toBe("2027-01-20T00:00:00.000Z");
  });

  it("accepte des durées extrêmes : 5 minutes et 8 heures", () => {
    const fiveMin = compute({
      weeklyAvailability: [range(TUESDAY, "09:00", "10:00")],
      durationMin: 5,
      horizonDays: 2,
    });
    expect(fiveMin).toHaveLength(12);
    expect(fiveMin.at(-1)?.endsAt.toISOString()).toBe("2027-01-19T10:00:00.000Z");
    const eightHours = compute({
      weeklyAvailability: [range(TUESDAY, "09:00", "17:00"), range(WEDNESDAY, "09:00", "16:59")],
      durationMin: 480,
      horizonDays: 3,
    });
    expect(summary(eightHours)).toEqual(["2027-01-19T09:00 VIDEO"]);
  });

  it("calcule dans le fuseau du professionnel, pas en UTC (professionnel à Paris)", () => {
    const slots = compute({
      timeZone: "Europe/Paris",
      weeklyAvailability: [range(TUESDAY, "09:00", "11:00")],
      horizonDays: 2,
    });
    expect(summary(slots)).toEqual(["2027-01-19T08:00 VIDEO", "2027-01-19T09:00 VIDEO"]);
  });

  it("découpe en durée réelle le jour du passage à l'heure d'été (Paris, 28 mars 2027)", () => {
    // 1 h – 5 h ce jour-là = 3 heures réelles : créneaux à 1 h, 3 h et 4 h, heure de Paris.
    const slots = compute({
      timeZone: "Europe/Paris",
      weeklyAvailability: [range(0, "01:00", "05:00")],
      now: new Date("2027-03-22T12:00:00Z"),
      horizonDays: 7,
    });
    expect(summary(slots)).toEqual([
      "2027-03-28T00:00 VIDEO",
      "2027-03-28T01:00 VIDEO",
      "2027-03-28T02:00 VIDEO",
    ]);
  });

  it("découpe en durée réelle le jour du retour à l'heure d'hiver (Paris, 31 octobre 2027)", () => {
    // 1 h – 4 h ce jour-là = 4 heures réelles : 1 h, 2 h (été), 2 h (hiver), 3 h.
    const slots = compute({
      timeZone: "Europe/Paris",
      weeklyAvailability: [range(0, "01:00", "04:00")],
      now: new Date("2027-10-25T12:00:00Z"),
      horizonDays: 7,
    });
    expect(summary(slots)).toEqual([
      "2027-10-30T23:00 VIDEO",
      "2027-10-31T00:00 VIDEO",
      "2027-10-31T01:00 VIDEO",
      "2027-10-31T02:00 VIDEO",
    ]);
  });

  it("ne rend qu'une fois deux créneaux au même début (plages qui se chevauchent)", () => {
    const slots = compute({
      weeklyAvailability: [range(TUESDAY, "09:00", "10:00"), range(TUESDAY, "09:00", "10:00", "IN_PERSON")],
      horizonDays: 2,
    });
    expect(summary(slots)).toEqual(["2027-01-19T09:00 VIDEO"]);
  });

  it.each([
    ["une durée nulle", { durationMin: 0 }],
    ["une durée non entière", { durationMin: 12.5 }],
    ["un délai négatif", { minNoticeMin: -1 }],
    ["un horizon négatif", { horizonDays: -1 }],
    ["un jour de semaine 7", { weeklyAvailability: [range(7, "09:00", "10:00")] }],
    ["un jour de semaine négatif", { weeklyAvailability: [range(-1, "09:00", "10:00")] }],
    ["une heure mal écrite", { weeklyAvailability: [range(TUESDAY, "9h", "10:00")] }],
    ["un fuseau inconnu", { timeZone: "Mars/Olympus" }],
  ])("refuse %s", (_label, overrides) => {
    expect(() => compute(overrides)).toThrow(RangeError);
  });
});
