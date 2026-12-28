import { randomInt, randomUUID } from "node:crypto";
import {
  type DbClient,
  createDbClient,
  deleteClientAccount,
  forProfessional,
  hashWhatsAppMessageId,
  verificationIdentifierHasher,
} from "@rdv/db";
import { createMigratedTestDatabase, createTestProfessional, dropTestDatabase } from "@rdv/db/testing";
import { formatClientPhone, parseClientPhone } from "@rdv/domain";
import { FakeWhatsAppClient, signWhatsAppWebhookBody } from "@rdv/integrations";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { type Auth, SESSION_EXPIRES_IN_S, createAuth, issuePhoneLoginCode } from "../auth/auth";
import { handleWhatsAppWebhook } from "../server/whatsapp/whatsapp-webhook-handler";
import { authCodePhoneKey, readWhatsAppCodeDelivery } from "./whatsapp-code-delivery";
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

/** Identifiant rangé en base pour le code de ce numéro : son empreinte (ADR 005, complément 3), jamais le numéro. */
const otpIdentifierOf = (phone: string) =>
  verificationIdentifierHasher({ BETTER_AUTH_SECRET: TEST_SECRET }).hash(`phone-number-otp-${phone}`);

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

/**
 * Heure des tests qui attendent un refus de débit : fixe, pour qu'un quart d'heure ou un jour réel qui passe pendant le
 * test ne remette pas le compteur à zéro (BUG-051).
 */
const FIXED_NOW = () => new Date("2030-03-15T10:05:00Z");

function setup({ dailyCap = 50, logs = [] as string[], now = undefined as (() => Date) | undefined } = {}) {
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
    now,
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
  // Le relais (`proxy.ts`) et les pages ont chacun leur copie de `auth.ts`, mais partagent l'instance de `getAuth` : le
  // code doit passer de l'une à l'autre, sinon plus aucun envoi ne réussit quand le relais a créé l'instance.
  it("instance créée par une autre copie du module (relais) : le code WhatsApp arrive quand même", async () => {
    vi.resetModules();
    const otherCopy = await import("../auth/auth");
    expect(otherCopy.issuePhoneLoginCode).not.toBe(issuePhoneLoginCode);
    expect(await otherCopy.issuePhoneLoginCode(auth, uniquePhone())).toMatch(/^\d{6}$/);
  });

  it("demandes simultanées, des deux copies : chaque numéro reçoit son propre code, celui de personne d'autre", async () => {
    vi.resetModules();
    const otherCopy = await import("../auth/auth");
    const phones = Array.from({ length: 20 }, (_, index) => `+2126750000${String(index).padStart(2, "0")}`);
    const codes = await Promise.all(
      phones.map((phone, index) =>
        (index % 2 === 0 ? issuePhoneLoginCode : otherCopy.issuePhoneLoginCode)(auth, phone),
      ),
    );
    const opened = await Promise.all(
      phones.map((phoneNumber, index) =>
        auth.api.verifyPhoneNumber({ body: { phoneNumber, code: codes[index]! }, headers: new Headers() }),
      ),
    );
    expect(opened.map(({ user }) => user?.phoneNumber)).toEqual(phones);
  });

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

    const rows = await db.verification.findMany({ where: { identifier: await otpIdentifierOf(phone) } });
    expect(rows).toHaveLength(1);
    const validityS = ((rows[0]?.expiresAt.getTime() ?? 0) - Date.now()) / 1000;
    expect(validityS).toBeGreaterThan(290);
    expect(validityS).toBeLessThanOrEqual(300);

    const usage = await db.usageEvent.findMany({
      where: { refId: hashWhatsAppMessageId("test-rate-limit-key", message?.messageId ?? "") },
    });
    expect(usage).toMatchObject([{ kind: "WA_AUTH", quantity: 1, professionalId: null }]);
  });

  it("ADR 005, complément 3 : aucune ligne de Verification ne porte le numéro ; le code est rangé sous l'empreinte", async () => {
    const phone = uniquePhone();
    const national = phone.slice(4);
    const { whatsApp, run } = setup();
    let state = stateOf(await run(initialWhatsAppCodeState(), { phone: `0${national}` }));
    expect(state.step).toBe("code");
    for (const fragment of [phone, phone.slice(1), `0${national}`, national]) {
      expect(await db.verification.count({ where: { identifier: { contains: fragment } } }), fragment).toBe(
        0,
      );
    }
    const row = await db.verification.findFirstOrThrow({
      where: { identifier: await otpIdentifierOf(phone) },
    });
    expect(row.identifier).toMatch(/^[A-Za-z0-9_-]{43}$/);
    // Le parcours marche toujours sous l'empreinte : un nouveau code remplace l'ancien, le bon passe.
    state = stateOf(await run(state, { intent: "resend" }));
    expect(await db.verification.count({ where: { identifier: await otpIdentifierOf(phone) } })).toBe(1);
    expect((await run(state, { intent: "verify", code: lastCode(whatsApp, phone) })).kind).toBe("signed-in");
    expect(await db.verification.count({ where: { identifier: await otpIdentifierOf(phone) } })).toBe(0);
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

  it("BUG-019, ticket 027-c : un code en attente rangé par Better Auth est effacé avec le compte client", async () => {
    const phone = uniquePhone();
    const firstCode = await issuePhoneLoginCode(auth, phone);
    await auth.api.verifyPhoneNumber({
      body: { phoneNumber: phone, code: firstCode },
      headers: new Headers(),
    });
    const user = await db.user.findUniqueOrThrow({ where: { phoneNumber: phone } });
    await issuePhoneLoginCode(auth, phone);
    expect(await db.verification.count({ where: { identifier: await otpIdentifierOf(phone) } })).toBe(1);

    const { hash } = verificationIdentifierHasher({ BETTER_AUTH_SECRET: TEST_SECRET });
    expect((await deleteClientAccount(db, user.id, hash)).kind).toBe("DELETED");
    expect(await db.verification.count({ where: { identifier: await otpIdentifierOf(phone) } })).toBe(0);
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
      where: { identifier: await otpIdentifierOf(phone) },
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
    const { whatsApp, run } = setup({ now: FIXED_NOW });
    whatsApp.failNextSendWith("NOT_ON_WHATSAPP");
    const state = stateOf(await run(initialWhatsAppCodeState(), { phone }));
    expect(state).toMatchObject({ step: "phone", error: "noWhatsApp" });
    expect(whatsApp.sentMessages).toHaveLength(0);
    // Deux autres demandes passent ; la 4ᵉ dans le quart d'heure est refusée (3 par numéro).
    expect(stateOf(await run(initialWhatsAppCodeState(), { phone })).step).toBe("code");
    expect(stateOf(await run(initialWhatsAppCodeState(), { phone })).step).toBe("code");
    expect(stateOf(await run(initialWhatsAppCodeState(), { phone })).error).toBe("tooManyRequests");
    const usage = await db.usageEvent.count({
      where: {
        kind: "WA_AUTH",
        refId: {
          in: whatsApp.sentMessages.map((message) =>
            hashWhatsAppMessageId("test-rate-limit-key", message.messageId),
          ),
        },
      },
    });
    expect(usage).toBe(2);
  });

  it("plafond général réglé bas : alerte puis « envoi suspendu », sans numéro dans le journal", async () => {
    // Compteur commun à tout le site : plafond égal au total déjà compté + 1 dans ce fichier de tests.
    const logs: string[] = [];
    const probe = setup({ dailyCap: 100_000, logs, now: FIXED_NOW });
    const before = await probe.services.consumeRateLimit(
      { name: "wa-code-daily-cap", limit: 100_000, windowMs: 24 * 60 * 60 * 1000 },
      "all",
    );
    const { run } = setup({ dailyCap: before.count + 1, logs, now: FIXED_NOW });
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

// Passe « revue + QA » du 2026-12-19 : essais de contournement des limites et du code (fiche 027-a, priorité 1).
describe("contournements (revue + QA)", () => {
  /** Partie nationale d'un mobile marocain fictif (« 6 7x xx xx xx »), pour l'écrire sous plusieurs formes. */
  const uniqueNational = () => `67${String(randomInt(1_000_000, 9_999_999))}`;

  it("le même numéro écrit sous cinq formes partage le même compteur : 3 codes au plus par quart d'heure", async () => {
    const national = uniqueNational();
    const forms = [
      `0${national}`,
      `+212${national}`,
      `00212 ${national.slice(0, 1)} ${national.slice(1, 3)} ${national.slice(3)}`,
      `+212 (0)${national}`,
      `0${national.slice(0, 1)}.${national.slice(1, 3)}.${national.slice(3, 5)}.${national.slice(5)}`,
    ];
    const { whatsApp, run } = setup({ now: FIXED_NOW });
    const results = [];
    for (const phone of forms) {
      // Une adresse IP différente à chaque forme : seule la limite par numéro peut refuser.
      results.push(stateOf(await run(initialWhatsAppCodeState(), { phone, clientIp: randomUUID() })));
    }
    const accepted = results.filter((state) => state.step === "code");
    expect(accepted.length).toBeLessThanOrEqual(3);
    expect(results.filter((state) => state.error === "tooManyRequests").length).toBe(forms.length - 3);
    expect(whatsApp.sentMessages.every((message) => message.to === `+212${national}`)).toBe(true);
  });

  it("20 demandes en parallèle pour un numéro : 3 codes partent, pas un de plus", async () => {
    const phone = uniquePhone();
    const { whatsApp, run } = setup({ now: FIXED_NOW });
    const results = await Promise.all(
      Array.from({ length: 20 }, () =>
        run(initialWhatsAppCodeState(), { phone, clientIp: randomUUID() }).then(stateOf),
      ),
    );
    expect(results.filter((state) => state.step === "code")).toHaveLength(3);
    expect(whatsApp.sentMessages).toHaveLength(3);
  });

  it("une adresse IP, 15 numéros différents en parallèle : 10 codes au plus par quart d'heure", async () => {
    const { whatsApp, run } = setup({ now: FIXED_NOW });
    const results = await Promise.all(
      Array.from({ length: 15 }, () =>
        run(initialWhatsAppCodeState(), { phone: uniquePhone() }).then(stateOf),
      ),
    );
    expect(results.filter((state) => state.step === "code")).toHaveLength(10);
    expect(results.filter((state) => state.error === "tooManyRequests")).toHaveLength(5);
    expect(whatsApp.sentMessages).toHaveLength(10);
  });

  it("30 codes faux en parallèle : au plus 3 comparés, le code n'est pas deviné par la foule", async () => {
    const phone = uniquePhone();
    const code = await issuePhoneLoginCode(auth, phone);
    const wrongCodes = Array.from({ length: 30 }, (_, index) => String(index).padStart(6, "0")).filter(
      (guess) => guess !== code,
    );
    const statuses = await Promise.all(wrongCodes.map((guess) => services_verify(phone, guess)));
    expect(statuses).not.toContain("SIGNED_IN");
    const row = await db.verification.findFirst({ where: { identifier: await otpIdentifierOf(phone) } });
    // Le compteur d'essais gardé avec le code ne dépasse jamais 3 (ou la ligne a disparu).
    const attempts = Number(row?.value.split(":")[1] ?? 3);
    expect(attempts).toBeLessThanOrEqual(3);
    // Codes faux réécrits par le plugin : toujours sous l'empreinte, jamais sous le numéro (ADR 005, complément 3).
    expect(await db.verification.count({ where: { identifier: { contains: phone.slice(1) } } })).toBe(0);
  });

  it("rejouer un code déjà utilisé : refusé, aucune seconde session", async () => {
    const phone = uniquePhone();
    const code = await issuePhoneLoginCode(auth, phone);
    expect(await services_verify(phone, code)).toBe("SIGNED_IN");
    expect(await services_verify(phone, code)).not.toBe("SIGNED_IN");
    const user = await db.user.findUniqueOrThrow({ where: { phoneNumber: phone } });
    expect(await db.session.count({ where: { userId: user.id } })).toBe(1);
  });

  it("un code d'un numéro ne vaut pas pour un autre numéro", async () => {
    const phoneA = uniquePhone();
    const phoneB = uniquePhone();
    const codeA = await issuePhoneLoginCode(auth, phoneA);
    await issuePhoneLoginCode(auth, phoneB);
    expect(await services_verify(phoneB, codeA)).not.toBe("SIGNED_IN");
  });

  it("Better Auth refuse un numéro qui n'est pas déjà au format international (défense en profondeur)", async () => {
    const national = uniqueNational();
    await expect(issuePhoneLoginCode(auth, `0${national}`)).rejects.toThrow();
    await expect(issuePhoneLoginCode(auth, ` +212${national}`)).rejects.toThrow();
    const refused = await Promise.all([`0${national}`, ` +212${national}`].map(otpIdentifierOf));
    expect(await db.verification.count({ where: { identifier: { in: refused } } })).toBe(0);
  });
});

// Ticket 027-f (CA1 à CA4, CA6) : numéro sans WhatsApp signalé après coup. Le faux WhatsApp accepte l'envoi, puis un
// faux webhook signé (forme des exemples officiels de Meta, ticket 021-d) apporte le statut, comme Meta le ferait.
describe("027-f : état d'envoi du code (faux WhatsApp, faux webhook)", () => {
  const APP_SECRET = "cle-de-test-du-webhook";

  /** Statut de Meta pour ce message, livré par le vrai traitement du webhook (signature comprise). */
  async function deliverStatus(messageId: string, status: string, errorCodes: number[] = []) {
    const body = JSON.stringify({
      object: "whatsapp_business_account",
      entry: [
        {
          id: "102290129340398",
          changes: [
            {
              field: "messages",
              value: {
                messaging_product: "whatsapp",
                metadata: { display_phone_number: "15550783881", phone_number_id: "106540352242922" },
                statuses: [
                  {
                    id: messageId,
                    status,
                    timestamp: "1751142888",
                    recipient_id: "212600000000",
                    ...(errorCodes.length > 0
                      ? { errors: errorCodes.map((code) => ({ code, title: "Message undeliverable." })) }
                      : {}),
                  },
                ],
              },
            },
          ],
        },
      ],
    });
    const result = await handleWhatsAppWebhook(body, signWhatsAppWebhookBody(body, APP_SECRET), {
      db,
      appSecret: APP_SECRET,
      hashKey: "test-rate-limit-key",
      now: () => new Date(),
      log: () => {},
    });
    expect(result.status).toBe(200);
  }

  /** Envoi accepté par le faux WhatsApp ; rend l'état de l'écran et l'identifiant de Meta. */
  async function sendAccepted(phone: string, context = setup()) {
    const state = stateOf(await context.run(initialWhatsAppCodeState(), { phone }));
    const messageId = context.whatsApp.lastMessageTo(phone)?.messageId ?? "";
    return { ...context, state, messageId };
  }

  const deliveryOf = (state: WhatsAppCodeFormState) =>
    readWhatsAppCodeDelivery(db, state.deliveryId ?? "", new Date());

  it("CA1 : une ligne par code accepté, avec l'empreinte du numéro, jamais le numéro ; l'écran reçoit l'identifiant", async () => {
    const phone = uniquePhone();
    const { state, messageId } = await sendAccepted(phone);
    expect(state.deliveryId).toMatch(/^[0-9a-f-]{36}$/);
    const row = await db.authCodeMessage.findUniqueOrThrow({ where: { id: state.deliveryId } });
    expect(row).toMatchObject({
      waMessageId: hashWhatsAppMessageId("test-rate-limit-key", messageId),
      status: "SENT",
      errorCode: null,
    });
    expect(row.phoneKey).toBe(authCodePhoneKey("test-rate-limit-key", phone));
    for (const fragment of [phone, phone.slice(1), phone.slice(4)]) {
      expect(JSON.stringify(row), fragment).not.toContain(fragment);
    }
    expect(await deliveryOf(state)).toBe("PENDING");
  });

  it("BUG-031 : ni AuthCodeMessage ni UsageEvent ne contient l'identifiant de Meta ; le statut arrive quand même", async () => {
    const { state, messageId } = await sendAccepted(uniquePhone());
    expect(messageId).toMatch(/^wamid\./);
    const refId = hashWhatsAppMessageId("test-rate-limit-key", messageId);
    expect(await db.usageEvent.count({ where: { refId, kind: "WA_AUTH" } })).toBe(1);
    await deliverStatus(messageId, "delivered");
    expect(await deliveryOf(state)).toBe("DELIVERED");
    const written = JSON.stringify([
      await db.authCodeMessage.findMany(),
      await db.usageEvent.findMany(),
      await db.processedWebhook.findMany(),
    ]);
    expect(written).toContain(refId);
    expect(written).not.toContain(messageId.replace("wamid.", ""));
  });

  it("échec immédiat (Meta refuse l'envoi) : aucune ligne, pas d'identifiant (déjà traité par 027-a)", async () => {
    const phone = uniquePhone();
    const context = setup();
    context.whatsApp.failNextSendWith("NOT_ON_WHATSAPP");
    const state = stateOf(await context.run(initialWhatsAppCodeState(), { phone }));
    expect(state).toMatchObject({ step: "phone", error: "noWhatsApp" });
    expect(state.deliveryId).toBeUndefined();
    expect(
      await db.authCodeMessage.count({ where: { phoneKey: authCodePhoneKey("test-rate-limit-key", phone) } }),
    ).toBe(0);
  });

  it("CA2, CA3, CA4 : échec 131026 après coup → NO_WHATSAPP ; « nouveau code » : encadré 4g sans nouvel envoi", async () => {
    const phone = uniquePhone();
    const { state, messageId, whatsApp, run } = await sendAccepted(phone);
    await deliverStatus(messageId, "failed", [131026]);
    expect(await deliveryOf(state)).toBe("NO_WHATSAPP");
    // Meta renvoie le même événement : rien ne change (idempotent).
    await deliverStatus(messageId, "failed", [131026]);
    expect(await deliveryOf(state)).toBe("NO_WHATSAPP");

    const sentBefore = whatsApp.sentMessages.length;
    const usageBefore = await db.usageEvent.count({ where: { kind: "WA_AUTH" } });
    const again = stateOf(await run(state, { intent: "resend" }));
    expect(again).toMatchObject({ step: "code", error: "noWhatsApp", notice: undefined });
    expect(whatsApp.sentMessages).toHaveLength(sentBefore);
    expect(await db.usageEvent.count({ where: { kind: "WA_AUTH" } })).toBe(usageBefore);

    // Même numéro depuis un autre navigateur : même réponse (le dernier code est cherché par l'empreinte).
    const other = setup();
    const otherState = stateOf(await other.run({ ...state, deliveryId: undefined }, { intent: "resend" }));
    expect(otherState.error).toBe("noWhatsApp");
    expect(other.whatsApp.sentMessages).toHaveLength(0);
  });

  it("remis : DELIVERED, puis lu ; « nouveau code » repart normalement", async () => {
    const phone = uniquePhone();
    const { state, messageId, whatsApp, run } = await sendAccepted(phone);
    await deliverStatus(messageId, "delivered");
    expect(await deliveryOf(state)).toBe("DELIVERED");
    await deliverStatus(messageId, "read");
    expect(await deliveryOf(state)).toBe("DELIVERED");
    const again = stateOf(await run(state, { intent: "resend" }));
    expect(again).toMatchObject({ step: "code", notice: "resent" });
    expect(again.deliveryId).not.toBe(state.deliveryId);
    expect(whatsApp.sentMessages).toHaveLength(2);
  });

  it("autre échec après coup (131049) : FAILED (« envoi impossible ») ; « nouveau code » repart", async () => {
    const phone = uniquePhone();
    const { state, messageId, whatsApp, run } = await sendAccepted(phone);
    await deliverStatus(messageId, "failed", [131049]);
    expect(await deliveryOf(state)).toBe("FAILED");
    expect(stateOf(await run(state, { intent: "resend" })).notice).toBe("resent");
    expect(whatsApp.sentMessages).toHaveLength(2);
  });

  it("CA6 : un identifiant deviné ou mal formé ne rend rien (aucune donnée personnelle)", async () => {
    const phone = uniquePhone();
    const { messageId } = await sendAccepted(phone);
    await deliverStatus(messageId, "failed", [131026]);
    expect(await readWhatsAppCodeDelivery(db, randomUUID(), new Date())).toBe("UNKNOWN");
    for (const guess of [messageId, phone, "", "1 OR 1=1"]) {
      expect(await readWhatsAppCodeDelivery(db, guess, new Date()), guess).toBe("UNKNOWN");
    }
  });

  it("CA4 : un échec 131026 vieux de plus de 24 heures ne bloque plus le nouvel envoi", async () => {
    const phone = uniquePhone();
    const { state, messageId, whatsApp, run } = await sendAccepted(phone);
    await deliverStatus(messageId, "failed", [131026]);
    await db.authCodeMessage.update({
      where: { id: state.deliveryId },
      data: { expiresAt: new Date(Date.now() - 1000) },
    });
    expect(stateOf(await run(state, { intent: "resend" })).notice).toBe("resent");
    expect(whatsApp.sentMessages).toHaveLength(2);
  });
});
