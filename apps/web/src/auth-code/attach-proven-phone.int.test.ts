import { randomInt, randomUUID } from "node:crypto";
import {
  type DbClient,
  createDbClient,
  forClientAccount,
  forProfessional,
  hashWhatsAppMessageId,
} from "@rdv/db";
import { createMigratedTestDatabase, createTestProfessional, dropTestDatabase } from "@rdv/db/testing";
import { FakeEmailSender, FakeWhatsAppClient } from "@rdv/integrations";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { type Auth, createAuth, issuePhoneLoginCode } from "../auth/auth";
import { CLIENT_HOME_PATH } from "../auth/paths";
import { INITIAL_LOGIN_STATE, type LoginFormState, runLoginStep } from "../auth/login-flow";
import { createClientEmailLoginServices } from "../auth/login-services";
import { attachProvenPhone } from "./attach-proven-phone";
import { createAttachProvenPhoneServices } from "./attach-proven-phone-services";

// Ticket 027-d (CA2, CA3, CA5, CA6) : connexion du client par e-mail sur C6 et `attachProvenPhone`, avec Better Auth
// branché sur une base jetable, le faux WhatsApp et le faux service d'e-mail. Aucun réseau. Valeurs de test
// seulement : aucune n'est une vraie clé.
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

/** Mobile marocain fictif, différent à chaque appel. */
const uniquePhone = () => `+21267${String(randomInt(1_000_000, 9_999_999))}`;
const uniqueEmail = () => `client-${randomUUID()}@example.com`;

/** Code reçu dans le dernier e-mail du faux service (il est dans l'objet). */
function emailCodeFrom(sender: FakeEmailSender, email: string): string {
  return /(\d{6})/.exec(sender.lastMessageTo(email)?.subject ?? "")?.[1] ?? "";
}

/** Code du dernier message WhatsApp envoyé à ce numéro par le faux. */
function whatsAppCodeFrom(whatsApp: FakeWhatsAppClient, phone: string): string {
  const variables = whatsApp.lastMessageTo(phone)?.bodyVariables;
  return Array.isArray(variables) ? String(variables[0]) : "";
}

/**
 * Services de C6 par e-mail, ceux de l'action `clientEmailLoginAction` (même fonction) ; `returnPath` est le
 * `?retour=` reçu par l'action.
 */
function emailLoginServices(emailSender: FakeEmailSender, returnPath?: unknown) {
  return createClientEmailLoginServices(
    {
      auth,
      db,
      emailSender,
      locale: "fr",
      requestHeaders: new Headers(),
      rateLimitHashKey: "test-rate-limit-key",
    },
    returnPath,
  );
}

/**
 * Le parcours complet de C6 par e-mail (adresse, code) ; rend l'état final ou l'adresse d'arrivée.
 */
async function runEmailLogin(email: string, returnPath?: unknown) {
  const emailSender = new FakeEmailSender({ log: () => {} });
  const services = emailLoginServices(emailSender, returnPath);
  const clientIp = randomUUID();
  const sent = await runLoginStep(
    INITIAL_LOGIN_STATE,
    { intent: "send", email, code: "", clientIp },
    services,
  );
  if (sent.kind !== "state") throw new Error("second temps attendu");
  const code = emailCodeFrom(emailSender, email.trim().toLowerCase());
  return runLoginStep(sent.state, { intent: "verify", email, code, clientIp }, services);
}

/**
 * Compte client entré par e-mail, avec le cookie de sa session (comme le navigateur), pour `attachProvenPhone` :
 * code demandé par le parcours de C6, vérifié par Better Auth.
 */
async function signInByEmail(email: string): Promise<{ userId: string; cookie: string }> {
  const emailSender = new FakeEmailSender({ log: () => {} });
  const sent = await runLoginStep(
    INITIAL_LOGIN_STATE,
    { intent: "send", email, code: "", clientIp: randomUUID() },
    emailLoginServices(emailSender),
  );
  expect((sent as { state: LoginFormState }).state.step).toBe("code");
  const result = await auth.api.signInEmailOTP({
    body: { email, otp: emailCodeFrom(emailSender, email) },
    headers: new Headers(),
    returnHeaders: true,
  });
  const cookie = (result.headers.get("set-cookie") ?? "").split(";")[0] ?? "";
  return { userId: result.response.user.id, cookie };
}

function setup(cookie: string) {
  const whatsApp = new FakeWhatsAppClient({ log: () => {}, messageIdPrefix: `wamid.T-${randomUUID()}-` });
  const services = createAttachProvenPhoneServices({
    auth,
    db,
    whatsApp,
    locale: "fr",
    requestHeaders: new Headers({ cookie }),
    rateLimitHashKey: "test-rate-limit-key",
    dailyCap: 100_000,
    log: () => {},
  });
  return { whatsApp, services, clientIp: randomUUID() };
}

describe("C6 par e-mail (ticket 027-d, CA2 et CA3)", () => {
  it("compte créé à la première connexion, adresse en minuscules, arrivée sur C7", async () => {
    const email = uniqueEmail();
    expect(await runEmailLogin(`  ${email.toUpperCase()} `)).toEqual({
      kind: "redirect",
      path: CLIENT_HOME_PATH,
    });
    const user = await db.user.findUniqueOrThrow({ where: { email } });
    expect(user).toMatchObject({ emailVerified: true, phoneNumber: null });
  });

  it("arrivée : le `?retour=` client sûr est suivi ; un retour vers l'espace pro ou un autre site mène à C7", async () => {
    const appointmentPath = `${CLIENT_HOME_PATH}/${randomUUID()}`;
    expect(await runEmailLogin(uniqueEmail(), appointmentPath)).toEqual({
      kind: "redirect",
      path: appointmentPath,
    });
    for (const unsafe of ["/pro/agenda", "https://exemple.org/mes-rendez-vous", "//exemple.org", 42]) {
      expect(await runEmailLogin(uniqueEmail(), unsafe)).toEqual({
        kind: "redirect",
        path: CLIENT_HOME_PATH,
      });
    }
  });

  it("une adresse qui appartient déjà à un compte (professionnel) ouvre ce compte, et mène à C7", async () => {
    const pro = await createTestProfessional(db);
    // Adresse prouvée, comme celle de tout professionnel inscrit par P1.
    const owner = await db.user.update({ where: { id: pro.userId }, data: { emailVerified: true } });
    expect(await runEmailLogin(owner.email)).toEqual({ kind: "redirect", path: CLIENT_HOME_PATH });
    expect(await db.user.count({ where: { email: owner.email } })).toBe(1);
    const { userId } = await signInByEmail(owner.email);
    expect(userId).toBe(pro.userId);
  });

  it("CA3 : aucune fiche n'est reliée par l'adresse ; C7 ne montre rien tant que le numéro n'est pas prouvé", async () => {
    const phone = uniquePhone();
    const pro = await createTestProfessional(db);
    const client = await forProfessional(db, pro.id).findOrCreateClient({
      displayName: "Salma",
      phoneE164: phone,
    });
    const { userId } = await signInByEmail(uniqueEmail());
    expect((await db.client.findUniqueOrThrow({ where: { id: client.id } })).userId).toBeNull();
    const scope = forClientAccount(db, userId);
    expect(await scope.listAppointments()).toEqual([]);
    expect(await scope.getAccountSummary()).toMatchObject({ provenPhoneE164: null });
  });
});

describe("attachProvenPhone avec Better Auth (ticket 027-d, CA5 et CA6)", () => {
  it("compte entré par e-mail : code sur WhatsApp, puis numéro posé, vérifié, fiches reliées, WA_AUTH compté", async () => {
    const phone = uniquePhone();
    const clients = [];
    for (let index = 0; index < 2; index += 1) {
      const pro = await createTestProfessional(db);
      clients.push(
        await forProfessional(db, pro.id).findOrCreateClient({ displayName: "Salma", phoneE164: phone }),
      );
    }
    const { userId, cookie } = await signInByEmail(uniqueEmail());
    const { whatsApp, services, clientIp } = setup(cookie);

    expect(await attachProvenPhone({ step: "send", userId, phoneE164: phone, clientIp }, services)).toEqual({
      status: "CODE_SENT",
      // Envoi noté dans `AuthCodeMessage` (ticket 027-f) : identifiant opaque rendu à l'écran.
      deliveryId: expect.any(String),
    });
    const message = whatsApp.lastMessageTo(phone);
    expect(message).toMatchObject({ templateName: "code_connexion", language: "fr" });
    expect(
      await db.usageEvent.count({
        where: {
          refId: hashWhatsAppMessageId("test-rate-limit-key", message?.messageId ?? ""),
          kind: "WA_AUTH",
        },
      }),
    ).toBe(1);

    const code = whatsAppCodeFrom(whatsApp, phone);
    expect(await attachProvenPhone({ step: "verify", phoneE164: phone, code, clientIp }, services)).toEqual({
      status: "ATTACHED",
    });

    const user = await db.user.findUniqueOrThrow({ where: { id: userId } });
    expect(user).toMatchObject({ phoneNumber: phone, phoneNumberVerified: true, emailVerified: true });
    const linked = await db.client.findMany({ where: { id: { in: clients.map((client) => client.id) } } });
    expect(linked.map((client) => client.userId)).toEqual([userId, userId]);
    expect(await forClientAccount(db, userId).getAccountSummary()).toMatchObject({ provenPhoneE164: phone });
  });

  it("code faux puis expiré : refus neutres, rien n'est posé", async () => {
    const phone = uniquePhone();
    const { userId, cookie } = await signInByEmail(uniqueEmail());
    const { whatsApp, services, clientIp } = setup(cookie);
    await attachProvenPhone({ step: "send", userId, phoneE164: phone, clientIp }, services);
    const code = whatsAppCodeFrom(whatsApp, phone);
    const wrong = code === "000000" ? "111111" : "000000";
    expect(
      await attachProvenPhone({ step: "verify", phoneE164: phone, code: wrong, clientIp }, services),
    ).toEqual({ status: "REFUSED", error: "CODE_INVALID" });
    await db.verification.updateMany({
      where: { expiresAt: { gt: new Date() }, value: { startsWith: `${code}:` } },
      data: { expiresAt: new Date(Date.now() - 1000) },
    });
    expect(await attachProvenPhone({ step: "verify", phoneE164: phone, code, clientIp }, services)).toEqual({
      status: "REFUSED",
      error: "CODE_EXPIRED",
    });
    expect((await db.user.findUniqueOrThrow({ where: { id: userId } })).phoneNumber).toBeNull();
  });

  it("numéro prouvé par un autre compte : PHONE_TAKEN, aucun code envoyé, aucun compteur WA_AUTH", async () => {
    const phone = uniquePhone();
    const other = await db.user.create({
      data: { name: "", email: uniqueEmail(), phoneNumber: phone, phoneNumberVerified: true },
    });
    const { userId, cookie } = await signInByEmail(uniqueEmail());
    expect(userId).not.toBe(other.id);
    const { whatsApp, services, clientIp } = setup(cookie);
    expect(await attachProvenPhone({ step: "send", userId, phoneE164: phone, clientIp }, services)).toEqual({
      status: "REFUSED",
      error: "PHONE_TAKEN",
    });
    expect(whatsApp.sentMessages).toEqual([]);
  });

  it("numéro seulement déclaré par un professionnel : ne bloque pas ; la preuve l'emporte", async () => {
    const phone = uniquePhone();
    const pro = await createTestProfessional(db);
    await db.professional.update({ where: { id: pro.id }, data: { declaredPhoneE164: phone } });
    const { userId, cookie } = await signInByEmail(uniqueEmail());
    const { whatsApp, services, clientIp } = setup(cookie);
    await attachProvenPhone({ step: "send", userId, phoneE164: phone, clientIp }, services);
    const code = whatsAppCodeFrom(whatsApp, phone);
    expect(await attachProvenPhone({ step: "verify", phoneE164: phone, code, clientIp }, services)).toEqual({
      status: "ATTACHED",
    });
    expect((await db.professional.findUniqueOrThrow({ where: { id: pro.id } })).declaredPhoneE164).toBeNull();
  });

  it("refus de Better Auth après le code (numéro prouvé par un autre entre-temps) : PHONE_TAKEN, rien n'est modifié", async () => {
    const phone = uniquePhone();
    const pro = await createTestProfessional(db);
    const client = await forProfessional(db, pro.id).findOrCreateClient({
      displayName: "Salma",
      phoneE164: phone,
    });
    const { userId, cookie } = await signInByEmail(uniqueEmail());
    const { whatsApp, services, clientIp } = setup(cookie);
    await attachProvenPhone({ step: "send", userId, phoneE164: phone, clientIp }, services);
    const code = whatsAppCodeFrom(whatsApp, phone);
    // Course : une autre personne prouve ce numéro avant que ce compte ne tape son code.
    const other = await db.user.create({
      data: { name: "", email: uniqueEmail(), phoneNumber: phone, phoneNumberVerified: true },
    });
    expect(await attachProvenPhone({ step: "verify", phoneE164: phone, code, clientIp }, services)).toEqual({
      status: "REFUSED",
      error: "PHONE_TAKEN",
    });
    expect((await db.user.findUniqueOrThrow({ where: { id: userId } })).phoneNumber).toBeNull();
    expect((await db.user.findUniqueOrThrow({ where: { id: other.id } })).phoneNumber).toBe(phone);
    expect((await db.client.findUniqueOrThrow({ where: { id: client.id } })).userId).not.toBe(userId);
  });

  it("sans session : refusé (exception), rien n'est posé", async () => {
    const phone = uniquePhone();
    const { services, clientIp } = setup("");
    const code = await issuePhoneLoginCode(auth, phone);
    await expect(
      attachProvenPhone({ step: "verify", phoneE164: phone, code, clientIp }, services),
    ).rejects.toThrow();
    expect(await db.user.count({ where: { phoneNumber: phone } })).toBe(0);
  });
});
