import { randomInt, randomUUID } from "node:crypto";
import { type DbClient, createDbClient } from "@rdv/db";
import { createMigratedTestDatabase, createTestProfessional, dropTestDatabase } from "@rdv/db/testing";
import { FakeEmailSender } from "@rdv/integrations";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { type AttachProvenEmailRequest, attachProvenEmail } from "./attach-proven-email";
import { createAttachProvenEmailServices } from "./attach-proven-email-services";
import { type Auth, createAuth, issueEmailChangeCode, issuePhoneLoginCode } from "./auth";
import { INITIAL_LOGIN_STATE, runLoginStep } from "./login-flow";
import { createClientEmailLoginServices, createLoginServices } from "./login-services";
import { consumeRateLimit } from "../server/rate-limit";
import { INITIAL_ADD_EMAIL_STATE, runAddEmailStep } from "../client-account/add-email-flow";
import { buildAddEmailCodeEmail } from "./login-code-email";

// Ticket 027-e (CA2, CA3) : `attachProvenEmail` avec Better Auth 1.7.30 (plugin « code par e-mail », `changeEmail`)
// sur une base jetable, le faux service d'e-mail à la place de l'envoi réel. Aucun réseau. Valeurs de test seulement.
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
    // Better Auth n'envoie jamais lui-même le code d'ajout d'une adresse : ce chemin ne doit pas servir ici.
    sendLoginCode: async () => {
      throw new Error("envoi inattendu par Better Auth");
    },
  });
}, 60_000);

afterAll(async () => {
  await db?.$disconnect();
  if (databaseUrl) await dropTestDatabase(databaseUrl);
});

/** Mobile marocain fictif, différent à chaque appel. */
const uniquePhone = () => `+21267${String(randomInt(1_000_000, 9_999_999))}`;
const uniqueEmail = (prefix = "client") => `${prefix}-${randomUUID()}@example.com`;

/** Compte client créé par un code WhatsApp (027-a), et en-têtes portant son cookie de session. */
async function signInByWhatsApp(phone = uniquePhone()) {
  const code = await issuePhoneLoginCode(auth, phone);
  const { headers, response } = await auth.api.verifyPhoneNumber({
    body: { phoneNumber: phone, code },
    headers: new Headers(),
    returnHeaders: true,
  });
  const cookie = (headers.get("set-cookie") ?? "").split(";")[0] ?? "";
  const userId = response.user?.id;
  if (!userId) throw new Error("compte attendu");
  return { phone, userId, requestHeaders: new Headers({ cookie }) };
}

function setup(requestHeaders: Headers, emailSender = new FakeEmailSender({ log: () => {} })) {
  const services = createAttachProvenEmailServices({
    auth,
    db,
    emailSender,
    locale: "fr",
    requestHeaders,
    rateLimitHashKey: "test-rate-limit-key",
  });
  const clientIp = randomUUID();
  const run = (request: { step: "send"; email: string } | { step: "verify"; email: string; code: string }) =>
    attachProvenEmail({ ...request, clientIp } satisfies AttachProvenEmailRequest, services);
  return { emailSender, run };
}

/** Code du dernier e-mail envoyé à cette adresse par le faux service (dans l'objet). */
function lastCode(emailSender: FakeEmailSender, email: string): string {
  const code = emailSender.lastMessageTo(email)?.subject.match(/\d{6}/)?.[0];
  if (!code) throw new Error(`aucun code envoyé à ${email}`);
  return code;
}

describe("attachProvenEmail (Better Auth, base réelle)", () => {
  // BUG-055 : le relais et les pages ont chacun leur copie de `auth.ts`, mais partagent l'instance.
  it("instance créée par une autre copie du module, demandes simultanées : chaque adresse reçoit son propre code", async () => {
    vi.resetModules();
    const otherCopy = await import("./auth");
    expect(otherCopy.issueEmailChangeCode).not.toBe(issueEmailChangeCode);
    const people = await Promise.all(
      Array.from({ length: 10 }, async () => ({ ...(await signInByWhatsApp()), email: uniqueEmail() })),
    );
    const codes = await Promise.all(
      people.map(({ email, requestHeaders }, index) =>
        (index % 2 === 0 ? issueEmailChangeCode : otherCopy.issueEmailChangeCode)(
          auth,
          email,
          requestHeaders,
        ),
      ),
    );
    await Promise.all(
      people.map(({ email, requestHeaders }, index) =>
        auth.api.changeEmailEmailOTP({
          body: { newEmail: email, otp: codes[index]! },
          headers: requestHeaders,
        }),
      ),
    );
    for (const { userId, email } of people) {
      expect(await db.user.findUniqueOrThrow({ where: { id: userId } })).toMatchObject({ email });
    }
  });

  it("adresse ajoutée : en minuscules, prouvée, l'adresse provisoire disparaît ; un code e-mail rouvre ce compte", async () => {
    const { userId, phone, requestHeaders } = await signInByWhatsApp();
    const before = await db.user.findUniqueOrThrow({ where: { id: userId } });
    expect(before.email).toMatch(/@rendo\.invalid$/);
    const email = uniqueEmail();
    const typed = `  ${email.toUpperCase()} `;
    const { emailSender, run } = setup(requestHeaders);

    expect(await run({ step: "send", email: typed })).toEqual({ ok: true, email });
    expect(emailSender.sentMessages.map((message) => message.to)).toEqual([email]);
    expect(await run({ step: "verify", email: typed, code: lastCode(emailSender, email) })).toEqual({
      ok: true,
      email,
    });

    const after = await db.user.findUniqueOrThrow({ where: { id: userId } });
    expect(after).toMatchObject({
      email,
      emailVerified: true,
      phoneNumber: phone,
      phoneNumberVerified: true,
    });
    expect(await db.user.count({ where: { email: { endsWith: "@rendo.invalid" }, id: userId } })).toBe(0);

    // Décision 34 : ensuite, un code par e-mail (C6) ouvre ce même compte.
    const code = await auth.api.createVerificationOTP({ body: { email, type: "sign-in" } });
    const signedIn = await auth.api.signInEmailOTP({ body: { email: email.toUpperCase(), otp: code } });
    expect(signedIn.user.id).toBe(userId);
    expect(await db.user.count({ where: { email } })).toBe(1);
  });

  it("aucune fiche Client n'est reliée par l'adresse : seules celles du numéro prouvé le restent", async () => {
    const pro = await createTestProfessional(db);
    const { userId, phone, requestHeaders } = await signInByWhatsApp();
    const own = await db.client.create({
      data: { professionalId: pro.id, displayName: "Fiche du numéro", phoneE164: phone, userId },
    });
    const other = await db.client.create({
      data: { professionalId: pro.id, displayName: "Autre fiche", phoneE164: uniquePhone() },
    });
    const email = uniqueEmail();
    const { emailSender, run } = setup(requestHeaders);
    await run({ step: "send", email });
    expect((await run({ step: "verify", email, code: lastCode(emailSender, email) })).ok).toBe(true);

    expect((await db.client.findUniqueOrThrow({ where: { id: own.id } })).userId).toBe(userId);
    expect((await db.client.findUniqueOrThrow({ where: { id: other.id } })).userId).toBeNull();
    expect(await db.client.count({ where: { userId } })).toBe(1);
  });

  it("adresse déjà prise (majuscules comprises) : EMAIL_TAKEN, aucun code créé ni envoyé, rien n'est modifié", async () => {
    const takenBy = await createTestProfessional(db);
    const taken = (await db.user.findUniqueOrThrow({ where: { id: takenBy.userId } })).email;
    const { userId, requestHeaders } = await signInByWhatsApp();
    const { emailSender, run } = setup(requestHeaders);

    expect(await run({ step: "send", email: taken.toUpperCase() })).toEqual({
      ok: false,
      error: "EMAIL_TAKEN",
    });
    expect(emailSender.sentMessages).toEqual([]);
    expect(await db.verification.count({ where: { identifier: { contains: userId } } })).toBe(0);
    expect((await db.user.findUniqueOrThrow({ where: { id: userId } })).emailVerified).toBe(false);
  });

  it("refus de Better Auth après le code (adresse prise entre-temps) : EMAIL_TAKEN, rien n'est modifié", async () => {
    const { userId, requestHeaders } = await signInByWhatsApp();
    const email = uniqueEmail();
    const { emailSender, run } = setup(requestHeaders);
    await run({ step: "send", email });
    const code = lastCode(emailSender, email);
    // Une autre personne prouve la même adresse entre les deux temps.
    await db.user.create({ data: { name: "", email, emailVerified: true } });

    expect(await run({ step: "verify", email, code })).toEqual({ ok: false, error: "EMAIL_TAKEN" });
    const after = await db.user.findUniqueOrThrow({ where: { id: userId } });
    expect(after.email).toMatch(/@rendo\.invalid$/);
    expect(after.emailVerified).toBe(false);
  });

  it("Better Auth seul répondrait « succès » sans créer de code pour une adresse prise (raison du contrôle)", async () => {
    const takenBy = await createTestProfessional(db);
    const taken = (await db.user.findUniqueOrThrow({ where: { id: takenBy.userId } })).email;
    const { requestHeaders } = await signInByWhatsApp();
    expect(await issueEmailChangeCode(auth, taken, requestHeaders)).toBeNull();
  });

  it("code faux trois fois : trop d'essais, même avec le bon code ; un nouveau code passe", async () => {
    const { userId, requestHeaders } = await signInByWhatsApp();
    const email = uniqueEmail();
    const { emailSender, run } = setup(requestHeaders);
    await run({ step: "send", email });
    const good = lastCode(emailSender, email);
    const wrong = good === "000000" ? "111111" : "000000";
    for (let attempt = 0; attempt < 3; attempt += 1) {
      expect(await run({ step: "verify", email, code: wrong })).toEqual({ ok: false, error: "CODE_INVALID" });
    }
    expect((await run({ step: "verify", email, code: good })).ok).toBe(false);
    expect((await db.user.findUniqueOrThrow({ where: { id: userId } })).emailVerified).toBe(false);

    await run({ step: "send", email });
    expect((await run({ step: "verify", email, code: lastCode(emailSender, email) })).ok).toBe(true);
  });

  it("code expiré : CODE_EXPIRED", async () => {
    const { requestHeaders } = await signInByWhatsApp();
    const email = uniqueEmail();
    const { emailSender, run } = setup(requestHeaders);
    await run({ step: "send", email });
    await db.verification.updateMany({
      where: { identifier: { contains: email } },
      data: { expiresAt: new Date(Date.now() - 1000) },
    });
    expect(await run({ step: "verify", email, code: lastCode(emailSender, email) })).toEqual({
      ok: false,
      error: "CODE_EXPIRED",
    });
  });

  it("le code d'une adresse ne prouve pas une autre adresse", async () => {
    const { requestHeaders } = await signInByWhatsApp();
    const email = uniqueEmail();
    const { emailSender, run } = setup(requestHeaders);
    await run({ step: "send", email });
    expect(await run({ step: "verify", email: uniqueEmail(), code: lastCode(emailSender, email) })).toEqual({
      ok: false,
      error: "CODE_INVALID",
    });
  });

  it("sans session : NOT_SIGNED_IN, rien n'est envoyé", async () => {
    const { emailSender, run } = setup(new Headers());
    expect(await run({ step: "send", email: uniqueEmail() })).toEqual({ ok: false, error: "NOT_SIGNED_IN" });
    expect(await run({ step: "verify", email: uniqueEmail(), code: "123456" })).toEqual({
      ok: false,
      error: "NOT_SIGNED_IN",
    });
    expect(emailSender.sentMessages).toEqual([]);
  });

  it("compte qui a déjà une adresse prouvée : ALREADY_PROVEN, l'adresse n'est jamais remplacée", async () => {
    const { userId, requestHeaders } = await signInByWhatsApp();
    const email = uniqueEmail();
    const { emailSender, run } = setup(requestHeaders);
    await run({ step: "send", email });
    await run({ step: "verify", email, code: lastCode(emailSender, email) });

    expect(await run({ step: "send", email: uniqueEmail() })).toEqual({ ok: false, error: "ALREADY_PROVEN" });
    expect((await db.user.findUniqueOrThrow({ where: { id: userId } })).email).toBe(email);
  });

  it.each(["fr", "ar"] as const)(
    "012-b, CA4 : « Mes rendez-vous » du client, en %s : e-mail d'ajout d'adresse, pas celui de la connexion",
    async (locale) => {
      const { requestHeaders } = await signInByWhatsApp();
      const email = uniqueEmail();
      const emailSender = new FakeEmailSender({ log: () => {} });
      const services = createAttachProvenEmailServices({
        auth,
        db,
        emailSender,
        locale,
        requestHeaders,
        rateLimitHashKey: "test-rate-limit-key",
      });
      const request = { intent: "send" as const, email, code: "", clientIp: randomUUID() };
      const outcome = await runAddEmailStep(INITIAL_ADD_EMAIL_STATE, request, services);
      expect(outcome).toMatchObject({ kind: "state", state: { step: "code" } });
      const code = lastCode(emailSender, email);
      expect(emailSender.sentMessages).toEqual([buildAddEmailCodeEmail(locale, email, code)]);
    },
  );

  it("envoi refusé par le service d'e-mail : SEND_FAILED", async () => {
    const { requestHeaders } = await signInByWhatsApp();
    const { run } = setup(requestHeaders, new FakeEmailSender({ log: () => {}, shouldFail: true }));
    expect(await run({ step: "send", email: uniqueEmail() })).toEqual({ ok: false, error: "SEND_FAILED" });
  });

  it("plafond quotidien commun à P1, à C6 et à l'ajout d'une adresse : 5 + 5 envois, puis refus partout (BUG-041)", async () => {
    const email = uniqueEmail();
    const { requestHeaders } = await signInByWhatsApp();
    const emailSender = new FakeEmailSender({ log: () => {} });
    const deps = {
      auth,
      db,
      emailSender,
      locale: "fr" as const,
      requestHeaders,
      rateLimitHashKey: "test-rate-limit-key",
    };
    // Un envoi par heure : la règle du quart d'heure ne joue pas.
    const dayStart = new Date("2030-02-15T00:00:00Z").getTime();
    let hour = 0;
    const counting: Pick<ReturnType<typeof createLoginServices>, "consumeRateLimit"> = {
      consumeRateLimit: (rule, subject) =>
        consumeRateLimit(db, deps.rateLimitHashKey, rule, subject, new Date(dayStart + hour * 3_600_000)),
    };
    const pro = { ...createLoginServices(deps), ...counting };
    const client = { ...createClientEmailLoginServices(deps, null), ...counting };
    const attach = { ...createAttachProvenEmailServices(deps), ...counting };
    const login = async (services: typeof pro) => {
      const request = { intent: "send" as const, email, code: "", clientIp: randomUUID() };
      const outcome = await runLoginStep(INITIAL_LOGIN_STATE, request, services);
      return outcome.kind === "state" ? outcome.state.error : outcome;
    };

    for (hour = 0; hour < 10; hour += 1) expect(await login(hour % 2 === 0 ? pro : client)).toBeUndefined();
    expect(await login(pro)).toBe("tooManyRequests");
    expect(await login(client)).toBe("tooManyRequests");
    expect(await attachProvenEmail({ step: "send", email, clientIp: randomUUID() }, attach)).toEqual({
      ok: false,
      error: "RATE_LIMITED",
    });
    expect(emailSender.sentMessages).toHaveLength(10);
    // Le lendemain à minuit (UTC, heure du Maroc) : de nouveau permis.
    hour = 24;
    expect(await login(client)).toBeUndefined();
  });

  it("limitation de débit : 5 demandes par adresse et par quart d'heure (compteurs du ticket 008)", async () => {
    const { requestHeaders } = await signInByWhatsApp();
    const email = uniqueEmail();
    const { run } = setup(requestHeaders);
    for (let attempt = 0; attempt < 5; attempt += 1) {
      expect((await run({ step: "send", email })).ok).toBe(true);
    }
    expect(await run({ step: "send", email })).toEqual({ ok: false, error: "RATE_LIMITED" });
  });
});
