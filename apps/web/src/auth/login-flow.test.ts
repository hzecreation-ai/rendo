import type { RateLimitRule } from "@rdv/domain";
import { describe, expect, it, vi } from "vitest";
import {
  INITIAL_LOGIN_STATE,
  type LoginFormState,
  type LoginRequest,
  type LoginServices,
  type SignInResult,
  parseLoginIntent,
  runLoginStep,
} from "./login-flow";

// Ticket 008 : parcours de l'écran P1, sans base ni réseau (services simulés).

function fakeServices(overrides: Partial<LoginServices> = {}) {
  const calls: { rule: string; subject: string }[] = [];
  const services: LoginServices = {
    consumeRateLimit: vi.fn(async (rule: RateLimitRule, subject: string) => {
      calls.push({ rule: rule.name, subject });
      return { isAllowed: true, retryAfterMs: 0 };
    }),
    issueLoginCode: vi.fn(async () => "482915"),
    sendLoginCodeEmail: vi.fn(async () => {}),
    signIn: vi.fn(async (): Promise<SignInResult> => ({ status: "SIGNED_IN", userId: "user-1" })),
    homePathFor: vi.fn(async () => "/pro/profil"),
    ...overrides,
  };
  return { services, rateLimitCalls: calls };
}

const request = (overrides: Partial<LoginRequest>): LoginRequest => ({
  intent: "send",
  email: "",
  code: "",
  clientIp: "203.0.113.7",
  ...overrides,
});

const codeStep: LoginFormState = {
  ...INITIAL_LOGIN_STATE,
  step: "code",
  email: "Nadia.Tazi@example.com",
};

describe("P1, étape 1 : recevoir un code", () => {
  it("adresse vide : message sous le champ, rien n'est envoyé", async () => {
    const { services } = fakeServices();
    const outcome = await runLoginStep(INITIAL_LOGIN_STATE, request({ email: "  " }), services);
    expect(outcome).toEqual({
      kind: "state",
      state: { ...INITIAL_LOGIN_STATE, email: "  ", error: "emptyEmail" },
    });
    expect(services.issueLoginCode).not.toHaveBeenCalled();
  });

  it("adresse incomplète : message sous le champ, texte gardé", async () => {
    const { services } = fakeServices();
    const outcome = await runLoginStep(INITIAL_LOGIN_STATE, request({ email: "nadia@example" }), services);
    expect(outcome).toMatchObject({
      state: { step: "email", email: "nadia@example", error: "invalidEmail" },
    });
    expect(services.consumeRateLimit).not.toHaveBeenCalled();
  });

  it("adresse correcte : code créé et envoyé à l'adresse en minuscules, passage à l'étape 2", async () => {
    const { services, rateLimitCalls } = fakeServices();
    const outcome = await runLoginStep(
      INITIAL_LOGIN_STATE,
      request({ email: " Nadia.Tazi@example.com " }),
      services,
    );
    expect(outcome).toEqual({
      kind: "state",
      state: { ...INITIAL_LOGIN_STATE, step: "code", email: "Nadia.Tazi@example.com", notice: undefined },
    });
    expect(services.issueLoginCode).toHaveBeenCalledWith("nadia.tazi@example.com");
    expect(services.sendLoginCodeEmail).toHaveBeenCalledWith("nadia.tazi@example.com", "482915");
    expect(rateLimitCalls).toEqual([
      { rule: "pro-login-send-ip", subject: "203.0.113.7" },
      { rule: "pro-login-send-email", subject: "nadia.tazi@example.com" },
      { rule: "pro-login-send-email-day", subject: "nadia.tazi@example.com" },
    ]);
  });

  it.each(["pro-login-send-ip", "pro-login-send-email", "pro-login-send-email-day"])(
    "trop de demandes (%s) : encadré, adresse gardée, aucun code envoyé",
    async (blockedRule) => {
      const { services } = fakeServices({
        consumeRateLimit: vi.fn(async (rule: RateLimitRule) => ({
          isAllowed: rule.name !== blockedRule,
          retryAfterMs: 0,
        })),
      });
      const outcome = await runLoginStep(
        INITIAL_LOGIN_STATE,
        request({ email: "nadia@example.com" }),
        services,
      );
      expect(outcome).toMatchObject({
        state: { step: "email", email: "nadia@example.com", error: "tooManyRequests" },
      });
      expect(services.issueLoginCode).not.toHaveBeenCalled();
    },
  );

  it("nouveau code au-delà du plafond quotidien : encadré, on reste sur la saisie du code (BUG-041)", async () => {
    const { services } = fakeServices({
      consumeRateLimit: vi.fn(async (rule: RateLimitRule) => ({
        isAllowed: rule.name !== "pro-login-send-email-day",
        retryAfterMs: 0,
      })),
    });
    const outcome = await runLoginStep(codeStep, request({ intent: "resend" }), services);
    expect(outcome).toMatchObject({
      state: { step: "code", email: codeStep.email, error: "tooManyRequests" },
    });
    expect(services.issueLoginCode).not.toHaveBeenCalled();
  });

  it("envoi impossible : encadré, adresse gardée", async () => {
    const { services } = fakeServices({
      sendLoginCodeEmail: vi.fn(async () => {
        throw new Error("service injoignable");
      }),
    });
    const outcome = await runLoginStep(
      INITIAL_LOGIN_STATE,
      request({ email: "nadia@example.com" }),
      services,
    );
    expect(outcome).toMatchObject({
      state: { step: "email", email: "nadia@example.com", error: "sendFailed" },
    });
  });
});

describe("P1, étape 2 : saisir le code", () => {
  it("code vide ou incomplet : message sous le champ, sans appeler la connexion", async () => {
    const { services } = fakeServices();
    const outcome = await runLoginStep(codeStep, request({ intent: "verify", code: "4829" }), services);
    expect(outcome).toMatchObject({ state: { step: "code", code: "4829", error: "emptyCode" } });
    expect(services.signIn).not.toHaveBeenCalled();
  });

  it("code collé avec espace ou tiret : accepté, adresse en minuscules", async () => {
    const { services } = fakeServices();
    await runLoginStep(codeStep, request({ intent: "verify", code: "482 915" }), services);
    await runLoginStep(codeStep, request({ intent: "verify", code: "482-915" }), services);
    expect(services.signIn).toHaveBeenNthCalledWith(1, "nadia.tazi@example.com", "482915");
    expect(services.signIn).toHaveBeenNthCalledWith(2, "nadia.tazi@example.com", "482915");
  });

  it("code juste : envoi vers la page d'arrivée (P2 à la première connexion)", async () => {
    const { services } = fakeServices();
    const outcome = await runLoginStep(codeStep, request({ intent: "verify", code: "482915" }), services);
    expect(outcome).toEqual({ kind: "redirect", path: "/pro/profil" });
    expect(services.homePathFor).toHaveBeenCalledWith("user-1");
  });

  it("code faux : message sous le champ, le code reste affiché ; au 3ᵉ échec, « trop d'essais »", async () => {
    const { services } = fakeServices({ signIn: vi.fn(async () => ({ status: "WRONG_CODE" as const })) });
    let current = codeStep;
    const errors: (string | undefined)[] = [];
    for (let attempt = 0; attempt < 3; attempt += 1) {
      const outcome = await runLoginStep(current, request({ intent: "verify", code: "111111" }), services);
      if (outcome.kind !== "state") throw new Error("état attendu");
      current = outcome.state;
      errors.push(current.error);
      if (attempt < 2) expect(current.code).toBe("111111");
    }
    expect(errors).toEqual(["wrongCode", "wrongCode", "tooManyAttempts"]);
    expect(current).toMatchObject({ isCodeBlocked: true, code: "", failedAttempts: 3 });
  });

  it.each([
    ["EXPIRED_CODE", "expiredCode"],
    ["TOO_MANY_ATTEMPTS", "tooManyAttempts"],
  ] as const)("%s : encadré, le code ne peut plus servir", async (status, error) => {
    const { services } = fakeServices({ signIn: vi.fn(async () => ({ status })) });
    const outcome = await runLoginStep(codeStep, request({ intent: "verify", code: "482915" }), services);
    expect(outcome).toMatchObject({ state: { step: "code", isCodeBlocked: true, error } });
  });

  it("erreur inattendue de la connexion : message général, jamais de détail technique", async () => {
    const { services } = fakeServices({
      signIn: vi.fn(async () => {
        throw new Error("ECONNREFUSED 127.0.0.1:5433");
      }),
    });
    const outcome = await runLoginStep(codeStep, request({ intent: "verify", code: "482915" }), services);
    expect(outcome).toMatchObject({ state: { error: "generic" } });
    expect(JSON.stringify(outcome)).not.toContain("ECONNREFUSED");
  });

  it("trop d'essais depuis la même adresse IP : encadré, connexion non appelée", async () => {
    const { services } = fakeServices({
      consumeRateLimit: vi.fn(async () => ({ isAllowed: false, retryAfterMs: 1000 })),
    });
    const outcome = await runLoginStep(codeStep, request({ intent: "verify", code: "482915" }), services);
    expect(outcome).toMatchObject({ state: { error: "tooManyRequests" } });
    expect(services.signIn).not.toHaveBeenCalled();
  });

  it("nouveau code : envoyé à la même adresse, compteur d'essais remis à zéro, message de réussite", async () => {
    const { services } = fakeServices();
    const blocked = {
      ...codeStep,
      failedAttempts: 3,
      isCodeBlocked: true,
      error: "tooManyAttempts" as const,
    };
    const outcome = await runLoginStep(blocked, request({ intent: "resend" }), services);
    expect(outcome).toEqual({
      kind: "state",
      state: { ...codeStep, failedAttempts: 0, isCodeBlocked: false, notice: "resent" },
    });
    expect(services.sendLoginCodeEmail).toHaveBeenCalledWith("nadia.tazi@example.com", "482915");
  });

  it("nouveau code refusé (trop de demandes) : on reste à l'étape 2 avec un encadré", async () => {
    const { services } = fakeServices({
      consumeRateLimit: vi.fn(async () => ({ isAllowed: false, retryAfterMs: 1000 })),
    });
    const outcome = await runLoginStep(codeStep, request({ intent: "resend" }), services);
    expect(outcome).toMatchObject({
      state: { step: "code", email: codeStep.email, error: "tooManyRequests" },
    });
  });

  it("changer d'adresse : retour à l'étape 1, adresse gardée pour être corrigée", async () => {
    const { services } = fakeServices();
    const outcome = await runLoginStep(
      { ...codeStep, failedAttempts: 2 },
      request({ intent: "change-email", email: codeStep.email }),
      services,
    );
    expect(outcome).toEqual({ kind: "state", state: { ...INITIAL_LOGIN_STATE, email: codeStep.email } });
  });
});

describe("intention envoyée par le formulaire", () => {
  it.each([
    ["verify", "verify"],
    ["resend", "resend"],
    ["change-email", "change-email"],
    ["send", "send"],
    [null, "send"],
    ["autre", "send"],
  ])("%s → %s", (value, expected) => {
    expect(parseLoginIntent(value)).toBe(expected);
  });
});
