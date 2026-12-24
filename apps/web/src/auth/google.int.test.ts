import { randomInt, randomUUID } from "node:crypto";
import { inspect } from "node:util";
import { type DbClient, createDbClient } from "@rdv/db";
import { createMigratedTestDatabase, createTestProfessional, dropTestDatabase } from "@rdv/db/testing";
import { FakeEmailSender } from "@rdv/integrations";
import { betterAuth } from "better-auth";
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { attachProvenEmail } from "./attach-proven-email";
import { createAttachProvenEmailServices } from "./attach-proven-email-services";
import { type Auth, DELETION_IN_PROGRESS_CODE, createAuth, issuePhoneLoginCode } from "./auth";
import { GOOGLE_EMAIL_UNVERIFIED_CODE, GOOGLE_ORIGIN_COOKIE, googleOriginCookieOptions } from "./google";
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

/**
 * Boîte à cookies de test (BUG-026, décision de l'architecte, partie 8) : garde les cookies comme un navigateur.
 * Applique **chaque** `Set-Cookie` d'une réponse (y compris `Max-Age=0` ou une date passée, qui effacent), range
 * chaque cookie sous son nom et son `Path` (par défaut le dossier de l'adresse demandée), et n'envoie à une requête
 * que les cookies dont le `Path` correspond à son chemin. Aucun retour rejoué ne fabrique l'en-tête `cookie` à la main.
 */
class CookieJar {
  private readonly cookies = new Map<string, { name: string; value: string; path: string }>();

  /** Pose un cookie avec les options d'un `cookies().set(…)` de Next.js (ce que fait l'action de départ). */
  set(name: string, value: string, options: { path?: string; maxAge?: number } = {}): void {
    const path = options.path ?? "/";
    if (options.maxAge !== undefined && options.maxAge <= 0) this.cookies.delete(`${name};${path}`);
    else this.cookies.set(`${name};${path}`, { name, value, path });
  }

  /** Applique tous les `Set-Cookie` d'une réponse à l'adresse `url`. */
  store(url: string, headers: Headers): void {
    for (const line of headers.getSetCookie()) {
      const [pair = "", ...attributes] = line.split(";");
      const separator = pair.indexOf("=");
      if (separator <= 0) continue;
      const name = pair.slice(0, separator).trim();
      const value = pair.slice(separator + 1).trim();
      let path: string | undefined;
      let isExpired = false;
      for (const attribute of attributes) {
        const [key = "", ...rest] = attribute.split("=");
        const attributeValue = rest.join("=").trim();
        switch (key.trim().toLowerCase()) {
          case "path":
            path = attributeValue.startsWith("/") ? attributeValue : undefined;
            break;
          case "max-age":
            if (Number(attributeValue) <= 0) isExpired = true;
            break;
          case "expires":
            if (Date.parse(attributeValue) <= Date.now()) isExpired = true;
            break;
        }
      }
      const requestPath = new URL(url).pathname;
      const defaultPath =
        requestPath.lastIndexOf("/") > 0 ? requestPath.slice(0, requestPath.lastIndexOf("/")) : "/";
      this.set(name, value, { path: path ?? defaultPath, maxAge: isExpired ? 0 : undefined });
    }
  }

  /** En-tête `Cookie` qu'un navigateur enverrait à `url`. */
  headerFor(url: string): string {
    const pathname = new URL(url).pathname;
    return [...this.cookies.values()]
      .filter(({ path }) =>
        path === "/"
          ? true
          : pathname === path || pathname.startsWith(path.endsWith("/") ? path : `${path}/`),
      )
      .map(({ name, value }) => `${name}=${value}`)
      .join("; ");
  }

  /** Valeur d'un cookie gardé (quel que soit son `Path`), ou `undefined`. */
  valueOf(name: string): string | undefined {
    return [...this.cookies.values()].find((cookie) => cookie.name === name)?.value;
  }
}

describe("BUG-026 : retour de Google sans ligne d'état, écran de départ tiré du cookie d'origine", () => {
  const C6 = clientGoogleSignInTarget(null);
  const C4 = "/mes-rendez-vous/0b8f1c2e-1111-4222-8333-944455556666";
  type Target = { callbackURL: string; errorCallbackURL: string };

  /** La route `/api/auth/[...all]` (porte de la correction), avec Better Auth réel derrière. */
  function callbackRoute(request: Request, options: { isClientGoogleVisible?: boolean } = {}) {
    return routeAuthRequest(request, {
      isGoogleAvailable: true,
      isClientGoogleVisible: options.isClientGoogleVisible ?? true,
      baseURL: BASE_URL,
      handle: (accepted) => auth.handler(accepted),
    });
  }

  /** Aucune réponse de la route de retour ne vise le cookie d'origine (partie 8 : jamais effacé ni réécrit). */
  function originUntouched(response: Response): boolean {
    return !response.headers.getSetCookie().some((cookie) => cookie.startsWith(`${GOOGLE_ORIGIN_COOKIE}=`));
  }

  /**
   * Départ depuis l'écran `target`, dans la boîte `jar` : cookie d'état rendu par Better Auth, puis cookie d'origine
   * tel que l'action le pose (nom, valeur, options de `googleOriginCookieOptions`).
   */
  async function startFrom(jar: CookieJar, target: Target, origin: string | null) {
    const startURL = `${BASE_URL}/api/auth/sign-in/social`;
    const started = await auth.api.signInSocial({
      body: { provider: "google", ...target, disableRedirect: true },
      asResponse: true,
    });
    jar.store(startURL, started.headers);
    if (origin !== null) jar.set(GOOGLE_ORIGIN_COOKIE, origin, googleOriginCookieOptions(true));
    const { url } = (await started.json()) as { url: string };
    const state = new URL(url).searchParams.get("state") ?? "";
    return {
      state,
      success: `${BASE_URL}/api/auth/callback/google?code=x&state=${state}`,
      refused: `${BASE_URL}/api/auth/callback/google?error=access_denied&state=${state}`,
    };
  }

  /**
   * Visite de l'adresse de retour avec les cookies de la boîte, réponse appliquée à la boîte. Vérifie à chaque fois
   * que la route ne touche pas au cookie d'origine, qui reste dans la boîte avec sa valeur (partie 8, scénario 5).
   */
  async function visit(
    jar: CookieJar,
    url: string,
    options: { isClientGoogleVisible?: boolean; email?: string } = {},
  ) {
    const originBefore = jar.valueOf(GOOGLE_ORIGIN_COOKIE);
    const tokenEndpoint = fakeGoogleTokenEndpoint({
      sub: `google-${randomUUID()}`,
      email: options.email ?? uniqueEmail("client"),
      email_verified: true,
    });
    const response = await callbackRoute(
      new Request(url, { headers: { cookie: jar.headerFor(url) } }),
      options,
    );
    tokenEndpoint.mockRestore();
    jar.store(url, response.headers);
    expect(originUntouched(response)).toBe(true);
    expect(jar.valueOf(GOOGLE_ORIGIN_COOKIE)).toBe(originBefore);
    return { response, location: response.headers.get("location") ?? "" };
  }

  /** Retour complet réussi depuis `target`, puis **même adresse rejouée** (précédent, rechargement). */
  async function replayedAfterSuccess(
    target: Target,
    origin: string | null,
    options: { isClientGoogleVisible?: boolean } = {},
  ) {
    const jar = new CookieJar();
    const { success } = await startFrom(jar, target, origin);
    const first = await visit(jar, success);
    expect(first.response.status).toBe(302);
    expect(first.location).toBe(target.callbackURL);
    const replayed = await visit(jar, success, options);
    return { jar, replayed };
  }

  it("ticket 027-x, CA5 : le témoin de préremplissage de C6 est effacé par un retour réussi, pas par un refus", async () => {
    const clears = (response: Response) =>
      response.headers
        .getSetCookie()
        .filter((cookie) => cookie.startsWith("rdv_login_prefill="))
        .map((cookie) => cookie.replace("; Secure", ""));
    const jar = new CookieJar();
    const { refused } = await startFrom(jar, C6, "client");
    expect(clears((await visit(jar, refused)).response)).toEqual([]);
    const { success } = await startFrom(jar, C6, "client");
    const signedIn = await visit(jar, success);
    expect(signedIn.location).toBe("/mes-rendez-vous");
    expect(clears(signedIn.response)).toEqual([
      "rdv_login_prefill=; Path=/connexion; Max-Age=0; HttpOnly; SameSite=Lax",
    ]);
  });

  describe("retours rejoués, cookies tenus par la boîte (partie 8)", () => {
    it("1. échoue avec l'effacement à chaque réponse : départ C6, retour réussi, rejoué → C6, aucune session", async () => {
      const jar = new CookieJar();
      const target = clientGoogleSignInTarget(C4);
      const { success } = await startFrom(jar, target, "client");
      const email = uniqueEmail("client");
      const first = await visit(jar, success, { email });
      expect(first.location).toBe(C4);
      const user = await db.user.findUniqueOrThrow({ where: { email } });
      expect(await db.session.count({ where: { userId: user.id } })).toBe(1);
      const sessionsBefore = await db.session.count();

      const replayed = await visit(jar, success);
      expect(failureOf(replayed.location).path).toBe("/connexion");
      expect(failureOf(replayed.location).error).toMatch(/^[a-z0-9_]{1,64}$/);
      // `retour` n'est pas gardé (origine en liste fermée, aucune adresse conservée), le repère non plus.
      expect(new URL(replayed.location, BASE_URL).searchParams.has("retour")).toBe(false);
      expect(new URL(replayed.location, BASE_URL).searchParams.has("origine")).toBe(false);
      expect(await db.session.count()).toBe(sessionsBefore);
      expect(jar.valueOf(GOOGLE_ORIGIN_COOKIE)).toBe("client");
    });

    it("2. départ C6, refus chez Google (état connu → C6 avec `retour`), rejoué → C6", async () => {
      const jar = new CookieJar();
      const { refused } = await startFrom(jar, clientGoogleSignInTarget(C4), "client");
      const first = await visit(jar, refused);
      expect(first.location).toBe(`/connexion?retour=${encodeURIComponent(C4)}&error=access_denied`);
      const replayed = await visit(jar, refused);
      expect(failureOf(replayed.location).path).toBe("/connexion");
      expect(new URL(replayed.location, BASE_URL).searchParams.has("retour")).toBe(false);
    });

    it("3. départ P1, retour réussi, rejoué → P1, sans le repère `origine`", async () => {
      const { replayed, jar } = await replayedAfterSuccess(proGoogleSignInTarget(null), "pro");
      const location = new URL(replayed.location, BASE_URL);
      expect(location.pathname).toBe("/pro/connexion");
      expect(location.searchParams.get("error")).toMatch(/^[a-z0-9_]{1,64}$/);
      expect(location.searchParams.has("origine")).toBe(false);
      expect(jar.valueOf(GOOGLE_ORIGIN_COOKIE)).toBe("pro");
    });

    it("4. deux onglets : départ C6 puis départ P1 ; retour de C6 → C6 (l'état l'emporte) ; sans ligne → P1", async () => {
      const jar = new CookieJar();
      const existing = (await db.verification.findMany({ select: { id: true } })).map(({ id }) => id);
      const fromC6 = await startFrom(jar, clientGoogleSignInTarget(C4), "client");
      const c6Lines = (await db.verification.findMany({ where: { id: { notIn: existing } } })).map(
        ({ id }) => id,
      );
      expect(c6Lines).toHaveLength(1);
      await startFrom(jar, proGoogleSignInTarget(null), "pro");
      expect(jar.valueOf(GOOGLE_ORIGIN_COOKIE)).toBe("pro");

      // Le cookie d'état est maintenant celui de P1 : Better Auth refuse le retour de C6 mais connaît son écran.
      const first = await visit(jar, fromC6.success);
      const firstURL = new URL(first.location, BASE_URL);
      expect(firstURL.pathname).toBe("/connexion");
      expect(firstURL.searchParams.get("retour")).toBe(C4);

      // Better Auth 1.7.30 ne consomme pas la ligne d'un retour refusé pour cookie d'état différent : rejoué tel quel,
      // il revient encore sur C6. Une fois la ligne disparue (plus de 10 min, simulé ici), c'est le dernier départ
      // (P1) qui décide : comportement accepté par l'architecte.
      await db.verification.deleteMany({ where: { id: { in: c6Lines } } });
      const replayed = await visit(jar, fromC6.success);
      expect(failureOf(replayed.location).path).toBe("/pro/connexion");
      expect(new URL(replayed.location, BASE_URL).searchParams.has("origine")).toBe(false);
    });

    it("5. connexion réussie : arrivée inchangée, session, `Set-Cookie` de Better Auth gardés, cookie d'origine non touché", async () => {
      const jar = new CookieJar();
      const { success } = await startFrom(jar, clientGoogleSignInTarget(C4), "client");
      const email = uniqueEmail("client");
      const { response, location } = await visit(jar, success, { email });
      expect(response.status).toBe(302);
      expect(location).toBe(C4);
      const setCookies = response.headers.getSetCookie();
      expect(setCookies.some((cookie) => cookie.includes("session_token="))).toBe(true);
      expect(setCookies.some((cookie) => /state=;|state=.*Max-Age=0/i.test(cookie))).toBe(true);
      expect(jar.valueOf(GOOGLE_ORIGIN_COOKIE)).toBe("client");
      const user = await db.user.findUniqueOrThrow({ where: { email } });
      expect(await db.session.count({ where: { userId: user.id } })).toBe(1);
    });
  });

  it("ligne d'état effacée en base, cookie `client` → C6, rien de créé", async () => {
    const jar = new CookieJar();
    const existing = (await db.verification.findMany({ select: { id: true } })).map(({ id }) => id);
    const { success } = await startFrom(jar, C6, "client");
    const removed = await db.verification.deleteMany({ where: { id: { notIn: existing } } });
    expect(removed.count).toBe(1);
    const email = uniqueEmail("client");
    const { location } = await visit(jar, success, { email });
    expect(failureOf(location).path).toBe("/connexion");
    expect(await userCount(email)).toBe(0);
  });

  it("même cas sans cookie d'origine → P1 (comportement d'avant gardé)", async () => {
    const { replayed } = await replayedAfterSuccess(C6, null);
    const location = new URL(replayed.location, BASE_URL);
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
      const { replayed } = await replayedAfterSuccess(C6, forged);
      const location = new URL(replayed.location, BASE_URL);
      expect(location.origin + location.pathname, forged).toBe(`${BASE_URL}/pro/connexion`);
      expect(location.searchParams.has("origine"), forged).toBe(false);
    }
  });

  it("retour sans paramètre `state`, cookie `client` → C6 (`state_not_found`)", async () => {
    const jar = new CookieJar();
    jar.set(GOOGLE_ORIGIN_COOKIE, "client", googleOriginCookieOptions(true));
    const { location } = await visit(jar, `${BASE_URL}/api/auth/callback/google?code=x`);
    expect(failureOf(location)).toEqual({ path: "/connexion", error: "state_not_found" });
  });

  it("compte client éteint au retour, cookie `client` → P1", async () => {
    const { replayed } = await replayedAfterSuccess(C6, "client", { isClientGoogleVisible: false });
    expect(failureOf(replayed.location).path).toBe("/pro/connexion");
  });

  it("non-régression : départ depuis C6, cookie d'état absent mais ligne en base → C6 avec `retour` gardé", async () => {
    // Autre navigateur : seul le cookie d'origine (d'un départ P1 dans ce navigateur-là) est envoyé.
    const { success } = await startFrom(new CookieJar(), clientGoogleSignInTarget(C4), null);
    const otherBrowser = new CookieJar();
    otherBrowser.set(GOOGLE_ORIGIN_COOKIE, "pro", googleOriginCookieOptions(true));
    const email = uniqueEmail("client");
    const { location } = await visit(otherBrowser, success, { email });
    const url = new URL(location, BASE_URL);
    expect(url.pathname).toBe("/connexion");
    expect(url.searchParams.get("retour")).toBe(C4);
    expect(url.searchParams.get("error")).toBeTruthy();
    expect(await userCount(email)).toBe(0);
  });

  it("l'état l'emporte sur le cookie : refus chez Google depuis P1 (avec `retour`) alors que le cookie dit `client`", async () => {
    const jar = new CookieJar();
    const { refused } = await startFrom(jar, proGoogleSignInTarget("/pro/rendez-vous/abc"), "client");
    const { location } = await visit(jar, refused);
    expect(location).toBe("/pro/connexion?retour=%2Fpro%2Frendez-vous%2Fabc&error=access_denied");
  });

  it("l'état l'emporte sur le cookie : refus chez Google depuis C6 alors que le cookie dit `pro`", async () => {
    const jar = new CookieJar();
    const { refused } = await startFrom(jar, clientGoogleSignInTarget(C4), "pro");
    const { location } = await visit(jar, refused);
    expect(location).toBe(`/connexion?retour=${encodeURIComponent(C4)}&error=access_denied`);
  });

  it("la boîte de test se comporte comme un navigateur (`Path`, `Max-Age=0`)", () => {
    const jar = new CookieJar();
    const callback = `${BASE_URL}/api/auth/callback/google?code=x`;
    jar.set(GOOGLE_ORIGIN_COOKIE, "client", googleOriginCookieOptions(true));
    jar.store(`${BASE_URL}/api/auth/sign-in/social`, new Headers([["set-cookie", "a=1; Path=/"]]));
    expect(jar.headerFor(callback)).toBe("rdv_google_origin=client; a=1");
    expect(jar.headerFor(`${BASE_URL}/connexion`)).toBe("a=1");
    jar.store(
      callback,
      new Headers([["set-cookie", "rdv_google_origin=; Path=/api/auth/callback/google; Max-Age=0"]]),
    );
    expect(jar.valueOf(GOOGLE_ORIGIN_COOKIE)).toBeUndefined();
  });
});

/** Tout ce qui part dans la console pendant `run`, objets d'erreur dépliés. */
async function journalDuring(run: () => Promise<void>): Promise<string> {
  const lines: string[] = [];
  for (const method of ["log", "info", "warn", "error", "debug"] as const) {
    vi.spyOn(console, method).mockImplementation((...values: unknown[]) => {
      lines.push(
        values.map((value) => (typeof value === "string" ? value : inspect(value, { depth: 10 }))).join(" "),
      );
    });
  }
  await run();
  return lines.join("\n");
}

// Ticket 029-d, CA4 : Better Auth écrit lui-même l'erreur de la base au journal. Panne simulée au moment où l'adresse,
// le nom et les jetons de Google sont en main : la base refuse l'écriture (disque plein, code PostgreSQL 53100).
describe("journal pendant une panne de la base au retour de Google (ticket 029-d)", () => {
  /** `journalDuring` pendant que la base refuse d'écrire dans `table` (disque plein). */
  async function journalWhileRefusing(table: "User" | "Account", run: () => Promise<void>): Promise<string> {
    await db.$executeRawUnsafe(
      "CREATE OR REPLACE FUNCTION test_disk_full() RETURNS trigger LANGUAGE plpgsql AS " +
        "$$ BEGIN RAISE EXCEPTION 'could not extend file' USING ERRCODE = '53100'; END $$",
    );
    await db.$executeRawUnsafe(
      `CREATE TRIGGER test_disk_full BEFORE INSERT ON "${table}" FOR EACH ROW EXECUTE FUNCTION test_disk_full()`,
    );
    try {
      return await journalDuring(run);
    } finally {
      await db.$executeRawUnsafe(`DROP TRIGGER test_disk_full ON "${table}"`);
    }
  }

  it("compte à créer : échec au journal, sans adresse, nom ni jeton ; aucun compte", async () => {
    const email = uniqueEmail();
    const journal = await journalWhileRefusing("User", async () => {
      const result = await continueWithGoogle({ email, name: "Nom Secret" });
      expect(failureOf(result.location).path).toBe("/pro/connexion");
      expect(result.sessionCookie).not.toContain("session_token=");
    });
    expect(journal).toContain("53100");
    for (const secret of [email, "Nom Secret", "fake-access-token", "fake-refresh-token", "eyJ"]) {
      expect(journal).not.toContain(secret);
    }
    expect(await userCount(email)).toBe(0);
  });

  it("compte à relier : échec au journal, sans adresse ni numéro ; rien de relié", async () => {
    const { userId, phone, email } = await accountWithPhoneThenEmail();
    const journal = await journalWhileRefusing("Account", async () => {
      const result = await continueWithGoogle({ email });
      expect(failureOf(result.location).path).toBe("/pro/connexion");
    });
    expect(journal).toContain("53100");
    for (const secret of [email, phone, phone.slice(4), "fake-access-token", "eyJ"]) {
      expect(journal).not.toContain(secret);
    }
    expect(await db.account.count({ where: { userId, providerId: "google" } })).toBe(0);
  });
});

// BUG-043 : même exigence quand c'est une contrainte de la base qui refuse la ligne. Contrainte de test posée sur la
// base jetable, que toute nouvelle ligne enfreint.
describe("journal quand une contrainte de la base refuse la ligne au retour de Google (BUG-043)", () => {
  async function journalWhileConstraintFails(
    table: "User" | "Account" | "Session",
    run: () => Promise<void>,
  ): Promise<string> {
    await db.$executeRawUnsafe(
      `ALTER TABLE "${table}" ADD CONSTRAINT "test_refused_row" CHECK (false) NOT VALID`,
    );
    try {
      return await journalDuring(run);
    } finally {
      await db.$executeRawUnsafe(`ALTER TABLE "${table}" DROP CONSTRAINT "test_refused_row"`);
    }
  }

  function expectSafeJournal(journal: string, event: string, secrets: string[]) {
    // Diagnostic : l'étape, le type d'erreur et le code PostgreSQL (contrainte de contrôle refusée).
    expect(journal).toContain(event);
    expect(journal).toMatch(/name: '\w*Error'/);
    expect(journal).toContain("23514");
    for (const secret of [...secrets, "Failing row", "fake-access-token", "fake-refresh-token", "eyJ"]) {
      expect(journal).not.toContain(secret);
    }
  }

  it("compte à créer : étape et codes au journal, ni adresse ni nom", async () => {
    const email = uniqueEmail();
    const journal = await journalWhileConstraintFails("User", async () => {
      const result = await continueWithGoogle({ email, name: "Nom Secret" });
      expect(failureOf(result.location).path).toBe("/pro/connexion");
    });
    expectSafeJournal(journal, "Unable to create OAuth user", [email, "Nom Secret"]);
    expect(await userCount(email)).toBe(0);
  });

  it("compte à relier : étape et codes au journal, ni adresse, ni numéro, ni identifiant Google", async () => {
    const { userId, phone, email } = await accountWithPhoneThenEmail();
    const sub = `google-${randomUUID()}`;
    const journal = await journalWhileConstraintFails("Account", async () => {
      const result = await continueWithGoogle({ email, sub });
      expect(failureOf(result.location).path).toBe("/pro/connexion");
    });
    expectSafeJournal(journal, "Unable to link account", [email, phone, phone.slice(4), sub, userId]);
  });

  it("session à ouvrir : erreur que Better Auth ne rattrape pas ; codes au journal, rien de la ligne ; réponse 500", async () => {
    const email = uniqueEmail();
    const profile = { email, sub: `google-${randomUUID()}`, name: "Nom Secret" };
    await continueWithGoogle(profile);
    const { id: userId } = await db.user.findUniqueOrThrow({ where: { email } });
    const journal = await journalWhileConstraintFails("Session", async () => {
      const result = await continueWithGoogle(profile);
      expect(result.status).toBe(500);
      expect(result.sessionCookie).not.toContain("session_token=");
    });
    expectSafeJournal(journal, "erreur non rattrapée", [email, "Nom Secret", userId]);
  });
});

// BUG-047 : Google refuse d'échanger le code contre les jetons (clé fausse, code déjà utilisé).
describe("journal quand Google refuse l'échange (BUG-047)", () => {
  it("statut HTTP et motif au journal, jamais le texte libre ; retour sur P1 avec l'erreur", async () => {
    const started = await auth.api.signInSocial({
      body: { provider: "google", ...proGoogleSignInTarget(null), disableRedirect: true },
      asResponse: true,
    });
    const { url } = (await started.json()) as { url: string };
    const state = new URL(url).searchParams.get("state") ?? "";
    vi.spyOn(globalThis, "fetch").mockImplementation(async () =>
      Response.json({ error: "invalid_client", error_description: "texte libre de Google" }, { status: 401 }),
    );
    const journal = await journalDuring(async () => {
      const response = await auth.handler(
        new Request(`${BASE_URL}/api/auth/callback/google?code=code-secret&state=${state}`, {
          headers: { cookie: cookiesOf(started.headers) },
        }),
      );
      expect(failureOf(response.headers.get("location") ?? "")).toEqual({
        path: "/pro/connexion",
        error: "invalid_code",
      });
    });
    expect(journal).toContain("Failed to validate authorization code");
    expect(journal).toContain("httpStatus: 401");
    expect(journal).toContain("oauthError: 'invalid_client'");
    for (const secret of ["texte libre", "code-secret", "test-client-secret", state]) {
      expect(journal).not.toContain(secret);
    }
  });
});

// BUG-043 : `onAPIError.throw` et l'enveloppe du `handler` ne changent que le journal. Chaque réponse est comparée à
// celle d'un Better Auth réglé pareil, sans l'un ni l'autre.
describe("réponses inchangées par le journal sûr (BUG-043)", () => {
  const post = (path: string, body: unknown) =>
    new Request(`${BASE_URL}/api/auth${path}`, {
      method: "POST",
      headers: { "content-type": "application/json", origin: BASE_URL },
      body: JSON.stringify(body),
    });
  const callback = (query: string) => new Request(`${BASE_URL}/api/auth/callback/google?${query}`);

  it.each<[string, number, () => Request]>([
    ["route inconnue", 404, () => new Request(`${BASE_URL}/api/auth/inconnue`)],
    ["corps invalide", 400, () => post("/sign-in/email-otp", {})],
    ["code faux", 400, () => post("/sign-in/email-otp", { email: "x@example.com", otp: "000000" })],
    ["sans session", 401, () => post("/update-user", { name: "x" })],
    ["refus de Google sans état", 302, () => callback("error=access_denied")],
    ["état inconnu", 302, () => callback("code=x&state=inconnu")],
  ])("%s : %i, même corps et même adresse", async (_, status, request) => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    vi.spyOn(console, "warn").mockImplementation(() => {});
    const { throw: throws, ...plainOnAPIError } = auth.options.onAPIError;
    expect(throws).toBe(true);
    const plain = betterAuth({ ...auth.options, onAPIError: plainOnAPIError });
    const [ours, theirs] = [await auth.handler(request()), await plain.handler(request())];
    expect(ours.status).toBe(status);
    expect(theirs.status).toBe(status);
    expect(ours.headers.get("location")).toBe(theirs.headers.get("location"));
    expect(ours.headers.get("content-type")).toBe(theirs.headers.get("content-type"));
    expect(await ours.text()).toBe(await theirs.text());
  });

  it("compte en cours de suppression : même refus 403, sans session", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    const professional = await createTestProfessional(db);
    await db.professional.update({
      where: { id: professional.id },
      data: { deletionRequestedAt: new Date() },
    });
    const { email } = await db.user.update({
      where: { id: professional.userId },
      data: { emailVerified: true },
    });
    const plainOnAPIError = { errorURL: auth.options.onAPIError.errorURL };
    const plain = betterAuth({ ...auth.options, onAPIError: plainOnAPIError });
    const bodies: string[] = [];
    for (const handler of [auth.handler, plain.handler]) {
      const otp = await auth.api.createVerificationOTP({ body: { email, type: "sign-in" } });
      const response = await handler(post("/sign-in/email-otp", { email, otp }));
      expect(response.status).toBe(403);
      expect(cookiesOf(response.headers)).not.toContain("session_token=");
      bodies.push(await response.text());
    }
    expect(bodies[0]).toContain(DELETION_IN_PROGRESS_CODE);
    expect(bodies[0]).toBe(bodies[1]);
  });

  it("l'objet rendu garde tout ce que Better Auth expose", () => {
    const plain = betterAuth(auth.options);
    expect(Object.keys(auth).sort()).toEqual(Object.keys(plain).sort());
    expect(Object.keys(auth.api).sort()).toEqual(Object.keys(plain.api).sort());
    expect(auth.fetch).toBe(auth.handler);
  });
});
