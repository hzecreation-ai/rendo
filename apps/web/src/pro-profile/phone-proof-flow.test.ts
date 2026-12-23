import type { RateLimitRule } from "@rdv/domain";
import { WhatsAppSendError } from "@rdv/integrations";
import { describe, expect, it, vi } from "vitest";
import type { AttachProvenPhoneServices, PhoneProofVerification } from "../auth-code/attach-proven-phone";
import { initialWhatsAppCodeState } from "../auth-code/whatsapp-code-state";
import {
  type PhoneProofContext,
  type PhoneProofRequest,
  type PhoneProofServices,
  parsePhoneProofIntent,
  runPhoneProofStep,
} from "./phone-proof-flow";
import type { ProfileFormState, ProfileToSave, SaveProfileResult } from "./profile-flow";

// Ticket 040-a : P2 avec l'interrupteur `PRO_WHATSAPP_LOGIN_VISIBLE` allumé, sans base ni réseau (services
// simulés). Les services réels sont vérifiés avec Better Auth et une base jetable (`phone-proof.int.test.ts`).

const USER_ID = "user-1";
const E164 = "+212661234567";
const NEXT = "/pro/creneaux";

const VALUES = { displayName: " Nadia  Tazi ", profession: "Coach", phone: "06 61 23 45 67" };
const CONTEXT: PhoneProofContext = {
  userId: USER_ID,
  provenPhoneE164: null,
  savedValues: { displayName: "Nadia Tazi", profession: "Coach" },
  nextPath: NEXT,
};
const EMPTY: ProfileFormState = { values: VALUES, errors: {}, isSaveFailed: false };

function fakeServices({
  refuse,
  owner = null,
  save = async () => ({ status: "SAVED" }),
  attach = {},
}: {
  refuse?: string;
  owner?: string | null;
  save?: (profile: ProfileToSave) => Promise<SaveProfileResult>;
  attach?: Partial<AttachProvenPhoneServices>;
} = {}) {
  const steps: string[] = [];
  const saved: ProfileToSave[] = [];
  const logs: { message: string; details: Record<string, string> }[] = [];
  const services: PhoneProofServices = {
    async saveProfile(profile) {
      steps.push(profile.declaredPhoneE164 ? "save-declared" : "save");
      saved.push(profile);
      return save(profile);
    },
    logError: (message, details) => logs.push({ message, details }),
    attach: {
      consumeRateLimit: vi.fn(async (rule: RateLimitRule) => {
        steps.push(rule.name);
        return { isAllowed: rule.name !== refuse, retryAfterMs: 0, count: 1 };
      }),
      dailyCap: 50,
      logCapAlert: vi.fn(),
      findProvenPhoneOwnerId: vi.fn(async () => {
        steps.push("owner");
        return owner;
      }),
      sendCode: vi.fn(async () => {
        steps.push("send");
        return {};
      }),
      verifyAndAttach: vi.fn(async (): Promise<PhoneProofVerification> => "ATTACHED"),
      isLastCodeNotOnWhatsApp: vi.fn(async () => false),
      ...attach,
    },
  };
  return { services, steps, saved, logs };
}

const request = (overrides: Partial<PhoneProofRequest> = {}): PhoneProofRequest => ({
  intent: "save",
  values: VALUES,
  code: "",
  clientIp: "203.0.113.7",
  ...overrides,
});

/** État du second temps, comme rendu par le premier « Continuer ». */
async function codeStage(services: PhoneProofServices): Promise<ProfileFormState> {
  const outcome = await runPhoneProofStep(EMPTY, request(), CONTEXT, services);
  if (outcome.kind !== "state" || outcome.state.phoneProof?.step !== "code") throw new Error("second temps");
  return outcome.state;
}

describe("P2, premier « Continuer » (ticket 040-a, CA2)", () => {
  it("nom et métier enregistrés sans numéro, puis limites, « déjà pris », envoi : second temps", async () => {
    const { services, steps, saved } = fakeServices();
    const outcome = await runPhoneProofStep(EMPTY, request(), CONTEXT, services);
    expect(saved).toEqual([{ displayName: "Nadia Tazi", profession: "Coach" }]);
    expect(steps[0]).toBe("save");
    expect(steps.slice(-3)).toEqual(["owner", "wa-code-daily-cap", "send"]);
    expect(services.attach.sendCode).toHaveBeenCalledWith(E164);
    expect(outcome).toEqual({
      kind: "state",
      state: {
        values: VALUES,
        errors: {},
        isSaveFailed: false,
        phoneProof: {
          step: "code",
          code: { ...initialWhatsAppCodeState("06 61 23 45 67"), step: "code", sentTo: "+212 6 61 23 45 67" },
          hasResent: false,
        },
      },
    });
  });

  it("ticket 056, CA1 : l'identifiant de l'envoi est gardé dès le premier code, puis à chaque nouveau code", async () => {
    let sentCount = 0;
    const { services } = fakeServices({
      attach: { sendCode: vi.fn(async () => ({ deliveryId: `delivery-${++sentCount}` })) },
    });
    const first = await codeStage(services);
    expect(first.phoneProof).toMatchObject({ step: "code", code: { deliveryId: "delivery-1" } });
    // Identifiant gardé à travers le formulaire (le navigateur le renvoie dans l'état précédent) ; nouveau code :
    // l'identifiant du nouvel envoi remplace l'ancien.
    const valid = "2f0d6c1e-4a8b-4c3d-9e7f-1a2b3c4d5e6f";
    const previous: ProfileFormState = {
      ...first,
      phoneProof:
        first.phoneProof?.step === "code"
          ? { ...first.phoneProof, code: { ...first.phoneProof.code, deliveryId: valid } }
          : undefined,
    };
    const resent = await runPhoneProofStep(previous, request({ intent: "resend" }), CONTEXT, services);
    expect(resent).toMatchObject({
      state: { phoneProof: { code: { notice: "resent", deliveryId: "delivery-2" } } },
    });
  });

  it("ticket 056, CA1 : envoi accepté sans identifiant noté : second temps sans demande d'état", async () => {
    const { services } = fakeServices();
    const first = await codeStage(services);
    expect(first.phoneProof?.step === "code" && first.phoneProof.code).not.toHaveProperty("deliveryId");
  });

  it("saisie invalide (numéro étranger, nom vide) : rien n'est enregistré, aucun code", async () => {
    const { services, steps } = fakeServices();
    const outcome = await runPhoneProofStep(
      EMPTY,
      request({ values: { displayName: "", profession: "", phone: "+33 6 12 34 56 78" } }),
      CONTEXT,
      services,
    );
    expect(outcome).toMatchObject({
      state: { errors: { displayName: "nameRequired", phone: "notMoroccanMobile" } },
    });
    expect(steps).toEqual([]);
  });

  it("valeurs extrêmes : numéro collé avec +212 et 0, espaces et tirets", async () => {
    const { services } = fakeServices();
    await runPhoneProofStep(
      EMPTY,
      request({ values: { ...VALUES, phone: "+212 0-661-23-45-67" } }),
      CONTEXT,
      services,
    );
    expect(services.attach.sendCode).toHaveBeenCalledWith(E164);
  });

  it("numéro prouvé par un autre compte : `phoneTaken` sous le champ, aucun code envoyé", async () => {
    const { services } = fakeServices({ owner: "user-2" });
    expect(await runPhoneProofStep(EMPTY, request(), CONTEXT, services)).toEqual({
      kind: "state",
      state: { values: VALUES, errors: { phone: "phoneTaken" }, isSaveFailed: false },
    });
    expect(services.attach.sendCode).not.toHaveBeenCalled();
  });

  it.each([
    ["wa-code-send-ip", "tooManyRequests"],
    ["wa-code-send-ip-day", "tooManyRequests"],
    ["wa-code-send-phone", "tooManyRequests"],
    ["wa-code-send-phone-day", "tooManyRequests"],
  ])("limite « %s » : encadré %s, rien n'est écrit pour le numéro, aucun code", async (rule, error) => {
    const { services, saved } = fakeServices({ refuse: rule });
    expect(await runPhoneProofStep(EMPTY, request(), CONTEXT, services)).toMatchObject({
      state: { sendError: error },
    });
    expect(saved.every((profile) => profile.declaredPhoneE164 === undefined)).toBe(true);
    expect(services.attach.sendCode).not.toHaveBeenCalled();
  });

  it.each([
    ["NOT_ON_WHATSAPP", "noWhatsApp"],
    ["RATE_LIMITED", "codesPaused"],
    ["REJECTED", "sendFailed"],
  ] as const)("WhatsApp refuse (%s) : encadré %s, jamais de code technique", async (kind, error) => {
    const { services } = fakeServices({
      attach: {
        sendCode: vi.fn(async () => {
          throw new WhatsAppSendError(kind, "simulation");
        }),
      },
    });
    expect(await runPhoneProofStep(EMPTY, request(), CONTEXT, services)).toMatchObject({
      state: { sendError: error },
    });
  });

  it("enregistrement impossible : encadré, aucun code ; journal sans numéro en entier", async () => {
    const { services, logs } = fakeServices({
      save: async () => {
        throw new Error("base");
      },
    });
    expect(await runPhoneProofStep(EMPTY, request(), CONTEXT, services)).toMatchObject({
      state: { isSaveFailed: true },
    });
    expect(services.attach.sendCode).not.toHaveBeenCalled();
    expect(logs[0]?.details.phone).toBe("+2126••••67");
  });
});

describe("P2, plafond général atteint (ticket 040-a, CA7 bis)", () => {
  it("numéro déclaré (règle du ticket 009), aucun code, « codes suspendus » avec l'écran suivant", async () => {
    const { services, saved } = fakeServices({ refuse: "wa-code-daily-cap" });
    expect(await runPhoneProofStep(EMPTY, request(), CONTEXT, services)).toEqual({
      kind: "state",
      state: {
        values: VALUES,
        errors: {},
        isSaveFailed: false,
        phoneProof: { step: "paused", phone: "+212 6 61 23 45 67", nextPath: NEXT },
      },
    });
    expect(saved.at(-1)).toEqual({ displayName: "Nadia Tazi", profession: "Coach", declaredPhoneE164: E164 });
    expect(services.attach.sendCode).not.toHaveBeenCalled();
  });

  it("numéro déclaré par un autre professionnel (refus du ticket 009) : `phoneTaken`", async () => {
    const { services } = fakeServices({
      refuse: "wa-code-daily-cap",
      save: async (profile) => ({ status: profile.declaredPhoneE164 ? "PHONE_TAKEN" : "SAVED" }),
    });
    expect(await runPhoneProofStep(EMPTY, request(), CONTEXT, services)).toMatchObject({
      state: { errors: { phone: "phoneTaken" } },
    });
  });
});

describe("P2, second temps (ticket 040-a, CA2, CA3)", () => {
  it("bon code : numéro posé (attachProvenPhone), puis l'écran suivant", async () => {
    const { services } = fakeServices();
    const previous = await codeStage(services);
    expect(
      await runPhoneProofStep(previous, request({ intent: "verify", code: "482 915" }), CONTEXT, services),
    ).toEqual({ kind: "done", path: NEXT });
    expect(services.attach.verifyAndAttach).toHaveBeenCalledWith(E164, "482915");
  });

  it("refus après le code (pris entre-temps) : premier temps, même message, nom et métier enregistrés", async () => {
    const { services } = fakeServices({
      attach: { verifyAndAttach: vi.fn(async () => "PHONE_TAKEN" as const) },
    });
    const previous = await codeStage(services);
    expect(
      await runPhoneProofStep(previous, request({ intent: "verify", code: "482915" }), CONTEXT, services),
    ).toEqual({
      kind: "state",
      state: {
        values: { ...CONTEXT.savedValues, phone: "06 61 23 45 67" },
        errors: { phone: "phoneTaken" },
        isSaveFailed: false,
      },
    });
  });

  it("code faux : on reste au second temps, code gardé", async () => {
    const { services } = fakeServices({
      attach: { verifyAndAttach: vi.fn(async () => "WRONG_CODE" as const) },
    });
    const previous = await codeStage(services);
    const outcome = await runPhoneProofStep(
      previous,
      request({ intent: "verify", code: "111111" }),
      CONTEXT,
      services,
    );
    expect(outcome).toMatchObject({
      state: {
        phoneProof: { step: "code", code: { code: "111111", error: "wrongCode", failedAttempts: 1 } },
      },
    });
  });

  it("nouveau code : message « envoyé », puis la phrase « le code n'arrive pas » reste", async () => {
    const { services } = fakeServices();
    const previous = await codeStage(services);
    const resent = await runPhoneProofStep(previous, request({ intent: "resend" }), CONTEXT, services);
    expect(resent).toMatchObject({ state: { phoneProof: { hasResent: true, code: { notice: "resent" } } } });
    if (resent.kind !== "state") throw new Error("état attendu");
    const wrong = fakeServices({ attach: { verifyAndAttach: vi.fn(async () => "WRONG_CODE" as const) } });
    const after = await runPhoneProofStep(
      resent.state,
      request({ intent: "verify", code: "111111" }),
      CONTEXT,
      wrong.services,
    );
    expect(after).toMatchObject({ state: { phoneProof: { hasResent: true } } });
  });

  it("« Changer de numéro » : premier temps, numéro gardé, aucune erreur, aucun code", async () => {
    const { services } = fakeServices();
    const previous = await codeStage(services);
    vi.mocked(services.attach.sendCode).mockClear();
    expect(await runPhoneProofStep(previous, request({ intent: "change-phone" }), CONTEXT, services)).toEqual(
      {
        kind: "state",
        state: {
          values: { ...CONTEXT.savedValues, phone: "06 61 23 45 67" },
          errors: {},
          isSaveFailed: false,
        },
      },
    );
    expect(services.attach.sendCode).not.toHaveBeenCalled();
  });
});

describe("P2, numéro déjà prouvé (ticket 040-a, CA6)", () => {
  it("nom et métier seulement, jamais de code, quel que soit l'envoi demandé", async () => {
    for (const intent of ["save", "resend", "verify"] as const) {
      const { services, saved } = fakeServices();
      const outcome = await runPhoneProofStep(
        EMPTY,
        request({ intent, values: { ...VALUES, phone: "" } }),
        { ...CONTEXT, provenPhoneE164: E164 },
        services,
      );
      expect(outcome).toEqual({ kind: "done", path: NEXT });
      expect(saved).toEqual([{ displayName: "Nadia Tazi", profession: "Coach" }]);
      expect(services.attach.sendCode).not.toHaveBeenCalled();
      expect(services.attach.verifyAndAttach).not.toHaveBeenCalled();
    }
  });
});

describe("intention envoyée par le formulaire", () => {
  it("toute valeur inconnue est le premier « Continuer »", () => {
    expect(parsePhoneProofIntent("verify")).toBe("verify");
    expect(parsePhoneProofIntent("resend")).toBe("resend");
    expect(parsePhoneProofIntent("change-phone")).toBe("change-phone");
    expect(parsePhoneProofIntent("send")).toBe("save");
    expect(parsePhoneProofIntent(null)).toBe("save");
  });
});
