import { describe, expect, it } from "vitest";
import { formatTimeForClient, formatTimeOfDay, formatTimeZoneLabel } from "./format-time";

const NBSP = " ";
const fr = (hours: number, minutes: string) => `${hours}${NBSP}h${NBSP}${minutes}`;

describe("formatTimeOfDay", () => {
  it("écrit l'heure à la française sur 24 heures (« 9 h 05 », « 18 h 00 »)", () => {
    expect(formatTimeOfDay(new Date("2027-01-19T09:05:00Z"), "Africa/Casablanca", "fr")).toBe(fr(9, "05"));
    expect(formatTimeOfDay(new Date("2027-01-19T17:00:00Z"), "Europe/Paris", "fr")).toBe(fr(18, "00"));
  });

  it("écrit l'heure en arabe avec deux points et des chiffres occidentaux (« 09:05 »)", () => {
    expect(formatTimeOfDay(new Date("2027-01-19T09:05:00Z"), "Africa/Casablanca", "ar")).toBe("09:05");
    expect(formatTimeOfDay(new Date("2027-01-19T17:00:00Z"), "Europe/Paris", "ar")).toBe("18:00");
  });

  it("écrit minuit « 0 h 00 » / « 00:00 »", () => {
    expect(formatTimeOfDay(new Date("2027-01-20T00:00:00Z"), "Africa/Casablanca", "fr")).toBe(fr(0, "00"));
    expect(formatTimeOfDay(new Date("2027-01-20T00:00:00Z"), "Africa/Casablanca", "ar")).toBe("00:00");
  });

  it("gère un fuseau à demi-heure (Inde, UTC+5:30)", () => {
    expect(formatTimeOfDay(new Date("2027-01-19T17:00:00Z"), "Asia/Kolkata", "fr")).toBe(fr(22, "30"));
  });
});

describe("formatTimeZoneLabel", () => {
  it("nomme le fuseau dans la langue de l'interface, chiffres et lettres arabes compris", () => {
    const instant = new Date("2027-01-19T17:00:00Z");
    expect(formatTimeZoneLabel(instant, "Europe/Paris", "fr")).toMatch(/France/);
    expect(formatTimeZoneLabel(instant, "Africa/Casablanca", "fr")).toMatch(/Maroc/);
    expect(formatTimeZoneLabel(instant, "Europe/Paris", "ar")).toMatch(/فرنسا/);
    expect(formatTimeZoneLabel(instant, "Africa/Casablanca", "ar")).toMatch(/المغرب/);
  });
});

describe("formatTimeForClient (CA3, CA4)", () => {
  const instant = new Date("2027-01-19T17:00:00Z");

  it("donne l'heure du client et, en plus, celle du professionnel quand elles diffèrent", () => {
    const display = formatTimeForClient({
      instant,
      clientTimeZone: "Europe/Paris",
      professionalTimeZone: "Africa/Casablanca",
      locale: "fr",
    });
    expect(display.client.timeZone).toBe("Europe/Paris");
    expect(display.client.time).toBe(fr(18, "00"));
    expect(display.professional?.timeZone).toBe("Africa/Casablanca");
    expect(display.professional?.time).toBe(fr(17, "00"));
    expect(display.professional?.dayOffset).toBe(0);
  });

  it("fait de même en arabe", () => {
    const display = formatTimeForClient({
      instant,
      clientTimeZone: "Europe/Paris",
      professionalTimeZone: "Africa/Casablanca",
      locale: "ar",
    });
    expect(display.client.time).toBe("18:00");
    expect(display.professional?.time).toBe("17:00");
    expect(display.professional?.zoneLabel).toMatch(/المغرب/);
  });

  it("ne donne qu'une heure quand le client est dans le fuseau du professionnel", () => {
    const display = formatTimeForClient({
      instant,
      clientTimeZone: "Africa/Casablanca",
      professionalTimeZone: "Africa/Casablanca",
      locale: "fr",
    });
    expect(display.client.time).toBe(fr(17, "00"));
    expect(display.professional).toBeNull();
  });

  it("ne donne qu'une heure quand un autre fuseau a la même heure à cet instant (Londres en hiver)", () => {
    const display = formatTimeForClient({
      instant,
      clientTimeZone: "Europe/London",
      professionalTimeZone: "Africa/Casablanca",
      locale: "fr",
    });
    expect(display.client.timeZone).toBe("Europe/London");
    expect(display.professional).toBeNull();
  });

  it("se replie sur le fuseau du professionnel si le fuseau du navigateur est invalide (CA4)", () => {
    const display = formatTimeForClient({
      instant,
      clientTimeZone: "Pas/UnFuseau",
      professionalTimeZone: "Africa/Casablanca",
      locale: "ar",
    });
    expect(display.client.timeZone).toBe("Africa/Casablanca");
    expect(display.client.time).toBe("17:00");
    expect(display.professional).toBeNull();
  });

  it("signale un jour différent : la veille à Montréal (-1), le lendemain à Paris (+1)", () => {
    // Mardi 19 janvier 2027, 2 h au Maroc = lundi 18, 21 h à Montréal.
    const earlyMorning = formatTimeForClient({
      instant: new Date("2027-01-19T02:00:00Z"),
      clientTimeZone: "America/Toronto",
      professionalTimeZone: "Africa/Casablanca",
      locale: "fr",
    });
    expect(earlyMorning.client.time).toBe(fr(21, "00"));
    expect(earlyMorning.professional?.dayOffset).toBe(-1);
    // Mardi 19 janvier 2027, 23 h au Maroc = mercredi 20, minuit à Paris.
    const lateEvening = formatTimeForClient({
      instant: new Date("2027-01-19T23:00:00Z"),
      clientTimeZone: "Europe/Paris",
      professionalTimeZone: "Africa/Casablanca",
      locale: "fr",
    });
    expect(lateEvening.client.time).toBe(fr(0, "00"));
    expect(lateEvening.professional?.dayOffset).toBe(1);
  });
});
