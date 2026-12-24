import type { RateLimitRule } from "@rdv/domain";
import { describe, expect, it, vi } from "vitest";
import {
  type AttachProvenEmailServices,
  type ChangeEmailResult,
  attachProvenEmail,
} from "./attach-proven-email";

// Ticket 027-e (CA2) : fonction partagée `attachProvenEmail`, sans base ni réseau (services simulés).

function fakeServices(overrides: Partial<AttachProvenEmailServices> = {}) {
  const rateLimitCalls: { rule: string; subject: string }[] = [];
  const services: AttachProvenEmailServices = {
    consumeRateLimit: vi.fn(async (rule: RateLimitRule, subject: string) => {
      rateLimitCalls.push({ rule: rule.name, subject });
      return { isAllowed: true, retryAfterMs: 0 };
    }),
    getSignedInAccount: vi.fn(async () => ({ userId: "user-1", hasProvenEmail: false })),
    isEmailTakenByAnother: vi.fn(async () => false),
    issueCode: vi.fn(async (): Promise<string | null> => "482915"),
    sendCodeEmail: vi.fn(async () => {}),
    changeEmail: vi.fn(async (): Promise<ChangeEmailResult> => ({ status: "CHANGED" })),
    ...overrides,
  };
  return { services, rateLimitCalls };
}

const IP = "203.0.113.7";
const send = (email: string) => ({ step: "send" as const, email, clientIp: IP });
const verify = (email: string, code: string) => ({ step: "verify" as const, email, code, clientIp: IP });

describe("attachProvenEmail, premier temps : envoyer le code", () => {
  it("adresse avec majuscules et espaces : code créé et envoyé à l'adresse en minuscules", async () => {
    const { services, rateLimitCalls } = fakeServices();
    const result = await attachProvenEmail(send("  Amine.Chraibi@Example.COM "), services);
    expect(result).toEqual({ ok: true, email: "amine.chraibi@example.com" });
    expect(services.isEmailTakenByAnother).toHaveBeenCalledWith("amine.chraibi@example.com", "user-1");
    expect(services.issueCode).toHaveBeenCalledWith("amine.chraibi@example.com");
    expect(services.sendCodeEmail).toHaveBeenCalledWith("amine.chraibi@example.com", "482915");
    // Compteurs du ticket 008, par adresse IP et par adresse.
    expect(rateLimitCalls).toEqual([
      { rule: "pro-login-send-ip", subject: IP },
      { rule: "pro-login-send-email", subject: "amine.chraibi@example.com" },
      { rule: "pro-login-send-email-day", subject: "amine.chraibi@example.com" },
    ]);
  });

  it.each([
    ["", "EMAIL_EMPTY"],
    ["   ", "EMAIL_EMPTY"],
    ["amine@example", "EMAIL_INVALID"],
    ["amine chraibi@example.com", "EMAIL_INVALID"],
    [`${"a".repeat(250)}@example.com`, "EMAIL_INVALID"],
    // Une adresse qui ne reçoit jamais de courrier ne peut pas être prouvée (ni copier une adresse provisoire).
    ["u-1234@rendo.invalid", "EMAIL_INVALID"],
  ])("adresse « %s » : %s, rien n'est compté ni envoyé", async (email, error) => {
    const { services } = fakeServices();
    expect(await attachProvenEmail(send(email), services)).toEqual({ ok: false, error });
    expect(services.consumeRateLimit).not.toHaveBeenCalled();
    expect(services.issueCode).not.toHaveBeenCalled();
  });

  it("adresse prise par un autre compte : EMAIL_TAKEN, aucun code créé ni envoyé", async () => {
    const { services } = fakeServices({ isEmailTakenByAnother: vi.fn(async () => true) });
    expect(await attachProvenEmail(send("pris@example.com"), services)).toEqual({
      ok: false,
      error: "EMAIL_TAKEN",
    });
    expect(services.issueCode).not.toHaveBeenCalled();
    expect(services.sendCodeEmail).not.toHaveBeenCalled();
  });

  it("le contrôle « déjà prise » passe après la limitation de débit (il ne sert pas à deviner des adresses)", async () => {
    const { services } = fakeServices({
      consumeRateLimit: vi.fn(async () => ({ isAllowed: false, retryAfterMs: 60_000 })),
      isEmailTakenByAnother: vi.fn(async () => true),
    });
    expect(await attachProvenEmail(send("pris@example.com"), services)).toEqual({
      ok: false,
      error: "RATE_LIMITED",
    });
    expect(services.isEmailTakenByAnother).not.toHaveBeenCalled();
  });

  it.each([
    ["quart d'heure", "pro-login-send-email"],
    ["jour (BUG-041)", "pro-login-send-email-day"],
  ])(
    "trop de demandes pour cette adresse, par %s : RATE_LIMITED, aucun code",
    async (_label, blockedRule) => {
      const { services } = fakeServices({
        consumeRateLimit: vi.fn(async (rule: RateLimitRule) => ({
          isAllowed: rule.name !== blockedRule,
          retryAfterMs: 0,
        })),
      });
      expect(await attachProvenEmail(send("a@example.com"), services)).toEqual({
        ok: false,
        error: "RATE_LIMITED",
      });
      expect(services.issueCode).not.toHaveBeenCalled();
    },
  );

  it("adresse prise entre le contrôle et la création du code (Better Auth n'en crée pas) : EMAIL_TAKEN", async () => {
    const { services } = fakeServices({ issueCode: vi.fn(async () => null) });
    expect(await attachProvenEmail(send("a@example.com"), services)).toEqual({
      ok: false,
      error: "EMAIL_TAKEN",
    });
    expect(services.sendCodeEmail).not.toHaveBeenCalled();
  });

  it("envoi refusé : SEND_FAILED", async () => {
    const { services } = fakeServices({
      sendCodeEmail: vi.fn(async () => {
        throw new Error("refus");
      }),
    });
    expect(await attachProvenEmail(send("a@example.com"), services)).toEqual({
      ok: false,
      error: "SEND_FAILED",
    });
  });

  it("sans session : NOT_SIGNED_IN ; compte qui a déjà une adresse prouvée : ALREADY_PROVEN", async () => {
    const signedOut = fakeServices({ getSignedInAccount: vi.fn(async () => null) }).services;
    expect(await attachProvenEmail(send("a@example.com"), signedOut)).toEqual({
      ok: false,
      error: "NOT_SIGNED_IN",
    });
    const proven = fakeServices({
      getSignedInAccount: vi.fn(async () => ({ userId: "user-1", hasProvenEmail: true })),
    }).services;
    expect(await attachProvenEmail(send("a@example.com"), proven)).toEqual({
      ok: false,
      error: "ALREADY_PROVEN",
    });
    expect(proven.issueCode).not.toHaveBeenCalled();
  });

  it("sans session ou adresse déjà prouvée : rien n'est compté, aucun contrôle « déjà prise »", async () => {
    for (const getSignedInAccount of [
      vi.fn(async () => null),
      vi.fn(async () => ({ userId: "user-1", hasProvenEmail: true })),
    ]) {
      const { services } = fakeServices({ getSignedInAccount });
      expect((await attachProvenEmail(send("a@example.com"), services)).ok).toBe(false);
      expect(services.consumeRateLimit).not.toHaveBeenCalled();
      expect(services.isEmailTakenByAnother).not.toHaveBeenCalled();
    }
  });

  it("trop de demandes depuis cette adresse IP : le compteur de l'adresse n'est pas touché", async () => {
    const { services, rateLimitCalls } = fakeServices({
      consumeRateLimit: vi.fn(async (rule: RateLimitRule, subject: string) => {
        rateLimitCalls.push({ rule: rule.name, subject });
        return { isAllowed: false, retryAfterMs: 60_000 };
      }),
    });
    expect(await attachProvenEmail(send("a@example.com"), services)).toEqual({
      ok: false,
      error: "RATE_LIMITED",
    });
    expect(rateLimitCalls).toEqual([{ rule: "pro-login-send-ip", subject: IP }]);
  });

  it("base indisponible : FAILED, sans lever d'erreur", async () => {
    const { services } = fakeServices({
      isEmailTakenByAnother: vi.fn(async () => {
        throw new Error("base");
      }),
    });
    expect(await attachProvenEmail(send("a@example.com"), services)).toEqual({ ok: false, error: "FAILED" });
  });
});

describe("attachProvenEmail, second temps : vérifier le code", () => {
  it("bon code (collé avec une espace, en chiffres arabes) : adresse posée en minuscules", async () => {
    const { services, rateLimitCalls } = fakeServices();
    const result = await attachProvenEmail(verify(" Amine@Example.com", "٤٨٢ ٩١٥"), services);
    expect(result).toEqual({ ok: true, email: "amine@example.com" });
    expect(services.changeEmail).toHaveBeenCalledWith("amine@example.com", "482915");
    expect(rateLimitCalls).toEqual([{ rule: "pro-login-verify-ip", subject: IP }]);
  });

  it("code incomplet : CODE_EMPTY, rien n'est vérifié", async () => {
    const { services } = fakeServices();
    expect(await attachProvenEmail(verify("a@example.com", "48291"), services)).toEqual({
      ok: false,
      error: "CODE_EMPTY",
    });
    expect(services.changeEmail).not.toHaveBeenCalled();
  });

  it.each([
    ["WRONG_CODE", "CODE_INVALID"],
    ["EXPIRED_CODE", "CODE_EXPIRED"],
    ["TOO_MANY_ATTEMPTS", "TOO_MANY_ATTEMPTS"],
    ["EMAIL_TAKEN", "EMAIL_TAKEN"],
    ["NOT_SIGNED_IN", "NOT_SIGNED_IN"],
  ] as const)("refus de Better Auth %s : %s", async (status, error) => {
    const { services } = fakeServices({ changeEmail: vi.fn(async () => ({ status })) });
    expect(await attachProvenEmail(verify("a@example.com", "482915"), services)).toEqual({
      ok: false,
      error,
    });
  });

  it("trop d'essais depuis cette adresse IP : RATE_LIMITED, rien n'est vérifié", async () => {
    const { services } = fakeServices({
      consumeRateLimit: vi.fn(async () => ({ isAllowed: false, retryAfterMs: 0 })),
    });
    expect(await attachProvenEmail(verify("a@example.com", "482915"), services)).toEqual({
      ok: false,
      error: "RATE_LIMITED",
    });
    expect(services.changeEmail).not.toHaveBeenCalled();
  });

  it("adresse déjà prouvée entre les deux temps : ALREADY_PROVEN, jamais remplacée", async () => {
    const { services } = fakeServices({
      getSignedInAccount: vi.fn(async () => ({ userId: "user-1", hasProvenEmail: true })),
    });
    expect(await attachProvenEmail(verify("a@example.com", "482915"), services)).toEqual({
      ok: false,
      error: "ALREADY_PROVEN",
    });
    expect(services.changeEmail).not.toHaveBeenCalled();
  });

  it("erreur imprévue de Better Auth : FAILED", async () => {
    const { services } = fakeServices({
      changeEmail: vi.fn(async () => {
        throw new Error("imprévu");
      }),
    });
    expect(await attachProvenEmail(verify("a@example.com", "482915"), services)).toEqual({
      ok: false,
      error: "FAILED",
    });
  });
});
