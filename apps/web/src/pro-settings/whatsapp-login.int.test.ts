import { randomInt, randomUUID } from "node:crypto";
import { type DbClient, createDbClient, forProfessional, hashWhatsAppMessageId } from "@rdv/db";
import { createMigratedTestDatabase, createTestProfessional, dropTestDatabase } from "@rdv/db/testing";
import { FakeWhatsAppClient } from "@rdv/integrations";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { type Auth, createAuth, issuePhoneLoginCode } from "../auth/auth";
import { attachProvenPhoneDriver } from "../auth-code/attach-proven-phone";
import { createAttachProvenPhoneServices } from "../auth-code/attach-proven-phone-services";
import {
  type WhatsAppCodeFormState,
  type WhatsAppCodeIntent,
  initialWhatsAppCodeState,
} from "../auth-code/whatsapp-code-flow";
import { runWhatsAppLoginStep } from "./whatsapp-login-flow";

// Ticket 040-c (CA2 à CA4, CA5) : « Changer de numéro » des Réglages, avec Better Auth branché sur une base jetable et
// le faux WhatsApp : la même logique que l'action `changeProPhoneAction` (`runWhatsAppLoginStep` avec le moteur
// `attachProvenPhoneDriver` du compte de la session). Aucun réseau. Valeurs de test seulement.
const TEST_SECRET = "test-only-secret-not-used-anywhere-else-0123456789";

let databaseUrl: string;
let db: DbClient;
let auth: Auth;
/** Dernier code e-mail créé par Better Auth pour chaque adresse (connexion du professionnel). */
const emailCodes = new Map<string, string>();

beforeAll(async () => {
  databaseUrl = await createMigratedTestDatabase();
  db = createDbClient(databaseUrl);
  auth = createAuth({
    db,
    baseURL: "https://rendo.example",
    secret: TEST_SECRET,
    sendLoginCode: async (email, code) => {
      emailCodes.set(email, code);
    },
  });
}, 60_000);

afterAll(async () => {
  await db?.$disconnect();
  if (databaseUrl) await dropTestDatabase(databaseUrl);
});

/** Mobile marocain fictif, différent à chaque appel (série des tests). */
const uniquePhone = () => `+21267${String(randomInt(1_000_000, 9_999_999))}`;
/** Saisie à la marocaine (« 06… ») du numéro E.164. */
const typed = (e164: string) => `0${e164.slice(4)}`;

/** Professionnel entré par son adresse (code e-mail), avec le cookie de sa session (comme le navigateur). */
async function signInPro(): Promise<{ userId: string; cookie: string }> {
  const pro = await createTestProfessional(db);
  const user = await db.user.update({ where: { id: pro.userId }, data: { emailVerified: true } });
  await auth.api.sendVerificationOTP({ body: { email: user.email, type: "sign-in" } });
  const result = await auth.api.signInEmailOTP({
    body: { email: user.email, otp: emailCodes.get(user.email) ?? "" },
    headers: new Headers(),
    returnHeaders: true,
  });
  const cookie = (result.headers.get("set-cookie") ?? "").split(";")[0] ?? "";
  return { userId: result.response.user.id, cookie };
}

/** Le sous-écran d'un professionnel connecté : chaque appel est un envoi du formulaire. */
function screen(userId: string, cookie: string) {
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
  const clientIp = randomUUID();
  let state: WhatsAppCodeFormState = initialWhatsAppCodeState("+212 ");
  return {
    whatsApp,
    get state() {
      return state;
    },
    async submit(intent: WhatsAppCodeIntent, fields: { phone?: string; code?: string } = {}) {
      const current = await db.user.findUniqueOrThrow({ where: { id: userId } });
      const outcome = await runWhatsAppLoginStep(
        state,
        { intent, phone: fields.phone ?? "", code: fields.code ?? "", clientIp },
        attachProvenPhoneDriver(userId, services),
        current.phoneNumberVerified ? current.phoneNumber : null,
      );
      if (outcome.kind === "state") state = outcome.state;
      return outcome;
    },
    codeSentTo(phone: string) {
      const variables = whatsApp.lastMessageTo(phone)?.bodyVariables;
      return Array.isArray(variables) ? String(variables[0]) : "";
    },
  };
}

/** Prouve `phone` sur le compte par le sous-écran (code reçu, puis « Continuer »). */
async function proveThrough(userId: string, cookie: string, phone: string) {
  const ui = screen(userId, cookie);
  await ui.submit("send", { phone: typed(phone) });
  expect(ui.state.step).toBe("code");
  const result = await ui.submit("verify", { code: ui.codeSentTo(phone) });
  expect(result).toEqual({ kind: "done", userId });
  return ui;
}

/** Compte qu'ouvre une connexion par code WhatsApp sur ce numéro (P1 / C6). */
async function accountOpenedBy(phone: string): Promise<string> {
  const code = await issuePhoneLoginCode(auth, phone);
  const result = await auth.api.verifyPhoneNumber({ body: { phoneNumber: phone, code } });
  const id = (result as { user?: { id?: unknown } | null }).user?.id;
  if (typeof id !== "string") throw new Error("Connexion sans compte.");
  return id;
}

describe("Changer de numéro (ticket 040-c)", () => {
  it("CA3 : numéro remplacé ; l'ancien n'ouvre plus le compte, le nouveau l'ouvre ; fiches et déclarations remises en accord", async () => {
    const { userId, cookie } = await signInPro();
    const oldPhone = uniquePhone();
    const newPhone = uniquePhone();
    // Fiches client chez deux autres professionnels : une sur l'ancien numéro, une sur le nouveau.
    const [proX, proY, proZ] = [
      await createTestProfessional(db),
      await createTestProfessional(db),
      await createTestProfessional(db),
    ];
    const oldClient = await forProfessional(db, proX.id).findOrCreateClient({
      displayName: "Salma",
      phoneE164: oldPhone,
    });
    const newClient = await forProfessional(db, proY.id).findOrCreateClient({
      displayName: "Salma",
      phoneE164: newPhone,
    });
    // Un autre professionnel n'a que **déclaré** le nouveau numéro sur P2 : la preuve l'emporte.
    await db.professional.update({ where: { id: proZ.id }, data: { declaredPhoneE164: newPhone } });

    await proveThrough(userId, cookie, oldPhone);
    expect((await db.client.findUniqueOrThrow({ where: { id: oldClient.id } })).userId).toBe(userId);

    const ui = screen(userId, cookie);
    expect(await ui.submit("send", { phone: typed(newPhone) })).toMatchObject({
      kind: "state",
      state: { step: "code", sentTo: expect.stringContaining("+212 6 7") },
    });
    // Le code part sur le **nouveau** numéro, compté en WA_AUTH ; rien vers l'ancien.
    const message = ui.whatsApp.lastMessageTo(newPhone);
    expect(message).toMatchObject({ templateName: "code_connexion" });
    expect(ui.whatsApp.lastMessageTo(oldPhone)).toBeUndefined();
    expect(
      await db.usageEvent.count({
        where: {
          refId: hashWhatsAppMessageId("test-rate-limit-key", message?.messageId ?? ""),
          kind: "WA_AUTH",
        },
      }),
    ).toBe(1);

    // Tant que le code n'est pas bon, l'ancien numéro ouvre toujours le compte.
    expect(await accountOpenedBy(oldPhone)).toBe(userId);

    expect(await ui.submit("verify", { code: ui.codeSentTo(newPhone) })).toEqual({ kind: "done", userId });

    expect(await db.user.findUniqueOrThrow({ where: { id: userId } })).toMatchObject({
      phoneNumber: newPhone,
      phoneNumberVerified: true,
    });
    expect((await db.client.findUniqueOrThrow({ where: { id: oldClient.id } })).userId).toBeNull();
    expect((await db.client.findUniqueOrThrow({ where: { id: newClient.id } })).userId).toBe(userId);
    expect(
      (await db.professional.findUniqueOrThrow({ where: { id: proZ.id } })).declaredPhoneE164,
    ).toBeNull();

    // Le nouveau numéro ouvre le compte ; l'ancien ouvre un autre compte (neuf), jamais celui-ci.
    expect(await accountOpenedBy(newPhone)).toBe(userId);
    expect(await accountOpenedBy(oldPhone)).not.toBe(userId);
  });

  it("CA4 : numéro prouvé par un autre compte → `phoneTaken`, aucun code envoyé, rien n'est modifié", async () => {
    const { userId, cookie } = await signInPro();
    const phone = uniquePhone();
    await proveThrough(userId, cookie, phone);
    const taken = uniquePhone();
    await db.user.create({
      data: {
        name: "",
        email: `autre-${randomUUID()}@example.com`,
        phoneNumber: taken,
        phoneNumberVerified: true,
      },
    });

    const ui = screen(userId, cookie);
    expect(await ui.submit("send", { phone: typed(taken) })).toMatchObject({
      kind: "state",
      state: { step: "phone", error: "phoneTaken" },
    });
    expect(ui.whatsApp.sentMessages).toEqual([]);
    expect((await db.user.findUniqueOrThrow({ where: { id: userId } })).phoneNumber).toBe(phone);
  });

  it("CA4 : même numéro que l'actuel → `samePhone`, aucun code ; fixe → `notMoroccanMobile`, aucun code", async () => {
    const { userId, cookie } = await signInPro();
    const phone = uniquePhone();
    await proveThrough(userId, cookie, phone);

    const ui = screen(userId, cookie);
    expect(await ui.submit("send", { phone: typed(phone) })).toMatchObject({
      kind: "state",
      state: { step: "phone", error: "samePhone" },
    });
    expect(await ui.submit("send", { phone: "05 22 12 34 56" })).toMatchObject({
      kind: "state",
      state: { step: "phone", error: "notMoroccanMobile" },
    });
    expect(ui.whatsApp.sentMessages).toEqual([]);
  });

  it("code faux : on reste au second temps, l'ancien numéro reste celui du compte", async () => {
    const { userId, cookie } = await signInPro();
    const phone = uniquePhone();
    await proveThrough(userId, cookie, phone);
    const newPhone = uniquePhone();

    const ui = screen(userId, cookie);
    await ui.submit("send", { phone: typed(newPhone) });
    const code = ui.codeSentTo(newPhone);
    const wrong = code === "000000" ? "111111" : "000000";
    expect(await ui.submit("verify", { code: wrong })).toMatchObject({
      kind: "state",
      state: { step: "code", error: "wrongCode" },
    });
    expect((await db.user.findUniqueOrThrow({ where: { id: userId } })).phoneNumber).toBe(phone);
  });
});
