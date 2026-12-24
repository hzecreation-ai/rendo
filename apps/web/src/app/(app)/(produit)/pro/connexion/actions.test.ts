import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { GOOGLE_ORIGIN_COOKIE, googleOriginCookieOptions } from "../../../../../auth/google";
import { proGoogleSignInAction } from "./actions";

// Revue + QA du ticket 027-g : le départ vers Google de P1 passe désormais par `googleSignInDestination`, mis en commun
// avec C6. Ce test fixe le comportement de P1 du ticket 013 (404 sans clés, adresses calculées par le serveur, échec du
// départ ramené sur P1), sans base ni appel à Google : Better Auth est simulé.
const mocks = vi.hoisted(() => ({ signInSocial: vi.fn(), setCookie: vi.fn() }));

vi.mock("../../../../../auth/server", () => ({
  getAuth: () => ({ api: { signInSocial: mocks.signInSocial } }),
  getEmailSender: () => ({}),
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

const GOOGLE_URL = "https://accounts.google.com/o/oauth2/v2/auth?state=abc";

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

afterEach(() => {
  vi.unstubAllEnvs();
  vi.clearAllMocks();
});

describe("proGoogleSignInAction (ticket 013, inchangé après la mise en commun du 027-g)", () => {
  it("sans les clés Google : « introuvable », rien ne part", async () => {
    vi.stubEnv("GOOGLE_CLIENT_ID", "");
    await expect(proGoogleSignInAction(formWith())).rejects.toThrow("NOT_FOUND");
    expect(mocks.signInSocial).not.toHaveBeenCalled();
    expect(mocks.setCookie).not.toHaveBeenCalled();
  });

  it("BUG-026 : pose le cookie d'origine `pro`, avec les options communes (Secure selon le site)", async () => {
    vi.stubEnv("BETTER_AUTH_URL", "https://rendo.example");
    await expect(proGoogleSignInAction(formWith())).rejects.toThrow(`REDIRECT ${GOOGLE_URL}`);
    expect(mocks.setCookie).toHaveBeenCalledExactlyOnceWith(
      GOOGLE_ORIGIN_COOKIE,
      "pro",
      googleOriginCookieOptions(true),
    );
    mocks.setCookie.mockClear();
    vi.stubEnv("BETTER_AUTH_URL", "http://localhost:3100");
    mocks.signInSocial.mockRejectedValue(new TypeError("base injoignable"));
    const log = vi.spyOn(console, "error").mockImplementation(() => {});
    await expect(proGoogleSignInAction(formWith())).rejects.toThrow(
      "REDIRECT /pro/connexion?error=start_failed",
    );
    log.mockRestore();
    expect(mocks.setCookie).toHaveBeenCalledExactlyOnceWith(
      GOOGLE_ORIGIN_COOKIE,
      "pro",
      googleOriginCookieOptions(false),
    );
  });

  it("départ vers Google : arrivée sur /pro, échec sur P1, quel que soit l'interrupteur du compte client", async () => {
    vi.stubEnv("CLIENT_ACCOUNT_VISIBLE", "false");
    await expect(proGoogleSignInAction(formWith())).rejects.toThrow(`REDIRECT ${GOOGLE_URL}`);
    expect(mocks.signInSocial).toHaveBeenCalledExactlyOnceWith({
      body: {
        provider: "google",
        callbackURL: "/pro",
        errorCallbackURL: "/pro/connexion",
        disableRedirect: true,
      },
    });
  });

  it("une page du client ou un autre site demandés : jamais ailleurs que /pro", async () => {
    for (const retour of ["/mes-rendez-vous", "https://exemple.com/pro", "//exemple.com"]) {
      mocks.signInSocial.mockClear();
      await expect(proGoogleSignInAction(formWith({ retour }))).rejects.toThrow("REDIRECT");
      expect(mocks.signInSocial.mock.calls[0]?.[0].body).toMatchObject({
        callbackURL: "/pro",
        errorCallbackURL: "/pro/connexion",
      });
    }
  });

  it("départ impossible : retour sur P1 avec `start_failed`, rien de personnel au journal", async () => {
    mocks.signInSocial.mockRejectedValue(new TypeError("connexion refusée pour nadia@example.ma"));
    const log = vi.spyOn(console, "error").mockImplementation(() => {});
    await expect(proGoogleSignInAction(formWith())).rejects.toThrow(
      "REDIRECT /pro/connexion?error=start_failed",
    );
    expect(JSON.stringify(log.mock.calls)).not.toContain("nadia");
    log.mockRestore();
  });
});
