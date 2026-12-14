import { describe, expect, it } from "vitest";
import { getUtcOffsetMinutes } from "./time-zone";

// Garde-fou de l'ADR 006 : le Maroc est revenu définitivement à l'heure GMT le 2026-09-20
// (base IANA 2026c et suivantes). Si ce test échoue, la base de fuseaux de Node.js est périmée :
// les heures affichées aux clients seraient fausses d'une heure.
describe("garde-fou des fuseaux (ADR 006)", () => {
  it("Africa/Casablanca est à UTC+0 le 2027-02-15 (pendant le ramadan prévu)", () => {
    expect(getUtcOffsetMinutes("Africa/Casablanca", new Date("2027-02-15T12:00:00Z"))).toBe(0);
  });

  it("Africa/Casablanca est à UTC+0 le 2027-07-01 (en été)", () => {
    expect(getUtcOffsetMinutes("Africa/Casablanca", new Date("2027-07-01T12:00:00Z"))).toBe(0);
  });
});

describe("getUtcOffsetMinutes", () => {
  it("donne +60 pour Paris en hiver et +120 en été", () => {
    expect(getUtcOffsetMinutes("Europe/Paris", new Date("2027-01-15T12:00:00Z"))).toBe(60);
    expect(getUtcOffsetMinutes("Europe/Paris", new Date("2027-07-01T12:00:00Z"))).toBe(120);
  });

  it("donne un décalage négatif à l'ouest (Montréal en hiver : -300)", () => {
    expect(getUtcOffsetMinutes("America/Toronto", new Date("2027-01-15T12:00:00Z"))).toBe(-300);
  });

  it("gère les décalages avec minutes (Inde : +330)", () => {
    expect(getUtcOffsetMinutes("Asia/Kolkata", new Date("2027-01-15T12:00:00Z"))).toBe(330);
  });

  it("donne 0 pour UTC", () => {
    expect(getUtcOffsetMinutes("UTC", new Date("2027-01-15T12:00:00Z"))).toBe(0);
  });

  it("refuse un fuseau inconnu", () => {
    expect(() => getUtcOffsetMinutes("Mars/Olympus", new Date())).toThrow(RangeError);
  });
});

it("essai CI : doit échouer", () => {
  expect(1).toBe(2);
});
