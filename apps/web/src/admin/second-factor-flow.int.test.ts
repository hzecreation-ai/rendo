import { createHmac, randomInt, randomUUID } from "node:crypto";
import { inspect } from "node:util";
import { type DbClient, createDbClient } from "@rdv/db";
import { createMigratedTestDatabase, dropTestDatabase } from "@rdv/db/testing";
import { ADMIN_CODE_RATE_LIMITS } from "@rdv/domain";
import { twoFactor } from "better-auth/plugins/two-factor";
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { type Auth, createAuth, issuePhoneLoginCode, secondFactorPaths } from "../auth/auth";
import { routeAuthRequest } from "../auth/google-callback-route";
import { proGoogleSignInTarget } from "../auth/pro-return-path";
import { professionalHomePath, PRO_HOME_PATH } from "../auth/paths";
import { rateLimitKey } from "../server/rate-limit";
import { findAdminAccount, isSecondFactorFresh } from "./admin-account";
import {
  type SecondFactorDependencies,
  type SecondFactorSetup,
  confirmSecondFactorSetup,
  startSecondFactorSetup,
  verifySecondFactor,
} from "./second-factor-flow";

// Ticket 059-g : second facteur avec le vrai plugin de Better Auth, sur une base jetable, sans réseau. Clés et codes
// tirés au hasard à chaque lancement ; ce secret de test ne sert nulle part ailleurs.
const TEST_SECRET = "test-only-secret-not-used-anywhere-else-0123456789";
const BASE_URL = "https://rendo.example";
const START = new Date("2030-03-15T10:00:10Z");

let databaseUrl: string;
let db: DbClient;
let auth: Auth;
let journal: ReturnType<typeof vi.spyOn>[];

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

afterAll(async () => {
  await db?.$disconnect();
  if (databaseUrl) await dropTestDatabase(databaseUrl);
});

beforeEach(() => {
  // Heure fixe, avancée par les tests : Better Auth et nos limites lisent la même. Les minuteries restent réelles.
  vi.useFakeTimers({ now: START, toFake: ["Date"] });
  journal = (["log", "info", "warn", "error"] as const).map((level) =>
    vi.spyOn(console, level).mockImplementation(() => {}),
  );
});

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

const advance = (seconds: number) => vi.setSystemTime(Date.now() + seconds * 1000);
const journalText = () =>
  inspect(
    journal.map((spy) => spy.mock.calls),
    { depth: 10 },
  );
const uniqueEmail = () => `admin-${randomUUID()}@example.com`;

const cookiesOf = (headers: Headers) =>
  headers
    .getSetCookie()
    .map((cookie) => cookie.split(";")[0])
    .join("; ");

/** Code de l'application, calculé ici d'après la RFC 6238, sans le code de Better Auth. */
function appCode(key: string, at = Date.now()): string {
  const alphabet = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";
  const bits = [...key].map((char) => alphabet.indexOf(char).toString(2).padStart(5, "0")).join("");
  const bytes = (bits.match(/.{8}/g) ?? []).map((byte) => parseInt(byte, 2));
  const counter = Buffer.alloc(8);
  counter.writeBigUInt64BE(BigInt(Math.floor(at / 30_000)));
  const digest = createHmac("sha1", Buffer.from(bytes)).update(counter).digest();
  const offset = digest[digest.length - 1]! & 15;
  return String((digest.readUInt32BE(offset) & 0x7fffffff) % 1_000_000).padStart(6, "0");
}

/** Un code à 6 chiffres qui n'est aucun des codes valables en ce moment. */
function wrongCode(key: string): string {
  const valid = [-60_000, -30_000, 0, 30_000, 60_000].map((shift) => appCode(key, Date.now() + shift));
  for (;;) {
    const code = String(randomInt(1_000_000)).padStart(6, "0");
    if (!valid.includes(code)) return code;
  }
}

/** Connexion par code e-mail : ouvre une nouvelle session et rend son cookie. */
async function signIn(email: string): Promise<{ cookie: string; userId: string }> {
  const otp = await auth.api.createVerificationOTP({ body: { email, type: "sign-in" } });
  const { headers, response } = await auth.api.signInEmailOTP({ body: { email, otp }, returnHeaders: true });
  return { cookie: cookiesOf(headers), userId: response.user.id };
}

function depsFor(
  cookie: string,
  adminEmail: string | null,
  overrides: Partial<SecondFactorDependencies> & { isSetupAllowed?: boolean } = {},
): SecondFactorDependencies {
  const { isSetupAllowed = true, ...rest } = overrides;
  return {
    auth,
    db,
    requestHeaders: new Headers(cookie ? { cookie } : {}),
    settings: { adminEmail, isSetupAllowed },
    clientIp: randomUUID(),
    rateLimitHashKey: "test-rate-limit-key",
    ...rest,
  };
}

function started(setup: SecondFactorSetup) {
  if (setup.status !== "STARTED") throw new Error(`mise en place refusée : ${setup.status}`);
  return setup;
}

const actionsOf = async (userId: string) =>
  (await db.adminAction.findMany({ where: { actorUserId: userId }, orderBy: { occurredAt: "asc" } })).map(
    ({ kind }) => kind,
  );

/** Administrateur avec un second facteur actif, et une **autre** session, neuve, où rien n'est vérifié. */
async function adminWithSecondFactor() {
  const email = uniqueEmail();
  const first = await signIn(email);
  const setup = started(await startSecondFactorSetup(depsFor(first.cookie, email)));
  expect(await confirmSecondFactorSetup(depsFor(first.cookie, email), appCode(setup.key))).toBe("VERIFIED");
  // Fenêtre de débit suivante : les essais de la mise en place ne comptent plus dans les tests.
  advance(20 * 60);
  const { cookie, userId } = await signIn(email);
  return { email, userId, cookie, setup, deps: depsFor(cookie, email) };
}

describe("compte administrateur (CA3)", () => {
  it("reconnu par l'adresse désignée et prouvée, sans second facteur au départ", async () => {
    const email = uniqueEmail();
    const { cookie, userId } = await signIn(email);
    expect(await findAdminAccount(depsFor(cookie, email))).toMatchObject({
      userId,
      secondFactor: "MISSING",
      adminVerifiedAt: null,
    });
  });

  it("introuvable : réglage absent, personne connecté, faux cookie, autre compte, adresse non prouvée", async () => {
    const email = uniqueEmail();
    const { cookie, userId } = await signIn(email);
    const other = await signIn(uniqueEmail());
    expect(await findAdminAccount(depsFor(cookie, null))).toBeNull();
    expect(await findAdminAccount(depsFor("", email))).toBeNull();
    expect(await findAdminAccount(depsFor("__Secure-rendo.session_token=faux.faux", email))).toBeNull();
    expect(await findAdminAccount(depsFor(other.cookie, email))).toBeNull();
    await db.user.update({ where: { id: userId }, data: { emailVerified: false } });
    expect(await findAdminAccount(depsFor(cookie, email))).toBeNull();
  });

  it("les autres comptes n'atteignent aucune fonction : même réponse, rien d'écrit, aucun essai compté", async () => {
    const adminEmail = uniqueEmail();
    const { cookie, userId } = await signIn(uniqueEmail());
    const before = await db.rateLimitCounter.count();
    for (const session of [cookie, ""]) {
      const deps = depsFor(session, adminEmail);
      expect(await startSecondFactorSetup(deps)).toEqual({ status: "NOT_FOUND" });
      expect(await confirmSecondFactorSetup(deps, "123456")).toBe("NOT_FOUND");
      expect(await verifySecondFactor(deps, { method: "APP", code: "123456" })).toBe("NOT_FOUND");
      expect(await verifySecondFactor(deps, { method: "BACKUP", code: "abcde-fghij" })).toBe("NOT_FOUND");
    }
    expect(await db.rateLimitCounter.count()).toBe(before);
    expect(await db.twoFactor.count({ where: { userId } })).toBe(0);
    expect(await actionsOf(userId)).toEqual([]);
    expect(journalText()).not.toContain("Second facteur");
  });
});

describe("mise en place (CA5)", () => {
  it("refusée sans ADMIN_SETUP_ALLOWED, au départ comme à la confirmation ; rien ne change", async () => {
    const email = uniqueEmail();
    const { cookie, userId } = await signIn(email);
    const closed = depsFor(cookie, email, { isSetupAllowed: false });
    expect(await startSecondFactorSetup(closed)).toEqual({ status: "SETUP_NOT_ALLOWED" });
    expect(await db.twoFactor.count({ where: { userId } })).toBe(0);

    const setup = started(await startSecondFactorSetup(depsFor(cookie, email)));
    expect(await confirmSecondFactorSetup(closed, appCode(setup.key))).toBe("SETUP_NOT_ALLOWED");
    expect(await findAdminAccount(closed)).toMatchObject({ secondFactor: "PENDING", adminVerifiedAt: null });
  });

  it("rend la clé, le lien et dix codes de secours ; rien n'est en clair en base", async () => {
    const email = uniqueEmail();
    const { cookie, userId } = await signIn(email);
    const setup = started(await startSecondFactorSetup(depsFor(cookie, email)));
    expect(setup.otpauthUri).toMatch(/^otpauth:\/\/totp\/Rendo:/);
    expect(setup.otpauthUri).toContain(`secret=${setup.key}`);
    expect(setup.key).toMatch(/^[A-Z2-7]{32,}$/);
    expect(new Set(setup.backupCodes).size).toBe(10);
    const stored = inspect(await db.twoFactor.findUniqueOrThrow({ where: { userId } }));
    for (const secret of [setup.key, ...setup.backupCodes]) expect(stored).not.toContain(secret);
  });

  it("premier code juste : même session gardée, accès ouvert sur elle seulement, une ligne au journal", async () => {
    const email = uniqueEmail();
    const elsewhere = await signIn(email);
    const { cookie, userId } = await signIn(email);
    const idsBefore = (await db.session.findMany({ where: { userId } })).map(({ id }) => id).sort();
    const before = await findAdminAccount(depsFor(cookie, email));
    const setup = started(await startSecondFactorSetup(depsFor(cookie, email)));
    expect(await confirmSecondFactorSetup(depsFor(cookie, email), appCode(setup.key))).toBe("VERIFIED");

    // Le même cookie sert encore : la page rendue par la même requête reconnaît l'administrateur.
    expect((await db.session.findMany({ where: { userId } })).map(({ id }) => id).sort()).toEqual(idsBefore);
    expect(await findAdminAccount(depsFor(cookie, email))).toMatchObject({
      sessionId: before?.sessionId,
      secondFactor: "ACTIVE",
      adminVerifiedAt: new Date(),
    });
    expect(await findAdminAccount(depsFor(elsewhere.cookie, email))).toMatchObject({
      secondFactor: "ACTIVE",
      adminVerifiedAt: null,
    });
    expect(await actionsOf(userId)).toEqual(["SECOND_FACTOR_SET_UP"]);
  });

  it("commencée, pas confirmée : la connexion par code e-mail et par WhatsApp ne change pas", async () => {
    const email = uniqueEmail();
    const { cookie, userId } = await signIn(email);
    started(await startSecondFactorSetup(depsFor(cookie, email)));
    const pending = { userId, secondFactor: "PENDING", adminVerifiedAt: null };
    expect(await findAdminAccount(depsFor((await signIn(email)).cookie, email))).toMatchObject(pending);
    const phoneNumber = `+21268${randomInt(1_000_000, 9_999_999)}`;
    await db.user.update({ where: { id: userId }, data: { phoneNumber, phoneNumberVerified: true } });
    const code = await issuePhoneLoginCode(auth, phoneNumber);
    const { headers } = await auth.api.verifyPhoneNumber({
      body: { phoneNumber, code },
      returnHeaders: true,
    });
    expect(await findAdminAccount(depsFor(cookiesOf(headers), email))).toMatchObject(pending);
  });

  it.each(["session disparue", "journal en panne"])(
    "accès impossible à ouvrir (%s) : reste en attente",
    async (cause) => {
      const email = uniqueEmail();
      const { cookie, userId } = await signIn(email);
      const deps = depsFor(cookie, email);
      const setup = started(await startSecondFactorSetup(deps));
      const { verifyTOTP } = auth.api;
      const failing =
        cause === "journal en panne"
          ? vi.spyOn(db, "$transaction").mockRejectedValueOnce(new Error("panne de test"))
          : vi.spyOn(auth.api, "verifyTOTP").mockImplementationOnce((async (request: never) => {
              const accepted = await verifyTOTP(request);
              await db.session.deleteMany({ where: { userId } });
              return accepted;
            }) as never);
      expect(await confirmSecondFactorSetup(deps, appCode(setup.key))).toBe(
        cause === "journal en panne" ? "UNAVAILABLE" : "NOT_FOUND",
      );
      failing.mockRestore();
      const again = depsFor((await signIn(email)).cookie, email);
      expect(await findAdminAccount(again)).toMatchObject({ secondFactor: "PENDING", adminVerifiedAt: null });
      expect(await actionsOf(userId)).toEqual([]);
      advance(30);
      expect(await confirmSecondFactorSetup(again, appCode(setup.key))).toBe("VERIFIED");
      expect(await actionsOf(userId)).toEqual(["SECOND_FACTOR_SET_UP"]);
    },
  );

  it("refaite pendant le contrôle d'un code : ce code n'ouvre aucun accès", async () => {
    const { deps, setup, userId } = await adminWithSecondFactor();
    const { verifyTOTP } = auth.api;
    const spy = vi.spyOn(auth.api, "verifyTOTP").mockImplementationOnce((async (request: never) => {
      const accepted = await verifyTOTP(request);
      const fresh = started(await startSecondFactorSetup(deps));
      expect(await confirmSecondFactorSetup(deps, appCode(fresh.key))).toBe("VERIFIED");
      await db.session.updateMany({ where: { userId }, data: { adminVerifiedAt: null } });
      return accepted;
    }) as never);
    expect(await verifySecondFactor(deps, { method: "APP", code: appCode(setup.key) })).toBe("NOT_SET_UP");
    spy.mockRestore();
    expect(await findAdminAccount(deps)).toMatchObject({ secondFactor: "ACTIVE", adminVerifiedAt: null });
    expect(await actionsOf(userId)).not.toContain("ACCESS_GRANTED");
  });

  it("premier code faux : rien n'est activé, le bon code passe ensuite", async () => {
    const email = uniqueEmail();
    const { cookie, userId } = await signIn(email);
    const deps = depsFor(cookie, email);
    const setup = started(await startSecondFactorSetup(deps));
    expect(await confirmSecondFactorSetup(deps, wrongCode(setup.key))).toBe("WRONG_CODE");
    expect(await findAdminAccount(deps)).toMatchObject({ secondFactor: "PENDING", adminVerifiedAt: null });
    expect(await confirmSecondFactorSetup(deps, appCode(setup.key))).toBe("VERIFIED");
    expect(await actionsOf(userId)).toEqual(["CODE_REFUSED", "SECOND_FACTOR_SET_UP"]);
  });

  it("deux envois simultanés du premier code : un seul aboutit, avec son accès et sa ligne au journal", async () => {
    // Répété : le croisement des deux envois change d'une fois à l'autre.
    for (let round = 0; round < 25; round += 1) {
      const email = uniqueEmail();
      const { cookie, userId } = await signIn(email);
      const deps = depsFor(cookie, email);
      const setup = started(await startSecondFactorSetup(deps));
      const code = appCode(setup.key);
      const results = await Promise.all([
        confirmSecondFactorSetup(deps, code),
        confirmSecondFactorSetup(deps, code),
      ]);
      expect(results.filter((result) => result === "VERIFIED")).toHaveLength(1);
      expect(await findAdminAccount(deps)).toMatchObject({
        secondFactor: "ACTIVE",
        adminVerifiedAt: new Date(),
      });
      expect((await actionsOf(userId)).filter((kind) => kind === "SECOND_FACTOR_SET_UP")).toHaveLength(1);
      advance(60);
      const again = depsFor((await signIn(email)).cookie, email);
      expect(await verifySecondFactor(again, { method: "APP", code: appCode(setup.key) })).toBe("VERIFIED");
    }
  }, 60_000);

  it("commencée mais pas confirmée : ni un code ni un code de secours n'ouvrent l'accès", async () => {
    const email = uniqueEmail();
    const { cookie } = await signIn(email);
    const deps = depsFor(cookie, email, { isSetupAllowed: false });
    const setup = started(await startSecondFactorSetup(depsFor(cookie, email)));
    expect(await verifySecondFactor(deps, { method: "APP", code: appCode(setup.key) })).toBe("NOT_SET_UP");
    expect(await verifySecondFactor(deps, { method: "BACKUP", code: setup.backupCodes[0]! })).toBe(
      "NOT_SET_UP",
    );
    expect(await findAdminAccount(deps)).toMatchObject({ secondFactor: "PENDING", adminVerifiedAt: null });
  });

  it("refaite : l'ancienne clé et les anciens codes de secours ne servent plus, les accès ouverts se ferment", async () => {
    const { deps, setup: old, cookie, email, userId } = await adminWithSecondFactor();
    expect(await verifySecondFactor(deps, { method: "APP", code: appCode(old.key) })).toBe("VERIFIED");
    const fresh = started(await startSecondFactorSetup(deps));
    expect(fresh.key).not.toBe(old.key);
    expect(await db.session.count({ where: { userId, adminVerifiedAt: { not: null } } })).toBe(0);

    advance(60);
    expect(await confirmSecondFactorSetup(deps, appCode(old.key))).toBe("WRONG_CODE");
    expect(await confirmSecondFactorSetup(deps, appCode(fresh.key))).toBe("VERIFIED");
    expect(await db.twoFactor.count({ where: { userId } })).toBe(1);
    expect(await findAdminAccount(depsFor(cookie, email))).toMatchObject({ secondFactor: "ACTIVE" });

    advance(20 * 60);
    const again = depsFor((await signIn(email)).cookie, email);
    expect(await verifySecondFactor(again, { method: "BACKUP", code: old.backupCodes[0]! })).toBe(
      "WRONG_CODE",
    );
    expect(await verifySecondFactor(again, { method: "APP", code: appCode(fresh.key) })).toBe("VERIFIED");
  });
});

describe("vérification (CA4, CA6)", () => {
  it("code juste : accès sur cette session seulement ; 15 minutes pour écrire, 2 heures pour lire", async () => {
    const { deps, setup, email, userId } = await adminWithSecondFactor();
    const other = depsFor((await signIn(email)).cookie, email);
    const spaced = appCode(setup.key).replace(/^(\d{3})/, "$1 ");
    expect(await verifySecondFactor(deps, { method: "APP", code: ` ${spaced} ` })).toBe("VERIFIED");

    const account = (await findAdminAccount(deps))!;
    expect(account.adminVerifiedAt).toEqual(new Date());
    expect((await findAdminAccount(other))?.adminVerifiedAt).toBeNull();
    const at = (minutes: number, ms: number) => new Date(Date.now() + minutes * 60_000 + ms);
    expect(isSecondFactorFresh(account, "WRITE", at(15, 0))).toBe(true);
    expect(isSecondFactorFresh(account, "WRITE", at(15, 1))).toBe(false);
    expect(isSecondFactorFresh(account, "READ", at(120, 0))).toBe(true);
    expect(isSecondFactorFresh(account, "READ", at(120, 1))).toBe(false);
    expect((await actionsOf(userId)).at(-1)).toBe("ACCESS_GRANTED");
  });

  it("un code de l'application ne sert qu'une fois, même encore valable et depuis une autre session", async () => {
    const { deps, setup, email } = await adminWithSecondFactor();
    const other = depsFor((await signIn(email)).cookie, email);
    const code = appCode(setup.key);
    expect(await verifySecondFactor(deps, { method: "APP", code })).toBe("VERIFIED");
    advance(30);
    // Contre-épreuve : Better Auth seul accepterait encore ce code.
    await expect(
      auth.api.verifyTOTP({ body: { code }, headers: other.requestHeaders }),
    ).resolves.toBeTruthy();
    expect(await verifySecondFactor(other, { method: "APP", code })).toBe("WRONG_CODE");
    expect((await findAdminAccount(other))?.adminVerifiedAt).toBeNull();
    expect(await verifySecondFactor(other, { method: "APP", code: appCode(setup.key) })).toBe("VERIFIED");
  });

  it("un code reste « déjà utilisé » d'une fenêtre de débit à la suivante", async () => {
    const { deps, setup } = await adminWithSecondFactor();
    vi.setSystemTime(Math.ceil(Date.now() / 900_000) * 900_000 - 5_000);
    const code = appCode(setup.key);
    expect(await verifySecondFactor(deps, { method: "APP", code })).toBe("VERIFIED");
    advance(10);
    expect(await verifySecondFactor(deps, { method: "APP", code })).toBe("WRONG_CODE");
  });

  it.each(["APP", "BACKUP"] as const)(
    "deux envois simultanés du même code (%s) : un seul passe",
    async (method) => {
      const { deps, setup, email } = await adminWithSecondFactor();
      const other = depsFor((await signIn(email)).cookie, email);
      const code = method === "APP" ? appCode(setup.key) : setup.backupCodes[3]!;
      const results = await Promise.all([
        verifySecondFactor(deps, { method, code }),
        verifySecondFactor(other, { method, code }),
      ]);
      expect(results.sort()).toEqual(["VERIFIED", "WRONG_CODE"]);
    },
  );

  it("code de secours : une seule fois, avec ou sans tiret ; les autres restent valables", async () => {
    const { deps, setup } = await adminWithSecondFactor();
    const [first, second] = setup.backupCodes as [string, string];
    expect(await verifySecondFactor(deps, { method: "BACKUP", code: first })).toBe("VERIFIED");
    expect(await verifySecondFactor(deps, { method: "BACKUP", code: first })).toBe("WRONG_CODE");
    expect(await verifySecondFactor(deps, { method: "BACKUP", code: second.replace("-", "") })).toBe(
      "VERIFIED",
    );
  });

  it("code périmé, mal formé ou de l'autre sorte : refusé ; saisie vide : ne compte pas", async () => {
    const { deps, setup, userId } = await adminWithSecondFactor();
    const expired = appCode(setup.key, Date.now() - 90_000);
    expect(await verifySecondFactor(deps, { method: "APP", code: "  " })).toBe("EMPTY");
    expect(await verifySecondFactor(deps, { method: "APP", code: expired })).toBe("WRONG_CODE");
    expect(await verifySecondFactor(deps, { method: "APP", code: "12345" })).toBe("WRONG_CODE");
    expect(await verifySecondFactor(deps, { method: "APP", code: setup.backupCodes[0]! })).toBe("WRONG_CODE");
    expect(await verifySecondFactor(deps, { method: "BACKUP", code: appCode(setup.key) })).toBe("WRONG_CODE");
    expect((await actionsOf(userId)).filter((kind) => kind === "CODE_REFUSED")).toHaveLength(4);
    expect((await findAdminAccount(deps))?.adminVerifiedAt).toBeNull();
  });
});

describe("limites d'essais (CA7)", () => {
  it("par compte : au 6ᵉ essai en un quart d'heure, même le bon code est refusé, sans être consommé", async () => {
    const { deps, setup, email, userId } = await adminWithSecondFactor();
    // Une adresse IP différente à chaque essai : seule la limite par compte joue.
    const attempt = (code: string) =>
      verifySecondFactor({ ...deps, clientIp: randomUUID() }, { method: "APP", code });
    const journalBefore = (await actionsOf(userId)).length;
    for (let i = 0; i < 5; i += 1) expect(await attempt(wrongCode(setup.key))).toBe("WRONG_CODE");
    const code = appCode(setup.key);
    const verify = vi.spyOn(auth.api, "verifyTOTP");
    expect(await attempt(code)).toBe("TOO_MANY_ATTEMPTS");
    expect(await attempt(code)).toBe("TOO_MANY_ATTEMPTS");
    expect(verify).not.toHaveBeenCalled();
    verify.mockRestore();
    // Une autre session du même compte est bloquée aussi ; cinq refus et le premier blocage au journal, pas plus.
    const other = depsFor((await signIn(email)).cookie, email);
    expect(await verifySecondFactor(other, { method: "BACKUP", code: setup.backupCodes[0]! })).toBe(
      "TOO_MANY_ATTEMPTS",
    );
    expect((await actionsOf(userId)).slice(journalBefore)).toEqual(Array(6).fill("CODE_REFUSED"));

    advance(15 * 60);
    expect(await attempt(appCode(setup.key))).toBe("VERIFIED");
  });

  it("par adresse IP : au 11ᵉ essai en un quart d'heure, tous comptes confondus", async () => {
    const clientIp = randomUUID();
    const results = [];
    const admins = [
      await adminWithSecondFactor(),
      await adminWithSecondFactor(),
      await adminWithSecondFactor(),
    ];
    // Les créations avancent l'heure : tous les essais se font au même instant.
    for (let i = 0; i < 11; i += 1) {
      const { deps, setup } = admins[i % 3]!;
      results.push(
        await verifySecondFactor({ ...deps, clientIp }, { method: "APP", code: wrongCode(setup.key) }),
      );
    }
    expect(results).toEqual([...Array(10).fill("WRONG_CODE"), "TOO_MANY_ATTEMPTS"]);
  });

  it("par adresse IP : remise à zéro au quart d'heure suivant", async () => {
    const { deps, setup } = await adminWithSecondFactor();
    const ip = rateLimitKey(deps.rateLimitHashKey, ADMIN_CODE_RATE_LIMITS.perIp, deps.clientIp);
    const verify = () => verifySecondFactor(deps, { method: "APP", code: appCode(setup.key) });
    await db.rateLimitCounter.create({
      data: {
        key: ip,
        windowStart: new Date(Math.floor(Date.now() / 900_000) * 900_000),
        count: 10,
        expiresAt: new Date(Date.now() + 900_000),
      },
    });
    expect(await verify()).toBe("TOO_MANY_ATTEMPTS");
    advance(15 * 60);
    expect(await verify()).toBe("VERIFIED");
  });

  it("par jour : au 51ᵉ essai du compte, refus même dans un nouveau quart d'heure ; permis le lendemain", async () => {
    const { deps, setup } = await adminWithSecondFactor();
    vi.setSystemTime(new Date("2030-04-02T00:00:10Z"));
    const attempt = (code: string) =>
      verifySecondFactor({ ...deps, clientIp: randomUUID() }, { method: "APP", code });
    for (let i = 0; i < 50; i += 1) {
      if (i > 0 && i % 5 === 0) advance(15 * 60);
      expect(await attempt(wrongCode(setup.key))).toBe("WRONG_CODE");
    }
    advance(15 * 60);
    expect(await attempt(appCode(setup.key))).toBe("TOO_MANY_ATTEMPTS");
    vi.setSystemTime(new Date("2030-04-03T00:00:10Z"));
    expect(await attempt(appCode(setup.key))).toBe("VERIFIED");
  });

  it("un essai refusé n'use pas la limite du jour : 60 envois, puis le bon code passe au quart d'heure suivant", async () => {
    const { deps, setup } = await adminWithSecondFactor();
    vi.setSystemTime(new Date("2030-05-02T00:00:10Z"));
    const code = wrongCode(setup.key);
    for (let i = 0; i < 60; i += 1) await verifySecondFactor(deps, { method: "APP", code });
    advance(15 * 60);
    expect(await verifySecondFactor(deps, { method: "APP", code: appCode(setup.key) })).toBe("VERIFIED");
  });

  it("les essais de la mise en place comptent aussi", async () => {
    const email = uniqueEmail();
    const { cookie } = await signIn(email);
    const deps = depsFor(cookie, email);
    const setup = started(await startSecondFactorSetup(deps));
    for (let i = 0; i < 5; i += 1) await confirmSecondFactorSetup(deps, wrongCode(setup.key));
    // Recommencer la mise en place ne remet pas les essais à zéro.
    const again = started(await startSecondFactorSetup(deps));
    expect(await confirmSecondFactorSetup(deps, appCode(again.key))).toBe("TOO_MANY_ATTEMPTS");
  });
});

describe("journaux et pannes", () => {
  it("aucun code, clé, code de secours, adresse ni cookie dans le journal du serveur ou de l'administration", async () => {
    const { deps, setup, email, userId, cookie } = await adminWithSecondFactor();
    const wrong = wrongCode(setup.key);
    const good = appCode(setup.key);
    await verifySecondFactor(deps, { method: "APP", code: wrong });
    await verifySecondFactor(deps, { method: "APP", code: good });
    await verifySecondFactor(deps, { method: "BACKUP", code: setup.backupCodes[0]! });
    // Clé illisible (comme après un changement de `BETTER_AUTH_SECRET`) : accès refusé, erreur résumée.
    advance(60);
    const unreadable = randomUUID();
    await db.twoFactor.update({ where: { userId }, data: { secret: unreadable } });
    expect(await verifySecondFactor(deps, { method: "APP", code: appCode(setup.key) })).toBe("UNAVAILABLE");

    const text = journalText() + inspect(await db.adminAction.findMany({ where: { actorUserId: userId } }));
    expect(text).toContain("Second facteur de l'administration : erreur inattendue");
    const forbidden = [wrong, good, setup.key, unreadable, email, cookie, ...setup.backupCodes];
    for (const secret of forbidden) expect(text).not.toContain(secret);
  });

  it("journal de l'administration impossible à écrire : pas d'accès", async () => {
    const { deps, setup } = await adminWithSecondFactor();
    const failure = vi.spyOn(db, "$transaction").mockRejectedValueOnce(new Error("panne de test"));
    expect(await verifySecondFactor(deps, { method: "APP", code: appCode(setup.key) })).toBe("UNAVAILABLE");
    failure.mockRestore();
    expect((await findAdminAccount(deps))?.adminVerifiedAt).toBeNull();
    expect(journalText()).not.toContain("panne de test");
  });
});

describe("aucun point d'accès ouvert au navigateur (CA8)", () => {
  it("chaque adresse du plugin est connue et désactivée", () => {
    expect(secondFactorPaths().sort()).toEqual(
      Object.values(twoFactor({ allowPasswordless: true }).endpoints)
        .flatMap(({ path }) => (path ? [path] : []))
        .sort(),
    );
    expect(secondFactorPaths()).toEqual(
      expect.arrayContaining([
        "/two-factor/enable",
        "/two-factor/verify-totp",
        "/two-factor/verify-backup-code",
      ]),
    );
  });

  it.each(secondFactorPaths())(
    "%s : 404 par la route du site et par Better Auth, même connecté",
    async (path) => {
      const { cookie, userId } = await signIn(uniqueEmail());
      for (const method of ["GET", "POST"]) {
        const request = () =>
          new Request(`${BASE_URL}/api/auth${path}`, {
            method,
            headers: { cookie, origin: BASE_URL, "content-type": "application/json" },
            ...(method === "POST" ? { body: JSON.stringify({ code: "123456" }) } : {}),
          });
        const handle = vi.fn();
        const response = await routeAuthRequest(request(), {
          isGoogleAvailable: true,
          isClientGoogleVisible: true,
          baseURL: BASE_URL,
          handle,
        });
        expect(response.status).toBe(404);
        expect(handle).not.toHaveBeenCalled();
        expect((await auth.handler(request())).status).toBe(404);
      }
      expect(await db.twoFactor.count({ where: { userId } })).toBe(0);
    },
  );
});

describe("les connexions ne changent pas, même pour l'administrateur (CA2)", () => {
  /** Session ouverte sans étape de plus, sans accès à l'administration. */
  async function expectPlainSession(cookie: string, email: string, userId: string) {
    expect(cookie).toContain("session_token=");
    expect(cookie).not.toContain("two_factor");
    expect(await findAdminAccount(depsFor(cookie, email))).toMatchObject({ userId, adminVerifiedAt: null });
  }

  it("par code e-mail", async () => {
    const { cookie, email, userId } = await adminWithSecondFactor();
    await expectPlainSession(cookie, email, userId);
  });

  it("par code WhatsApp", async () => {
    const { email, userId } = await adminWithSecondFactor();
    const phoneNumber = `+21268${randomInt(1_000_000, 9_999_999)}`;
    await db.user.update({ where: { id: userId }, data: { phoneNumber, phoneNumberVerified: true } });
    const code = await issuePhoneLoginCode(auth, phoneNumber);
    const { headers } = await auth.api.verifyPhoneNumber({
      body: { phoneNumber, code },
      returnHeaders: true,
    });
    await expectPlainSession(cookiesOf(headers), email, userId);
  });

  it("par Google", async () => {
    const { email, userId } = await adminWithSecondFactor();
    const start = await auth.api.signInSocial({
      body: { provider: "google", ...proGoogleSignInTarget(null), disableRedirect: true },
      asResponse: true,
    });
    const state = new URL(((await start.json()) as { url: string }).url).searchParams.get("state");
    const now = Math.floor(Date.now() / 1000);
    const part = (value: object) => Buffer.from(JSON.stringify(value)).toString("base64url");
    const claims = { iss: "https://accounts.google.com", aud: "test-client-id", iat: now, exp: now + 3600 };
    const idToken = [
      part({ alg: "RS256", typ: "JWT", kid: "test" }),
      part({ ...claims, sub: randomUUID(), email, email_verified: true, name: "Test" }),
      "c2lnbmF0dXJl",
    ].join(".");
    const google = vi
      .spyOn(globalThis, "fetch")
      .mockImplementation(async () =>
        Response.json({ access_token: "fake", id_token: idToken, expires_in: 3599, token_type: "Bearer" }),
      );
    const response = await auth.handler(
      new Request(`${BASE_URL}/api/auth/callback/google?code=x&state=${state}`, {
        headers: { cookie: cookiesOf(start.headers) },
      }),
    );
    google.mockRestore();
    expect(response.status).toBe(302);
    await expectPlainSession(cookiesOf(response.headers), email, userId);
  });

  it("administrateur aussi professionnel : son espace s'ouvre comme avant", async () => {
    const { userId } = await adminWithSecondFactor();
    await db.professional.create({
      data: {
        userId,
        displayName: "Test",
        profession: "Coach",
        slug: `test-${randomUUID()}`,
        declaredPhoneE164: `+21269${randomInt(1_000_000, 9_999_999)}`,
      },
    });
    expect(
      await professionalHomePath(db, userId, async () => ({
        isPhoneProofRequired: false,
        isPhoneProofPaused: false,
      })),
    ).toBe(PRO_HOME_PATH);
  });
});
