import { randomInt, randomUUID } from "node:crypto";
import { type DbClient, createDbClient, forProfessional } from "@rdv/db";
import { createMigratedTestDatabase, createTestProfessional, dropTestDatabase } from "@rdv/db/testing";
import { formatClientPhone, parseClientPhone } from "@rdv/domain";
import { FakeWhatsAppClient } from "@rdv/integrations";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { type Auth, SESSION_EXPIRES_IN_S, createAuth, issuePhoneLoginCode } from "../auth/auth";
import {
  type WhatsAppCodeFormState,
  type WhatsAppCodeOutcome,
  type WhatsAppCodeRequest,
  initialWhatsAppCodeState,
  runWhatsAppCodeStep,
} from "./whatsapp-code-flow";
import { createWhatsAppCodeServices } from "./whatsapp-code-services";

// Ticket 027-a (CA1, CA3, CA5, CA6) : Better Auth et son plugin « numéro de téléphone » branchés sur une base jetable,
// le faux WhatsApp à la place de Meta. Aucun réseau. Valeurs de test seulement : aucune n'est une vraie clé.
const TEST_SECRET = "test-only-secret-not-used-anywhere-else-0123456789";
const OPTIONS = { parsePhone: parseClientPhone, formatPhone: formatClientPhone };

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

function setup({ dailyCap = 50, logs = [] as string[] } = {}) {
  const whatsApp = new FakeWhatsAppClient({ log: () => {}, messageIdPrefix: `wamid.T-${randomUUID()}-` });
  const services = createWhatsAppCodeServices({
    auth,
    db,
    whatsApp,
    locale: "ar",
    requestHeaders: new Headers(),
    rateLimitHashKey: "test-rate-limit-key",
    dailyCap,
    log: (message) => logs.push(message),
  });
  const clientIp = randomUUID();
  const run = (previous: WhatsAppCodeFormState, request: Partial<WhatsAppCodeRequest>) =>
    runWhatsAppCodeStep(
      previous,
      { intent: "send", phone: "", code: "", clientIp, ...request },
      services,
      OPTIONS,
    );
  return { whatsApp, services, run, logs };
}

function stateOf(outcome: WhatsAppCodeOutcome): WhatsAppCodeFormState {
  if (outcome.kind !== "state") throw new Error("état de l'écran attendu");
  return outcome.state;
}

/** Code du dernier message WhatsApp envoyé à ce numéro par le faux. */
function lastCode(whatsApp: FakeWhatsAppClient, phone: string): string {
  const variables = whatsApp.lastMessageTo(phone)?.bodyVariables;
  return Array.isArray(variables) ? String(variables[0]) : "";
}

describe("code de connexion WhatsApp (Better Auth, plugin « numéro de téléphone »)", () => {
  it("modèle `code_connexion` dans la langue de l'écran, code à 6 chiffres valable 5 minutes, compté en WA_AUTH", async () => {
    const phone = uniquePhone();
    const { whatsApp, run } = setup();
    const state = stateOf(await run(initialWhatsAppCodeState(), { phone }));
    expect(state.step).toBe("code");

    const message = whatsApp.lastMessageTo(phone);
    expect(message).toMatchObject({ templateName: "code_connexion", language: "ar" });
    const code = lastCode(whatsApp, phone);
    expect(code).toMatch(/^\d{6}$/);
    // Bouton « Copier le code » du modèle d'authentification (S-067).
    expect(message?.urlButton).toEqual({ index: 0, value: code });

    const rows = await db.verification.findMany({ where: { identifier: { contains: phone } } });
    expect(rows).toHaveLength(1);
    const validityS = ((rows[0]?.expiresAt.getTime() ?? 0) - Date.now()) / 1000;
    expect(validityS).toBeGreaterThan(290);
    expect(validityS).toBeLessThanOrEqual(300);

    const usage = await db.usageEvent.findMany({ where: { refId: message?.messageId } });
    expect(usage).toMatchObject([{ kind: "WA_AUTH", quantity: 1, professionalId: null }]);
  });

  it("premier bon code : compte créé (adresse provisoire en .invalid, nom vide, numéro prouvé), session de 60 jours", async () => {
    const phone = uniquePhone();
    const code = await issuePhoneLoginCode(auth, phone);
    const { headers, response } = await auth.api.verifyPhoneNumber({
      body: { phoneNumber: phone, code },
      headers: new Headers(),
      returnHeaders: true,
    });
    const user = await db.user.findUniqueOrThrow({ where: { phoneNumber: phone } });
    expect(user.id).toBe(response.user?.id);
    expect(user.email).toMatch(/^u-[0-9a-f-]{36}@rendo\.invalid$/);
    expect(user.email).not.toContain(phone.slice(1));
    expect(user.name).toBe("");
    expect(user.phoneNumberVerified).toBe(true);
    expect(user.emailVerified).toBe(false);
    expect(await db.professional.findUnique({ where: { userId: user.id } })).toBeNull();

    const setCookie = headers.get("set-cookie") ?? "";
    expect(setCookie).toContain("__Secure-rendo.session_token=");
    expect(setCookie).toContain(`Max-Age=${SESSION_EXPIRES_IN_S}`);
    // Ticket 037 : ni adresse IP ni navigateur gardés.
    const session = await db.session.findFirstOrThrow({ where: { userId: user.id } });
    expect(session).toMatchObject({ ipAddress: null, userAgent: null });
  });

  it("retour : le même numéro rouvre le même compte (aucun doublon)", async () => {
    const phone = uniquePhone();
    const { whatsApp, run } = setup();
    let state = stateOf(await run(initialWhatsAppCodeState(), { phone }));
    const first = await run(state, { intent: "verify", code: lastCode(whatsApp, phone) });
    state = stateOf(await run(initialWhatsAppCodeState(), { phone }));
    const second = await run(state, { intent: "verify", code: lastCode(whatsApp, phone) });
    expect(first.kind).toBe("signed-in");
    expect(second).toEqual(first);
    expect(await db.user.count({ where: { phoneNumber: phone } })).toBe(1);
  });

  it("décision 4 de l'architecte : 3 codes faux, nouveau code, le bon passe ; l'ancien ne passe plus", async () => {
    const phone = uniquePhone();
    const { whatsApp, run } = setup();
    let state = stateOf(await run(initialWhatsAppCodeState(), { phone }));
    const oldCode = lastCode(whatsApp, phone);
    const wrong = oldCode === "000000" ? "111111" : "000000";
    for (let attempt = 0; attempt < 3; attempt += 1) {
      state = stateOf(await run(state, { intent: "verify", code: wrong }));
    }
    expect(state).toMatchObject({ isCodeBlocked: true, error: "tooManyAttempts" });
    // Le code est vraiment inutilisable côté serveur, même juste.
    expect(await services_verify(phone, oldCode)).not.toBe("SIGNED_IN");

    state = stateOf(await run(state, { intent: "resend" }));
    expect(state).toMatchObject({ step: "code", notice: "resent", failedAttempts: 0, isCodeBlocked: false });
    const newCode = lastCode(whatsApp, phone);
    // L'ancien code ne passe plus (1ᵉʳ essai du nouveau code), puis encore une erreur : les essais sont bien remis à
    // zéro (deux erreurs sur le nouveau code, et il passe encore).
    const firstTry = newCode === oldCode ? wrong : oldCode;
    state = stateOf(await run(state, { intent: "verify", code: firstTry }));
    expect(state.error).toBe("wrongCode");
    state = stateOf(await run(state, { intent: "verify", code: wrong }));
    expect(state.error).toBe("wrongCode");
    expect((await run(state, { intent: "verify", code: newCode })).kind).toBe("signed-in");
  });

  it("nouveau code demandé avant tout essai : l'ancien ne passe plus, le nouveau oui", async () => {
    const phone = uniquePhone();
    const oldCode = await issuePhoneLoginCode(auth, phone);
    let newCode = await issuePhoneLoginCode(auth, phone);
    while (newCode === oldCode) newCode = await issuePhoneLoginCode(auth, phone);
    expect(await services_verify(phone, oldCode)).toBe("WRONG_CODE");
    expect(await services_verify(phone, newCode)).toBe("SIGNED_IN");
  });

  it("code expiré : « expiré », il faut un nouveau code", async () => {
    const phone = uniquePhone();
    const code = await issuePhoneLoginCode(auth, phone);
    await db.verification.updateMany({
      where: { identifier: { contains: phone } },
      data: { expiresAt: new Date(Date.now() - 1000) },
    });
    expect(await services_verify(phone, code)).toBe("EXPIRED_CODE");
  });

  it("CA3 : à la vérification, les fiches de ce numéro chez tous les professionnels sont reliées", async () => {
    const phone = uniquePhone();
    const clients = [];
    for (let index = 0; index < 3; index += 1) {
      const pro = await createTestProfessional(db);
      clients.push(
        await forProfessional(db, pro.id).findOrCreateClient({ displayName: "Nadia", phoneE164: phone }),
      );
    }
    const { whatsApp, run } = setup();
    const state = stateOf(await run(initialWhatsAppCodeState(), { phone }));
    const outcome = await run(state, { intent: "verify", code: lastCode(whatsApp, phone) });
    if (outcome.kind !== "signed-in") throw new Error("connexion attendue");
    const linked = await db.client.findMany({ where: { id: { in: clients.map((client) => client.id) } } });
    expect(linked.map((client) => client.userId)).toEqual([outcome.userId, outcome.userId, outcome.userId]);
  });

  it("un code reçu sur un numéro seulement déclaré par un professionnel n'ouvre jamais son compte", async () => {
    const phone = uniquePhone();
    const pro = await createTestProfessional(db);
    await db.professional.update({ where: { id: pro.id }, data: { declaredPhoneE164: phone } });
    const { whatsApp, run } = setup();
    const state = stateOf(await run(initialWhatsAppCodeState(), { phone }));
    const outcome = await run(state, { intent: "verify", code: lastCode(whatsApp, phone) });
    if (outcome.kind !== "signed-in") throw new Error("connexion attendue");
    expect(outcome.userId).not.toBe(pro.userId);
    // « La preuve l'emporte » : le professionnel perd ce numéro seulement déclaré.
    expect((await db.professional.findUniqueOrThrow({ where: { id: pro.id } })).declaredPhoneE164).toBeNull();
  });

  it("numéro sans WhatsApp (refus immédiat de Meta) : encadré, aucun code compté, la demande compte pour la limite", async () => {
    const phone = uniquePhone();
    const { whatsApp, run } = setup();
    whatsApp.failNextSendWith("NOT_ON_WHATSAPP");
    const state = stateOf(await run(initialWhatsAppCodeState(), { phone }));
    expect(state).toMatchObject({ step: "phone", error: "noWhatsApp" });
    expect(whatsApp.sentMessages).toHaveLength(0);
    // Deux autres demandes passent ; la 4ᵉ dans le quart d'heure est refusée (3 par numéro).
    expect(stateOf(await run(initialWhatsAppCodeState(), { phone })).step).toBe("code");
    expect(stateOf(await run(initialWhatsAppCodeState(), { phone })).step).toBe("code");
    expect(stateOf(await run(initialWhatsAppCodeState(), { phone })).error).toBe("tooManyRequests");
    const usage = await db.usageEvent.count({
      where: { kind: "WA_AUTH", refId: { in: whatsApp.sentMessages.map((message) => message.messageId) } },
    });
    expect(usage).toBe(2);
  });

  it("plafond général réglé bas : alerte puis « envoi suspendu », sans numéro dans le journal", async () => {
    // Compteur commun à tout le site : plafond égal au total déjà compté + 1 dans ce fichier de tests.
    const logs: string[] = [];
    const probe = setup({ dailyCap: 100_000, logs });
    const before = await probe.services.consumeRateLimit(
      { name: "wa-code-daily-cap", limit: 100_000, windowMs: 24 * 60 * 60 * 1000 },
      "all",
    );
    const { run } = setup({ dailyCap: before.count + 1, logs });
    const phone = uniquePhone();
    expect(stateOf(await run(initialWhatsAppCodeState(), { phone })).step).toBe("code");
    expect(stateOf(await run(initialWhatsAppCodeState(), { phone: uniquePhone() })).error).toBe(
      "codesPaused",
    );
    expect(logs.some((line) => line.includes("plafond général atteint"))).toBe(true);
    expect(logs.join("\n")).not.toContain(phone.slice(4));
  });
});

/** Vérifie un code directement par les services réels (sans passer par l'écran), et rend le statut. */
async function services_verify(phone: string, code: string): Promise<string> {
  const { services } = setup();
  return (await services.verifyCode(phone, code)).status;
}
