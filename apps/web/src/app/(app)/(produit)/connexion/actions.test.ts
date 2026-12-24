import { randomUUID } from "node:crypto";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { GOOGLE_ORIGIN_COOKIE, googleOriginCookieOptions } from "../../../../auth/google";
import { clientGoogleSignInAction, clientLoginDeliveryAction } from "./actions";

// Revue + QA du ticket 027-f : l'action d'état de l'envoi du code (C6) relit l'interrupteur `CLIENT_ACCOUNT_VISIBLE`,
// refuse tout identifiant qui n'a pas la forme d'un UUID avant de toucher la base, et ne rend qu'un état. Sans base :
// la lecture est simulée, son filtrage est testé dans `whatsapp-code.int.test.ts` et `auth-code-message.int.test.ts`.
const mocks = vi.hoisted(() => ({
  readWhatsAppCodeDelivery: vi.fn(),
  signInSocial: vi.fn(),
  setCookie: vi.fn(),
}));

vi.mock("@rdv/db", async (importOriginal) => ({
  ...(await importOriginal<object>()),
  getDb: () => ({}),
}));
vi.mock("../../../../auth-code/whatsapp-code-delivery", () => ({
  readWhatsAppCodeDelivery: mocks.readWhatsAppCodeDelivery,
}));
// Ticket 027-g : Better Auth simulé (aucun appel à Google).
vi.mock("../../../../auth/server", () => ({
  getAuth: () => ({ api: { signInSocial: mocks.signInSocial } }),
}));
// BUG-026 : cookie d'origine posé par l'action (le magasin de cookies de Next.js est simulé).
vi.mock("next/headers", () => ({
  cookies: async () => ({ set: mocks.setCookie }),
  headers: async () => new Headers(),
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

describe("clientGoogleSignInAction (ticket 027-g)", () => {
  const GOOGLE_URL = "https://accounts.google.com/o/oauth2/v2/auth?state=abc";
  const C4 = "/mes-rendez-vous/0b8f1c2e-1111-4222-8333-944455556666";

  function formWith(fields: Record<string, string> = {}): FormData {
    const formData = new FormData();
    for (const [name, value] of Object.entries(fields)) formData.set(name, value);
    return formData;
  }

  beforeEach(() => {
    vi.stubEnv("GOOGLE_CLIENT_ID", "test-client-id");
    vi.stubEnv("GOOGLE_CLIENT_SECRET", "test-client-secret");
    mocks.signInSocial.mockResolvedValue({ url: GOOGLE_URL, redirect: false });
  });

  it("CA2 : sans les clés Google ou interrupteur éteint, « introuvable », rien ne part", async () => {
    vi.stubEnv("GOOGLE_CLIENT_SECRET", "");
    await expect(clientGoogleSignInAction(formWith())).rejects.toThrow("NOT_FOUND");
    vi.stubEnv("GOOGLE_CLIENT_SECRET", "test-client-secret");
    vi.stubEnv("CLIENT_ACCOUNT_VISIBLE", "false");
    await expect(clientGoogleSignInAction(formWith())).rejects.toThrow("NOT_FOUND");
    expect(mocks.signInSocial).not.toHaveBeenCalled();
    expect(mocks.setCookie).not.toHaveBeenCalled();
  });

  it("BUG-026 : pose le cookie d'origine `client`, avec les options communes", async () => {
    vi.stubEnv("BETTER_AUTH_URL", "https://rendo.example");
    await expect(clientGoogleSignInAction(formWith({ retour: C4 }))).rejects.toThrow(
      `REDIRECT ${GOOGLE_URL}`,
    );
    expect(mocks.setCookie).toHaveBeenCalledExactlyOnceWith(
      GOOGLE_ORIGIN_COOKIE,
      "client",
      googleOriginCookieOptions(true),
    );
  });

  it("CA4 : départ vers Google, arrivée sur C7 et échec sur C6, calculés par le serveur", async () => {
    await expect(clientGoogleSignInAction(formWith())).rejects.toThrow(`REDIRECT ${GOOGLE_URL}`);
    expect(mocks.signInSocial).toHaveBeenCalledExactlyOnceWith({
      body: {
        provider: "google",
        callbackURL: "/mes-rendez-vous",
        errorCallbackURL: "/connexion",
        disableRedirect: true,
      },
    });
  });

  it("CA4 : page du client gardée ; une page du professionnel ou un autre site mène à C7", async () => {
    await expect(clientGoogleSignInAction(formWith({ retour: C4 }))).rejects.toThrow("REDIRECT");
    expect(mocks.signInSocial.mock.calls[0]?.[0].body).toMatchObject({
      callbackURL: C4,
      errorCallbackURL: `/connexion?retour=${encodeURIComponent(C4)}`,
    });
    for (const retour of ["/pro", "/pro/agenda", "https://exemple.com"]) {
      mocks.signInSocial.mockClear();
      await expect(clientGoogleSignInAction(formWith({ retour }))).rejects.toThrow("REDIRECT");
      expect(mocks.signInSocial.mock.calls[0]?.[0].body).toMatchObject({
        callbackURL: "/mes-rendez-vous",
        errorCallbackURL: "/connexion",
      });
    }
  });

  it("départ impossible (base injoignable) : retour sur C6 avec le message d'échec, rien de personnel au journal", async () => {
    mocks.signInSocial.mockRejectedValue(new TypeError("connexion refusée à +212612345678"));
    const log = vi.spyOn(console, "error").mockImplementation(() => {});
    await expect(clientGoogleSignInAction(formWith({ retour: C4 }))).rejects.toThrow(
      `REDIRECT /connexion?retour=${encodeURIComponent(C4)}&error=start_failed`,
    );
    expect(JSON.stringify(log.mock.calls)).not.toContain("+212");
    log.mockRestore();
  });
});
