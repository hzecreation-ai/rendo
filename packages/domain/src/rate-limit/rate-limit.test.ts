import { describe, expect, it } from "vitest";
import {
  ADMIN_CODE_RATE_LIMITS,
  BOOKING_RATE_LIMITS,
  WA_AUTH_DAILY_CAP_DEFAULT,
  WA_AUTH_FOREIGN_DAILY_CAP_RULE,
  WHATSAPP_CODE_RATE_LIMITS,
  PRO_LOGIN_RATE_LIMITS,
  type RateLimitRule,
  decideRateLimit,
  rateLimitWindowEnd,
  rateLimitWindowStart,
  readWaAuthDailyCap,
  waAuthCapAlert,
  waAuthDailyCapRule,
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
      sendCodePerEmailDay: { name: "pro-login-send-email-day", limit: 10, windowMs: 86_400_000 },
      sendCodePerIp: { name: "pro-login-send-ip", limit: 20, windowMs: 900_000 },
      verifyCodePerIp: { name: "pro-login-verify-ip", limit: 60, windowMs: 900_000 },
    });
  });

  it("règles du second facteur de l'administration (ticket 059-g) : valeurs notées dans le ticket", () => {
    expect(ADMIN_CODE_RATE_LIMITS).toEqual({
      perAccount: { name: "admin-code-account", limit: 5, windowMs: 900_000 },
      perAccountDay: { name: "admin-code-account-day", limit: 50, windowMs: 86_400_000 },
      perIp: { name: "admin-code-ip", limit: 10, windowMs: 900_000 },
    });
  });

  it("plafond quotidien par adresse e-mail : la même valeur que par numéro WhatsApp (BUG-041)", () => {
    const { limit, windowMs } = WHATSAPP_CODE_RATE_LIMITS.sendCodePerPhoneDay;
    expect(PRO_LOGIN_RATE_LIMITS.sendCodePerEmailDay).toMatchObject({ limit, windowMs });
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

describe("codes de connexion WhatsApp (ticket 027-a, CA5)", () => {
  const MINUTE = 60 * 1000;
  const DAY = 24 * 60 * MINUTE;

  it("valeurs de l'architecte : 3 / 15 min et 10 / jour par numéro, 10 / 15 min et 15 / jour par adresse IP", () => {
    expect(WHATSAPP_CODE_RATE_LIMITS.sendCodePerPhone).toMatchObject({ limit: 3, windowMs: 15 * MINUTE });
    expect(WHATSAPP_CODE_RATE_LIMITS.sendCodePerPhoneDay).toMatchObject({ limit: 10, windowMs: DAY });
    expect(WHATSAPP_CODE_RATE_LIMITS.sendCodePerIp).toMatchObject({ limit: 10, windowMs: 15 * MINUTE });
    expect(WHATSAPP_CODE_RATE_LIMITS.sendCodePerIpDay).toMatchObject({ limit: 15, windowMs: DAY });
    // Saisie d'un code : la règle de P1 reprise telle quelle (même compteur).
    expect(WHATSAPP_CODE_RATE_LIMITS.verifyCodePerIp).toBe(PRO_LOGIN_RATE_LIMITS.verifyCodePerIp);
  });

  it("règle durable : la limite par adresse IP sur 24 h reste au plus 30 % du plafond général par défaut", () => {
    expect(WHATSAPP_CODE_RATE_LIMITS.sendCodePerIpDay.limit * 10).toBeLessThanOrEqual(
      WA_AUTH_DAILY_CAP_DEFAULT * 3,
    );
  });

  it("les noms des règles sont tous différents (un compteur par règle)", () => {
    const names = [
      PRO_LOGIN_RATE_LIMITS.sendCodePerEmail.name,
      PRO_LOGIN_RATE_LIMITS.sendCodePerEmailDay.name,
      PRO_LOGIN_RATE_LIMITS.sendCodePerIp.name,
      ...Object.values(WHATSAPP_CODE_RATE_LIMITS).map((item) => item.name),
      waAuthDailyCapRule(50).name,
      WA_AUTH_FOREIGN_DAILY_CAP_RULE.name,
    ];
    expect(new Set(names).size).toBe(names.length);
  });

  it("plafond général : 50 par 24 h par défaut, dont 10 vers l'étranger", () => {
    expect(WA_AUTH_DAILY_CAP_DEFAULT).toBe(50);
    expect(waAuthDailyCapRule(WA_AUTH_DAILY_CAP_DEFAULT)).toMatchObject({ limit: 50, windowMs: DAY });
    expect(WA_AUTH_FOREIGN_DAILY_CAP_RULE).toMatchObject({ limit: 10, windowMs: DAY });
  });

  it.each([
    [undefined, 50],
    ["", 50],
    ["120", 120],
    [" 500 ", 500],
    ["0", 50],
    ["-3", 50],
    ["12.5", 50],
    ["beaucoup", 50],
    ["99999999999999999999", 50],
  ])("réglage WA_AUTH_DAILY_CAP « %s » → %i", (value, expected) => {
    expect(readWaAuthDailyCap(value)).toBe(expected);
  });

  it("alerte au journal une fois à 80 % et une fois à 100 %", () => {
    const alerts = Array.from({ length: 60 }, (_, index) => waAuthCapAlert(index + 1, 50));
    expect(alerts.filter(Boolean)).toEqual(["80", "100"]);
    expect(waAuthCapAlert(40, 50)).toBe("80");
    expect(waAuthCapAlert(50, 50)).toBe("100");
    // Plafond minuscule : 80 % et 100 % tombent sur le même envoi, une seule alerte « 100 ».
    expect(waAuthCapAlert(1, 1)).toBe("100");
  });
});
