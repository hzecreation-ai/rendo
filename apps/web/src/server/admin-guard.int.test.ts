import { randomUUID } from "node:crypto";
import { type DbClient, createDbClient } from "@rdv/db";
import { createMigratedTestDatabase, dropTestDatabase } from "@rdv/db/testing";
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { type Auth, createAuth } from "../auth/auth";

// Ticket 059-g, CA3 et CA4 : la garde entière, avec la vraie session, le vrai réglage et la vraie base ; seuls Next.js
// et l'accès partagé à la base sont remplacés.
const context = vi.hoisted(() => ({ auth: null as unknown, db: null as unknown, cookie: "" }));
vi.mock("../auth/server", () => ({ getAuth: () => context.auth }));
vi.mock("@rdv/db", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@rdv/db")>()),
  getDb: () => context.db,
}));
vi.mock("next/headers", () => ({
  headers: async () => new Headers(context.cookie ? { cookie: context.cookie } : {}),
}));
vi.mock("next/navigation", () => ({
  notFound: () => {
    throw new Error("NOT_FOUND");
  },
  redirect: (path: string) => {
    throw new Error(`REDIRECT ${path}`);
  },
}));

const { findAdminForWriting, requireAdmin, requireAdminAccount } = await import("./admin-guard");

const NOW = new Date("2030-03-15T10:00:00Z");
const TO_VERIFICATION = "REDIRECT /admin/verification";
let databaseUrl: string;
let db: DbClient;
let auth: Auth;

beforeAll(async () => {
  databaseUrl = await createMigratedTestDatabase();
  db = createDbClient(databaseUrl);
  auth = createAuth({
    db,
    baseURL: "https://rendo.example",
    secret: "test-only-secret-not-used-anywhere-else-0123456789",
    sendLoginCode: async () => {},
  });
  Object.assign(context, { auth, db });
}, 60_000);

afterAll(async () => {
  await db?.$disconnect();
  if (databaseUrl) await dropTestDatabase(databaseUrl);
});

beforeEach(() => {
  vi.useFakeTimers({ now: NOW, toFake: ["Date"] });
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllEnvs();
});

/** Ouvre une session par code e-mail et la rend courante. */
async function signIn(email: string): Promise<string> {
  const otp = await auth.api.createVerificationOTP({ body: { email, type: "sign-in" } });
  const { headers, response } = await auth.api.signInEmailOTP({ body: { email, otp }, returnHeaders: true });
  context.cookie = headers
    .getSetCookie()
    .map((cookie) => cookie.split(";")[0])
    .join("; ");
  return response.user.id;
}

/** Administrateur connecté, second facteur actif, dernier code donné il y a `codeAgeMs` (`null` : jamais). */
async function adminSignedIn(codeAgeMs: number | null): Promise<string> {
  const email = `admin-${randomUUID()}@example.com`;
  vi.stubEnv("ADMIN_EMAIL", email.toUpperCase());
  const userId = await signIn(email);
  await db.user.update({ where: { id: userId }, data: { twoFactorEnabled: true } });
  await db.twoFactor.create({ data: { userId, secret: "x", backupCodes: "x", verified: true } });
  const adminVerifiedAt = codeAgeMs === null ? null : new Date(NOW.getTime() - codeAgeMs);
  await db.session.updateMany({ where: { userId }, data: { adminVerifiedAt } });
  return userId;
}

async function expectNotFound() {
  await expect(requireAdmin("READ")).rejects.toThrow("NOT_FOUND");
  await expect(requireAdmin("WRITE")).rejects.toThrow("NOT_FOUND");
  await expect(requireAdminAccount()).rejects.toThrow("NOT_FOUND");
  await expect(findAdminForWriting()).rejects.toThrow("NOT_FOUND");
}

const MINUTE_MS = 60_000;

describe("garde de l'administration sur la vraie base (ticket 059-g)", () => {
  it("introuvable : réglage absent, personne connecté, autre compte, adresse non prouvée", async () => {
    const userId = await adminSignedIn(0);
    await expect(requireAdmin("WRITE")).resolves.toMatchObject({ userId });
    const { cookie } = context;

    await db.user.update({ where: { id: userId }, data: { emailVerified: false } });
    await expectNotFound();
    await db.user.update({ where: { id: userId }, data: { emailVerified: true } });

    context.cookie = "";
    await expectNotFound();
    await signIn(`autre-${randomUUID()}@example.com`);
    await expectNotFound();

    context.cookie = cookie;
    await expect(requireAdmin("WRITE")).resolves.toMatchObject({ userId });
    vi.stubEnv("ADMIN_EMAIL", "");
    await expectNotFound();
  });

  it("un autre compte reste introuvable même avec un second facteur récent", async () => {
    await adminSignedIn(0);
    vi.stubEnv("ADMIN_EMAIL", "quelqu-un-d-autre@example.com");
    await expectNotFound();
  });

  it("lecture : 2 heures juste, puis renvoi vers la vérification", async () => {
    const userId = await adminSignedIn(120 * MINUTE_MS);
    await expect(requireAdmin("READ")).resolves.toMatchObject({ userId });
    vi.setSystemTime(NOW.getTime() + 1);
    await expect(requireAdmin("READ")).rejects.toThrow(TO_VERIFICATION);
  });

  it("écriture : 15 minutes juste, puis nouveau code demandé ; la lecture reste permise", async () => {
    const userId = await adminSignedIn(15 * MINUTE_MS);
    await expect(requireAdmin("WRITE")).resolves.toMatchObject({ userId });
    vi.setSystemTime(NOW.getTime() + 1);
    await expect(requireAdmin("WRITE")).rejects.toThrow(TO_VERIFICATION);
    await expect(findAdminForWriting()).resolves.toBeNull();
    await expect(requireAdmin("READ")).resolves.toMatchObject({ userId });
  });

  it("second facteur absent ou jamais vérifié sur cette session : renvoi vers la vérification", async () => {
    const userId = await adminSignedIn(null);
    await expect(requireAdmin("READ")).rejects.toThrow(TO_VERIFICATION);
    await db.session.updateMany({ where: { userId }, data: { adminVerifiedAt: NOW } });
    await db.twoFactor.deleteMany({ where: { userId } });
    await expect(requireAdmin("READ")).rejects.toThrow(TO_VERIFICATION);
    await expect(requireAdminAccount()).resolves.toMatchObject({ userId, secondFactor: "MISSING" });
  });
});
