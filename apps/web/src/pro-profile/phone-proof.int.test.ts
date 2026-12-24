import { randomInt, randomUUID } from "node:crypto";
import { type DbClient, createDbClient, findProAccountByUserId, hashWhatsAppMessageId } from "@rdv/db";
import { createMigratedTestDatabase, createTestProfessional, dropTestDatabase } from "@rdv/db/testing";
import { FakeEmailSender, FakeWhatsAppClient } from "@rdv/integrations";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { type Auth, createAuth } from "../auth/auth";
import { INITIAL_LOGIN_STATE, runLoginStep } from "../auth/login-flow";
import { createLoginServices } from "../auth/login-services";
import { onboardingStepOf } from "../auth/paths";
import { readPhoneProofSettings } from "../server/pro-phone-proof";
import { consumeRateLimit } from "../server/rate-limit";
import { type PhoneProofRequest, runPhoneProofStep } from "./phone-proof-flow";
import { createPhoneProofServices } from "./phone-proof-services";
import type { ProfileFormState } from "./profile-flow";

// Ticket 040-a (CA2 à CA8, CA7 bis, CA12) : P2 avec la preuve du numéro, Better Auth branché sur une base jetable,
// faux WhatsApp et faux service d'e-mail. Aucun réseau. Valeurs de test seulement : aucune n'est une vraie clé.
const TEST_SECRET = "test-only-secret-not-used-anywhere-else-0123456789";
const NEXT = "/pro/creneaux";
/** Heure des limites de débit : fixe, un quart d'heure ou un jour réel qui passe ne change rien (BUG-051). */
const RATE_LIMIT_AT = new Date("2030-03-15T10:05:00Z");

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
const uniquePhone = () => `+21266${String(randomInt(1_000_000, 9_999_999))}`;
/** Forme tapée sur P2 (« 06 … »). */
const typed = (e164: string) => `0${e164.slice(4)}`;
const uniqueEmail = () => `pro-${randomUUID()}@example.com`;

/** Professionnel entré par P1 (code e-mail), avec le cookie de sa session, comme le navigateur. */
async function signInByEmail(): Promise<{ userId: string; cookie: string }> {
  const email = uniqueEmail();
  const emailSender = new FakeEmailSender({ log: () => {} });
  await runLoginStep(
    INITIAL_LOGIN_STATE,
    { intent: "send", email, code: "", clientIp: randomUUID() },
    createLoginServices({
      auth,
      db,
      emailSender,
      locale: "fr",
      requestHeaders: new Headers(),
      rateLimitHashKey: "test-rate-limit-key",
    }),
  );
  const code = /(\d{6})/.exec(emailSender.lastMessageTo(email)?.subject ?? "")?.[1] ?? "";
  const result = await auth.api.signInEmailOTP({
    body: { email, otp: code },
    headers: new Headers(),
    returnHeaders: true,
  });
  const cookie = (result.headers.get("set-cookie") ?? "").split(";")[0] ?? "";
  return { userId: result.response.user.id, cookie };
}

function setup(
  session: { userId: string; cookie: string },
  { dailyCap = 100_000, hashKey = "test-rate-limit-key" } = {},
) {
  const whatsApp = new FakeWhatsAppClient({ log: () => {}, messageIdPrefix: `wamid.T-${randomUUID()}-` });
  const services = createPhoneProofServices({
    db,
    userId: session.userId,
    locale: "fr",
    auth,
    whatsApp,
    requestHeaders: new Headers({ cookie: session.cookie }),
    rateLimitHashKey: hashKey,
    dailyCap,
    log: () => {},
  });
  services.attach.consumeRateLimit = (rule, subject) =>
    consumeRateLimit(db, hashKey, rule, subject, RATE_LIMIT_AT);
  const clientIp = randomUUID();
  const context = {
    userId: session.userId,
    provenPhoneE164: null,
    savedValues: { displayName: "Nadia Tazi", profession: "Coach" },
    nextPath: NEXT,
  };
  const run = (previous: ProfileFormState, request: Partial<PhoneProofRequest> & { phone?: string }) =>
    runPhoneProofStep(
      previous,
      {
        intent: request.intent ?? "save",
        values: { displayName: "Nadia Tazi", profession: "Coach", phone: request.phone ?? "" },
        code: request.code ?? "",
        clientIp,
      },
      context,
      services,
    );
  const codeTo = (e164: string) => {
    const variables = whatsApp.lastMessageTo(e164)?.bodyVariables;
    return Array.isArray(variables) ? String(variables[0]) : "";
  };
  return { whatsApp, run, codeTo };
}

const EMPTY: ProfileFormState = {
  values: { displayName: "", profession: "", phone: "" },
  errors: {},
  isSaveFailed: false,
};

/** Premier « Continuer » qui doit mener au second temps. */
async function sendCode(run: ReturnType<typeof setup>["run"], phone: string): Promise<ProfileFormState> {
  const outcome = await run(EMPTY, { phone: typed(phone) });
  if (outcome.kind !== "state" || outcome.state.phoneProof?.step !== "code") {
    throw new Error(`second temps attendu : ${JSON.stringify(outcome)}`);
  }
  return outcome.state;
}

const ON = { PRO_WHATSAPP_LOGIN_VISIBLE: "true", BETTER_AUTH_SECRET: "test-rate-limit-key" };

describe("P2 : preuve du numéro (ticket 040-a, CA2, CA3, CA8)", () => {
  it("nom, métier et lien enregistrés avant le code ; bon code : numéro prouvé, déclaré effacé, WA_AUTH compté", async () => {
    const session = await signInByEmail();
    const phone = uniquePhone();
    const { run, codeTo, whatsApp } = setup(session);

    const previous = await sendCode(run, phone);
    const professional = await db.professional.findUniqueOrThrow({ where: { userId: session.userId } });
    expect(professional).toMatchObject({ displayName: "Nadia Tazi", declaredPhoneE164: null });
    expect(professional.slug).not.toBe("");
    const message = whatsApp.lastMessageTo(phone);
    expect(message).toMatchObject({ templateName: "code_connexion", language: "fr" });
    expect(
      await db.usageEvent.findMany({
        where: { refId: hashWhatsAppMessageId("test-rate-limit-key", message?.messageId ?? "") },
        select: { kind: true, professionalId: true },
      }),
    ).toEqual([{ kind: "WA_AUTH", professionalId: professional.id }]);
    // Avant la preuve : l'espace reste fermé.
    const before = await findProAccountByUserId(db, session.userId);
    expect(onboardingStepOf(before, await readPhoneProofSettings(db, before, ON)).step).toBe("PROFILE");

    expect(await run(previous, { intent: "verify", code: codeTo(phone) })).toEqual({
      kind: "done",
      path: NEXT,
    });
    const user = await db.user.findUniqueOrThrow({ where: { id: session.userId } });
    expect(user).toMatchObject({ phoneNumber: phone, phoneNumberVerified: true });
    const after = await findProAccountByUserId(db, session.userId);
    expect(after?.professional?.declaredPhoneE164).toBeNull();
    expect(onboardingStepOf(after, await readPhoneProofSettings(db, after, ON))).toEqual({ step: "READY" });
  });

  it("numéro prouvé par un autre compte : `phoneTaken`, aucun code envoyé", async () => {
    const phone = uniquePhone();
    await db.user.create({
      data: { name: "", email: uniqueEmail(), phoneNumber: phone, phoneNumberVerified: true },
    });
    const { run, whatsApp } = setup(await signInByEmail());
    expect(await run(EMPTY, { phone: typed(phone) })).toMatchObject({
      kind: "state",
      state: { errors: { phone: "phoneTaken" } },
    });
    expect(whatsApp.sentMessages).toEqual([]);
  });

  it("course : numéro prouvé par un autre entre le code et sa saisie : `phoneTaken`, rien n'est modifié", async () => {
    const session = await signInByEmail();
    const phone = uniquePhone();
    const { run, codeTo } = setup(session);
    const previous = await sendCode(run, phone);
    const other = await db.user.create({
      data: { name: "", email: uniqueEmail(), phoneNumber: phone, phoneNumberVerified: true },
    });
    expect(await run(previous, { intent: "verify", code: codeTo(phone) })).toMatchObject({
      state: { errors: { phone: "phoneTaken" } },
    });
    expect((await db.user.findUniqueOrThrow({ where: { id: session.userId } })).phoneNumber).toBeNull();
    expect((await db.user.findUniqueOrThrow({ where: { id: other.id } })).phoneNumber).toBe(phone);
  });
});

describe("P2 : la preuve l'emporte (ticket 040-a, CA4)", () => {
  it("numéro seulement déclaré par un autre professionnel : ne bloque pas ; sa déclaration est effacée, il revient sur P2", async () => {
    const phone = uniquePhone();
    const other = await createTestProfessional(db);
    await db.user.update({ where: { id: other.userId }, data: { emailVerified: true } });
    await db.professional.update({ where: { id: other.id }, data: { declaredPhoneE164: phone } });
    const otherBefore = await findProAccountByUserId(db, other.userId);
    expect(onboardingStepOf(otherBefore, await readPhoneProofSettings(db, otherBefore, ON))).toEqual({
      step: "PROFILE",
      missing: ["PHONE_PROOF"],
    });

    const session = await signInByEmail();
    const { run, codeTo } = setup(session);
    const previous = await sendCode(run, phone);
    expect(await run(previous, { intent: "verify", code: codeTo(phone) })).toEqual({
      kind: "done",
      path: NEXT,
    });

    const otherAfter = await findProAccountByUserId(db, other.userId);
    expect(otherAfter?.professional?.declaredPhoneE164).toBeNull();
    expect(onboardingStepOf(otherAfter, await readPhoneProofSettings(db, otherAfter, ON))).toEqual({
      step: "PROFILE",
      missing: ["PHONE"],
    });
  });

  it("un code reçu sur un numéro déclaré par un autre ne donne aucun accès à son compte", async () => {
    const phone = uniquePhone();
    const other = await createTestProfessional(db);
    await db.professional.update({ where: { id: other.id }, data: { declaredPhoneE164: phone } });
    const session = await signInByEmail();
    const { run, codeTo } = setup(session);
    const previous = await sendCode(run, phone);
    await run(previous, { intent: "verify", code: codeTo(phone) });
    // Le numéro est posé sur le compte de la session, jamais sur celui qui l'avait déclaré.
    expect((await db.user.findUniqueOrThrow({ where: { id: other.userId } })).phoneNumber).toBeNull();
    expect(await db.user.findFirst({ where: { phoneNumber: phone }, select: { id: true } })).toEqual({
      id: session.userId,
    });
    expect(await db.session.count({ where: { userId: other.userId } })).toBe(0);
  });
});

describe("P2 : compte qui n'a qu'un numéro déclaré (ticket 040-a, CA5)", () => {
  it("renvoyé sur P2, une seule preuve du numéro déclaré ; ensuite prêt", async () => {
    const session = await signInByEmail();
    const declared = uniquePhone();
    await db.professional.create({
      data: {
        userId: session.userId,
        displayName: "Yasmine",
        profession: "Coach",
        slug: `y-${randomUUID()}`,
        declaredPhoneE164: declared,
      },
    });
    const account = await findProAccountByUserId(db, session.userId);
    expect(onboardingStepOf(account, await readPhoneProofSettings(db, account, ON))).toEqual({
      step: "PROFILE",
      missing: ["PHONE_PROOF"],
    });
    const { run, codeTo } = setup(session);
    const previous = await sendCode(run, declared);
    expect(await run(previous, { intent: "verify", code: codeTo(declared) })).toEqual({
      kind: "done",
      path: NEXT,
    });
    const after = await findProAccountByUserId(db, session.userId);
    expect(after).toMatchObject({ provenPhoneE164: declared, professional: { declaredPhoneE164: null } });
    expect(onboardingStepOf(after, await readPhoneProofSettings(db, after, ON))).toEqual({ step: "READY" });
  });
});

describe("P2 : limites et plafond général (ticket 040-a, CA7, CA7 bis)", () => {
  it("limite par numéro (3 par quart d'heure) : `tooManyRequests`, rien n'est écrit pour le numéro", async () => {
    const phone = uniquePhone();
    for (let index = 0; index < 3; index += 1) {
      const { run } = setup(await signInByEmail());
      await sendCode(run, phone);
    }
    const session = await signInByEmail();
    const { run, whatsApp } = setup(session);
    expect(await run(EMPTY, { phone: typed(phone) })).toMatchObject({
      state: { sendError: "tooManyRequests" },
    });
    expect(whatsApp.sentMessages).toEqual([]);
    expect(
      (await db.professional.findUniqueOrThrow({ where: { userId: session.userId } })).declaredPhoneE164,
    ).toBeNull();
  });

  it("plafond atteint : numéro déclaré, aucun code ni WA_AUTH, espace ouvert ; plafond libéré : renvoi sur P2", async () => {
    // Compteurs propres à ce test (clé d'empreinte à part) ; plafond de 1, déjà pris par un premier code.
    const hashKey = `cap-${randomUUID()}`;
    const env = { PRO_WHATSAPP_LOGIN_VISIBLE: "true", BETTER_AUTH_SECRET: hashKey, WA_AUTH_DAILY_CAP: "1" };
    await sendCode(setup(await signInByEmail(), { dailyCap: 1, hashKey }).run, uniquePhone());

    const session = await signInByEmail();
    const phone = uniquePhone();
    const { run, whatsApp } = setup(session, { dailyCap: 1, hashKey });
    expect(await run(EMPTY, { phone: typed(phone) })).toEqual({
      kind: "state",
      state: {
        values: { displayName: "Nadia Tazi", profession: "Coach", phone: typed(phone) },
        errors: {},
        isSaveFailed: false,
        phoneProof: { step: "paused", phone: expect.stringContaining("+212 6") as string, nextPath: NEXT },
      },
    });
    expect(whatsApp.sentMessages).toEqual([]);
    const professional = await db.professional.findUniqueOrThrow({ where: { userId: session.userId } });
    expect(professional.declaredPhoneE164).toBe(phone);
    expect(await db.usageEvent.count({ where: { professionalId: professional.id } })).toBe(0);

    const account = await findProAccountByUserId(db, session.userId);
    expect(onboardingStepOf(account, await readPhoneProofSettings(db, account, env, RATE_LIMIT_AT))).toEqual({
      step: "READY",
    });
    // Plafond libéré (relevé) : la page suivante mène à P2 pour la preuve.
    expect(
      onboardingStepOf(
        account,
        await readPhoneProofSettings(db, account, { ...env, WA_AUTH_DAILY_CAP: "100" }, RATE_LIMIT_AT),
      ),
    ).toEqual({ step: "PROFILE", missing: ["PHONE_PROOF"] });
  });

  it("plafond atteint et numéro déclaré par un autre professionnel : refus du ticket 009 (`phoneTaken`)", async () => {
    const hashKey = `cap-${randomUUID()}`;
    await sendCode(setup(await signInByEmail(), { dailyCap: 1, hashKey }).run, uniquePhone());
    const phone = uniquePhone();
    const other = await createTestProfessional(db);
    await db.professional.update({ where: { id: other.id }, data: { declaredPhoneE164: phone } });
    const session = await signInByEmail();
    const { run } = setup(session, { dailyCap: 1, hashKey });
    expect(await run(EMPTY, { phone: typed(phone) })).toMatchObject({
      state: { errors: { phone: "phoneTaken" } },
    });
    expect(
      (await db.professional.findUniqueOrThrow({ where: { userId: session.userId } })).declaredPhoneE164,
    ).toBeNull();
  });
});
