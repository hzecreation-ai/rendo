import { describe, expect, it, vi } from "vitest";
import {
  type WhatsAppCodeFormState,
  type WhatsAppCodeRequest,
  type WhatsAppCodeVerifyResult,
  initialWhatsAppCodeState,
} from "../auth-code/whatsapp-code-flow";
import {
  PRO_PHONE_CODE_OPTIONS,
  type ProWhatsAppLoginServices,
  runProWhatsAppLoginStep,
} from "./pro-whatsapp-login";

// Ticket 040-b : formulaire WhatsApp de P1, sans base ni réseau (services simulés). Le parcours du code lui-même est
// celui de C6, testé par `whatsapp-code-flow.test.ts` ; ici, la règle du numéro du professionnel et l'arrivée.

function fakeServices(overrides: Partial<ProWhatsAppLoginServices> = {}): ProWhatsAppLoginServices {
  return {
    consumeRateLimit: vi.fn(async () => ({ isAllowed: true, retryAfterMs: 0, count: 1 })),
    dailyCap: 50,
    logCapAlert: vi.fn(),
    sendCode: vi.fn(async (): Promise<{ deliveryId?: string }> => ({})),
    isLastCodeNotOnWhatsApp: vi.fn(async () => false),
    verifyCode: vi.fn(async (): Promise<WhatsAppCodeVerifyResult> => ({
      status: "SIGNED_IN",
      userId: "user-1",
    })),
    homePathFor: vi.fn(async () => "/pro/profil"),
    ...overrides,
  };
}

const request = (overrides: Partial<WhatsAppCodeRequest>): WhatsAppCodeRequest => ({
  intent: "send",
  phone: "",
  code: "",
  clientIp: "203.0.113.7",
  ...overrides,
});

describe("P1, numéro du professionnel (parseProMobile)", () => {
  it.each([
    ["06 12 34 56 78", "+212612345678"],
    ["0712-34-56-78", "+212712345678"],
    ["+212 6 12 34 56 78", "+212612345678"],
    ["612345678", "+212612345678"],
  ])("« %s » : code envoyé à %s", async (phone, e164) => {
    const services = fakeServices();
    const outcome = await runProWhatsAppLoginStep(initialWhatsAppCodeState(), request({ phone }), services);
    expect(outcome).toMatchObject({ kind: "state", state: { step: "code", sentTo: expect.any(String) } });
    expect(services.sendCode).toHaveBeenCalledWith(e164);
  });

  it.each([
    ["", "emptyPhone"],
    ["06 12 34", "invalidPhone"],
    ["abc", "invalidPhone"],
    // Fixe marocain et numéro étranger : pas un mobile marocain.
    ["05 22 12 34 56", "notMoroccanMobile"],
    ["+33 6 12 34 56 78", "notMoroccanMobile"],
  ] as const)("« %s » : %s sous le champ, aucun code envoyé ni compté", async (phone, error) => {
    const services = fakeServices();
    const outcome = await runProWhatsAppLoginStep(initialWhatsAppCodeState(), request({ phone }), services);
    expect(outcome).toEqual({ kind: "state", state: { ...initialWhatsAppCodeState(phone), error } });
    expect(services.sendCode).not.toHaveBeenCalled();
    expect(services.consumeRateLimit).not.toHaveBeenCalled();
  });

  it("la règle refuse ce que C6 accepterait (numéro étranger)", () => {
    expect(PRO_PHONE_CODE_OPTIONS.parsePhone("+33612345678")).toEqual({
      ok: false,
      error: "notMoroccanMobile",
    });
    expect(PRO_PHONE_CODE_OPTIONS.formatPhone("+212612345678")).toBe("+212 6 12 34 56 78");
  });
});

describe("P1, arrivée après le bon code", () => {
  const codeStep: WhatsAppCodeFormState = {
    ...initialWhatsAppCodeState("0612345678"),
    step: "code",
    sentTo: "+212 6 12 34 56 78",
  };

  it("connecté : la page d'arrivée du compte ouvert (règle commune de P1)", async () => {
    const services = fakeServices({ homePathFor: vi.fn(async () => "/pro") });
    const outcome = await runProWhatsAppLoginStep(
      codeStep,
      request({ intent: "verify", code: "482915" }),
      services,
    );
    expect(outcome).toEqual({ kind: "redirect", path: "/pro" });
    expect(services.verifyCode).toHaveBeenCalledWith("+212612345678", "482915");
    expect(services.homePathFor).toHaveBeenCalledWith("user-1");
  });

  it("code faux : on reste au second temps, aucune page d'arrivée demandée", async () => {
    const services = fakeServices({ verifyCode: vi.fn(async () => ({ status: "WRONG_CODE" }) as const) });
    const outcome = await runProWhatsAppLoginStep(
      codeStep,
      request({ intent: "verify", code: "000000" }),
      services,
    );
    expect(outcome).toMatchObject({ kind: "state", state: { step: "code", error: "wrongCode" } });
    expect(services.homePathFor).not.toHaveBeenCalled();
  });
});
