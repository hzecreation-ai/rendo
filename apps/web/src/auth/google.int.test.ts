import { randomInt, randomUUID } from "node:crypto";
import { type DbClient, createDbClient } from "@rdv/db";
import { createMigratedTestDatabase, createTestProfessional, dropTestDatabase } from "@rdv/db/testing";
import { FakeEmailSender } from "@rdv/integrations";
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { attachProvenEmail } from "./attach-proven-email";
import { createAttachProvenEmailServices } from "./attach-proven-email-services";
import { type Auth, DELETION_IN_PROGRESS_CODE, createAuth, issuePhoneLoginCode } from "./auth";
import { GOOGLE_EMAIL_UNVERIFIED_CODE } from "./google";
import { routeAuthRequest } from "./google-callback-route";
import { startGoogleSignIn } from "./google-sign-in";
import { clientGoogleSignInTarget } from "./client-return-path";
import { proGoogleSignInTarget } from "./pro-return-path";

// Ticket 013 : connexion Google avec Better Auth 1.7.30, sur une base jetable, **sans aucun appel à Google**
// (fiche 027-g, « Coder et tester sans les clés Google », point 4). Dans le parcours par redirection, Better Auth
// décode l'`id_token` reçu de `https://oauth2.googleapis.com/token` sans en vérifier la signature : seul cet appel est
// remplacé, et il rend un jeton fabriqué ici. Si Better Auth se met un jour à vérifier la signature, ces tests
// échoueront franchement (passer alors par l'option `getUserInfo` du fournisseur). Valeurs de test seulement.
const TEST_SECRET = "test-only-secret-not-used-anywhere-else-0123456789";
const BASE_URL = "https://rendo.example";
const GOOGLE_TOKEN_URL = "https://oauth2.googleapis.com/token";

let databaseUrl: string;
let db: DbClient;
let auth: Auth;

beforeAll(async () => {
  databaseUrl = await createMigratedTestDatabase();
  db = createDbClient(databaseUrl);
  auth = createAuth({
    db,
    baseURL: BASE_URL,
    secret: TEST_SECRET,
    sendLoginCode: async () => {},
    google: { clientId: "test-client-id", clientSecret: "test-client-secret" },
  });
}, 60_000);

afterEach(() => {
  vi.restoreAllMocks();
});

afterAll(async () => {
  await db?.$disconnect();
  if (databaseUrl) await dropTestDatabase(databaseUrl);
});

const uniqueEmail = (prefix = "pro") => `${prefix}-${randomUUID()}@example.com`;
const uniquePhone = () => `+21267${String(randomInt(1_000_000, 9_999_999))}`;

/** Ce que Google dirait de la personne (contenu de l'`id_token`). */
interface GoogleProfile {
  sub: string;
  email: string;
  email_verified: boolean;
  name?: string;
  picture?: string;
}

const base64url = (value: object) => Buffer.from(JSON.stringify(value)).toString("base64url");

/** JWT fabriqué : jamais vérifié par Better Auth dans ce parcours (signature factice). */
function fakeIdToken(profile: GoogleProfile): string {
  const now = Math.floor(Date.now() / 1000);
  const payload = {
    iss: "https://accounts.google.com",
    aud: "test-client-id",
    iat: now,
    exp: now + 3600,
    ...profile,
  };
  return `${base64url({ alg: "RS256", typ: "JWT", kid: "test" })}.${base64url(payload)}.c2lnbmF0dXJl`;
}

/** Remplace la seule réponse du point d'échange des jetons de Google ; tout autre appel réseau est refusé. */
function fakeGoogleTokenEndpoint(profile: GoogleProfile) {
  return vi.spyOn(globalThis, "fetch").mockImplementation(async (input) => {
    const url = typeof input === "string" ? input : input instanceof URL ? input.href : input.url;
    if (!url.startsWith(GOOGLE_TOKEN_URL)) throw new Error(`appel réseau inattendu : ${url}`);
    return Response.json({
      access_token: "fake-access-token",
      refresh_token: "fake-refresh-token",
      id_token: fakeIdToken(profile),
      expires_in: 3599,
      token_type: "Bearer",
      scope:
        "openid https://www.googleapis.com/auth/userinfo.email https://www.googleapis.com/auth/userinfo.profile",
    });
  });
}

/** Cookies posés par une réponse, prêts à renvoyer (`nom=valeur; …`). */
function cookiesOf(headers: Headers): string {
  return headers
    .getSetCookie()
    .map((cookie) => cookie.split(";")[0])
    .join("; ");
}

/**
 * Parcours complet : clic (action serveur → `signInSocial`), page de Google (simulée : rien n'est appelé), retour
 * sur `/api/auth/callback/google`. Rend l'adresse où le navigateur est renvoyé et ses cookies.
 */
async function continueWithGoogle(
  profile: Partial<GoogleProfile> & { email: string },
  options: { target?: { callbackURL: string; errorCallbackURL: string }; googleError?: string } = {},
) {
  const target = options.target ?? proGoogleSignInTarget(null);
  const started = await auth.api.signInSocial({
    body: { provider: "google", ...target, disableRedirect: true },
    asResponse: true,
  });
  const { url } = (await started.json()) as { url: string };
  const authorizeURL = new URL(url);
  const state = authorizeURL.searchParams.get("state") ?? "";
  const stateCookie = cookiesOf(started.headers);

  const tokenEndpoint = fakeGoogleTokenEndpoint({
    sub: `google-${randomUUID()}`,
    email_verified: true,
    name: "Nadia Tazi",
    picture: "https://lh3.googleusercontent.example/photo",
    ...profile,
  });
  const query = options.googleError ? `error=${options.googleError}&state=${state}` : `code=x&state=${state}`;
  const response = await auth.handler(
    new Request(`${BASE_URL}/api/auth/callback/google?${query}`, { headers: { cookie: stateCookie } }),
  );
  tokenEndpoint.mockRestore();
  return {
    authorizeURL,
    status: response.status,
    location: response.headers.get("location") ?? "",
    sessionCookie: cookiesOf(response.headers),
  };
}

/** Écran de l'échec et code d'erreur ajouté par Better Auth (il ajoute aussi `error_description`, jamais affiché). */
function failureOf(location: string) {
  const url = new URL(location, BASE_URL);
  return { path: url.pathname, error: url.searchParams.get("error") };
}

async function userCount(email: string): Promise<number> {
  return db.user.count({ where: { email: email.toLowerCase() } });
}

/**
 * Compte né par un code WhatsApp, puis adresse ajoutée et prouvée par un code e-mail (`attachProvenEmail`, ticket
 * 027-e ; P2 du 040-b). Rend l'identifiant du compte, son numéro et son adresse.
 */
async function accountWithPhoneThenEmail(): Promise<{ userId: string; phone: string; email: string }> {
  const phone = uniquePhone();
  const phoneCode = await issuePhoneLoginCode(auth, phone);
  const { headers, response } = await auth.api.verifyPhoneNumber({
    body: { phoneNumber: phone, code: phoneCode },
    headers: new Headers(),
    returnHeaders: true,
  });
  const userId = response.user?.id ?? "";
  const requestHeaders = new Headers({ cookie: cookiesOf(headers) });
  const email = uniqueEmail();
  const emailSender = new FakeEmailSender({ log: () => {} });
  const services = createAttachProvenEmailServices({
    auth,
    db,
    emailSender,
    locale: "fr",
    requestHeaders,
    rateLimitHashKey: "test-rate-limit-key",
  });
  const clientIp = randomUUID();
  await attachProvenEmail({ step: "send", email, clientIp }, services);
  const emailCode = emailSender.lastMessageTo(email)?.subject.match(/\d{6}/)?.[0] ?? "";
  expect((await attachProvenEmail({ step: "verify", email, code: emailCode, clientIp }, services)).ok).toBe(
    true,
  );
  return { userId, phone, email };
}

describe("« Continuer avec Google » (Better Auth, base réelle, Google simulé)", () => {
  it("le clic mène à Google : client factice, adresse de retour unique, portée nom et adresse, état", async () => {
    const url = new URL(await startGoogleSignIn(auth, proGoogleSignInTarget(null)));
    expect(url.origin + url.pathname).toBe("https://accounts.google.com/o/oauth2/v2/auth");
    expect(url.searchParams.get("client_id")).toBe("test-client-id");
    expect(url.searchParams.get("redirect_uri")).toBe(`${BASE_URL}/api/auth/callback/google`);
    expect(url.searchParams.get("scope")?.split(" ").sort()).toEqual(["email", "openid", "profile"]);
    expect(url.searchParams.get("state")).toBeTruthy();
    expect(url.searchParams.get("code_challenge")).toBeTruthy();
  });

  it("première connexion : compte créé, adresse prouvée, nom gardé, ni photo ni jetons ; arrivée sur /pro", async () => {
    const email = uniqueEmail();
    const result = await continueWithGoogle({ email, name: "Nadia Tazi" });
    expect(result.status).toBe(302);
    expect(result.location).toBe("/pro");
    expect(result.sessionCookie).toContain("session_token=");

    const user = await db.user.findUniqueOrThrow({ where: { email }, include: { accounts: true } });
    expect(user).toMatchObject({ emailVerified: true, name: "Nadia Tazi", image: null });
    expect(user.accounts).toHaveLength(1);
    expect(user.accounts[0]).toMatchObject({
      providerId: "google",
      accessToken: null,
      refreshToken: null,
      idToken: null,
    });
    expect(await db.session.count({ where: { userId: user.id } })).toBe(1);
  });

  it("connexion suivante : même compte, toujours aucun jeton gardé", async () => {
    const email = uniqueEmail();
    const sub = `google-${randomUUID()}`;
    await continueWithGoogle({ email, sub });
    const again = await continueWithGoogle({ email, sub, name: "Autre nom chez Google" });
    expect(again.location).toBe("/pro");
    expect(await userCount(email)).toBe(1);
    const user = await db.user.findUniqueOrThrow({ where: { email }, include: { accounts: true } });
    expect(user.name).toBe("Nadia Tazi");
    expect(user.accounts).toHaveLength(1);
    expect(user.accounts[0]).toMatchObject({ accessToken: null, refreshToken: null, idToken: null });
  });

  it("adresse non confirmée par Google : refusée, aucun compte créé, retour sur P1 avec l'erreur", async () => {
    const email = uniqueEmail();
    const result = await continueWithGoogle({ email, email_verified: false });
    expect(failureOf(result.location)).toEqual({
      path: "/pro/connexion",
      error: GOOGLE_EMAIL_UNVERIFIED_CODE,
    });
    expect(result.sessionCookie).not.toContain("session_token=");
    expect(await userCount(email)).toBe(0);
  });

  it("adresse non confirmée, compte Google déjà relié : refusée aussi, aucune session", async () => {
    const email = uniqueEmail();
    const sub = `google-${randomUUID()}`;
    await continueWithGoogle({ email, sub });
    const user = await db.user.findUniqueOrThrow({ where: { email } });
    await db.session.deleteMany({ where: { userId: user.id } });

    const result = await continueWithGoogle({ email, sub, email_verified: false });
    expect(failureOf(result.location)).toEqual({
      path: "/pro/connexion",
      error: GOOGLE_EMAIL_UNVERIFIED_CODE,
    });
    expect(await db.session.count({ where: { userId: user.id } })).toBe(0);
  });

  it("CA3 : adresse déjà inscrite par code e-mail, renvoyée en majuscules par Google : même compte, nom de P2 gardé", async () => {
    const email = uniqueEmail();
    const code = await auth.api.createVerificationOTP({ body: { email, type: "sign-in" } });
    const signedIn = await auth.api.signInEmailOTP({ body: { email, otp: code } });
    await db.user.update({ where: { id: signedIn.user.id }, data: { name: "Nom saisi sur P2" } });

    const result = await continueWithGoogle({ email: email.toUpperCase(), name: "Nom chez Google" });
    expect(result.location).toBe("/pro");
    expect(await userCount(email)).toBe(1);
    const user = await db.user.findUniqueOrThrow({ where: { email }, include: { accounts: true } });
    expect(user.id).toBe(signedIn.user.id);
    expect(user.name).toBe("Nom saisi sur P2");
    const googleAccounts = user.accounts.filter((account) => account.providerId === "google");
    expect(googleAccounts).toHaveLength(1);
    // Liaison à un compte existant (`linkAccount`) : jetons de Google jamais gardés non plus (revue + QA du 013).
    expect(googleAccounts[0]).toMatchObject({ accessToken: null, refreshToken: null, idToken: null });
    expect(user.image).toBeNull();
  });

  it("recette du 040-b : compte né par WhatsApp, adresse prouvée sur P2 : Google ouvre ce compte", async () => {
    const { userId, phone, email } = await accountWithPhoneThenEmail();

    const result = await continueWithGoogle({ email });
    expect(result.location).toBe("/pro");
    expect(await db.user.count({ where: { OR: [{ email }, { phoneNumber: phone }] } })).toBe(1);
    const user = await db.user.findUniqueOrThrow({ where: { email }, include: { accounts: true } });
    expect(user.id).toBe(userId);
    expect(user.phoneNumber).toBe(phone);
    expect(user.accounts.some((account) => account.providerId === "google")).toBe(true);
  });

  it("compte professionnel ouvert par Google, déjà complet : même compte, son nom inchangé", async () => {
    const pro = await createTestProfessional(db);
    const before = await db.user.findUniqueOrThrow({ where: { id: pro.userId } });
    await db.user.update({ where: { id: pro.userId }, data: { emailVerified: true } });
    const result = await continueWithGoogle({ email: before.email, name: "Nom chez Google" });
    expect(result.location).toBe("/pro");
    const after = await db.user.findUniqueOrThrow({ where: { id: pro.userId } });
    expect(after.name).toBe(before.name);
    expect(await userCount(before.email)).toBe(1);
  });

  it("adresse locale jamais prouvée : aucune liaison (réglage par défaut), aucun second compte", async () => {
    const email = uniqueEmail();
    const user = await db.user.create({ data: { email, name: "", emailVerified: false } });
    const result = await continueWithGoogle({ email });
    expect(result.location).toBe("/pro/connexion?error=account_not_linked");
    expect(await userCount(email)).toBe(1);
    expect(await db.account.count({ where: { userId: user.id } })).toBe(0);
  });

  it("refus ou annulation chez Google : retour sur P1 avec l'erreur, rien de créé", async () => {
    const email = uniqueEmail();
    const result = await continueWithGoogle({ email }, { googleError: "access_denied" });
    expect(result.location).toBe("/pro/connexion?error=access_denied");
    expect(await userCount(email)).toBe(0);
  });

  it("adresse de retour acceptée : arrivée sur elle ; l'échec revient sur P1 qui la garde", async () => {
    const target = proGoogleSignInTarget("/pro/rendez-vous/abc");
    const ok = await continueWithGoogle({ email: uniqueEmail() }, { target });
    expect(ok.location).toBe("/pro/rendez-vous/abc");
    const refused = await continueWithGoogle(
      { email: uniqueEmail() },
      { target, googleError: "access_denied" },
    );
    expect(refused.location).toBe("/pro/connexion?retour=%2Fpro%2Frendez-vous%2Fabc&error=access_denied");
  });

  it("cookie d'état absent (autre navigateur, état perdu) : retour sur P1 avec une erreur, rien de créé", async () => {
    const email = uniqueEmail();
    const started = await auth.api.signInSocial({
      body: { provider: "google", ...proGoogleSignInTarget(null), disableRedirect: true },
    });
    const state = new URL(started.url ?? "").searchParams.get("state");
    const tokenEndpoint = fakeGoogleTokenEndpoint({ sub: randomUUID(), email, email_verified: true });
    const response = await auth.handler(
      new Request(`${BASE_URL}/api/auth/callback/google?code=x&state=${state}`),
    );
    expect(tokenEndpoint).not.toHaveBeenCalled();
    const location = new URL(response.headers.get("location") ?? "", BASE_URL);
    expect(location.pathname).toBe("/pro/connexion");
    expect(location.searchParams.get("error")).toBeTruthy();
    expect(await userCount(email)).toBe(0);
  });

  it("préparation du 027-g : connexion lancée hors de l'espace du professionnel, compte créé sans nom", async () => {
    const email = uniqueEmail("client");
    const result = await continueWithGoogle(
      { email, name: "Nom chez Google" },
      { target: { callbackURL: "/mes-rendez-vous", errorCallbackURL: "/connexion" } },
    );
    expect(result.location).toBe("/mes-rendez-vous");
    const user = await db.user.findUniqueOrThrow({ where: { email }, include: { accounts: true } });
    expect(user).toMatchObject({ name: "", image: null, emailVerified: true });
    expect(user.accounts[0]).toMatchObject({ accessToken: null, refreshToken: null, idToken: null });
  });

  it("ticket 036 : compte en cours de suppression : aucune session, retour sur P1 avec l'erreur", async () => {
    const pro = await createTestProfessional(db);
    await db.professional.update({ where: { id: pro.id }, data: { deletionRequestedAt: new Date() } });
    await db.user.update({ where: { id: pro.userId }, data: { emailVerified: true } });
    const { email } = await db.user.findUniqueOrThrow({ where: { id: pro.userId } });
    await db.session.deleteMany({ where: { userId: pro.userId } });

    const result = await continueWithGoogle({ email });
    expect(failureOf(result.location)).toEqual({ path: "/pro/connexion", error: DELETION_IN_PROGRESS_CODE });
    expect(await db.session.count({ where: { userId: pro.userId } })).toBe(0);
  });
});

describe("« Continuer avec Google » sur C6 (ticket 027-g ; base réelle, Google simulé)", () => {
  const C6 = clientGoogleSignInTarget(null);
  const C4 = "/mes-rendez-vous/0b8f1c2e-1111-4222-8333-944455556666";

  async function googleAccountsOf(userId: string) {
    return db.account.findMany({ where: { userId, providerId: "google" } });
  }

  it("CA4, question 5 : nouveau compte, arrivée sur C7, ni nom, ni photo, ni jetons ; session ouverte", async () => {
    const email = uniqueEmail("client");
    const result = await continueWithGoogle(
      { email, name: "Nom chez Google", picture: "https://lh3.googleusercontent.example/p" },
      { target: C6 },
    );
    expect(result.status).toBe(302);
    expect(result.location).toBe("/mes-rendez-vous");
    expect(result.sessionCookie).toContain("session_token=");
    const user = await db.user.findUniqueOrThrow({ where: { email }, include: { accounts: true } });
    expect(user).toMatchObject({ name: "", image: null, emailVerified: true, phoneNumber: null });
    expect(user.accounts).toHaveLength(1);
    expect(user.accounts[0]).toMatchObject({
      providerId: "google",
      accessToken: null,
      refreshToken: null,
      idToken: null,
    });
    expect(await db.professional.count({ where: { userId: user.id } })).toBe(0);
  });

  it("CA4 : page du client demandée (`?retour=`) : arrivée sur elle", async () => {
    const result = await continueWithGoogle(
      { email: uniqueEmail("client") },
      { target: clientGoogleSignInTarget(C4) },
    );
    expect(result.location).toBe(C4);
  });

  it("CA5 : compte client créé par code e-mail, adresse renvoyée en majuscules : ce compte, une ligne Account", async () => {
    const email = uniqueEmail("client");
    const code = await auth.api.createVerificationOTP({ body: { email, type: "sign-in" } });
    const signedIn = await auth.api.signInEmailOTP({ body: { email, otp: code } });

    const result = await continueWithGoogle(
      { email: email.toUpperCase(), name: "Nom chez Google" },
      { target: C6 },
    );
    expect(result.location).toBe("/mes-rendez-vous");
    expect(await userCount(email)).toBe(1);
    const user = await db.user.findUniqueOrThrow({ where: { email } });
    expect(user.id).toBe(signedIn.user.id);
    // Liaison à un compte existant : le nom n'est pas remplacé (`updateUserInfoOnLink` faux).
    expect(user.name).toBe(signedIn.user.name);
    expect(user.name).not.toBe("Nom chez Google");
    const google = await googleAccountsOf(user.id);
    expect(google).toHaveLength(1);
    expect(google[0]).toMatchObject({ accessToken: null, refreshToken: null, idToken: null });
  });

  it("CA5 : compte client créé par WhatsApp puis adresse ajoutée (027-e) : ce compte, son numéro gardé", async () => {
    const { userId, phone, email } = await accountWithPhoneThenEmail();
    const result = await continueWithGoogle({ email }, { target: C6 });
    expect(result.location).toBe("/mes-rendez-vous");
    expect(await db.user.count({ where: { OR: [{ email }, { phoneNumber: phone }] } })).toBe(1);
    const user = await db.user.findUniqueOrThrow({ where: { email } });
    expect(user.id).toBe(userId);
    expect(user.phoneNumber).toBe(phone);
    expect(await googleAccountsOf(userId)).toHaveLength(1);
  });

  it("CA5, question 1 : compte professionnel ouvert par Google sur P1 : même compte ; l'arrivée suit l'écran", async () => {
    const email = uniqueEmail();
    const sub = `google-${randomUUID()}`;
    const fromP1 = await continueWithGoogle({ email, sub, name: "Nadia Tazi" });
    expect(fromP1.location).toBe("/pro");
    const user = await db.user.findUniqueOrThrow({ where: { email } });
    await db.professional.create({
      data: { userId: user.id, displayName: "Nadia Tazi", profession: "Coach", slug: `test-${randomUUID()}` },
    });

    const fromC6 = await continueWithGoogle({ email, sub }, { target: C6 });
    expect(fromC6.location).toBe("/mes-rendez-vous");
    const again = await continueWithGoogle({ email, sub });
    expect(again.location).toBe("/pro");
    expect(await userCount(email)).toBe(1);
    expect(await googleAccountsOf(user.id)).toHaveLength(1);
    expect((await db.user.findUniqueOrThrow({ where: { id: user.id } })).name).toBe("Nadia Tazi");
  });

  it("CA5 : compte professionnel existant (adresse prouvée par code), entré depuis C6 : même compte, sur C7", async () => {
    const pro = await createTestProfessional(db);
    await db.user.update({ where: { id: pro.userId }, data: { emailVerified: true } });
    const { email, name } = await db.user.findUniqueOrThrow({ where: { id: pro.userId } });
    const result = await continueWithGoogle({ email, name: "Nom chez Google" }, { target: C6 });
    expect(result.location).toBe("/mes-rendez-vous");
    expect(await userCount(email)).toBe(1);
    expect((await db.user.findUniqueOrThrow({ where: { id: pro.userId } })).name).toBe(name);
  });

  it("CA6 : adresse non confirmée par Google : refusée, retour sur C6 avec l'erreur, aucun compte", async () => {
    const email = uniqueEmail("client");
    const result = await continueWithGoogle({ email, email_verified: false }, { target: C6 });
    expect(failureOf(result.location)).toEqual({ path: "/connexion", error: GOOGLE_EMAIL_UNVERIFIED_CODE });
    expect(result.sessionCookie).not.toContain("session_token=");
    expect(await userCount(email)).toBe(0);
  });

  it("CA6 : adresse non confirmée, compte client existant de cette adresse : ni liaison ni session", async () => {
    const email = uniqueEmail("client");
    const code = await auth.api.createVerificationOTP({ body: { email, type: "sign-in" } });
    const signedIn = await auth.api.signInEmailOTP({ body: { email, otp: code } });
    await db.session.deleteMany({ where: { userId: signedIn.user.id } });

    const result = await continueWithGoogle({ email, email_verified: false }, { target: C6 });
    // Better Auth refuse la liaison avant notre crochet (qui ne sert qu'à la création) : `account_not_linked`, que
    // l'écran montre comme « la connexion avec Google n'a pas abouti » (jamais le code brut). Rien n'est relié.
    expect(failureOf(result.location)).toEqual({ path: "/connexion", error: "account_not_linked" });
    expect(await googleAccountsOf(signedIn.user.id)).toHaveLength(0);
    expect(await db.session.count({ where: { userId: signedIn.user.id } })).toBe(0);
  });

  it("CA7 : aucune fiche Client reliée par l'adresse ; le compte reste sans numéro", async () => {
    const pro = await createTestProfessional(db);
    const fiche = await db.client.create({
      data: { professionalId: pro.id, displayName: "Salma", phoneE164: uniquePhone() },
    });
    const email = uniqueEmail("client");
    await continueWithGoogle({ email }, { target: C6 });
    const user = await db.user.findUniqueOrThrow({ where: { email } });
    expect(user.phoneNumber).toBeNull();
    expect(await db.client.count({ where: { userId: user.id } })).toBe(0);
    expect((await db.client.findUniqueOrThrow({ where: { id: fiche.id } })).userId).toBeNull();
  });

  it("CA8 : refus ou annulation chez Google : retour sur C6 avec l'erreur, retour gardé, rien de créé", async () => {
    const email = uniqueEmail("client");
    const refused = await continueWithGoogle({ email }, { target: C6, googleError: "access_denied" });
    expect(refused.location).toBe("/connexion?error=access_denied");
    const withReturn = await continueWithGoogle(
      { email },
      { target: clientGoogleSignInTarget(C4), googleError: "access_denied" },
    );
    expect(withReturn.location).toBe(`/connexion?retour=${encodeURIComponent(C4)}&error=access_denied`);
    expect(await userCount(email)).toBe(0);
  });
});

describe("BUG-026 : retour de Google sans ligne d'état, écran de départ tiré du cookie d'origine", () => {
  const C6 = clientGoogleSignInTarget(null);
  const C4 = "/mes-rendez-vous/0b8f1c2e-1111-4222-8333-944455556666";
  const ORIGIN_COOKIE = "rdv_google_origin";

  /** La route `/api/auth/[...all]` (porte de la correction), avec Better Auth réel derrière. */
  function callbackRoute(request: Request, options: { isClientGoogleVisible?: boolean } = {}) {
    return routeAuthRequest(request, {
      isGoogleAvailable: true,
      isClientGoogleVisible: options.isClientGoogleVisible ?? true,
      baseURL: BASE_URL,
      handle: (accepted) => auth.handler(accepted),
    });
  }

  /** Départ depuis l'écran `target` : adresse de retour de Google et cookie d'état posés par Better Auth. */
  async function startFrom(target: { callbackURL: string; errorCallbackURL: string }) {
    const started = await auth.api.signInSocial({
      body: { provider: "google", ...target, disableRedirect: true },
      asResponse: true,
    });
    const { url } = (await started.json()) as { url: string };
    const state = new URL(url).searchParams.get("state") ?? "";
    return {
      state,
      stateCookie: cookiesOf(started.headers),
      callbackURL: `${BASE_URL}/api/auth/callback/google?code=x&state=${state}`,
    };
  }

  /**
   * Retour complet réussi depuis `target`, puis **même adresse de retour rejouée** (bouton « précédent », rechargement) :
   * la ligne d'état a été consommée. Rend la réponse du retour rejoué, avec le cookie d'origine `origin` (brut).
   */
  async function replayedCallback(
    target: { callbackURL: string; errorCallbackURL: string },
    origin: string | null,
    options: { isClientGoogleVisible?: boolean } = {},
  ) {
    const email = uniqueEmail("client");
    const { stateCookie, callbackURL } = await startFrom(target);
    const tokenEndpoint = fakeGoogleTokenEndpoint({
      sub: `google-${randomUUID()}`,
      email,
      email_verified: true,
    });
    const first = await auth.handler(new Request(callbackURL, { headers: { cookie: stateCookie } }));
    tokenEndpoint.mockRestore();
    expect(first.status).toBe(302);
    const cookie = [stateCookie, origin === null ? null : `${ORIGIN_COOKIE}=${origin}`]
      .filter(Boolean)
      .join("; ");
    const replayed = await callbackRoute(new Request(callbackURL, { headers: { cookie } }), options);
    return { replayed, email };
  }

  function originCleared(response: Response): boolean {
    return response.headers
      .getSetCookie()
      .some((cookie) => cookie.startsWith(`${ORIGIN_COOKIE}=;`) && /Max-Age=0/i.test(cookie));
  }

  it("échoue avant la correction : départ depuis C6, ligne consommée, cookie `client` → C6 avec l'erreur", async () => {
    const before = await db.session.count();
    const { replayed } = await replayedCallback(clientGoogleSignInTarget(C4), "client");
    expect(replayed.status).toBe(302);
    const location = replayed.headers.get("location") ?? "";
    expect(failureOf(location).path).toBe("/connexion");
    expect(failureOf(location).error).toMatch(/^[a-z0-9_]{1,64}$/);
    // `retour` n'est pas gardé (origine en liste fermée, aucune adresse conservée).
    expect(new URL(location, BASE_URL).searchParams.has("retour")).toBe(false);
    expect(new URL(location, BASE_URL).searchParams.has("origine")).toBe(false);
    expect(cookiesOf(replayed.headers)).not.toContain("session_token=");
    // Seule la session du premier retour (réussi) existe : le retour rejoué n'en crée aucune.
    expect(await db.session.count()).toBe(before + 1);
    expect(originCleared(replayed)).toBe(true);
  });

  it("ligne d'état effacée en base, cookie `client` → C6, rien de créé", async () => {
    const email = uniqueEmail("client");
    // Ligne d'état de ce départ : la seule créée par `startFrom` (on ne dépend pas de la forme de son identifiant).
    const existing = (await db.verification.findMany({ select: { id: true } })).map(({ id }) => id);
    const { stateCookie, callbackURL } = await startFrom(C6);
    const removed = await db.verification.deleteMany({ where: { id: { notIn: existing } } });
    expect(removed.count).toBe(1);
    const tokenEndpoint = fakeGoogleTokenEndpoint({ sub: randomUUID(), email, email_verified: true });
    const response = await callbackRoute(
      new Request(callbackURL, { headers: { cookie: `${stateCookie}; ${ORIGIN_COOKIE}=client` } }),
    );
    expect(tokenEndpoint).not.toHaveBeenCalled();
    expect(failureOf(response.headers.get("location") ?? "").path).toBe("/connexion");
    expect(await userCount(email)).toBe(0);
    expect(originCleared(response)).toBe(true);
  });

  it("même cas avec le cookie `pro` → P1, sans le repère `origine`", async () => {
    const { replayed } = await replayedCallback(proGoogleSignInTarget(null), "pro");
    const location = new URL(replayed.headers.get("location") ?? "", BASE_URL);
    expect(location.pathname).toBe("/pro/connexion");
    expect(location.searchParams.get("error")).toMatch(/^[a-z0-9_]{1,64}$/);
    expect(location.searchParams.has("origine")).toBe(false);
    expect(originCleared(replayed)).toBe(true);
  });

  it("même cas sans cookie d'origine → P1 (comportement d'avant gardé)", async () => {
    const { replayed } = await replayedCallback(C6, null);
    const location = new URL(replayed.headers.get("location") ?? "", BASE_URL);
    expect(location.pathname).toBe("/pro/connexion");
    expect(location.searchParams.get("error")).toBeTruthy();
    expect(location.searchParams.has("origine")).toBe(false);
  });

  it("valeurs forgées du cookie d'origine → P1, jamais autre chose", async () => {
    for (const forged of [
      "client2",
      "CLIENT",
      "/connexion",
      "https://exemple.invalid",
      "",
      "%63lient",
      '"client"',
    ]) {
      const { replayed } = await replayedCallback(C6, forged);
      const location = new URL(replayed.headers.get("location") ?? "", BASE_URL);
      expect(location.origin + location.pathname, forged).toBe(`${BASE_URL}/pro/connexion`);
      expect(location.searchParams.has("origine"), forged).toBe(false);
    }
  });

  it("retour sans paramètre `state`, cookie `client` → C6 (`state_not_found`)", async () => {
    const response = await callbackRoute(
      new Request(`${BASE_URL}/api/auth/callback/google?code=x`, {
        headers: { cookie: `${ORIGIN_COOKIE}=client` },
      }),
    );
    expect(failureOf(response.headers.get("location") ?? "")).toEqual({
      path: "/connexion",
      error: "state_not_found",
    });
    expect(originCleared(response)).toBe(true);
  });

  it("compte client éteint au retour, cookie `client` → P1", async () => {
    const { replayed } = await replayedCallback(C6, "client", { isClientGoogleVisible: false });
    expect(failureOf(replayed.headers.get("location") ?? "").path).toBe("/pro/connexion");
    expect(originCleared(replayed)).toBe(true);
  });

  it("non-régression : départ depuis C6, cookie d'état absent mais ligne en base → C6 avec `retour` gardé", async () => {
    const email = uniqueEmail("client");
    const { callbackURL } = await startFrom(clientGoogleSignInTarget(C4));
    const tokenEndpoint = fakeGoogleTokenEndpoint({ sub: randomUUID(), email, email_verified: true });
    const response = await callbackRoute(
      new Request(callbackURL, { headers: { cookie: `${ORIGIN_COOKIE}=pro` } }),
    );
    expect(tokenEndpoint).not.toHaveBeenCalled();
    const location = new URL(response.headers.get("location") ?? "", BASE_URL);
    expect(location.pathname).toBe("/connexion");
    expect(location.searchParams.get("retour")).toBe(C4);
    expect(location.searchParams.get("error")).toBeTruthy();
    expect(await userCount(email)).toBe(0);
  });

  it("l'état l'emporte sur le cookie : refus chez Google depuis P1 (avec `retour`) alors que le cookie dit `client`", async () => {
    const { state, stateCookie } = await startFrom(proGoogleSignInTarget("/pro/rendez-vous/abc"));
    const response = await callbackRoute(
      new Request(`${BASE_URL}/api/auth/callback/google?error=access_denied&state=${state}`, {
        headers: { cookie: `${stateCookie}; ${ORIGIN_COOKIE}=client` },
      }),
    );
    expect(response.headers.get("location")).toBe(
      "/pro/connexion?retour=%2Fpro%2Frendez-vous%2Fabc&error=access_denied",
    );
    expect(originCleared(response)).toBe(true);
  });

  it("l'état l'emporte sur le cookie : refus chez Google depuis C6 alors que le cookie dit `pro`", async () => {
    const { state, stateCookie } = await startFrom(clientGoogleSignInTarget(C4));
    const response = await callbackRoute(
      new Request(`${BASE_URL}/api/auth/callback/google?error=access_denied&state=${state}`, {
        headers: { cookie: `${stateCookie}; ${ORIGIN_COOKIE}=pro` },
      }),
    );
    expect(response.headers.get("location")).toBe(
      `/connexion?retour=${encodeURIComponent(C4)}&error=access_denied`,
    );
  });

  it("connexion réussie avec cookie d'origine : arrivée inchangée, session ouverte, cookie d'origine effacé", async () => {
    const email = uniqueEmail("client");
    const { stateCookie, callbackURL } = await startFrom(clientGoogleSignInTarget(C4));
    const tokenEndpoint = fakeGoogleTokenEndpoint({ sub: randomUUID(), email, email_verified: true });
    const direct = { cookie: `${stateCookie}; ${ORIGIN_COOKIE}=client` };
    const response = await callbackRoute(new Request(callbackURL, { headers: direct }));
    tokenEndpoint.mockRestore();
    expect(response.status).toBe(302);
    expect(response.headers.get("location")).toBe(C4);
    const setCookies = response.headers.getSetCookie();
    expect(setCookies.some((cookie) => cookie.includes("session_token="))).toBe(true);
    expect(setCookies.some((cookie) => /state=;|state=.*Max-Age=0/i.test(cookie))).toBe(true);
    expect(originCleared(response)).toBe(true);
    const user = await db.user.findUniqueOrThrow({ where: { email } });
    expect(await db.session.count({ where: { userId: user.id } })).toBe(1);
  });
});
