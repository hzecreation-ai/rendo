import { describe, expect, it } from "vitest";
import type { AppointmentStatus } from "../appointments/appointment-status";
import { getVideoJoinState, isVideoOpeningDayBefore } from "./video-join";

const MINUTE_MS = 60_000;
const START = new Date("2027-01-13T16:00:00Z");
const END = new Date("2027-01-13T17:00:00Z");
const OPENS_AT = new Date("2027-01-13T15:45:00Z");
const CLOSES_AT = new Date("2027-01-13T17:30:00Z");

function appointment(overrides: { mode?: "VIDEO" | "IN_PERSON"; status?: AppointmentStatus } = {}) {
  return {
    startsAt: START,
    endsAt: END,
    mode: overrides.mode ?? "VIDEO",
    status: overrides.status ?? "BOOKED",
  };
}

const at = (base: Date, deltaMin: number) => new Date(base.getTime() + deltaMin * MINUTE_MS);

describe("bouton « Rejoindre la visio » (ticket 022-d, critère 14 de la maquette)", () => {
  it("la veille : heure d'ouverture annoncée, délai jusqu'à l'ouverture", () => {
    const now = at(OPENS_AT, -24 * 60);
    expect(getVideoJoinState(appointment(), now)).toEqual({
      kind: "OPENS_LATER",
      opensAt: OPENS_AT,
      msUntilOpen: 24 * 60 * MINUTE_MS,
      msUntilClose: (24 * 60 + 105) * MINUTE_MS,
    });
  });

  it("une minute avant l'ouverture : pas encore de bouton", () => {
    expect(getVideoJoinState(appointment(), at(OPENS_AT, -1))).toMatchObject({
      kind: "OPENS_LATER",
      msUntilOpen: MINUTE_MS,
    });
  });

  it.each([
    ["à l'ouverture (15 min avant le début)", OPENS_AT],
    ["au début", START],
    ["à la fin", END],
    ["une minute avant la fermeture", at(CLOSES_AT, -1)],
  ])("%s : « Rejoindre la visio »", (_label, now) => {
    expect(getVideoJoinState(appointment(), now)).toEqual({ kind: "OPEN", closesAt: CLOSES_AT });
  });

  it("à la fermeture (30 min après la fin) et après : plus rien", () => {
    expect(getVideoJoinState(appointment(), CLOSES_AT)).toBeNull();
    expect(getVideoJoinState(appointment(), at(CLOSES_AT, 60))).toBeNull();
  });

  it("confirmé : même règle que réservé (le statut ne change rien)", () => {
    expect(getVideoJoinState(appointment({ status: "CONFIRMED" }), START)).toMatchObject({ kind: "OPEN" });
  });

  it("annulé ou sur place : jamais de bouton ni d'annonce", () => {
    for (const now of [at(OPENS_AT, -60), START]) {
      expect(getVideoJoinState(appointment({ status: "CANCELLED" }), now)).toBeNull();
      expect(getVideoJoinState(appointment({ mode: "IN_PERSON" }), now)).toBeNull();
    }
  });
});

describe("ouverture la veille (revue + QA, M1)", () => {
  const TZ = "Africa/Casablanca";
  it.each([
    ["00 h 00", "2027-01-13T00:00:00Z", true],
    ["00 h 14", "2027-01-13T00:14:00Z", true],
    ["00 h 15 (ouverture à minuit pile)", "2027-01-13T00:15:00Z", false],
    ["16 h 00", "2027-01-13T16:00:00Z", false],
  ])("rendez-vous à %s", (_label, iso, expected) => {
    const startsAt = new Date(iso);
    const opensAt = new Date(startsAt.getTime() - 15 * MINUTE_MS);
    expect(isVideoOpeningDayBefore({ startsAt }, opensAt, TZ)).toBe(expected);
  });
});
