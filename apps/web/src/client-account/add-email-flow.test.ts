import { describe, expect, it, vi } from "vitest";
import type { AttachProvenEmailServices, ChangeEmailResult } from "../auth/attach-proven-email";
import {
  type AddEmailFormState,
  type AddEmailRequest,
  INITIAL_ADD_EMAIL_STATE,
  parseAddEmailIntent,
  runAddEmailStep,
  sanitizeAddEmailState,
} from "./add-email-flow";

// Ticket 027-e : parcours du sous-écran « Ajouter votre adresse e-mail », sans base ni réseau (services simulés).

function fakeServices(overrides: Partial<AttachProvenEmailServices> = {}): AttachProvenEmailServices {
  return {
    consumeRateLimit: vi.fn(async () => ({ isAllowed: true, retryAfterMs: 0 })),
    getSignedInAccount: vi.fn(async () => ({ userId: "user-1", hasProvenEmail: false })),
    isEmailTakenByAnother: vi.fn(async () => false),
    issueCode: vi.fn(async (): Promise<string | null> => "482915"),
    sendCodeEmail: vi.fn(async () => {}),
    changeEmail: vi.fn(async (): Promise<ChangeEmailResult> => ({ status: "CHANGED" })),
    ...overrides,
  };
}

const request = (overrides: Partial<AddEmailRequest>): AddEmailRequest => ({
  intent: "send",
  email: "",
  code: "",
  clientIp: "203.0.113.7",
  ...overrides,
});

const codeStep: AddEmailFormState = { ...INITIAL_ADD_EMAIL_STATE, step: "code", email: "Amine@Example.com" };

describe("027-e, premier temps : l'adresse", () => {
  it("adresse correcte : code envoyé, second temps avec l'adresse telle que tapée (sans espaces autour)", async () => {
    const services = fakeServices();
    const outcome = await runAddEmailStep(
      INITIAL_ADD_EMAIL_STATE,
      request({ email: " Amine@Example.com " }),
      services,
    );
    expect(outcome).toEqual({ kind: "state", state: { ...codeStep, notice: undefined } });
    expect(services.sendCodeEmail).toHaveBeenCalledWith("amine@example.com", "482915");
  });

  it.each([
    ["", "emptyEmail"],
    ["amine@", "invalidEmail"],
  ] as const)("adresse « %s » : erreur %s sous le champ, saisie gardée", async (email, error) => {
    const outcome = await runAddEmailStep(INITIAL_ADD_EMAIL_STATE, request({ email }), fakeServices());
    expect(outcome).toEqual({ kind: "state", state: { ...INITIAL_ADD_EMAIL_STATE, email, error } });
  });

  it("adresse prise : emailTaken sous le champ, aucun code envoyé", async () => {
    const services = fakeServices({ isEmailTakenByAnother: vi.fn(async () => true) });
    const outcome = await runAddEmailStep(
      INITIAL_ADD_EMAIL_STATE,
      request({ email: "pris@example.com" }),
      services,
    );
    expect(outcome).toEqual({
      kind: "state",
      state: { ...INITIAL_ADD_EMAIL_STATE, email: "pris@example.com", error: "emailTaken" },
    });
    expect(services.sendCodeEmail).not.toHaveBeenCalled();
  });

  it("trop de demandes, envoi impossible, erreur imprévue : encadré au premier temps", async () => {
    const limited = fakeServices({
      consumeRateLimit: vi.fn(async () => ({ isAllowed: false, retryAfterMs: 0 })),
    });
    expect(
      await runAddEmailStep(INITIAL_ADD_EMAIL_STATE, request({ email: "a@b.ma" }), limited),
    ).toMatchObject({
      state: { step: "email", error: "tooManyRequests" },
    });
    const failing = fakeServices({
      sendCodeEmail: vi.fn(async () => {
        throw new Error("refus");
      }),
    });
    expect(
      await runAddEmailStep(INITIAL_ADD_EMAIL_STATE, request({ email: "a@b.ma" }), failing),
    ).toMatchObject({
      state: { step: "email", error: "sendFailed" },
    });
    const broken = fakeServices({
      issueCode: vi.fn(async () => {
        throw new Error("base");
      }),
    });
    expect(
      await runAddEmailStep(INITIAL_ADD_EMAIL_STATE, request({ email: "a@b.ma" }), broken),
    ).toMatchObject({
      state: { step: "email", error: "generic" },
    });
  });

  it("sans session : retour à C6 ; adresse déjà prouvée : retour à C7", async () => {
    const signedOut = fakeServices({ getSignedInAccount: vi.fn(async () => null) });
    expect(await runAddEmailStep(INITIAL_ADD_EMAIL_STATE, request({ email: "a@b.ma" }), signedOut)).toEqual({
      kind: "signed-out",
    });
    const proven = fakeServices({
      getSignedInAccount: vi.fn(async () => ({ userId: "user-1", hasProvenEmail: true })),
    });
    expect(await runAddEmailStep(INITIAL_ADD_EMAIL_STATE, request({ email: "a@b.ma" }), proven)).toEqual({
      kind: "already-proven",
    });
  });
});

describe("027-e, second temps : le code", () => {
  it("bon code : adresse ajoutée", async () => {
    const services = fakeServices();
    expect(await runAddEmailStep(codeStep, request({ intent: "verify", code: "482915" }), services)).toEqual({
      kind: "added",
    });
    expect(services.changeEmail).toHaveBeenCalledWith("amine@example.com", "482915");
  });

  it("code incomplet : emptyCode sous le champ", async () => {
    expect(
      await runAddEmailStep(codeStep, request({ intent: "verify", code: "48" }), fakeServices()),
    ).toMatchObject({ state: { step: "code", code: "48", error: "emptyCode" } });
  });

  it("code faux deux fois, puis une troisième : le code est bloqué (trop d'essais)", async () => {
    const services = fakeServices({ changeEmail: vi.fn(async () => ({ status: "WRONG_CODE" as const })) });
    let outcome = await runAddEmailStep(codeStep, request({ intent: "verify", code: "000000" }), services);
    expect(outcome).toMatchObject({ state: { failedAttempts: 1, error: "wrongCode", code: "000000" } });
    outcome = await runAddEmailStep(
      { ...codeStep, failedAttempts: 2 },
      request({ intent: "verify", code: "000000" }),
      services,
    );
    expect(outcome).toMatchObject({
      state: { failedAttempts: 3, isCodeBlocked: true, error: "tooManyAttempts", code: "" },
    });
  });

  it.each([
    ["EXPIRED_CODE", "expiredCode"],
    ["TOO_MANY_ATTEMPTS", "tooManyAttempts"],
  ] as const)("refus %s : code bloqué, encadré %s", async (status, error) => {
    const services = fakeServices({ changeEmail: vi.fn(async () => ({ status })) });
    expect(
      await runAddEmailStep(codeStep, request({ intent: "verify", code: "482915" }), services),
    ).toMatchObject({ state: { step: "code", isCodeBlocked: true, error } });
  });

  it("adresse prise après le code : retour au premier temps avec le même message, adresse gardée", async () => {
    const services = fakeServices({ changeEmail: vi.fn(async () => ({ status: "EMAIL_TAKEN" as const })) });
    expect(await runAddEmailStep(codeStep, request({ intent: "verify", code: "482915" }), services)).toEqual({
      kind: "state",
      state: { ...INITIAL_ADD_EMAIL_STATE, email: "Amine@Example.com", error: "emailTaken" },
    });
  });

  it("nouveau code : message « nouveau code », reste au second temps ; trop de demandes : encadré au second temps", async () => {
    expect(await runAddEmailStep(codeStep, request({ intent: "resend" }), fakeServices())).toMatchObject({
      state: { step: "code", notice: "resent", failedAttempts: 0, isCodeBlocked: false },
    });
    const limited = fakeServices({
      consumeRateLimit: vi.fn(async () => ({ isAllowed: false, retryAfterMs: 0 })),
    });
    expect(await runAddEmailStep(codeStep, request({ intent: "resend" }), limited)).toMatchObject({
      state: { step: "code", error: "tooManyRequests" },
    });
  });

  it("« Changer d'adresse e-mail » : premier temps, adresse gardée", async () => {
    expect(await runAddEmailStep(codeStep, request({ intent: "change-email" }), fakeServices())).toEqual({
      kind: "state",
      state: { ...INITIAL_ADD_EMAIL_STATE, email: "Amine@Example.com" },
    });
  });
});

describe("027-e, état venu du navigateur", () => {
  it("valeurs de la mauvaise forme : état de départ ; essais bornés ; code jamais repris", () => {
    expect(sanitizeAddEmailState(null)).toEqual(INITIAL_ADD_EMAIL_STATE);
    expect(
      sanitizeAddEmailState({
        step: "code",
        email: 4,
        code: "123456",
        failedAttempts: 99,
        isCodeBlocked: "oui",
      }),
    ).toEqual({ step: "code", email: "", code: "", failedAttempts: 3, isCodeBlocked: false });
    expect(parseAddEmailIntent("verify")).toBe("verify");
    expect(parseAddEmailIntent("autre")).toBe("send");
  });
});
