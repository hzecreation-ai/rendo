import { describe, expect, it, vi } from "vitest";
import { DELETION_IN_PROGRESS_CODE, newUserData } from "./auth";
import {
  GOOGLE_CALLBACK_PATH,
  GOOGLE_EMAIL_UNVERIFIED_CODE,
  googleLoginErrorOf,
  isGoogleCallbackRequest,
  isClientGoogleLoginVisible,
  isGoogleLoginAvailable,
  keepsProviderName,
  readGoogleCredentials,
  rejectUnverifiedOAuthEmail,
  withoutProviderTokens,
} from "./google";
import { routeAuthRequest } from "./google-callback-route";

// Ticket 013 : règles de la connexion Google, sans Better Auth ni réseau. Valeurs factices seulement.

describe("clés Google présentes ou non (CA4)", () => {
  it("vrai seulement avec les deux clés non vides", () => {
    expect(isGoogleLoginAvailable({ GOOGLE_CLIENT_ID: "id", GOOGLE_CLIENT_SECRET: "secret" })).toBe(true);
    expect(isGoogleLoginAvailable({})).toBe(false);
    expect(isGoogleLoginAvailable({ GOOGLE_CLIENT_ID: "id" })).toBe(false);
    expect(isGoogleLoginAvailable({ GOOGLE_CLIENT_SECRET: "secret" })).toBe(false);
    expect(isGoogleLoginAvailable({ GOOGLE_CLIENT_ID: "", GOOGLE_CLIENT_SECRET: "secret" })).toBe(false);
    expect(isGoogleLoginAvailable({ GOOGLE_CLIENT_ID: "id", GOOGLE_CLIENT_SECRET: "  " })).toBe(false);
  });

  it("les espaces d'un copier-coller sont retirés", () => {
    expect(readGoogleCredentials({ GOOGLE_CLIENT_ID: " id ", GOOGLE_CLIENT_SECRET: "secret\n" })).toEqual({
      clientId: "id",
      clientSecret: "secret",
    });
    expect(readGoogleCredentials({ GOOGLE_CLIENT_ID: "id" })).toBeNull();
  });
});

describe("une seule route de Better Auth ouverte : le retour de Google", () => {
  it("reconnaît GET /api/auth/callback/google, et rien d'autre", () => {
    expect(GOOGLE_CALLBACK_PATH).toBe("/api/auth/callback/google");
    expect(isGoogleCallbackRequest("GET", "/api/auth/callback/google")).toBe(true);
    expect(isGoogleCallbackRequest("get", "/api/auth/callback/google/")).toBe(true);
    expect(isGoogleCallbackRequest("POST", "/api/auth/callback/google")).toBe(false);
    for (const pathname of [
      "/api/auth/callback/github",
      "/api/auth/sign-in/social",
      "/api/auth/email-otp/request-email-change",
      "/api/auth/email-otp/change-email",
      "/api/auth/get-session",
      "/api/auth/error",
      "/api/auth/callback/google/extra",
    ]) {
      expect(isGoogleCallbackRequest("GET", pathname)).toBe(false);
    }
  });

  const handled = new Response("better-auth", { status: 302 });

  it("avec les clés : le retour de Google passe à Better Auth, le reste répond 404", async () => {
    const handle = vi.fn(async () => handled);
    const callback = new Request("https://rendo.example/api/auth/callback/google?code=x&state=y");
    expect(await routeAuthRequest(callback, { isGoogleAvailable: true, handle })).toBe(handled);
    expect(handle).toHaveBeenCalledOnce();

    for (const request of [
      new Request("https://rendo.example/api/auth/email-otp/request-email-change", { method: "POST" }),
      new Request("https://rendo.example/api/auth/email-otp/change-email", { method: "POST" }),
      new Request("https://rendo.example/api/auth/sign-in/social", { method: "POST" }),
      new Request("https://rendo.example/api/auth/callback/google", { method: "POST" }),
      new Request("https://rendo.example/api/auth/get-session"),
    ]) {
      const response = await routeAuthRequest(request, { isGoogleAvailable: true, handle });
      expect(response.status).toBe(404);
    }
    expect(handle).toHaveBeenCalledOnce();
  });

  it("sans les clés : même le retour de Google répond 404 (CA4)", async () => {
    const handle = vi.fn(async () => handled);
    const callback = new Request("https://rendo.example/api/auth/callback/google?code=x&state=y");
    const response = await routeAuthRequest(callback, { isGoogleAvailable: false, handle });
    expect(response.status).toBe(404);
    expect(handle).not.toHaveBeenCalled();
  });
});

describe("adresse non confirmée par Google : refusée (décision du PO du 2026-12-23)", () => {
  it("connexion par un fournisseur : refus sans `email_verified` vrai", () => {
    const oauth = { method: "oauth" };
    expect(rejectUnverifiedOAuthEmail({ user: { emailVerified: true }, source: oauth })).toBeUndefined();
    for (const emailVerified of [false, undefined, "true", 1]) {
      expect(rejectUnverifiedOAuthEmail({ user: { emailVerified }, source: oauth })).toEqual({
        error: GOOGLE_EMAIL_UNVERIFIED_CODE,
      });
    }
  });

  it("comptes créés par code e-mail ou par WhatsApp (adresse provisoire non confirmée) : jamais bloqués", () => {
    for (const method of ["email-otp", "phone-number", "email", "anonymous"]) {
      expect(
        rejectUnverifiedOAuthEmail({ user: { emailVerified: false }, source: { method } }),
      ).toBeUndefined();
    }
  });
});

describe("données gardées d'un compte Google", () => {
  it("nom gardé seulement si la connexion part de l'espace du professionnel", () => {
    expect(keepsProviderName(null)).toBe(true);
    expect(keepsProviderName(undefined)).toBe(true);
    expect(keepsProviderName("/pro")).toBe(true);
    expect(keepsProviderName("/pro/rendez-vous/abc?x=1")).toBe(true);
    expect(keepsProviderName("https://rendo.example/pro")).toBe(true);
    expect(keepsProviderName("/mes-rendez-vous")).toBe(false);
    expect(keepsProviderName("/connexion")).toBe(false);
    expect(keepsProviderName("/professionnel")).toBe(false);
    expect(keepsProviderName("/")).toBe(false);
  });

  it("à la création : adresse en minuscules, jamais de photo ; nom vide hors de l'espace du professionnel", () => {
    const fromGoogle = {
      email: " Nadia@Example.COM",
      name: "Nadia Tazi",
      image: "https://lh3.example/photo",
    };
    expect(newUserData(fromGoogle, "/pro")).toEqual({
      email: "nadia@example.com",
      name: "Nadia Tazi",
      image: null,
    });
    expect(newUserData(fromGoogle, "/mes-rendez-vous")).toEqual({
      email: "nadia@example.com",
      name: "",
      image: null,
    });
    // Code e-mail ou WhatsApp (hors d'un retour de Google) : le nom donné reste.
    expect(newUserData({ email: "a@b.c", name: "" }, null)).toEqual({
      email: "a@b.c",
      name: "",
      image: null,
    });
  });

  it("jetons de Google jamais gardés", () => {
    expect(
      withoutProviderTokens({
        providerId: "google",
        accountId: "123",
        accessToken: "a",
        refreshToken: "r",
        idToken: "i",
        scope: "openid,email,profile",
      }),
    ).toEqual({
      providerId: "google",
      accountId: "123",
      accessToken: null,
      refreshToken: null,
      idToken: null,
      scope: "openid,email,profile",
    });
  });
});

describe("message après un retour de Google en erreur (jamais le code brut)", () => {
  it("traduit le paramètre `error`", () => {
    expect(googleLoginErrorOf(undefined, DELETION_IN_PROGRESS_CODE)).toBeNull();
    expect(googleLoginErrorOf("", DELETION_IN_PROGRESS_CODE)).toBeNull();
    expect(googleLoginErrorOf(GOOGLE_EMAIL_UNVERIFIED_CODE, DELETION_IN_PROGRESS_CODE)).toBe("unverified");
    expect(googleLoginErrorOf("ACCOUNT_DELETION_IN_PROGRESS", DELETION_IN_PROGRESS_CODE)).toBe(
      "deletionInProgress",
    );
    for (const code of [
      "access_denied",
      "account_not_linked",
      "state_mismatch",
      "start_failed",
      "<script>",
    ]) {
      expect(googleLoginErrorOf(code, DELETION_IN_PROGRESS_CODE)).toBe("cancelled");
    }
    expect(googleLoginErrorOf(["access_denied", "x"], DELETION_IN_PROGRESS_CODE)).toBe("cancelled");
  });
});

describe("bloc Google de C6 (ticket 027-g, CA2)", () => {
  const keys = { GOOGLE_CLIENT_ID: "id", GOOGLE_CLIENT_SECRET: "secret" };

  it("seulement avec les clés Google et le compte client ouvert", () => {
    expect(isClientGoogleLoginVisible({ ...keys, CLIENT_ACCOUNT_VISIBLE: "true" })).toBe(true);
    expect(isClientGoogleLoginVisible({ ...keys, CLIENT_ACCOUNT_VISIBLE: "false" })).toBe(false);
    expect(isClientGoogleLoginVisible({ ...keys })).toBe(false);
    expect(isClientGoogleLoginVisible({ CLIENT_ACCOUNT_VISIBLE: "true" })).toBe(false);
    expect(isClientGoogleLoginVisible({ GOOGLE_CLIENT_ID: "id", CLIENT_ACCOUNT_VISIBLE: "true" })).toBe(
      false,
    );
  });

  it("le nom donné par Google n'est pas gardé pour une connexion lancée depuis C6", () => {
    expect(keepsProviderName("/mes-rendez-vous")).toBe(false);
    expect(keepsProviderName("/mes-rendez-vous/0b8f1c2e-1111-4222-8333-944455556666")).toBe(false);
    expect(keepsProviderName("/pro")).toBe(true);
  });
});
