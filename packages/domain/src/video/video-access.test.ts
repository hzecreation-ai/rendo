import { describe, expect, it } from "vitest";
import {
  DEFAULT_VIDEO_ACCESS_SETTINGS,
  checkVideoAccess,
  getVideoAccessWindow,
  isVideoAccessOpen,
} from "./video-access";

const timing = {
  startsAt: new Date("2027-01-10T10:00:00Z"),
  endsAt: new Date("2027-01-10T11:00:00Z"),
};
const at = (iso: string): Date => new Date(iso);

describe("fenêtre d'accès à la visio", () => {
  it("par défaut : de 15 min avant le début à 30 min après la fin", () => {
    expect(DEFAULT_VIDEO_ACCESS_SETTINGS).toEqual({ opensBeforeStartMin: 15, closesAfterEndMin: 30 });
    expect(getVideoAccessWindow(timing)).toEqual({
      opensAt: at("2027-01-10T09:45:00Z"),
      closesAt: at("2027-01-10T11:30:00Z"),
    });
  });

  it.each([
    ["2027-01-10T09:44:59.999Z", false],
    ["2027-01-10T09:45:00Z", true],
    ["2027-01-10T10:30:00Z", true],
    ["2027-01-10T11:29:59.999Z", true],
    ["2027-01-10T11:30:00Z", false],
  ])("à %s, l'accès ouvert vaut %s", (iso, expected) => {
    expect(isVideoAccessOpen(timing, at(iso))).toBe(expected);
  });

  it("les valeurs sont réglables, zéro compris", () => {
    const settings = { opensBeforeStartMin: 0, closesAfterEndMin: 0 };
    expect(isVideoAccessOpen(timing, timing.startsAt, settings)).toBe(true);
    expect(isVideoAccessOpen(timing, at("2027-01-10T09:59:00Z"), settings)).toBe(false);
    expect(isVideoAccessOpen(timing, timing.endsAt, settings)).toBe(false);
  });

  it.each([
    { opensBeforeStartMin: -1, closesAfterEndMin: 30 },
    { opensBeforeStartMin: 15, closesAfterEndMin: Number.NaN },
    { opensBeforeStartMin: Number.POSITIVE_INFINITY, closesAfterEndMin: 30 },
  ])("réglage invalide %o → RangeError", (settings) => {
    expect(() => getVideoAccessWindow(timing, settings)).toThrow(RangeError);
  });

  it("rendez-vous dans 1 an : fermé maintenant", () => {
    expect(isVideoAccessOpen(timing, at("2026-01-10T10:00:00Z"))).toBe(false);
  });
});

describe("vérification d'accès à la salle", () => {
  const video = { ...timing, mode: "VIDEO" as const, status: "CONFIRMED" as const };
  const accessWindow = { opensAt: at("2027-01-10T09:45:00Z"), closesAt: at("2027-01-10T11:30:00Z") };

  it("ouverte pendant la fenêtre pour un rendez-vous en visio non annulé", () => {
    expect(checkVideoAccess(video, at("2027-01-10T10:00:00Z"))).toEqual({ isOpen: true, ...accessWindow });
    expect(checkVideoAccess({ ...video, status: "BOOKED" }, at("2027-01-10T09:50:00Z")).isOpen).toBe(true);
  });

  it("trop tôt : renvoie l'heure d'ouverture", () => {
    expect(checkVideoAccess(video, at("2027-01-10T09:00:00Z"))).toEqual({
      isOpen: false,
      reason: "TOO_EARLY",
      ...accessWindow,
    });
  });

  it("terminé après la fermeture", () => {
    expect(checkVideoAccess(video, at("2027-01-10T11:30:00Z"))).toMatchObject({
      isOpen: false,
      reason: "CLOSED",
    });
  });

  it("annulé : refusé même pendant la fenêtre", () => {
    expect(checkVideoAccess({ ...video, status: "CANCELLED" }, at("2027-01-10T10:00:00Z"))).toMatchObject({
      isOpen: false,
      reason: "CANCELLED",
    });
  });

  it("rendez-vous sur place : refusé", () => {
    expect(checkVideoAccess({ ...video, mode: "IN_PERSON" }, at("2027-01-10T10:00:00Z"))).toMatchObject({
      isOpen: false,
      reason: "NOT_VIDEO",
    });
  });
});
