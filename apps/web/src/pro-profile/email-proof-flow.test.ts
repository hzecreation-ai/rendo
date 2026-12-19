import { describe, expect, it, vi } from "vitest";
import type { AttachProvenEmailServices, ChangeEmailResult } from "../auth/attach-proven-email";
import { INITIAL_ADD_EMAIL_STATE } from "../client-account/add-email-state";
import {
  type EmailProofContext,
  type EmailProofRequest,
  type EmailProofServices,
  parseEmailProofIntent,
  runEmailProofStep,
} from "./email-proof-flow";
import type { ProfileFormState } from "./profile-flow";

// Ticket 040-b, CA5 : P2 d'un professionnel entré par WhatsApp (adresse e-mail à prouver), sans base ni réseau.

function fakeServices(attach: Partial<AttachProvenEmailServices> = {}): EmailProofServices {
  return {
    saveProfile: vi.fn(async () => ({ status: "SAVED" }) as const),
    logError: vi.fn(),
    attach: {
      consumeRateLimit: vi.fn(async () => ({ isAllowed: true, retryAfterMs: 0 })),
      getSignedInAccount: vi.fn(async () => ({ userId: "user-1", hasProvenEmail: false })),
      isEmailTakenByAnother: vi.fn(async () => false),
      issueCode: vi.fn(async (): Promise<string | null> => "482915"),
      sendCodeEmail: vi.fn(async () => {}),
      changeEmail: vi.fn(async (): Promise<ChangeEmailResult> => ({ status: "CHANGED" })),
      ...attach,
    },
  };
}

const CONTEXT: EmailProofContext = {
  savedValues: { displayName: "Omar Kettani", profession: "Coach" },
  nextPath: "/pro/creneaux",
  signedOutPath: "/pro/connexion",
};

const VALUES = { displayName: "Omar Kettani", profession: "Coach", phone: "", email: " Omar@Example.com " };

const request = (overrides: Partial<EmailProofRequest>): EmailProofRequest => ({
  intent: "save",
  values: VALUES,
  code: "",
  clientIp: "203.0.113.7",
  ...overrides,
});

const FIRST: ProfileFormState = { values: VALUES, errors: {}, isSaveFailed: false };

const SECOND: ProfileFormState = {
  ...FIRST,
  emailProof: { step: "code", code: { ...INITIAL_ADD_EMAIL_STATE, step: "code", email: "Omar@Example.com" } },
};

describe("040-b, P2 premier temps : nom, métier et adresse", () => {
  it("tout est bon : rien n'est enregistré, code envoyé à l'adresse, second temps", async () => {
    const services = fakeServices();
    const outcome = await runEmailProofStep(FIRST, request({}), CONTEXT, services);
    // Décision de l'architecte du 2026-12-19 : aucun `Professional` avant le bon code e-mail.
    expect(services.saveProfile).not.toHaveBeenCalled();
    expect(services.attach.sendCodeEmail).toHaveBeenCalledWith("omar@example.com", "482915");
    expect(outcome).toMatchObject({
      kind: "state",
      state: { emailProof: { step: "code", code: { step: "code", email: "Omar@Example.com" } } },
    });
  });

  it.each([
    ["", "emptyEmail"],
    ["omar@", "invalidEmail"],
  ] as const)("adresse « %s » : %s sous le champ, rien n'est enregistré ni envoyé", async (email, error) => {
    const services = fakeServices();
    const outcome = await runEmailProofStep(
      FIRST,
      request({ values: { ...VALUES, email } }),
      CONTEXT,
      services,
    );
    expect(outcome).toEqual({
      kind: "state",
      state: { values: { ...VALUES, email }, errors: { email: error }, isSaveFailed: false },
    });
    expect(services.saveProfile).not.toHaveBeenCalled();
    expect(services.attach.sendCodeEmail).not.toHaveBeenCalled();
  });

  it("nom vide : erreur sous le nom, en même temps que celle de l'adresse", async () => {
    const outcome = await runEmailProofStep(
      FIRST,
      request({ values: { ...VALUES, displayName: " ", email: "" } }),
      CONTEXT,
      fakeServices(),
    );
    expect(outcome).toMatchObject({
      kind: "state",
      state: { errors: { displayName: "nameRequired", email: "emptyEmail" } },
    });
  });

  it("adresse déjà prise : emailTaken sous le champ, aucun code envoyé (nom et métier gardés)", async () => {
    const services = fakeServices({ isEmailTakenByAnother: vi.fn(async () => true) });
    const outcome = await runEmailProofStep(FIRST, request({}), CONTEXT, services);
    expect(outcome).toEqual({
      kind: "state",
      state: {
        values: { ...VALUES, email: " Omar@Example.com " },
        errors: { email: "emailTaken" },
        isSaveFailed: false,
      },
    });
    expect(services.attach.issueCode).not.toHaveBeenCalled();
    expect(services.attach.sendCodeEmail).not.toHaveBeenCalled();
  });

  it("trop de demandes ou envoi impossible : encadré au premier temps", async () => {
    const limited = fakeServices({
      consumeRateLimit: vi.fn(async () => ({ isAllowed: false, retryAfterMs: 1000 })),
    });
    expect(await runEmailProofStep(FIRST, request({}), CONTEXT, limited)).toMatchObject({
      kind: "state",
      state: { sendError: "tooManyRequests", errors: {} },
    });
    const failing = fakeServices({
      sendCodeEmail: vi.fn(async () => {
        throw new Error("panne");
      }),
    });
    expect(await runEmailProofStep(FIRST, request({}), CONTEXT, failing)).toMatchObject({
      kind: "state",
      state: { sendError: "sendFailed" },
    });
  });

  it("adresse déjà prouvée entre-temps (autre onglet) : profil enregistré, page suivante", async () => {
    const services = fakeServices({
      getSignedInAccount: vi.fn(async () => ({ userId: "user-1", hasProvenEmail: true })),
    });
    expect(await runEmailProofStep(FIRST, request({}), CONTEXT, services)).toEqual({
      kind: "done",
      path: "/pro/creneaux",
    });
    expect(services.saveProfile).toHaveBeenCalledWith({ displayName: "Omar Kettani", profession: "Coach" });
  });
});

describe("040-b, P2 second temps : le code reçu par e-mail", () => {
  it("bon code : adresse prouvée, puis P3", async () => {
    const services = fakeServices();
    const outcome = await runEmailProofStep(
      SECOND,
      request({ intent: "verify", code: "482915" }),
      CONTEXT,
      services,
    );
    expect(outcome).toEqual({ kind: "done", path: "/pro/creneaux" });
    expect(services.attach.changeEmail).toHaveBeenCalledWith("omar@example.com", "482915");
    // Nom et métier enregistrés seulement maintenant, après la preuve, et une seule fois.
    expect(services.saveProfile).toHaveBeenCalledTimes(1);
    expect(services.saveProfile).toHaveBeenCalledWith({ displayName: "Omar Kettani", profession: "Coach" });
    expect(vi.mocked(services.attach.changeEmail).mock.invocationCallOrder[0]).toBeLessThan(
      vi.mocked(services.saveProfile).mock.invocationCallOrder[0] ?? 0,
    );
  });

  it("bon code mais nom trafiqué dans le formulaire : rien d'enregistré, erreur sous le nom", async () => {
    const services = fakeServices();
    const outcome = await runEmailProofStep(
      SECOND,
      request({ intent: "verify", code: "482915" }),
      { ...CONTEXT, savedValues: { displayName: " ", profession: "Coach" } },
      services,
    );
    expect(outcome).toMatchObject({ kind: "state", state: { errors: { displayName: "nameRequired" } } });
    expect(services.saveProfile).not.toHaveBeenCalled();
  });

  it("bon code, profil non enregistré : encadré d'échec, rien d'écrit au journal sur l'adresse", async () => {
    const services = fakeServices();
    services.saveProfile = vi.fn(async () => {
      throw new Error("base indisponible : omar@example.com");
    });
    const outcome = await runEmailProofStep(
      SECOND,
      request({ intent: "verify", code: "482915" }),
      CONTEXT,
      services,
    );
    expect(outcome).toMatchObject({ kind: "state", state: { isSaveFailed: true } });
    expect(JSON.stringify(vi.mocked(services.logError).mock.calls)).not.toContain("omar@");
  });

  it("code faux : rien n'est enregistré", async () => {
    const services = fakeServices({ changeEmail: vi.fn(async () => ({ status: "WRONG_CODE" }) as const) });
    await runEmailProofStep(SECOND, request({ intent: "verify", code: "000000" }), CONTEXT, services);
    expect(services.saveProfile).not.toHaveBeenCalled();
  });

  it("code faux : on reste au second temps, nom et métier enregistrés remis", async () => {
    const services = fakeServices({ changeEmail: vi.fn(async () => ({ status: "WRONG_CODE" }) as const) });
    const outcome = await runEmailProofStep(
      SECOND,
      request({ intent: "verify", code: "000000", values: { ...VALUES, displayName: "autre" } }),
      CONTEXT,
      services,
    );
    expect(outcome).toMatchObject({
      kind: "state",
      state: {
        values: { displayName: "Omar Kettani", profession: "Coach" },
        emailProof: { step: "code", code: { error: "wrongCode", failedAttempts: 1, code: "000000" } },
      },
    });
  });

  it("nouveau code : second temps avec « nouveau code envoyé »", async () => {
    const outcome = await runEmailProofStep(SECOND, request({ intent: "resend" }), CONTEXT, fakeServices());
    expect(outcome).toMatchObject({
      kind: "state",
      state: { emailProof: { code: { step: "code", notice: "resent" } } },
    });
  });

  it("« Changer d'adresse e-mail » : premier temps, adresse remise dans le champ, aucune erreur", async () => {
    const outcome = await runEmailProofStep(
      SECOND,
      request({ intent: "change-email" }),
      CONTEXT,
      fakeServices(),
    );
    expect(outcome).toEqual({
      kind: "state",
      state: {
        values: { displayName: "Omar Kettani", profession: "Coach", phone: "", email: "Omar@Example.com" },
        errors: {},
        isSaveFailed: false,
      },
    });
  });

  it("adresse prise entre l'envoi et le code : même message qu'avant l'envoi, premier temps", async () => {
    const services = fakeServices({ changeEmail: vi.fn(async () => ({ status: "EMAIL_TAKEN" }) as const) });
    const outcome = await runEmailProofStep(
      SECOND,
      request({ intent: "verify", code: "482915" }),
      CONTEXT,
      services,
    );
    expect(outcome).toMatchObject({ kind: "state", state: { errors: { email: "emailTaken" } } });
    expect(outcome).not.toHaveProperty("state.emailProof");
  });

  it("plus de session : P1", async () => {
    const services = fakeServices({ getSignedInAccount: vi.fn(async () => null) });
    expect(
      await runEmailProofStep(SECOND, request({ intent: "verify", code: "482915" }), CONTEXT, services),
    ).toEqual({ kind: "done", path: "/pro/connexion" });
  });
});

describe("040-b, intention du formulaire", () => {
  it("« Continuer » du premier temps par défaut ; les trois actions du second temps", () => {
    expect(parseEmailProofIntent(undefined)).toBe("save");
    expect(parseEmailProofIntent("send")).toBe("save");
    expect(parseEmailProofIntent("verify")).toBe("verify");
    expect(parseEmailProofIntent("resend")).toBe("resend");
    expect(parseEmailProofIntent("change-email")).toBe("change-email");
  });
});
