import { describe, expect, it } from "vitest";
import {
  BOOKING_RATE_LIMITS,
  PRO_LOGIN_RATE_LIMITS,
  type RateLimitRule,
  decideRateLimit,
  rateLimitWindowEnd,
  rateLimitWindowStart,
} from "./rate-limit";

const rule: RateLimitRule = { name: "test", limit: 3, windowMs: 15 * 60 * 1000 };

describe("limitation de débit", () => {
  it("découpe le temps en fenêtres fixes alignées sur l'heure UTC", () => {
    const now = new Date("2026-12-15T10:07:30Z");
    expect(rateLimitWindowStart(now, rule).toISOString()).toBe("2026-12-15T10:00:00.000Z");
    expect(rateLimitWindowEnd(now, rule).toISOString()).toBe("2026-12-15T10:15:00.000Z");
  });

  it("un instant pile au début d'une fenêtre lui appartient", () => {
    const now = new Date("2026-12-15T10:15:00Z");
    expect(rateLimitWindowStart(now, rule).toISOString()).toBe("2026-12-15T10:15:00.000Z");
  });

  it("permet jusqu'à la limite comprise", () => {
    const now = new Date("2026-12-15T10:07:30Z");
    expect(decideRateLimit(1, now, rule)).toEqual({ isAllowed: true, retryAfterMs: 0 });
    expect(decideRateLimit(3, now, rule)).toEqual({ isAllowed: true, retryAfterMs: 0 });
  });

  it("refuse au-delà et dit combien de temps attendre (jusqu'à la fin de la fenêtre)", () => {
    const now = new Date("2026-12-15T10:07:30Z");
    expect(decideRateLimit(4, now, rule)).toEqual({ isAllowed: false, retryAfterMs: 7.5 * 60 * 1000 });
  });

  it.each([
    [{ name: "x", limit: 3, windowMs: 0 }],
    [{ name: "x", limit: 3, windowMs: -1 }],
    [{ name: "x", limit: 3, windowMs: 1.5 }],
    [{ name: "x", limit: 0, windowMs: 1000 }],
  ])("refuse une règle invalide %o", (invalidRule) => {
    expect(() => decideRateLimit(1, new Date(), invalidRule)).toThrow(RangeError);
  });

  it("règles de la connexion du professionnel (ticket 008) : valeurs notées dans le ticket", () => {
    expect(PRO_LOGIN_RATE_LIMITS).toEqual({
      sendCodePerEmail: { name: "pro-login-send-email", limit: 5, windowMs: 900_000 },
      sendCodePerIp: { name: "pro-login-send-ip", limit: 20, windowMs: 900_000 },
      verifyCodePerIp: { name: "pro-login-verify-ip", limit: 60, windowMs: 900_000 },
    });
  });

  it("règles de la réservation : valeurs de l'architecte du 2026-12-15 (ticket 015, CA8)", () => {
    expect(BOOKING_RATE_LIMITS).toEqual({
      perIp: { name: "booking-ip", limit: 20, windowMs: 900_000 },
      perIpDay: { name: "booking-ip-day", limit: 200, windowMs: 86_400_000 },
      perPhone: { name: "booking-phone", limit: 5, windowMs: 3_600_000 },
      perPhoneDay: { name: "booking-phone-day", limit: 10, windowMs: 86_400_000 },
      perProfessional: { name: "booking-professional", limit: 40, windowMs: 3_600_000 },
    });
  });
});
