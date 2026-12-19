import { randomUUID } from "node:crypto";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { clientLoginDeliveryAction } from "./actions";

// Revue + QA du ticket 027-f : l'action d'état de l'envoi du code (C6) relit l'interrupteur `CLIENT_ACCOUNT_VISIBLE`,
// refuse tout identifiant qui n'a pas la forme d'un UUID avant de toucher la base, et ne rend qu'un état. Sans base :
// la lecture est simulée, son filtrage est testé dans `whatsapp-code.int.test.ts` et `auth-code-message.int.test.ts`.
const mocks = vi.hoisted(() => ({ readWhatsAppCodeDelivery: vi.fn() }));

vi.mock("@rdv/db", async (importOriginal) => ({
  ...(await importOriginal<object>()),
  getDb: () => ({}),
}));
vi.mock("../../../../auth-code/whatsapp-code-delivery", () => ({
  readWhatsAppCodeDelivery: mocks.readWhatsAppCodeDelivery,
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
  vi.stubEnv("CLIENT_ACCOUNT_VISIBLE", "true");
  mocks.readWhatsAppCodeDelivery.mockResolvedValue("NO_WHATSAPP");
});

afterEach(() => {
  vi.unstubAllEnvs();
  vi.clearAllMocks();
});

describe("clientLoginDeliveryAction (027-f, CA3 et CA7)", () => {
  it("interrupteur éteint : « introuvable », la base n'est pas lue", async () => {
    vi.stubEnv("CLIENT_ACCOUNT_VISIBLE", "false");
    await expect(clientLoginDeliveryAction(randomUUID())).rejects.toThrow("NOT_FOUND");
    expect(mocks.readWhatsAppCodeDelivery).not.toHaveBeenCalled();
  });

  it("identifiant mal formé (ou d'un autre type, venu du navigateur) : UNKNOWN sans lire la base", async () => {
    for (const value of ["", "wamid.ABC", "' OR 1=1 --", "+212612345678", 42, null, { id: randomUUID() }]) {
      expect(await clientLoginDeliveryAction(value as string), String(value)).toBe("UNKNOWN");
    }
    expect(mocks.readWhatsAppCodeDelivery).not.toHaveBeenCalled();
  });

  it("identifiant bien formé : rend l'état seul, tel que lu", async () => {
    const id = randomUUID();
    expect(await clientLoginDeliveryAction(id)).toBe("NO_WHATSAPP");
    expect(mocks.readWhatsAppCodeDelivery).toHaveBeenCalledExactlyOnceWith({}, id, expect.any(Date));
  });
});
