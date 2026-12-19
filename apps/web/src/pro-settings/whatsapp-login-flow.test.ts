import { describe, expect, it, vi } from "vitest";
import {
  type WhatsAppCodeCheck,
  type WhatsAppCodeDriver,
  type WhatsAppCodeFormState,
  type WhatsAppCodeSendResult,
  initialWhatsAppCodeState,
} from "../auth-code/whatsapp-code-flow";
import { newPhoneError, runWhatsAppLoginStep } from "./whatsapp-login-flow";

// Ticket 040-c (CA2 à CA4) : sous-écran « Connexion par WhatsApp », sans base ni réseau (moteur simulé). Le moteur
// réel (`attachProvenPhoneDriver`) est vérifié avec Better Auth dans `whatsapp-login.int.test.ts`.

const CURRENT = "+212612345678";
const IP = "203.0.113.7";

function fakeDriver({
  refusal,
  check = { status: "DONE", userId: "user-1" },
}: {
  refusal?: Extract<WhatsAppCodeSendResult, { error: unknown }>["error"];
  check?: WhatsAppCodeCheck;
} = {}) {
  return {
    send: vi.fn(async (): Promise<WhatsAppCodeSendResult> => (refusal ? { error: refusal } : {})),
    verify: vi.fn(async () => check),
  } satisfies WhatsAppCodeDriver;
}

const sendRequest = (phone: string) => ({ intent: "send" as const, phone, code: "", clientIp: IP });

describe("newPhoneError (CA2, CA4)", () => {
  it.each([
    ["", "emptyPhone"],
    ["+212 ", "emptyPhone"],
    ["06 12", "invalidPhone"],
    ["abc", "invalidPhone"],
    ["05 22 12 34 56", "notMoroccanMobile"],
    ["+33 6 45 12 98 70", "notMoroccanMobile"],
    ["06 12 34 56 78", "samePhone"],
    ["+212 6 12 34 56 78", "samePhone"],
  ] as const)("« %s » → %s", (raw, expected) => {
    expect(newPhoneError(raw, CURRENT)).toBe(expected);
  });

  it("un autre mobile marocain est accepté ; sans numéro prouvé, aucun n'est « le même »", () => {
    expect(newPhoneError("07 11 22 33 44", CURRENT)).toBeNull();
    expect(newPhoneError("06 12 34 56 78", null)).toBeNull();
  });
});

describe("runWhatsAppLoginStep", () => {
  it("même numéro que l'actuel : message clair, aucun code demandé au moteur", async () => {
    const driver = fakeDriver();
    const outcome = await runWhatsAppLoginStep(
      initialWhatsAppCodeState("+212 "),
      sendRequest("0612345678"),
      driver,
      CURRENT,
    );
    expect(outcome).toEqual({
      kind: "state",
      state: { ...initialWhatsAppCodeState("0612345678"), error: "samePhone" },
    });
    expect(driver.send).not.toHaveBeenCalled();
  });

  it("fixe ou étranger : refusé avant tout envoi", async () => {
    const driver = fakeDriver();
    for (const phone of ["0522123456", "+33645129870"]) {
      const outcome = await runWhatsAppLoginStep(
        initialWhatsAppCodeState(),
        sendRequest(phone),
        driver,
        CURRENT,
      );
      expect(outcome).toMatchObject({ kind: "state", state: { step: "phone", error: "notMoroccanMobile" } });
    }
    expect(driver.send).not.toHaveBeenCalled();
  });

  it("nouveau numéro : code envoyé au **nouveau** numéro, second temps avec le numéro groupé", async () => {
    const driver = fakeDriver();
    const outcome = await runWhatsAppLoginStep(
      initialWhatsAppCodeState(),
      sendRequest("07 11 22 33 44"),
      driver,
      CURRENT,
    );
    expect(driver.send).toHaveBeenCalledWith("+212711223344", IP, false);
    expect(outcome).toMatchObject({ kind: "state", state: { step: "code", sentTo: "+212 7 11 22 33 44" } });
  });

  it("numéro prouvé par un autre compte : `phoneTaken`, premier temps", async () => {
    const driver = fakeDriver({ refusal: "phoneTaken" });
    const outcome = await runWhatsAppLoginStep(
      initialWhatsAppCodeState(),
      sendRequest("0711223344"),
      driver,
      CURRENT,
    );
    expect(outcome).toMatchObject({ kind: "state", state: { step: "phone", error: "phoneTaken" } });
  });

  it("« Recevoir un nouveau code » sur un numéro trafiqué égal à l'actuel : refusé, aucun envoi", async () => {
    const driver = fakeDriver();
    const previous: WhatsAppCodeFormState = { ...initialWhatsAppCodeState("0612345678"), step: "code" };
    const outcome = await runWhatsAppLoginStep(
      previous,
      { intent: "resend", phone: "", code: "", clientIp: IP },
      driver,
      CURRENT,
    );
    expect(outcome).toMatchObject({ kind: "state", state: { step: "phone", error: "samePhone" } });
    expect(driver.send).not.toHaveBeenCalled();
  });

  it("bon code : terminé ; code faux : on reste au second temps", async () => {
    const previous: WhatsAppCodeFormState = { ...initialWhatsAppCodeState("0711223344"), step: "code" };
    const verify = { intent: "verify" as const, phone: "", code: "482915", clientIp: IP };
    expect(await runWhatsAppLoginStep(previous, verify, fakeDriver(), CURRENT)).toEqual({
      kind: "done",
      userId: "user-1",
    });
    const wrong = await runWhatsAppLoginStep(
      previous,
      verify,
      fakeDriver({ check: { status: "WRONG_CODE" } }),
      CURRENT,
    );
    expect(wrong).toMatchObject({ kind: "state", state: { step: "code", error: "wrongCode" } });
  });
});
