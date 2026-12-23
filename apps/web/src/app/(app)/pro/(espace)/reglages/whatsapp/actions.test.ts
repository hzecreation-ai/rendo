import { randomUUID } from "node:crypto";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { changeProPhoneDeliveryAction } from "./actions";

// Ticket 056, CA4 : action d'état de l'envoi du code de P9 (« Connexion par WhatsApp », changer de numéro). Elle relit l'interrupteur `PRO_WHATSAPP_LOGIN_VISIBLE` et la session
// de l'écran, refuse tout identifiant qui n'a pas la forme d'un UUID avant de toucher la base, et ne rend qu'un état.
// Sans base : la lecture et la session sont simulées (filtrage de la lecture : `whatsapp-code.int.test.ts`).
const mocks = vi.hoisted(() => ({ readWhatsAppCodeDelivery: vi.fn(), getSessionUser: vi.fn() }));

vi.mock("@rdv/db", async (importOriginal) => ({
  ...(await importOriginal<object>()),
  getDb: () => ({}),
}));
vi.mock("../../../../../../auth-code/whatsapp-code-delivery", () => ({
  readWhatsAppCodeDelivery: mocks.readWhatsAppCodeDelivery,
}));
vi.mock("../../../../../../auth/server", async (importOriginal) => ({
  ...(await importOriginal<object>()),
  getSessionUser: mocks.getSessionUser,
}));
vi.mock("next/navigation", () => ({
  notFound: () => {
    throw new Error("NOT_FOUND");
  },
  redirect: (path: string) => {
    throw new Error(`REDIRECT ${path}`);
  },
}));

beforeEach(() => {
  vi.stubEnv("PRO_WHATSAPP_LOGIN_VISIBLE", "true");
  mocks.readWhatsAppCodeDelivery.mockResolvedValue("NO_WHATSAPP");
  mocks.getSessionUser.mockResolvedValue({ id: "user-1" });
});

afterEach(() => {
  vi.unstubAllEnvs();
  vi.clearAllMocks();
});

describe("changeProPhoneDeliveryAction (ticket 056, CA4)", () => {
  it("interrupteur éteint : « introuvable », la base n'est pas lue", async () => {
    vi.stubEnv("PRO_WHATSAPP_LOGIN_VISIBLE", "false");
    await expect(changeProPhoneDeliveryAction(randomUUID())).rejects.toThrow("NOT_FOUND");
    expect(mocks.readWhatsAppCodeDelivery).not.toHaveBeenCalled();
  });

  it("identifiant mal formé (ou d'un autre type, venu du navigateur) : UNKNOWN sans lire la base", async () => {
    for (const value of ["", "wamid.ABC", "' OR 1=1 --", "+212612345678", 42, null, { id: randomUUID() }]) {
      expect(await changeProPhoneDeliveryAction(value as string), String(value)).toBe("UNKNOWN");
    }
    expect(mocks.readWhatsAppCodeDelivery).not.toHaveBeenCalled();
  });

  it("sans session : UNKNOWN, sans redirection ni lecture de la base", async () => {
    mocks.getSessionUser.mockResolvedValue(null);
    expect(await changeProPhoneDeliveryAction(randomUUID())).toBe("UNKNOWN");
    expect(mocks.readWhatsAppCodeDelivery).not.toHaveBeenCalled();
  });

  it("session et identifiant bien formé : rend l'état seul, tel que lu", async () => {
    const id = randomUUID();
    expect(await changeProPhoneDeliveryAction(id)).toBe("NO_WHATSAPP");
    expect(mocks.readWhatsAppCodeDelivery).toHaveBeenCalledExactlyOnceWith({}, id, expect.any(Date));
  });
});
