import { describe, expect, it } from "vitest";
import {
  MAX_VIDEO_PRESENCE_MIN,
  checkVideoEntryTiming,
  countVideoParticipantMinutes,
  hasRoomForRole,
} from "./video-room-entry";

const START = new Date("2026-12-17T15:00:00Z");
const END = new Date("2026-12-17T16:00:00Z");
const MIN = 60_000;

function appointment(overrides: Partial<Parameters<typeof checkVideoEntryTiming>[0]> = {}) {
  return { startsAt: START, endsAt: END, mode: "VIDEO" as const, status: "BOOKED" as const, ...overrides };
}

describe("fenêtre d'entrée dans la salle (ticket 022-b, CA1)", () => {
  it("ouverte de 15 min avant le début (compris) à 30 min après la fin (exclu)", () => {
    expect(checkVideoEntryTiming(appointment(), new Date(START.getTime() - 15 * MIN))).toMatchObject({
      isAllowed: true,
    });
    expect(checkVideoEntryTiming(appointment(), new Date(END.getTime() + 30 * MIN - 1))).toMatchObject({
      isAllowed: true,
    });
  });

  it("trop tôt : rend l'heure d'ouverture (instant, jamais converti)", () => {
    const check = checkVideoEntryTiming(appointment(), new Date(START.getTime() - 15 * MIN - 1));
    expect(check).toEqual({
      isAllowed: false,
      reason: "TOO_EARLY",
      opensAt: new Date("2026-12-17T14:45:00Z"),
      closesAt: new Date("2026-12-17T16:30:00Z"),
    });
  });

  it("fermée à fin + 30 min : ENDED", () => {
    expect(checkVideoEntryTiming(appointment(), new Date(END.getTime() + 30 * MIN))).toMatchObject({
      isAllowed: false,
      reason: "ENDED",
    });
  });

  it("annulé ou sur place : refusé même pendant la fenêtre ; confirmé : accepté", () => {
    const during = new Date(START.getTime() + 5 * MIN);
    expect(checkVideoEntryTiming(appointment({ status: "CANCELLED" }), during)).toMatchObject({
      reason: "CANCELLED",
    });
    expect(checkVideoEntryTiming(appointment({ mode: "IN_PERSON" }), during)).toMatchObject({
      reason: "NOT_VIDEO",
    });
    expect(checkVideoEntryTiming(appointment({ status: "CONFIRMED" }), during).isAllowed).toBe(true);
  });

  it("séance de 3 h : ouverte jusqu'à fin + 30 min", () => {
    const longOne = appointment({ endsAt: new Date(START.getTime() + 180 * MIN) });
    expect(checkVideoEntryTiming(longOne, new Date(START.getTime() + 200 * MIN)).isAllowed).toBe(true);
    expect(checkVideoEntryTiming(longOne, new Date(START.getTime() + 210 * MIN)).isAllowed).toBe(false);
  });
});

describe("place dans la salle (ticket 022-b, CA2)", () => {
  it("salle vide ou avec l'autre personne : on entre", () => {
    expect(hasRoomForRole([], "client")).toBe(true);
    expect(hasRoomForRole(["professional"], "client")).toBe(true);
    expect(hasRoomForRole(["client"], "professional")).toBe(true);
  });

  it("la même personne revient (reconnexion) même quand la salle est à deux", () => {
    expect(hasRoomForRole(["professional", "client"], "client")).toBe(true);
    expect(hasRoomForRole(["professional", "client"], "professional")).toBe(true);
  });

  it("deux autres personnes déjà là : refus (salle pleine)", () => {
    expect(hasRoomForRole(["professional", "inconnu"], "client")).toBe(false);
  });
});

describe("minutes-participant (ticket 022-b, CA4)", () => {
  const joinedAt = new Date("2026-12-17T15:00:00Z");

  it("arrondies à la minute entamée", () => {
    expect(countVideoParticipantMinutes(joinedAt, new Date(joinedAt.getTime() + 10_000))).toBe(1);
    expect(countVideoParticipantMinutes(joinedAt, new Date(joinedAt.getTime() + 60_000))).toBe(1);
    expect(countVideoParticipantMinutes(joinedAt, new Date(joinedAt.getTime() + 61_000))).toBe(2);
    expect(countVideoParticipantMinutes(joinedAt, new Date(joinedAt.getTime() + 45 * MIN))).toBe(45);
  });

  it("séance de 3 h : 180 minutes", () => {
    expect(countVideoParticipantMinutes(joinedAt, new Date(joinedAt.getTime() + 180 * MIN))).toBe(180);
  });

  it("heure d'entrée absente, égale ou postérieure à la sortie : 0", () => {
    expect(countVideoParticipantMinutes(undefined, joinedAt)).toBe(0);
    expect(countVideoParticipantMinutes(joinedAt, joinedAt)).toBe(0);
    expect(countVideoParticipantMinutes(joinedAt, new Date(joinedAt.getTime() - MIN))).toBe(0);
    expect(countVideoParticipantMinutes(new Date(Number.NaN), joinedAt)).toBe(0);
  });

  it("présence démesurée : plafonnée à 24 h", () => {
    const leftAt = new Date(joinedAt.getTime() + 30 * 24 * 60 * MIN);
    expect(countVideoParticipantMinutes(joinedAt, leftAt)).toBe(MAX_VIDEO_PRESENCE_MIN);
  });
});
