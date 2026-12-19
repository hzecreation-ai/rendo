import { type RateLimitRule, formatClientPhone, parseClientPhone } from "@rdv/domain";
import { WhatsAppSendError, type WhatsAppSendErrorKind } from "@rdv/integrations";
import { describe, expect, it, vi } from "vitest";
import {
  type WhatsAppCodeFormState,
  type WhatsAppCodeRequest,
  type WhatsAppCodeServices,
  type WhatsAppCodeVerifyResult,
  initialWhatsAppCodeState,
  parseWhatsAppCodeIntent,
  runWhatsAppCodeStep,
  sanitizeWhatsAppCodeState,
} from "./whatsapp-code-flow";

// Ticket 027-a : parcours commun du code WhatsApp (écran C6), sans base ni réseau (services simulés).
// Ticket 027-f : identifiant opaque de l'envoi, et pas de nouvel envoi si le dernier code a échoué en 131026.

const DELIVERY_ID = "0f8fad5b-d9cb-469f-a165-70867728950e";

const OPTIONS = { parsePhone: parseClientPhone, formatPhone: formatClientPhone };
const PHONE = "+212 612 34 56 78";
const E164 = "+212612345678";

function fakeServices(
  overrides: Partial<WhatsAppCodeServices> = {},
  { refuse, totals = {} }: { refuse?: string; totals?: Record<string, number> } = {},
) {
  const calls: { rule: string; subject: string }[] = [];
  const services: WhatsAppCodeServices = {
    consumeRateLimit: vi.fn(async (rule: RateLimitRule, subject: string) => {
      calls.push({ rule: rule.name, subject });
      const count = totals[rule.name] ?? 1;
      return { isAllowed: rule.name !== refuse && count <= rule.limit, retryAfterMs: 0, count };
    }),
    dailyCap: 50,
    logCapAlert: vi.fn(),
    sendCode: vi.fn(async (): Promise<{ deliveryId?: string }> => ({})),
    isLastCodeNotOnWhatsApp: vi.fn(async () => false),
    verifyCode: vi.fn(async (): Promise<WhatsAppCodeVerifyResult> => ({
      status: "SIGNED_IN",
      userId: "user-1",
    })),
    ...overrides,
  };
  return { services, rateLimitCalls: calls };
}

const request = (overrides: Partial<WhatsAppCodeRequest>): WhatsAppCodeRequest => ({
  intent: "send",
  phone: "",
  code: "",
  clientIp: "203.0.113.7",
  ...overrides,
});

const codeStep: WhatsAppCodeFormState = {
  ...initialWhatsAppCodeState(PHONE),
  step: "code",
  sentTo: "+212 6 12 34 56 78",
};

const failingSend = (kind: WhatsAppSendErrorKind) =>
  vi.fn(async () => {
    throw new WhatsAppSendError(kind, "simulation");
  });

describe("C6, premier temps : recevoir un code sur WhatsApp", () => {
  it.each(["", "+212 ", "  +212", "+"])(
    "numéro vide (« %s ») : message sous le champ, rien n'est envoyé",
    async (phone) => {
      const { services } = fakeServices();
      const outcome = await runWhatsAppCodeStep(
        initialWhatsAppCodeState(),
        request({ phone }),
        services,
        OPTIONS,
      );
      expect(outcome).toEqual({
        kind: "state",
        state: { ...initialWhatsAppCodeState(phone), error: "emptyPhone" },
      });
      expect(services.sendCode).not.toHaveBeenCalled();
      expect(services.consumeRateLimit).not.toHaveBeenCalled();
    },
  );

  it.each(["+212 512 34 56 78", "+212 6 12", "06 12", "+33 1"])(
    "numéro invalide (« %s ») : saisie gardée",
    async (phone) => {
      const { services } = fakeServices();
      const outcome = await runWhatsAppCodeStep(
        initialWhatsAppCodeState(),
        request({ phone }),
        services,
        OPTIONS,
      );
      expect(outcome).toMatchObject({ state: { step: "phone", phone, error: "invalidPhone" } });
      expect(services.sendCode).not.toHaveBeenCalled();
    },
  );

  it("numéro marocain valide : code envoyé au format international, second temps avec le numéro rappelé", async () => {
    const { services, rateLimitCalls } = fakeServices();
    const outcome = await runWhatsAppCodeStep(
      initialWhatsAppCodeState(),
      request({ phone: ` ${PHONE} ` }),
      services,
      OPTIONS,
    );
    expect(services.sendCode).toHaveBeenCalledExactlyOnceWith(E164);
    expect(outcome).toEqual({
      kind: "state",
      state: {
        step: "code",
        phone: PHONE,
        sentTo: "+212 6 12 34 56 78",
        code: "",
        failedAttempts: 0,
        isCodeBlocked: false,
        notice: undefined,
      },
    });
    // Ordre de l'architecte : adresse IP, numéro, puis plafond général ; pas de plafond « étranger » ici.
    expect(rateLimitCalls).toEqual([
      { rule: "wa-code-send-ip", subject: "203.0.113.7" },
      { rule: "wa-code-send-ip-day", subject: "203.0.113.7" },
      { rule: "wa-code-send-phone", subject: E164 },
      { rule: "wa-code-send-phone-day", subject: E164 },
      { rule: "wa-code-daily-cap", subject: "all" },
    ]);
  });

  it("numéro étranger valide (règle du ticket 015) : accepté, compté aussi dans la part « étranger »", async () => {
    const { services, rateLimitCalls } = fakeServices();
    const outcome = await runWhatsAppCodeStep(
      initialWhatsAppCodeState(),
      request({ phone: "+33 6 45 12 98 70" }),
      services,
      OPTIONS,
    );
    expect(services.sendCode).toHaveBeenCalledWith("+33645129870");
    expect(outcome).toMatchObject({ state: { step: "code", sentTo: "+33 6 45 12 98 70" } });
    // Ordre de l'architecte (2026-12-19) : la part « étranger » avant le plafond général.
    expect(rateLimitCalls.slice(-2)).toEqual([
      { rule: "wa-code-daily-cap-foreign", subject: "all" },
      { rule: "wa-code-daily-cap", subject: "all" },
    ]);
  });

  it("numéro étranger refusé par sa part : le plafond général n'est pas touché, aucune alerte", async () => {
    const { services, rateLimitCalls } = fakeServices({}, { refuse: "wa-code-daily-cap-foreign" });
    const outcome = await runWhatsAppCodeStep(
      initialWhatsAppCodeState(),
      request({ phone: "+33 6 45 12 98 70" }),
      services,
      OPTIONS,
    );
    expect(outcome).toMatchObject({ state: { step: "phone", error: "codesPaused" } });
    expect(rateLimitCalls.map((call) => call.rule)).not.toContain("wa-code-daily-cap");
    expect(services.logCapAlert).not.toHaveBeenCalled();
    expect(services.sendCode).not.toHaveBeenCalled();
  });

  it.each(["wa-code-send-ip", "wa-code-send-ip-day", "wa-code-send-phone", "wa-code-send-phone-day"])(
    "limite « %s » dépassée : « trop de codes », rien n'est envoyé ni compté après elle",
    async (rule) => {
      const { services, rateLimitCalls } = fakeServices({}, { refuse: rule });
      const outcome = await runWhatsAppCodeStep(
        initialWhatsAppCodeState(),
        request({ phone: PHONE }),
        services,
        OPTIONS,
      );
      expect(outcome).toMatchObject({ state: { step: "phone", phone: PHONE, error: "tooManyRequests" } });
      expect(services.sendCode).not.toHaveBeenCalled();
      // La règle qui refuse est la dernière comptée : aucun compteur après elle (ni « étranger » ni général).
      expect(rateLimitCalls.at(-1)?.rule).toBe(rule);
      expect(rateLimitCalls.map((call) => call.rule)).not.toContain("wa-code-daily-cap");
    },
  );

  it("plafond général atteint : « envoi suspendu », alerte « 100 % » au journal", async () => {
    const { services } = fakeServices({}, { totals: { "wa-code-daily-cap": 50 } });
    // Le 50ᵉ code part encore, avec l'alerte ; le 51ᵉ est refusé.
    await runWhatsAppCodeStep(initialWhatsAppCodeState(), request({ phone: PHONE }), services, OPTIONS);
    expect(services.sendCode).toHaveBeenCalledOnce();
    expect(services.logCapAlert).toHaveBeenCalledWith("100", 50);

    const full = fakeServices({}, { totals: { "wa-code-daily-cap": 51 } });
    const outcome = await runWhatsAppCodeStep(
      initialWhatsAppCodeState(),
      request({ phone: PHONE }),
      full.services,
      OPTIONS,
    );
    expect(outcome).toMatchObject({ state: { step: "phone", error: "codesPaused" } });
    expect(full.services.sendCode).not.toHaveBeenCalled();
    expect(full.services.logCapAlert).not.toHaveBeenCalled();
  });

  it("80 % du plafond : alerte au journal, le code part", async () => {
    const { services } = fakeServices({}, { totals: { "wa-code-daily-cap": 40 } });
    await runWhatsAppCodeStep(initialWhatsAppCodeState(), request({ phone: PHONE }), services, OPTIONS);
    expect(services.logCapAlert).toHaveBeenCalledWith("80", 50);
    expect(services.sendCode).toHaveBeenCalledOnce();
  });

  it("part « étranger » atteinte (10 par jour) : « envoi suspendu » pour un numéro étranger seulement", async () => {
    const totals = { "wa-code-daily-cap-foreign": 11 };
    const foreign = fakeServices({}, { totals });
    const outcome = await runWhatsAppCodeStep(
      initialWhatsAppCodeState(),
      request({ phone: "+44 7911 123456" }),
      foreign.services,
      OPTIONS,
    );
    expect(outcome).toMatchObject({ state: { error: "codesPaused" } });
    expect(foreign.services.sendCode).not.toHaveBeenCalled();

    const moroccan = fakeServices({}, { totals });
    await runWhatsAppCodeStep(
      initialWhatsAppCodeState(),
      request({ phone: PHONE }),
      moroccan.services,
      OPTIONS,
    );
    expect(moroccan.services.sendCode).toHaveBeenCalledOnce();
  });

  it.each([
    ["NOT_ON_WHATSAPP", "noWhatsApp"],
    ["RATE_LIMITED", "codesPaused"],
    ["REJECTED", "sendFailed"],
    ["UNAVAILABLE", "sendFailed"],
  ] as const)("WhatsApp refuse l'envoi (%s) : encadré « %s », numéro gardé", async (kind, error) => {
    const { services } = fakeServices({ sendCode: failingSend(kind) });
    const outcome = await runWhatsAppCodeStep(
      initialWhatsAppCodeState(),
      request({ phone: PHONE }),
      services,
      OPTIONS,
    );
    expect(outcome).toEqual({ kind: "state", state: { ...initialWhatsAppCodeState(PHONE), error } });
  });

  it("panne inattendue à l'envoi : « envoi impossible », sans détail technique", async () => {
    const { services } = fakeServices({
      sendCode: vi.fn(async () => {
        throw new Error("base injoignable");
      }),
    });
    const outcome = await runWhatsAppCodeStep(
      initialWhatsAppCodeState(),
      request({ phone: PHONE }),
      services,
      OPTIONS,
    );
    expect(outcome).toMatchObject({ state: { error: "sendFailed" } });
  });
});

describe("C6, second temps : saisir le code", () => {
  it("bon code : la personne est connectée (l'écran choisit où l'envoyer)", async () => {
    const { services } = fakeServices();
    const outcome = await runWhatsAppCodeStep(
      codeStep,
      request({ intent: "verify", code: "482 915" }),
      services,
      OPTIONS,
    );
    expect(services.verifyCode).toHaveBeenCalledExactlyOnceWith(E164, "482915");
    expect(outcome).toEqual({ kind: "signed-in", userId: "user-1" });
  });

  it("code collé en chiffres arabes : accepté", async () => {
    const { services } = fakeServices();
    await runWhatsAppCodeStep(codeStep, request({ intent: "verify", code: "٤٨٢-٩١٥" }), services, OPTIONS);
    expect(services.verifyCode).toHaveBeenCalledWith(E164, "482915");
  });

  it("code incomplet : message sous le champ, rien n'est vérifié", async () => {
    const { services } = fakeServices();
    const outcome = await runWhatsAppCodeStep(
      codeStep,
      request({ intent: "verify", code: "4829" }),
      services,
      OPTIONS,
    );
    expect(outcome).toMatchObject({ state: { step: "code", code: "4829", error: "emptyCode" } });
    expect(services.verifyCode).not.toHaveBeenCalled();
  });

  it("code faux : message sous le champ, code gardé ; au 3ᵉ, le code est bloqué", async () => {
    const wrong = vi.fn(async (): Promise<WhatsAppCodeVerifyResult> => ({ status: "WRONG_CODE" }));
    const { services } = fakeServices({ verifyCode: wrong });
    let current: WhatsAppCodeFormState = codeStep;
    const errors: (string | undefined)[] = [];
    for (let attempt = 0; attempt < 3; attempt += 1) {
      const outcome = await runWhatsAppCodeStep(
        current,
        request({ intent: "verify", code: "111111" }),
        services,
        OPTIONS,
      );
      if (outcome.kind !== "state") throw new Error("état attendu");
      current = outcome.state;
      errors.push(current.error);
    }
    expect(errors).toEqual(["wrongCode", "wrongCode", "tooManyAttempts"]);
    expect(current).toMatchObject({ isCodeBlocked: true, code: "", failedAttempts: 3 });
  });

  it.each([
    ["EXPIRED_CODE", "expiredCode"],
    ["TOO_MANY_ATTEMPTS", "tooManyAttempts"],
  ] as const)("%s : encadré, code bloqué (il faut un nouveau code)", async (status, error) => {
    const { services } = fakeServices({ verifyCode: vi.fn(async () => ({ status })) });
    const outcome = await runWhatsAppCodeStep(
      codeStep,
      request({ intent: "verify", code: "482915" }),
      services,
      OPTIONS,
    );
    expect(outcome).toMatchObject({ state: { step: "code", isCodeBlocked: true, error } });
  });

  it("compte en cours de suppression : retour au premier temps avec l'encadré", async () => {
    const { services } = fakeServices({
      verifyCode: vi.fn(async () => ({ status: "DELETION_IN_PROGRESS" as const })),
    });
    const outcome = await runWhatsAppCodeStep(
      codeStep,
      request({ intent: "verify", code: "482915" }),
      services,
      OPTIONS,
    );
    expect(outcome).toMatchObject({ state: { step: "phone", phone: PHONE, error: "deletionInProgress" } });
  });

  it("trop d'essais depuis cette adresse IP : « trop de demandes », rien n'est vérifié", async () => {
    const { services } = fakeServices({}, { refuse: "pro-login-verify-ip" });
    const outcome = await runWhatsAppCodeStep(
      codeStep,
      request({ intent: "verify", code: "482915" }),
      services,
      OPTIONS,
    );
    expect(outcome).toMatchObject({ state: { error: "tooManyRequests" } });
    expect(services.verifyCode).not.toHaveBeenCalled();
  });

  it("panne à la vérification : erreur générale, code gardé", async () => {
    const { services } = fakeServices({
      verifyCode: vi.fn(async () => {
        throw new Error("panne");
      }),
    });
    const outcome = await runWhatsAppCodeStep(
      codeStep,
      request({ intent: "verify", code: "482915" }),
      services,
      OPTIONS,
    );
    expect(outcome).toMatchObject({ state: { code: "482915", error: "generic" } });
  });

  it("nouveau code : envoyé au même numéro, encadré « nouveau code », essais remis à zéro", async () => {
    const { services } = fakeServices();
    const blocked = {
      ...codeStep,
      failedAttempts: 3,
      isCodeBlocked: true,
      error: "tooManyAttempts" as const,
    };
    const outcome = await runWhatsAppCodeStep(blocked, request({ intent: "resend" }), services, OPTIONS);
    expect(services.sendCode).toHaveBeenCalledWith(E164);
    expect(outcome).toMatchObject({
      state: { step: "code", notice: "resent", failedAttempts: 0, isCodeBlocked: false },
    });
    expect(outcome.kind === "state" ? outcome.state.error : "connecté").toBeUndefined();
  });

  it("nouveau code refusé : on reste au second temps, avec l'encadré", async () => {
    const { services } = fakeServices({ sendCode: failingSend("NOT_ON_WHATSAPP") });
    const outcome = await runWhatsAppCodeStep(codeStep, request({ intent: "resend" }), services, OPTIONS);
    expect(outcome).toMatchObject({ state: { step: "code", error: "noWhatsApp", notice: undefined } });
  });

  it("027-f : l'identifiant opaque de l'envoi est rendu avec le second temps (premier envoi et nouveau code)", async () => {
    const { services } = fakeServices({ sendCode: vi.fn(async () => ({ deliveryId: DELIVERY_ID })) });
    const first = await runWhatsAppCodeStep(
      initialWhatsAppCodeState(),
      request({ phone: PHONE }),
      services,
      OPTIONS,
    );
    expect(first).toMatchObject({ state: { step: "code", deliveryId: DELIVERY_ID } });
    const again = await runWhatsAppCodeStep(codeStep, request({ intent: "resend" }), services, OPTIONS);
    expect(again).toMatchObject({ state: { step: "code", notice: "resent", deliveryId: DELIVERY_ID } });
  });

  it("027-f, CA4 : dernier code en échec 131026 → encadré 4g sans nouvel envoi ni plafond général", async () => {
    const { services, rateLimitCalls } = fakeServices({ isLastCodeNotOnWhatsApp: vi.fn(async () => true) });
    const outcome = await runWhatsAppCodeStep(codeStep, request({ intent: "resend" }), services, OPTIONS);
    expect(outcome).toMatchObject({ state: { step: "code", error: "noWhatsApp", notice: undefined } });
    expect(services.isLastCodeNotOnWhatsApp).toHaveBeenCalledExactlyOnceWith(E164);
    expect(services.sendCode).not.toHaveBeenCalled();
    // Limites par adresse IP et par numéro d'abord (pas de sondage libre), plafond général jamais touché.
    expect(rateLimitCalls.map((call) => call.rule)).toEqual([
      "wa-code-send-ip",
      "wa-code-send-ip-day",
      "wa-code-send-phone",
      "wa-code-send-phone-day",
    ]);
  });

  it("027-f, CA4 : limite par numéro dépassée → « trop de codes », l'état du dernier code n'est pas lu", async () => {
    const { services } = fakeServices(
      { isLastCodeNotOnWhatsApp: vi.fn(async () => true) },
      { refuse: "wa-code-send-phone" },
    );
    const outcome = await runWhatsAppCodeStep(codeStep, request({ intent: "resend" }), services, OPTIONS);
    expect(outcome).toMatchObject({ state: { error: "tooManyRequests" } });
    expect(services.isLastCodeNotOnWhatsApp).not.toHaveBeenCalled();
  });

  it("027-f : premier envoi (« Recevoir un code ») : l'état du dernier code n'est pas lu, le code part", async () => {
    const { services } = fakeServices({ isLastCodeNotOnWhatsApp: vi.fn(async () => true) });
    await runWhatsAppCodeStep(initialWhatsAppCodeState(), request({ phone: PHONE }), services, OPTIONS);
    expect(services.isLastCodeNotOnWhatsApp).not.toHaveBeenCalled();
    expect(services.sendCode).toHaveBeenCalledOnce();
  });

  it("« Changer de numéro » : premier temps, numéro gardé", async () => {
    const { services } = fakeServices();
    const outcome = await runWhatsAppCodeStep(
      codeStep,
      request({ intent: "change-phone" }),
      services,
      OPTIONS,
    );
    expect(outcome).toEqual({ kind: "state", state: initialWhatsAppCodeState(PHONE) });
  });
});

describe("état venu du navigateur", () => {
  it("ne garde que des valeurs de la bonne forme", () => {
    expect(sanitizeWhatsAppCodeState(null, 30)).toEqual(initialWhatsAppCodeState());
    expect(
      sanitizeWhatsAppCodeState(
        {
          step: "code",
          phone: "x".repeat(50),
          sentTo: "faux",
          code: "1",
          failedAttempts: 99,
          isCodeBlocked: true,
        },
        30,
      ),
    ).toEqual({
      step: "code",
      phone: "x".repeat(30),
      sentTo: "",
      code: "",
      failedAttempts: 3,
      isCodeBlocked: true,
    });
    expect(sanitizeWhatsAppCodeState({ step: "autre", failedAttempts: -1 }, 30)).toMatchObject({
      step: "phone",
      failedAttempts: 0,
    });
  });

  it("027-f : l'identifiant de l'envoi n'est gardé que s'il a la forme d'un UUID", () => {
    expect(sanitizeWhatsAppCodeState({ step: "code", deliveryId: DELIVERY_ID }, 30).deliveryId).toBe(
      DELIVERY_ID,
    );
    for (const deliveryId of ["wamid.ABC", "", 12, { id: DELIVERY_ID }]) {
      expect(sanitizeWhatsAppCodeState({ step: "code", deliveryId }, 30)).not.toHaveProperty("deliveryId");
    }
  });

  it("intention inconnue : « recevoir un code »", () => {
    expect(parseWhatsAppCodeIntent("verify")).toBe("verify");
    expect(parseWhatsAppCodeIntent("change-phone")).toBe("change-phone");
    expect(parseWhatsAppCodeIntent("supprimer")).toBe("send");
    expect(parseWhatsAppCodeIntent(null)).toBe("send");
  });
});
