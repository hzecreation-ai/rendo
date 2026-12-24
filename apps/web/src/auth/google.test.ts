import { describe, expect, it, vi } from "vitest";
import { DELETION_IN_PROGRESS_CODE, newUserData } from "./auth";
import {
  GOOGLE_CALLBACK_PATH,
  GOOGLE_ORIGIN_COOKIE,
  GOOGLE_EMAIL_UNVERIFIED_CODE,
  googleLoginErrorOf,
  googleOriginCookieOptions,
  googleUnknownOriginErrorURL,
  isGoogleCallbackRequest,
  isClientGoogleLoginVisible,
  isGoogleLoginAvailable,
  keepsProviderName,
  parseGoogleOrigin,
  readGoogleCredentials,
  rejectUnverifiedOAuthEmail,
  withoutProviderTokens,
} from "./google";
import { routeAuthRequest } from "./google-callback-route";

// Ticket 013 : règles de la connexion Google, sans Better Auth ni réseau. Valeurs factices seulement.

/** Réglages de la route communs aux tests : site en HTTPS, connexion Google du client ouverte. */
const SITE = { baseURL: "https://rendo.example", isClientGoogleVisible: true };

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

  const handled = new Response("better-auth", { status: 302, headers: { location: "/pro" } });

  it("avec les clés : le retour de Google passe à Better Auth, le reste répond 404", async () => {
    const handle = vi.fn(async () => handled);
    const callback = new Request("https://rendo.example/api/auth/callback/google?code=x&state=y");
    const passed = await routeAuthRequest(callback, { ...SITE, isGoogleAvailable: true, handle });
    expect(passed.status).toBe(302);
    expect(passed.headers.get("location")).toBe("/pro");
    expect(await passed.text()).toBe("better-auth");
    expect(handle).toHaveBeenCalledOnce();

    for (const request of [
      new Request("https://rendo.example/api/auth/email-otp/request-email-change", { method: "POST" }),
      new Request("https://rendo.example/api/auth/email-otp/change-email", { method: "POST" }),
      new Request("https://rendo.example/api/auth/sign-in/social", { method: "POST" }),
      new Request("https://rendo.example/api/auth/callback/google", { method: "POST" }),
      new Request("https://rendo.example/api/auth/get-session"),
    ]) {
      const response = await routeAuthRequest(request, { ...SITE, isGoogleAvailable: true, handle });
      expect(response.status).toBe(404);
    }
    expect(handle).toHaveBeenCalledOnce();
  });

  it("sans les clés : même le retour de Google répond 404 (CA4)", async () => {
    const handle = vi.fn(async () => handled);
    const callback = new Request("https://rendo.example/api/auth/callback/google?code=x&state=y");
    const response = await routeAuthRequest(callback, { ...SITE, isGoogleAvailable: false, handle });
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

describe("BUG-026 : cookie d'origine de la connexion Google", () => {
  it("valeur en liste fermée : `pro` et `client` seuls acceptés", () => {
    expect(parseGoogleOrigin("pro")).toBe("pro");
    expect(parseGoogleOrigin("client")).toBe("client");
    for (const value of [
      null,
      undefined,
      "",
      "PRO",
      "CLIENT",
      "client2",
      " client",
      "/connexion",
      "https://exemple.invalid",
      "%63lient",
      '"client"',
      ["client"],
      1,
    ]) {
      expect(parseGoogleOrigin(value), String(value)).toBeNull();
    }
  });

  it("options : envoyé au seul retour de Google, une heure, HttpOnly, SameSite=Lax, Secure selon le site", () => {
    expect(GOOGLE_ORIGIN_COOKIE).toBe("rdv_google_origin");
    expect(googleOriginCookieOptions(true)).toEqual({
      path: "/api/auth/callback/google",
      maxAge: 3600,
      httpOnly: true,
      sameSite: "lax",
      secure: true,
    });
    expect(googleOriginCookieOptions(false).secure).toBe(false);
  });

  it("adresse repère donnée à Better Auth : P1 avec `origine=inconnue`", () => {
    expect(googleUnknownOriginErrorURL("https://rendo.example")).toBe(
      "https://rendo.example/pro/connexion?origine=inconnue",
    );
  });
});

describe("BUG-026 : réécriture du retour de Google par la route", () => {
  const CALLBACK = "https://rendo.example/api/auth/callback/google?code=x&state=y";
  const MARKER = "https://rendo.example/pro/connexion?origine=inconnue&error=state_mismatch";

  function redirectTo(location: string, status = 302, extraCookies: string[] = []) {
    const headers = new Headers({ location });
    for (const cookie of extraCookies) headers.append("set-cookie", cookie);
    return vi.fn(async () => new Response(null, { status, headers }));
  }

  async function routed(
    handle: () => Promise<Response>,
    origin: string | null,
    site: { baseURL?: string; isClientGoogleVisible?: boolean } = {},
  ) {
    const headers = origin === null ? undefined : { cookie: `a=b; ${GOOGLE_ORIGIN_COOKIE}=${origin}; c=d` };
    return routeAuthRequest(new Request(CALLBACK, { headers }), {
      ...SITE,
      ...site,
      isGoogleAvailable: true,
      handle,
    });
  }

  it("adresse repère, origine `client` : C6 avec le code d'erreur, sans `retour` ni repère", async () => {
    const response = await routed(redirectTo(MARKER), "client");
    expect(response.status).toBe(302);
    expect(response.headers.get("location")).toBe("/connexion?error=state_mismatch");
  });

  it("adresse repère, origine `pro`, absente, invalide ou compte client éteint : P1 sans le repère", async () => {
    for (const origin of ["pro", null, "client2", ""]) {
      const response = await routed(redirectTo(MARKER), origin);
      expect(response.headers.get("location"), String(origin)).toBe("/pro/connexion?error=state_mismatch");
    }
    const off = await routed(redirectTo(MARKER), "client", { isClientGoogleVisible: false });
    expect(off.headers.get("location")).toBe("/pro/connexion?error=state_mismatch");
  });

  it("tous les statuts de redirection sont réécrits ; repère relatif aussi (même origine)", async () => {
    for (const status of [301, 302, 303, 307, 308]) {
      const response = await routed(redirectTo(MARKER, status), "client");
      expect(response.status).toBe(status);
      expect(response.headers.get("location")).toBe("/connexion?error=state_mismatch");
    }
    const relative = await routed(
      redirectTo("/pro/connexion?origine=inconnue&error=state_not_found"),
      "client",
    );
    expect(relative.headers.get("location")).toBe("/connexion?error=state_not_found");
  });

  it("code d'erreur hors de `^[a-z0-9_]{1,64}$` : remplacé par `state_mismatch`", async () => {
    for (const error of ["<script>", "Access_Denied", "a".repeat(65), "", "x y"]) {
      const location = `https://rendo.example/pro/connexion?origine=inconnue&error=${encodeURIComponent(error)}`;
      const response = await routed(redirectTo(location), "client");
      expect(response.headers.get("location"), error).toBe("/connexion?error=state_mismatch");
    }
    const noError = await routed(
      redirectTo("https://rendo.example/pro/connexion?origine=inconnue"),
      "client",
    );
    expect(noError.headers.get("location")).toBe("/connexion?error=state_mismatch");
  });

  it("seule l'adresse repère exacte est réécrite : l'écran connu par l'état l'emporte", async () => {
    for (const location of [
      "/pro/connexion?error=access_denied",
      "/pro/connexion?retour=%2Fpro%2Frendez-vous%2Fabc&error=access_denied",
      "/connexion?error=access_denied",
      "https://exemple.invalid/pro/connexion?origine=inconnue&error=x",
      "http://rendo.example/pro/connexion?origine=inconnue&error=x",
      "https://rendo.example/pro/connexion/?origine=inconnue&error=x",
      "https://rendo.example/connexion?origine=inconnue&error=x",
      "https://rendo.example/pro/connexion?origine=autre&error=x",
      "/pro",
      // Revue + QA : adresses piégées qui portent le repère sur un autre site.
      "//exemple.invalid/pro/connexion?origine=inconnue&error=x",
      "/\\exemple.invalid/pro/connexion?origine=inconnue&error=x",
      "https://rendo.example@exemple.invalid/pro/connexion?origine=inconnue&error=x",
      "https://rendo.example.exemple.invalid/pro/connexion?origine=inconnue&error=x",
      "https://rendo.example:8443/pro/connexion?origine=inconnue&error=x",
    ]) {
      const response = await routed(redirectTo(location), "client");
      expect(response.headers.get("location"), location).toBe(location);
    }
  });

  it("réponse qui n'est pas une redirection : inchangée, même si elle porte le repère", async () => {
    const handle = vi.fn(async () => new Response("ok", { status: 200, headers: { location: MARKER } }));
    const response = await routed(handle, "client");
    expect(response.status).toBe(200);
    expect(response.headers.get("location")).toBe(MARKER);
    expect(await response.text()).toBe("ok");
  });

  it("jamais de `Set-Cookie` pour le cookie d'origine (partie 8) ; ceux de Better Auth tous gardés", async () => {
    const betterAuthCookies = [
      "rendo.state=; Max-Age=0; Path=/",
      "rendo.session_token=abc; Path=/; HttpOnly",
    ];
    // Réponse réécrite (adresse repère), non réécrite (échec sur un écran connu), succès ; site HTTPS ou local.
    for (const location of [MARKER, "/connexion?error=access_denied", "/pro"]) {
      for (const origin of ["client", "pro", null]) {
        for (const baseURL of ["https://rendo.example", "http://localhost:3100"]) {
          const response = await routed(redirectTo(location, 302, betterAuthCookies), origin, { baseURL });
          // Ticket 027-x, CA5 : session ouverte → le témoin de préremplissage de C6 est effacé, en plus.
          const secure = baseURL.startsWith("https") ? "; Secure" : "";
          expect(response.headers.getSetCookie(), `${location} ${origin} ${baseURL}`).toEqual([
            ...betterAuthCookies,
            `rdv_login_prefill=; Path=/connexion; Max-Age=0; HttpOnly; SameSite=Lax${secure}`,
          ]);
        }
      }
    }
    // Google du client fermé, ou aucune session ouverte : aucun cookie de plus.
    const clientHidden = await routed(redirectTo("/pro", 302, betterAuthCookies), "pro", {
      isClientGoogleVisible: false,
    });
    expect(clientHidden.headers.getSetCookie()).toEqual(betterAuthCookies);
    const signedOut = ["rendo.session_token=; Max-Age=0; Path=/"];
    const noSession = await routed(redirectTo("/connexion?error=x", 302, signedOut), "client");
    expect(noSession.headers.getSetCookie()).toEqual(signedOut);
    const withoutCookies = await routed(redirectTo(MARKER), "client");
    expect(withoutCookies.headers.getSetCookie()).toEqual([]);
  });

  it("404 des autres routes : aucun `Set-Cookie`", async () => {
    const handle = redirectTo(MARKER);
    const response = await routeAuthRequest(
      new Request("https://rendo.example/api/auth/get-session", {
        headers: { cookie: "rdv_google_origin=client" },
      }),
      { ...SITE, isGoogleAvailable: true, handle },
    );
    expect(response.status).toBe(404);
    expect(response.headers.getSetCookie()).toEqual([]);
    expect(handle).not.toHaveBeenCalled();
  });
});
