import { randomInt, randomUUID } from "node:crypto";
import {
  type DbClient,
  createDbClient,
  deleteClientAccount,
  hashWhatsAppMessageId,
  verificationIdentifierHasher,
} from "@rdv/db";
import { createMigratedTestDatabase, createTestProfessional, dropTestDatabase } from "@rdv/db/testing";
import { FakeEmailSender, FakeWhatsAppClient } from "@rdv/integrations";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { initialWhatsAppCodeState } from "../auth-code/whatsapp-code-flow";
import { createWhatsAppCodeServices } from "../auth-code/whatsapp-code-services";
import { attachProvenEmail } from "./attach-proven-email";
import { createAttachProvenEmailServices } from "./attach-proven-email-services";
import { type Auth, createAuth, issuePhoneLoginCode } from "./auth";
import { buildAddEmailCodeEmail } from "./login-code-email";
import { PRO_HOME_PATH, PRO_PROFILE_PATH, type PhoneProofSettings, professionalHomePath } from "./paths";
import { runProWhatsAppLoginStep } from "./pro-whatsapp-login";
import { type EmailProofRequest, runEmailProofStep } from "../pro-profile/email-proof-flow";
import { createEmailProofServices } from "../pro-profile/email-proof-services";
import type { ProfileFormState } from "../pro-profile/profile-flow";

// Ticket 040-b (CA3, CA4, CA5) : connexion du professionnel par un code WhatsApp sur P1, avec Better Auth et son
// plugin « numéro de téléphone » sur une base jetable, le faux WhatsApp et le faux service d'e-mail. Aucun réseau.
// Valeurs de test seulement : aucune n'est une vraie clé.
const TEST_SECRET = "test-only-secret-not-used-anywhere-else-0123456789";

/** Interrupteur `PRO_WHATSAPP_LOGIN_VISIBLE` allumé, codes non suspendus. */
const PROOF_ON = async (): Promise<PhoneProofSettings> => ({
  isPhoneProofRequired: true,
  isPhoneProofPaused: false,
});

let databaseUrl: string;
let db: DbClient;
let auth: Auth;
/** Tout ce que Better Auth enverrait lui-même par e-mail (code de connexion de P1). */
const loginEmailSender = new FakeEmailSender({ log: () => {} });

beforeAll(async () => {
  databaseUrl = await createMigratedTestDatabase();
  db = createDbClient(databaseUrl);
  auth = createAuth({
    db,
    baseURL: "https://rendo.example",
    secret: TEST_SECRET,
    sendLoginCode: (email, code) =>
      loginEmailSender.send({ to: email, locale: "fr", subject: `Code ${code}`, text: code }),
  });
}, 60_000);

afterAll(async () => {
  await db?.$disconnect();
  if (databaseUrl) await dropTestDatabase(databaseUrl);
});

/** Mobile marocain fictif, différent à chaque appel. */
const uniquePhone = () => `+21266${String(randomInt(1_000_000, 9_999_999))}`;
const uniqueEmail = () => `pro-${randomUUID()}@example.com`;
/** Le numéro tel qu'un professionnel le tape sur P1 (« 06 61 23 45 67 »). */
const typed = (e164: string) => `0${e164.slice(4, 5)} ${e164.slice(5)}`;

/** Connexion complète sur P1 par le formulaire WhatsApp : numéro, code reçu, page d'arrivée et compte ouvert. */
async function signInOnP1(phone: string) {
  const whatsApp = new FakeWhatsAppClient({ log: () => {}, messageIdPrefix: `wamid.P1-${randomUUID()}-` });
  let openedUserId = "";
  const services = {
    ...createWhatsAppCodeServices({
      auth,
      db,
      whatsApp,
      locale: "fr",
      requestHeaders: new Headers(),
      rateLimitHashKey: "test-rate-limit-key",
      dailyCap: 50,
      log: () => {},
    }),
    homePathFor: async (userId: string) => {
      openedUserId = userId;
      return professionalHomePath(db, userId, PROOF_ON);
    },
  };
  const clientIp = randomUUID();
  const sent = await runProWhatsAppLoginStep(
    initialWhatsAppCodeState(),
    { intent: "send", phone: typed(phone), code: "", clientIp },
    services,
  );
  if (sent.kind !== "state" || sent.state.step !== "code") throw new Error("second temps attendu");
  const message = whatsApp.lastMessageTo(phone);
  const variables = message?.bodyVariables;
  const code = Array.isArray(variables) ? String(variables[0]) : "";
  const verified = await runProWhatsAppLoginStep(
    sent.state,
    { intent: "verify", phone: "", code, clientIp },
    services,
  );
  if (verified.kind !== "redirect") throw new Error("connexion attendue");
  return { path: verified.path, userId: openedUserId, messageId: message?.messageId };
}

/** Compte client créé par un code WhatsApp (C6, 027-a), et en-têtes portant son cookie de session. */
async function sessionByWhatsApp(phone: string) {
  const code = await issuePhoneLoginCode(auth, phone);
  const { headers, response } = await auth.api.verifyPhoneNumber({
    body: { phoneNumber: phone, code },
    headers: new Headers(),
    returnHeaders: true,
  });
  const userId = response.user?.id;
  if (!userId) throw new Error("compte attendu");
  const cookie = (headers.get("set-cookie") ?? "").split(";")[0] ?? "";
  return { userId, requestHeaders: new Headers({ cookie }) };
}

/** Professionnel dont le numéro est prouvé (et l'adresse aussi, sauf demande contraire). */
async function provenProfessional(phone: string, { hasProvenEmail = true } = {}) {
  const pro = await createTestProfessional(db);
  await db.user.update({
    where: { id: pro.userId },
    data: { emailVerified: hasProvenEmail, phoneNumber: phone, phoneNumberVerified: true },
  });
  return pro;
}

describe("P1 par WhatsApp : quel compte s'ouvre (CA4)", () => {
  it("numéro prouvé d'un professionnel prêt : son compte, l'agenda ; le code est compté avec son professionnel", async () => {
    const phone = uniquePhone();
    const pro = await provenProfessional(phone);
    const { path, userId, messageId } = await signInOnP1(phone);
    expect(userId).toBe(pro.userId);
    expect(path).toBe(PRO_HOME_PATH);
    expect(await db.user.count({ where: { phoneNumber: phone } })).toBe(1);
    // CA3 : `UsageEvent` `WA_AUTH` avec `professionalId` quand le compte a un espace professionnel.
    expect(
      await db.usageEvent.findMany({
        where: { refId: hashWhatsAppMessageId("test-rate-limit-key", messageId ?? "") },
      }),
    ).toMatchObject([{ kind: "WA_AUTH", professionalId: pro.id }]);
  });

  it("numéro prouvé d'un professionnel sans adresse prouvée : son compte, puis P2", async () => {
    const phone = uniquePhone();
    const pro = await provenProfessional(phone, { hasProvenEmail: false });
    const { path, userId } = await signInOnP1(phone);
    expect(userId).toBe(pro.userId);
    expect(path).toBe(PRO_PROFILE_PATH);
  });

  it("numéro prouvé d'un compte client (sans espace professionnel) : ce même compte, puis P2", async () => {
    const phone = uniquePhone();
    const client = await sessionByWhatsApp(phone);
    const { path, userId, messageId } = await signInOnP1(phone);
    expect(userId).toBe(client.userId);
    expect(path).toBe(PRO_PROFILE_PATH);
    expect(
      await db.usageEvent.findMany({
        where: { refId: hashWhatsAppMessageId("test-rate-limit-key", messageId ?? "") },
      }),
    ).toMatchObject([{ kind: "WA_AUTH", professionalId: null }]);
  });

  it("numéro inconnu : compte neuf (adresse provisoire, nom vide, numéro prouvé), puis P2", async () => {
    const phone = uniquePhone();
    const { path, userId } = await signInOnP1(phone);
    expect(path).toBe(PRO_PROFILE_PATH);
    const user = await db.user.findUniqueOrThrow({ where: { id: userId } });
    expect(user).toMatchObject({
      name: "",
      emailVerified: false,
      phoneNumber: phone,
      phoneNumberVerified: true,
    });
    expect(user.email).toMatch(/^u-[0-9a-f-]{36}@rendo\.invalid$/);
    expect(await db.professional.count({ where: { userId } })).toBe(0);
  });

  it("numéro seulement déclaré par un professionnel : n'ouvre jamais son compte ; compte neuf, déclaration effacée", async () => {
    const phone = uniquePhone();
    const declaring = await createTestProfessional(db);
    await db.professional.update({ where: { id: declaring.id }, data: { declaredPhoneE164: phone } });
    await db.user.update({ where: { id: declaring.userId }, data: { emailVerified: true } });

    const { path, userId } = await signInOnP1(phone);
    expect(userId).not.toBe(declaring.userId);
    expect(path).toBe(PRO_PROFILE_PATH);
    expect(await db.user.findUniqueOrThrow({ where: { id: declaring.userId } })).toMatchObject({
      phoneNumber: null,
    });
    // « La preuve l'emporte » (040-a, CA4) : l'autre professionnel perd sa déclaration (P2 la lui redemandera).
    expect(await db.professional.findUniqueOrThrow({ where: { id: declaring.id } })).toMatchObject({
      declaredPhoneE164: null,
    });
  });
});

describe("P2 après une entrée par WhatsApp : l'adresse prouvée (CA5)", () => {
  function attachServices(requestHeaders: Headers, emailSender: FakeEmailSender) {
    return createAttachProvenEmailServices({
      auth,
      db,
      emailSender,
      locale: "fr",
      requestHeaders,
      rateLimitHashKey: "test-rate-limit-key",
    });
  }

  it("adresse prouvée : l'adresse provisoire disparaît ; ensuite le code e-mail et WhatsApp ouvrent ce même compte", async () => {
    const phone = uniquePhone();
    const { userId } = await signInOnP1(phone);
    const { requestHeaders } = await sessionByWhatsApp(phone);
    const emailSender = new FakeEmailSender({ log: () => {} });
    const services = attachServices(requestHeaders, emailSender);
    const email = uniqueEmail();
    const clientIp = randomUUID();

    expect(await attachProvenEmail({ step: "send", email: email.toUpperCase(), clientIp }, services)).toEqual(
      {
        ok: true,
        email,
      },
    );
    const code = emailSender.lastMessageTo(email)?.subject.match(/\d{6}/)?.[0] ?? "";
    expect(await attachProvenEmail({ step: "verify", email, code, clientIp }, services)).toEqual({
      ok: true,
      email,
    });
    expect(await db.user.findUniqueOrThrow({ where: { id: userId } })).toMatchObject({
      email,
      emailVerified: true,
      phoneNumber: phone,
      phoneNumberVerified: true,
    });

    // Décision 34 : un code par e-mail (P1, ticket 008) ouvre ce même compte…
    const emailCode = await auth.api.createVerificationOTP({ body: { email, type: "sign-in" } });
    const byEmail = await auth.api.signInEmailOTP({ body: { email, otp: emailCode } });
    expect(byEmail.user.id).toBe(userId);
    // … et le numéro aussi, toujours.
    expect((await signInOnP1(phone)).userId).toBe(userId);
    expect(await db.user.count({ where: { OR: [{ email }, { phoneNumber: phone }] } })).toBe(1);
  });

  it("adresse déjà prise par un autre compte : refus, aucun code envoyé, rien n'est modifié", async () => {
    const phone = uniquePhone();
    const { userId } = await signInOnP1(phone);
    const { requestHeaders } = await sessionByWhatsApp(phone);
    const other = await createTestProfessional(db);
    const taken = (await db.user.findUniqueOrThrow({ where: { id: other.userId } })).email;
    const emailSender = new FakeEmailSender({ log: () => {} });
    const services = attachServices(requestHeaders, emailSender);

    expect(
      await attachProvenEmail({ step: "send", email: taken.toUpperCase(), clientIp: randomUUID() }, services),
    ).toEqual({ ok: false, error: "EMAIL_TAKEN" });
    expect(emailSender.sentMessages).toEqual([]);
    expect((await db.user.findUniqueOrThrow({ where: { id: userId } })).email).toMatch(/@rendo\.invalid$/);
  });

  it("aucun e-mail n'est jamais écrit à une adresse provisoire, et le service d'e-mail la refuse", async () => {
    await signInOnP1(uniquePhone());
    const provisional = await db.user.findFirstOrThrow({ where: { email: { endsWith: "@rendo.invalid" } } });
    expect(loginEmailSender.sentMessages.filter((message) => message.to.endsWith(".invalid"))).toEqual([]);
    await expect(
      loginEmailSender.send({ to: provisional.email, locale: "fr", subject: "test", text: "test" }),
    ).rejects.toThrow();
  });
});

describe("P2 d'un compte seulement client : rien côté professionnel avant le bon code e-mail", () => {
  // Décision de l'architecte du 2026-12-19 (fiche 040-b, point 1 a et b) : un client entré par C6 qui ouvre P2,
  // tape « Continuer » puis abandonne ne garde aucun `Professional` (ni adresse de page réservée). « Supprimer mon
  // compte » sur C7 (027-c, `deleteClientAccount`) ne refuse qu'un compte qui porte un `Professional` : il reste
  // donc possible.
  const CONTEXT = {
    savedValues: { displayName: "Omar Kettani", profession: "Coach" },
    nextPath: PRO_HOME_PATH,
    signedOutPath: "/pro/connexion",
  };
  const VALUES = { displayName: "Omar Kettani", profession: "Coach", phone: "" };
  const FIRST: ProfileFormState = { values: { ...VALUES, email: "" }, errors: {}, isSaveFailed: false };

  function proofServices(
    userId: string,
    requestHeaders: Headers,
    emailSender: FakeEmailSender,
    locale: "fr" | "ar" = "fr",
  ) {
    return createEmailProofServices({
      db,
      userId,
      locale,
      auth,
      emailSender,
      requestHeaders,
      rateLimitHashKey: "test-rate-limit-key",
      log: () => {},
    });
  }

  it.each(["fr", "ar"] as const)(
    "012-b, CA4 : « Votre profil » en %s : e-mail d'ajout d'adresse, pas celui de la connexion",
    async (locale) => {
      const { userId, requestHeaders } = await sessionByWhatsApp(uniquePhone());
      const emailSender = new FakeEmailSender({ log: () => {} });
      const services = proofServices(userId, requestHeaders, emailSender, locale);
      const email = uniqueEmail();
      const values = { ...VALUES, email };
      await runEmailProofStep(
        FIRST,
        { intent: "save", values, code: "", clientIp: randomUUID() },
        CONTEXT,
        services,
      );
      const code = emailSender.lastMessageTo(email)?.subject.match(/\d{6}/)?.[0] ?? "";
      expect(emailSender.sentMessages).toEqual([buildAddEmailCodeEmail(locale, email, code)]);
    },
  );

  it("« Continuer » puis abandon : code envoyé, aucun Professional ; au bon code, le profil est créé", async () => {
    const phone = uniquePhone();
    const { userId, requestHeaders } = await sessionByWhatsApp(phone);
    const emailSender = new FakeEmailSender({ log: () => {} });
    const services = proofServices(userId, requestHeaders, emailSender);
    const email = uniqueEmail();
    const clientIp = randomUUID();
    const save: EmailProofRequest = { intent: "save", values: { ...VALUES, email }, code: "", clientIp };

    const sent = await runEmailProofStep(FIRST, save, CONTEXT, services);
    expect(sent).toMatchObject({ kind: "state", state: { emailProof: { step: "code" } } });
    expect(emailSender.lastMessageTo(email)).toBeDefined();
    // Abandon ici : rien côté professionnel, le compte reste « seulement client ».
    expect(await db.professional.count({ where: { userId } })).toBe(0);
    expect(await db.user.findUniqueOrThrow({ where: { id: userId } })).toMatchObject({
      emailVerified: false,
      email: expect.stringMatching(/@rendo\.invalid$/),
    });

    // Code faux : toujours rien.
    if (sent.kind !== "state") throw new Error("second temps attendu");
    const wrong = await runEmailProofStep(
      sent.state,
      { intent: "verify", values: { ...VALUES, email }, code: "000000", clientIp },
      CONTEXT,
      services,
    );
    expect(wrong.kind).toBe("state");
    expect(await db.professional.count({ where: { userId } })).toBe(0);

    // Bon code : adresse prouvée, puis seulement le profil.
    const code = emailSender.lastMessageTo(email)?.subject.match(/\d{6}/)?.[0] ?? "";
    const previous = wrong.kind === "state" ? wrong.state : sent.state;
    expect(
      await runEmailProofStep(
        previous,
        { intent: "verify", values: { ...VALUES, email }, code, clientIp },
        CONTEXT,
        services,
      ),
    ).toEqual({ kind: "done", path: PRO_HOME_PATH });
    expect(await db.professional.findUniqueOrThrow({ where: { userId } })).toMatchObject({
      displayName: "Omar Kettani",
      profession: "Coach",
    });
    expect(await db.user.findUniqueOrThrow({ where: { id: userId } })).toMatchObject({
      email,
      emailVerified: true,
    });
  });

  it("abandon de P2 après « Continuer » : C7 supprime réellement le compte (deleteClientAccount, 027-c)", async () => {
    const phone = uniquePhone();
    const { userId, requestHeaders } = await sessionByWhatsApp(phone);
    const emailSender = new FakeEmailSender({ log: () => {} });
    const email = uniqueEmail();
    const sent = await runEmailProofStep(
      FIRST,
      { intent: "save", values: { ...VALUES, email }, code: "", clientIp: randomUUID() },
      CONTEXT,
      proofServices(userId, requestHeaders, emailSender),
    );
    expect(sent).toMatchObject({ kind: "state", state: { emailProof: { step: "code" } } });

    // « Supprimer mon compte » sur C7 : même appel que l'action de C7, compte de la session.
    const { hash } = verificationIdentifierHasher({ BETTER_AUTH_SECRET: TEST_SECRET });
    expect((await deleteClientAccount(db, userId, hash)).kind).toBe("DELETED");
    expect(await db.user.count({ where: { id: userId } })).toBe(0);
    expect(await db.user.count({ where: { phoneNumber: phone } })).toBe(0);
  });

  it("adresse déjà prise : aucun code, aucun Professional", async () => {
    const { userId, requestHeaders } = await sessionByWhatsApp(uniquePhone());
    const other = await createTestProfessional(db);
    const taken = (await db.user.findUniqueOrThrow({ where: { id: other.userId } })).email;
    const emailSender = new FakeEmailSender({ log: () => {} });
    const outcome = await runEmailProofStep(
      { ...FIRST, emailProof: undefined },
      { intent: "save", values: { ...VALUES, email: taken }, code: "", clientIp: randomUUID() },
      CONTEXT,
      proofServices(userId, requestHeaders, emailSender),
    );
    expect(outcome).toMatchObject({ kind: "state", state: { errors: { email: "emailTaken" } } });
    expect(emailSender.sentMessages).toEqual([]);
    expect(await db.professional.count({ where: { userId } })).toBe(0);
  });
});
