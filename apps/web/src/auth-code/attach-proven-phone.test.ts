import { type RateLimitRule, formatClientPhone, parseClientPhone } from "@rdv/domain";
import { WhatsAppSendError, type WhatsAppSendErrorKind } from "@rdv/integrations";
import { describe, expect, it, vi } from "vitest";
import {
  type AttachProvenPhoneServices,
  type PhoneProofVerification,
  attachProvenPhone,
  attachProvenPhoneDriver,
} from "./attach-proven-phone";
import { initialWhatsAppCodeState, runCodeStep } from "./whatsapp-code-flow";

// Ticket 027-d, CA6 : fonction partagée `attachProvenPhone`, sans base ni réseau (services simulés). Les mêmes
// services réels sont vérifiés avec Better Auth et une base jetable dans `attach-proven-phone.int.test.ts`.

const USER_ID = "user-1";
const E164 = "+212612345678";
const IP = "203.0.113.7";

function fakeServices(
  overrides: Partial<AttachProvenPhoneServices> = {},
  {
    refuse,
    owner = null,
    isLastNotOnWhatsApp = false,
  }: { refuse?: string; owner?: string | null; isLastNotOnWhatsApp?: boolean } = {},
) {
  const steps: string[] = [];
  const services: AttachProvenPhoneServices = {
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
    sendCode: vi.fn(async (): Promise<{ deliveryId?: string }> => {
      steps.push("send");
      return { deliveryId: "delivery-1" };
    }),
    isLastCodeNotOnWhatsApp: vi.fn(async () => {
      steps.push("last-not-on-whatsapp");
      return isLastNotOnWhatsApp;
    }),
    verifyAndAttach: vi.fn(async (): Promise<PhoneProofVerification> => "ATTACHED"),
    ...overrides,
  };
  return { services, steps };
}

const send = (services: AttachProvenPhoneServices, phoneE164 = E164, isResend = false) =>
  attachProvenPhone({ step: "send", userId: USER_ID, phoneE164, clientIp: IP, isResend }, services);
const verify = (services: AttachProvenPhoneServices, code = "482915") =>
  attachProvenPhone({ step: "verify", phoneE164: E164, code, clientIp: IP }, services);

const failingSend = (kind: WhatsAppSendErrorKind) =>
  vi.fn(async () => {
    throw new WhatsAppSendError(kind, "simulation");
  });

describe("attachProvenPhone, envoi du code", () => {
  it("ordre : limites (adresse IP, numéro), puis « déjà pris », puis plafond général, puis envoi", async () => {
    const { services, steps } = fakeServices();
    expect(await send(services)).toEqual({ status: "CODE_SENT", deliveryId: "delivery-1" });
    expect(steps).toEqual([
      "wa-code-send-ip",
      "wa-code-send-ip-day",
      "wa-code-send-phone",
      "wa-code-send-phone-day",
      "owner",
      "wa-code-daily-cap",
      "send",
    ]);
    expect(services.sendCode).toHaveBeenCalledWith(E164);
  });

  it("numéro étranger : sa part du plafond est comptée aussi (mêmes compteurs que la connexion)", async () => {
    const { services, steps } = fakeServices();
    await send(services, "+33612345678");
    expect(steps).toContain("wa-code-daily-cap-foreign");
  });

  it("numéro prouvé par un autre compte : PHONE_TAKEN, aucun code envoyé", async () => {
    const { services } = fakeServices({}, { owner: "user-2" });
    expect(await send(services)).toEqual({ status: "REFUSED", error: "PHONE_TAKEN" });
    expect(services.sendCode).not.toHaveBeenCalled();
  });

  it("027-f : nouveau code alors que le dernier n'a pas trouvé WhatsApp : NOT_ON_WHATSAPP, ni plafond ni envoi", async () => {
    const { services, steps } = fakeServices({}, { isLastNotOnWhatsApp: true });
    expect(await send(services, E164, true)).toEqual({ status: "REFUSED", error: "NOT_ON_WHATSAPP" });
    expect(steps).toEqual([
      "wa-code-send-ip",
      "wa-code-send-ip-day",
      "wa-code-send-phone",
      "wa-code-send-phone-day",
      "owner",
      "last-not-on-whatsapp",
    ]);
    expect(services.sendCode).not.toHaveBeenCalled();
  });

  it("027-f : premier envoi (pas un nouveau code) : l'état du dernier envoi n'est pas lu ; l'identifiant est rendu", async () => {
    const { services, steps } = fakeServices({}, { isLastNotOnWhatsApp: true });
    expect(await send(services)).toEqual({ status: "CODE_SENT", deliveryId: "delivery-1" });
    expect(steps).not.toContain("last-not-on-whatsapp");
  });

  it("numéro pris (marocain ou étranger) : rien n'est pris au plafond général ni à la part « étranger »", async () => {
    for (const phoneE164 of [E164, "+33612345678"]) {
      const { services, steps } = fakeServices({}, { owner: "user-2" });
      expect(await send(services, phoneE164)).toEqual({ status: "REFUSED", error: "PHONE_TAKEN" });
      expect(steps).not.toContain("wa-code-daily-cap");
      expect(steps).not.toContain("wa-code-daily-cap-foreign");
      expect(services.logCapAlert).not.toHaveBeenCalled();
    }
  });

  it("numéro seulement déclaré (aucun propriétaire prouvé) ou déjà au compte lui-même : le code part", async () => {
    for (const owner of [null, USER_ID]) {
      const { services } = fakeServices({}, { owner });
      expect(await send(services)).toEqual({ status: "CODE_SENT", deliveryId: "delivery-1" });
      expect(services.sendCode).toHaveBeenCalledTimes(1);
    }
  });

  it.each([
    ["wa-code-send-ip", "RATE_LIMITED"],
    ["wa-code-send-phone", "RATE_LIMITED"],
  ])(
    "limite « %s » atteinte : %s, ni contrôle « déjà pris » ni envoi (rien à deviner)",
    async (rule, error) => {
      const { services } = fakeServices({}, { refuse: rule, owner: "user-2" });
      expect(await send(services)).toEqual({ status: "REFUSED", error });
      expect(services.findProvenPhoneOwnerId).not.toHaveBeenCalled();
      expect(services.sendCode).not.toHaveBeenCalled();
    },
  );

  // À part de la limite de Meta (ticket 040-a, CA7 bis) ; C7 affiche le même message « envoi suspendu ».
  it("plafond général atteint : CAP_REACHED, aucun envoi", async () => {
    const { services } = fakeServices({}, { refuse: "wa-code-daily-cap" });
    expect(await send(services)).toEqual({ status: "REFUSED", error: "CAP_REACHED" });
    expect(services.sendCode).not.toHaveBeenCalled();
  });

  it.each([
    ["NOT_ON_WHATSAPP", "NOT_ON_WHATSAPP"],
    ["RATE_LIMITED", "CODES_PAUSED"],
    ["REJECTED", "SEND_FAILED"],
    ["UNAVAILABLE", "SEND_FAILED"],
  ] as const)("WhatsApp refuse (%s) : %s", async (kind, error) => {
    const { services } = fakeServices({ sendCode: failingSend(kind) });
    expect(await send(services)).toEqual({ status: "REFUSED", error });
  });
});

describe("attachProvenPhone, vérification du code", () => {
  it("bon code : ATTACHED", async () => {
    const { services } = fakeServices();
    expect(await verify(services)).toEqual({ status: "ATTACHED" });
    expect(services.verifyAndAttach).toHaveBeenCalledWith(E164, "482915");
  });

  it.each([
    ["WRONG_CODE", "CODE_INVALID"],
    ["EXPIRED_CODE", "CODE_EXPIRED"],
    ["TOO_MANY_ATTEMPTS", "TOO_MANY_ATTEMPTS"],
    ["PHONE_TAKEN", "PHONE_TAKEN"],
  ] as const)("Better Auth répond %s : %s", async (answer, error) => {
    const { services } = fakeServices({ verifyAndAttach: vi.fn(async () => answer) });
    expect(await verify(services)).toEqual({ status: "REFUSED", error });
  });

  it("trop de vérifications depuis cette adresse IP : RATE_LIMITED, rien n'est vérifié", async () => {
    const { services } = fakeServices({}, { refuse: "pro-login-verify-ip" });
    expect(await verify(services)).toEqual({ status: "REFUSED", error: "RATE_LIMITED" });
    expect(services.verifyAndAttach).not.toHaveBeenCalled();
  });
});

describe("sous-écran « Ajouter votre numéro » : même écran du code que C6, moteur attachProvenPhone", () => {
  const options = { parsePhone: parseClientPhone, formatPhone: formatClientPhone };
  const request = { intent: "send" as const, phone: "+212 612 34 56 78", code: "", clientIp: IP };

  it("numéro pris : retour au premier temps, erreur sous le champ, numéro gardé", async () => {
    const { services } = fakeServices({}, { owner: "user-2" });
    const outcome = await runCodeStep(
      initialWhatsAppCodeState(),
      request,
      attachProvenPhoneDriver(USER_ID, services),
      options,
    );
    expect(outcome).toEqual({
      kind: "state",
      state: { ...initialWhatsAppCodeState("+212 612 34 56 78"), error: "phoneTaken" },
    });
  });

  it("code envoyé, puis bon code : terminé pour le compte de la session", async () => {
    const { services } = fakeServices();
    const driver = attachProvenPhoneDriver(USER_ID, services);
    const sent = await runCodeStep(initialWhatsAppCodeState(), request, driver, options);
    expect(sent).toMatchObject({ kind: "state", state: { step: "code", sentTo: "+212 6 12 34 56 78" } });
    if (sent.kind !== "state") throw new Error("état attendu");
    const done = await runCodeStep(
      sent.state,
      { ...request, intent: "verify", code: "482 915" },
      driver,
      options,
    );
    expect(done).toEqual({ kind: "done", userId: USER_ID });
  });

  it("refus de Better Auth après le code (numéro pris entre-temps) : premier temps, même message", async () => {
    const { services } = fakeServices({ verifyAndAttach: vi.fn(async () => "PHONE_TAKEN" as const) });
    const outcome = await runCodeStep(
      { ...initialWhatsAppCodeState("+212 612 34 56 78"), step: "code" },
      { ...request, intent: "verify", code: "482915" },
      attachProvenPhoneDriver(USER_ID, services),
      options,
    );
    expect(outcome).toEqual({
      kind: "state",
      state: { ...initialWhatsAppCodeState("+212 612 34 56 78"), error: "phoneTaken" },
    });
  });

  it("code faux puis numéro sans WhatsApp : états de C6 (code gardé, encadré)", async () => {
    const wrong = fakeServices({ verifyAndAttach: vi.fn(async () => "WRONG_CODE" as const) });
    const afterWrong = await runCodeStep(
      { ...initialWhatsAppCodeState("+212 612 34 56 78"), step: "code" },
      { ...request, intent: "verify", code: "111111" },
      attachProvenPhoneDriver(USER_ID, wrong.services),
      options,
    );
    expect(afterWrong).toMatchObject({ state: { step: "code", code: "111111", error: "wrongCode" } });

    const noWhatsApp = fakeServices({ sendCode: failingSend("NOT_ON_WHATSAPP") });
    const afterSend = await runCodeStep(
      initialWhatsAppCodeState(),
      request,
      attachProvenPhoneDriver(USER_ID, noWhatsApp.services),
      options,
    );
    expect(afterSend).toMatchObject({ state: { step: "phone", error: "noWhatsApp" } });
  });

  it("plafond général atteint (ticket 040-a) : même encadré « envoi suspendu » qu'avant sur C7", async () => {
    const { services } = fakeServices({}, { refuse: "wa-code-daily-cap" });
    const outcome = await runCodeStep(
      initialWhatsAppCodeState(),
      request,
      attachProvenPhoneDriver(USER_ID, services),
      options,
    );
    expect(outcome).toMatchObject({ state: { step: "phone", error: "codesPaused" } });
  });
});
