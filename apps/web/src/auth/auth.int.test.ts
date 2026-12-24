import { type DbClient, createDbClient } from "@rdv/db";
import { createMigratedTestDatabase, dropTestDatabase } from "@rdv/db/testing";
import { FakeEmailSender } from "@rdv/integrations";
import { randomUUID } from "node:crypto";
import { readFileSync } from "node:fs";
import path from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { type Auth, SESSION_EXPIRES_IN_S, createAuth } from "./auth";
import { INITIAL_LOGIN_STATE, type LoginFormState, runLoginStep } from "./login-flow";
import { buildLoginCodeEmail } from "./login-code-email";
import { createLoginServices } from "./login-services";
import { consumeRateLimit } from "../server/rate-limit";
import { PRO_HOME_PATH, PRO_PROFILE_PATH } from "./paths";

// Ticket 008 (CA1, CA4, CA6) : Better Auth branché sur une base jetable migrée, sans réseau.
// Valeurs de test seulement : aucune n'est une vraie clé.
const TEST_SECRET = "test-only-secret-not-used-anywhere-else-0123456789";

let databaseUrl: string;
let db: DbClient;
let auth: Auth;

beforeAll(async () => {
  databaseUrl = await createMigratedTestDatabase();
  db = createDbClient(databaseUrl);
  auth = createAuth({
    db,
    baseURL: "https://rendo.example",
    secret: TEST_SECRET,
    sendLoginCode: async () => {},
  });
}, 60_000);

afterAll(async () => {
  await db?.$disconnect();
  if (databaseUrl) await dropTestDatabase(databaseUrl);
});

const uniqueEmail = () => `pro-${randomUUID()}@example.com`;

function services(emailSender = new FakeEmailSender({ log: () => {} }), clientIp = randomUUID()) {
  return {
    emailSender,
    clientIp,
    services: createLoginServices({
      auth,
      db,
      emailSender,
      locale: "fr",
      requestHeaders: new Headers(),
      rateLimitHashKey: "test-rate-limit-key",
    }),
  };
}

/** Limites de débit comptées à une heure fixe : un quart d'heure réel qui passe pendant le test ne change rien (BUG-051). */
const atFixedTime: Pick<ReturnType<typeof createLoginServices>, "consumeRateLimit"> = {
  consumeRateLimit: (rule, subject) =>
    consumeRateLimit(db, "test-rate-limit-key", rule, subject, new Date("2030-03-15T10:05:00Z")),
};

/** Code reçu dans le dernier e-mail du faux service (il est dans l'objet). */
function codeFrom(sender: FakeEmailSender, email: string): string {
  const subject = sender.lastMessageTo(email)?.subject ?? "";
  return /(\d{6})/.exec(subject)?.[1] ?? "";
}

async function signInWithCode(email: string, code: string) {
  return auth.api.signInEmailOTP({ body: { email, otp: code }, headers: new Headers(), returnHeaders: true });
}

describe("connexion par code e-mail (Better Auth)", () => {
  it.each(["fr", "ar"] as const)(
    "012-b, CA3 : l'e-mail de connexion garde son texte, en %s",
    async (locale) => {
      const emailSender = new FakeEmailSender({ log: () => {} });
      const loginServices = createLoginServices({
        auth,
        db,
        emailSender,
        locale,
        requestHeaders: new Headers(),
        rateLimitHashKey: "test-rate-limit-key",
      });
      const email = uniqueEmail();
      const request = { intent: "send" as const, email, code: "", clientIp: randomUUID() };
      await runLoginStep(INITIAL_LOGIN_STATE, request, loginServices);
      const code = codeFrom(emailSender, email);
      expect(emailSender.sentMessages).toEqual([buildLoginCodeEmail(locale, email, code)]);
    },
  );

  it("le code a 6 chiffres et n'est gardé en base que sous forme d'empreinte", async () => {
    const email = uniqueEmail();
    const code = await auth.api.createVerificationOTP({ body: { email, type: "sign-in" } });
    expect(code).toMatch(/^\d{6}$/);
    const rows = await db.$queryRaw<{ value: string; expiresAt: Date }[]>`
      SELECT "value", "expiresAt" FROM "Verification" WHERE "identifier" LIKE ${`%${email}%`}`;
    expect(rows).toHaveLength(1);
    expect(rows[0]?.value).not.toContain(code);
    // Valable 5 minutes.
    const validityS = ((rows[0]?.expiresAt.getTime() ?? 0) - Date.now()) / 1000;
    expect(validityS).toBeGreaterThan(290);
    expect(validityS).toBeLessThanOrEqual(300);
  });

  it("crochet du ticket 009 : adresse enregistrée en minuscules sans espaces, à la création et au changement", async () => {
    const context = await auth.$context;
    // Création par un vrai point d'entrée de Better Auth : depuis le ticket 013 (`user.validateUserInfo`), Better
    // Auth refuse de créer un compte hors d'un de ses points d'entrée.
    const typed = `  Pro-${randomUUID()}@Example.COM `;
    const code = await auth.api.createVerificationOTP({ body: { email: typed, type: "sign-in" } });
    const { user: created } = await auth.api.signInEmailOTP({ body: { email: typed, otp: code } });
    expect(created.email).toBe(typed.trim().toLowerCase());
    const newEmail = `Nouvelle-${randomUUID()}@EXAMPLE.com`;
    const updated = await context.internalAdapter.updateUser(created.id, { email: ` ${newEmail}` });
    expect(updated?.email).toBe(newEmail.toLowerCase());
  });

  it("première connexion : compte créé (adresse vérifiée, UUID de la base), cookie de session conforme", async () => {
    const email = uniqueEmail();
    const code = await auth.api.createVerificationOTP({ body: { email, type: "sign-in" } });
    const { headers, response } = await signInWithCode(email, code);

    const user = await db.user.findUniqueOrThrow({ where: { email } });
    expect(user.id).toBe(response.user.id);
    expect(user.id).toMatch(/^[0-9a-f-]{36}$/);
    expect(user.emailVerified).toBe(true);
    expect(await db.professional.findUnique({ where: { userId: user.id } })).toBeNull();

    const setCookie = headers.get("set-cookie") ?? "";
    expect(setCookie).toContain("__Secure-rendo.session_token=");
    expect(setCookie).toMatch(/HttpOnly/i);
    expect(setCookie).toMatch(/Secure/);
    expect(setCookie).toMatch(/SameSite=Lax/i);
    expect(setCookie).toContain(`Max-Age=${SESSION_EXPIRES_IN_S}`);

    const session = await db.session.findFirstOrThrow({ where: { userId: user.id } });
    const lifetimeDays = (session.expiresAt.getTime() - Date.now()) / (24 * 3600 * 1000);
    expect(lifetimeDays).toBeGreaterThan(59.9);
    expect(lifetimeDays).toBeLessThanOrEqual(60);
  });

  it("ticket 037 : la session ne garde ni l'adresse IP ni le navigateur", async () => {
    const email = uniqueEmail();
    const code = await auth.api.createVerificationOTP({ body: { email, type: "sign-in" } });
    await auth.api.signInEmailOTP({
      body: { email, otp: code },
      headers: new Headers({
        "x-forwarded-for": "203.0.113.7",
        "x-real-ip": "203.0.113.7",
        "user-agent": "Mozilla/5.0 (Linux; Android 14) Navigateur-de-test",
      }),
    });
    const user = await db.user.findUniqueOrThrow({ where: { email } });
    const session = await db.session.findFirstOrThrow({ where: { userId: user.id } });
    expect(session.ipAddress ?? "").toBe("");
    expect(session.userAgent ?? "").toBe("");
  });

  it("ticket 037 : la migration vide l'adresse IP et le navigateur des sessions déjà ouvertes", async () => {
    const email = uniqueEmail();
    const code = await auth.api.createVerificationOTP({ body: { email, type: "sign-in" } });
    await signInWithCode(email, code);
    const user = await db.user.findUniqueOrThrow({ where: { email } });
    await db.session.updateMany({
      where: { userId: user.id },
      data: { ipAddress: "203.0.113.7", userAgent: "Navigateur-de-test" },
    });
    const migration = readFileSync(
      path.resolve(
        import.meta.dirname,
        "../../../../packages/db/prisma/migrations/20261219090000_session_without_ip_and_browser/migration.sql",
      ),
      "utf8",
    );
    await db.$executeRawUnsafe(migration);
    const session = await db.session.findFirstOrThrow({ where: { userId: user.id } });
    expect(session).toMatchObject({ ipAddress: null, userAgent: null });
  });

  it("le cookie de session permet de retrouver la personne, la déconnexion le rend inutile", async () => {
    const email = uniqueEmail();
    const code = await auth.api.createVerificationOTP({ body: { email, type: "sign-in" } });
    const { headers: signInHeaders } = await signInWithCode(email, code);
    const cookie = (signInHeaders.get("set-cookie") ?? "").split(";")[0] ?? "";
    const requestHeaders = new Headers({ cookie });

    const session = await auth.api.getSession({ headers: requestHeaders });
    expect(session?.user.email).toBe(email);

    await auth.api.signOut({ headers: requestHeaders });
    expect(await auth.api.getSession({ headers: requestHeaders })).toBeNull();
  });

  it("connexion suivante : même compte ; P2 tant que le profil manque, l'agenda ensuite", async () => {
    const email = uniqueEmail();
    const { services: real, emailSender, clientIp } = services();
    const signIn = async () => {
      const sent = await runLoginStep(
        INITIAL_LOGIN_STATE,
        { intent: "send", email, code: "", clientIp },
        real,
      );
      const codeState = (sent as { state: LoginFormState }).state;
      return runLoginStep(
        codeState,
        { intent: "verify", email, code: codeFrom(emailSender, email), clientIp },
        real,
      );
    };

    expect(await signIn()).toEqual({ kind: "redirect", path: PRO_PROFILE_PATH });
    const user = await db.user.findUniqueOrThrow({ where: { email } });
    await db.professional.create({
      data: { userId: user.id, displayName: "Nadia", profession: "Coach", slug: `nadia-${randomUUID()}` },
    });
    // Profil sans numéro (compte créé avant le ticket 009) : encore P2 (ticket 009, CA6).
    expect(await signIn()).toEqual({ kind: "redirect", path: PRO_PROFILE_PATH });
    await db.professional.update({
      where: { userId: user.id },
      data: { declaredPhoneE164: `+2126${String(Date.now() % 1e8).padStart(8, "0")}` },
    });
    expect(await signIn()).toEqual({ kind: "redirect", path: PRO_HOME_PATH });
    expect(await db.user.count({ where: { email } })).toBe(1);
  });

  it("code faux trois fois : « trop d'essais », et le bon code ne marche plus", async () => {
    const email = uniqueEmail();
    const { services: real } = services();
    const code = await real.issueLoginCode(email);
    const wrong = code === "000000" ? "111111" : "000000";
    const results = [];
    for (let i = 0; i < 3; i += 1) results.push((await real.signIn(email, wrong)).status);
    results.push((await real.signIn(email, code)).status);
    expect(results).toEqual(["WRONG_CODE", "WRONG_CODE", "WRONG_CODE", "TOO_MANY_ATTEMPTS"]);
  });

  it("code expiré (plus de 5 minutes) : refusé comme expiré", async () => {
    const email = uniqueEmail();
    const { services: real } = services();
    const code = await real.issueLoginCode(email);
    await db.verification.updateMany({
      where: { identifier: { contains: email } },
      data: { expiresAt: new Date(Date.now() - 1000) },
    });
    expect(await real.signIn(email, code)).toEqual({ status: "EXPIRED_CODE" });
  });

  it("un nouveau code remplace l'ancien", async () => {
    const email = uniqueEmail();
    const { services: real } = services();
    const first = await real.issueLoginCode(email);
    const second = await real.issueLoginCode(email);
    if (first !== second) expect(await real.signIn(email, first)).toEqual({ status: "WRONG_CODE" });
    expect((await real.signIn(email, second)).status).toBe("SIGNED_IN");
  });

  it("limitation de débit : au 6ᵉ envoi en un quart d'heure pour la même adresse, refus sans e-mail", async () => {
    const email = uniqueEmail();
    const sender = new FakeEmailSender({ log: () => {} });
    const outcomes = [];
    for (let i = 0; i < 6; i += 1) {
      // Une adresse IP différente à chaque fois : seule la règle « par adresse e-mail » joue.
      const { services: real, clientIp } = services(sender);
      outcomes.push(
        await runLoginStep(
          INITIAL_LOGIN_STATE,
          { intent: "send", email, code: "", clientIp },
          { ...real, ...atFixedTime },
        ),
      );
    }
    expect(outcomes.map((outcome) => (outcome as { state: LoginFormState }).state.error)).toEqual([
      undefined,
      undefined,
      undefined,
      undefined,
      undefined,
      "tooManyRequests",
    ]);
    expect(sender.sentMessages).toHaveLength(5);
  });

  it("plafond quotidien : 10 envois par adresse et par jour, étalés sur la journée ; refus au 11ᵉ (BUG-041)", async () => {
    const email = uniqueEmail();
    const sender = new FakeEmailSender({ log: () => {} });
    const dayStart = new Date("2030-01-15T00:00:00Z").getTime();
    const errors = [];
    for (let i = 0; i < 12; i += 1) {
      // Un envoi par heure (la règle du quart d'heure ne joue pas), une adresse IP différente à chaque fois ; le
      // 12ᵉ envoi est du lendemain.
      const now = new Date(dayStart + (i === 11 ? 24 : i) * 60 * 60 * 1000);
      const { services: real, clientIp } = services(sender);
      const outcome = await runLoginStep(
        INITIAL_LOGIN_STATE,
        { intent: "send", email, code: "", clientIp },
        {
          ...real,
          consumeRateLimit: (rule, subject) =>
            consumeRateLimit(db, "test-rate-limit-key", rule, subject, now),
        },
      );
      errors.push((outcome as { state: LoginFormState }).state.error);
    }
    expect(errors).toEqual([...Array(10).fill(undefined), "tooManyRequests", undefined]);
    expect(sender.sentMessages).toHaveLength(11);
  });

  it("limitation de débit : au 21ᵉ envoi depuis la même adresse IP, refus", async () => {
    const sender = new FakeEmailSender({ log: () => {} });
    const clientIp = randomUUID();
    const errors = [];
    for (let i = 0; i < 21; i += 1) {
      const { services: real } = services(sender, clientIp);
      const outcome = await runLoginStep(
        INITIAL_LOGIN_STATE,
        { intent: "send", email: uniqueEmail(), code: "", clientIp },
        { ...real, ...atFixedTime },
      );
      errors.push((outcome as { state: LoginFormState }).state.error);
    }
    expect(errors.filter((error) => error === "tooManyRequests")).toHaveLength(1);
    expect(errors.at(-1)).toBe("tooManyRequests");
  });

  it("ticket 036, CA3 : compte en cours de suppression : code juste, aucune session, message sur P1", async () => {
    const email = uniqueEmail();
    const { services: real, emailSender, clientIp } = services();
    const sent = await runLoginStep(INITIAL_LOGIN_STATE, { intent: "send", email, code: "", clientIp }, real);
    const codeState = (sent as { state: LoginFormState }).state;
    expect(
      await runLoginStep(
        codeState,
        { intent: "verify", email, code: codeFrom(emailSender, email), clientIp },
        real,
      ),
    ).toEqual({ kind: "redirect", path: PRO_PROFILE_PATH });
    const user = await db.user.findUniqueOrThrow({ where: { email } });
    await db.professional.create({
      data: {
        userId: user.id,
        displayName: "Nadia",
        profession: "",
        slug: `nadia-${randomUUID()}`,
        deletionRequestedAt: new Date(),
      },
    });
    await db.session.deleteMany({ where: { userId: user.id } });

    // Code faux : réponse habituelle, rien n'est révélé.
    const again = (await runLoginStep(
      INITIAL_LOGIN_STATE,
      { intent: "send", email, code: "", clientIp },
      real,
    )) as {
      state: LoginFormState;
    };
    const wrong = await runLoginStep(
      again.state,
      { intent: "verify", email, code: "000000", clientIp },
      real,
    );
    expect((wrong as { state: LoginFormState }).state.error).toBe("wrongCode");

    const refused = await runLoginStep(
      again.state,
      { intent: "verify", email, code: codeFrom(emailSender, email), clientIp },
      real,
    );
    expect(refused).toEqual({
      kind: "state",
      state: { ...INITIAL_LOGIN_STATE, email, error: "deletionInProgress" },
    });
    expect(await db.session.count({ where: { userId: user.id } })).toBe(0);
  });
});
