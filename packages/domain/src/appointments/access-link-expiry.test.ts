import { describe, expect, it } from "vitest";
import { getAccessLinkExpiresAt, isAccessLinkValid } from "./access-link-expiry";

// Ticket 021-b, CA3 : un lien personnel expire à la fin de la fenêtre d'accès du rendez-vous (ticket 004).
const at = (iso: string) => new Date(iso);
const appointment = { startsAt: at("2027-01-10T10:00:00Z"), endsAt: at("2027-01-10T11:00:00Z") };

describe("fin de validité d'un lien personnel", () => {
  it("30 minutes après la fin du rendez-vous, avec les réglages par défaut", () => {
    expect(getAccessLinkExpiresAt(appointment)).toEqual(at("2027-01-10T11:30:00Z"));
  });

  it("suit les réglages de la fenêtre d'accès", () => {
    const settings = { opensBeforeStartMin: 15, closesAfterEndMin: 0 };
    expect(getAccessLinkExpiresAt(appointment, settings)).toEqual(at("2027-01-10T11:00:00Z"));
    expect(() => getAccessLinkExpiresAt(appointment, { ...settings, closesAfterEndMin: -1 })).toThrow(
      RangeError,
    );
  });

  it("valide jusqu'à la dernière milliseconde, refusé à partir de l'heure d'expiration (comprise)", () => {
    const expiresAt = getAccessLinkExpiresAt(appointment);
    expect(isAccessLinkValid(expiresAt, at("2027-01-10T11:29:59.999Z"))).toBe(true);
    expect(isAccessLinkValid(expiresAt, expiresAt)).toBe(false);
    expect(isAccessLinkValid(expiresAt, at("2027-01-11T00:00:00Z"))).toBe(false);
  });
});
