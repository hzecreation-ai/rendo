import { createHmac, randomBytes } from "node:crypto";
import { createRequire } from "node:module";
import path from "node:path";
import { pathToFileURL } from "node:url";
import type { BrowserContext } from "@playwright/test";
import { runSql } from "./database";

// Aides des tests de l'administration (ticket 059-k). Chaque serveur des tests n'a qu'un administrateur, partagé par tous
// les projets qui tournent en même temps : la session est donc écrite en base, sans passer par le code e-mail (deux
// tests liraient le code l'un de l'autre). La vraie mise en place est suivie de bout en bout sur le cinquième serveur.

export const ADMIN_PATH = "/admin";
export const ADMIN_CODE_PATH = "/admin/verification";

const BASE32 = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";

/** Administrateur du serveur (`playwright.config.ts`) et clé qui signe ses cookies. */
export interface AdminServer {
  email: string;
  secret: string;
}

function requiredEnv(name: string): string {
  const value = process.env[name];
  if (!value) throw new Error(`${name} n'est pas posée (voir playwright.config.ts).`);
  return value;
}

/** Quatrième serveur : abonnement ouvert, second facteur déjà en place. */
export const listServer = (): AdminServer => ({
  email: requiredEnv("E2E_ADMIN_LIST_EMAIL"),
  secret: requiredEnv("E2E_CODES_PAUSED_SECRET"),
});
/** Deuxième serveur : abonnement pas ouvert, second facteur déjà en place. */
export const notOpenServer = (): AdminServer => ({
  email: requiredEnv("E2E_ADMIN_NOT_OPEN_EMAIL"),
  secret: requiredEnv("E2E_AUTH_SECRET"),
});
/** Troisième serveur : ni second facteur, ni mise en place permise. */
export const closedSetupServer = (): AdminServer => ({
  email: requiredEnv("E2E_ADMIN_CLOSED_EMAIL"),
  secret: requiredEnv("E2E_AUTH_SECRET"),
});
/** Cinquième serveur : mise en place permise. */
export const setupServer = (): AdminServer => ({
  email: requiredEnv("E2E_ADMIN_SETUP_EMAIL"),
  secret: requiredEnv("E2E_AUTH_SECRET"),
});

/** Compte à l'adresse prouvée, créé s'il n'existe pas. */
export function ensureUser(email: string, phoneE164: string | null = null): void {
  const phone = phoneE164 === null ? "NULL, NULL" : `'${phoneE164}', true`;
  runSql(
    `INSERT INTO "User" ("id", "name", "email", "emailVerified", "phoneNumber", "phoneNumberVerified", "updatedAt") ` +
      `VALUES (gen_random_uuid(), 'Compte e2e', '${email}', true, ${phone}, now()) ON CONFLICT ("email") DO NOTHING;`,
  );
}

/** Second facteur en place, sans clé utilisable : pour les tests qui ne saisissent aucun code. */
export function ensureSecondFactor(email: string): void {
  runSql(
    `INSERT INTO "TwoFactor" ("id", "secret", "backupCodes", "userId", "verified") ` +
      `SELECT gen_random_uuid(), 'illisible', 'illisible', "id", true FROM "User" WHERE "email" = '${email}' ` +
      `ON CONFLICT ("userId") DO NOTHING; ` +
      `UPDATE "User" SET "twoFactorEnabled" = true WHERE "email" = '${email}';`,
  );
}

/**
 * Second facteur dont les codes marchent, clé tirée ici et chiffrée comme par Better Auth ; rend la clé (`appCode`). Essais
 * comptés oubliés. Une clé par serveur et par lancement au plus : un seul test, dans un seul projet, peut s'en servir.
 */
export async function setUsableSecondFactor({ email, secret }: AdminServer): Promise<string> {
  const webPackage = path.resolve(import.meta.dirname, "../../../apps/web/package.json");
  const entry = createRequire(webPackage).resolve("better-auth/crypto");
  const { symmetricEncrypt } = (await import(pathToFileURL(entry).href)) as {
    symmetricEncrypt: (input: { key: string; data: string }) => Promise<string>;
  };
  const data = randomBytes(16).toString("hex");
  ensureUser(email);
  ensureSecondFactor(email);
  runSql(
    `UPDATE "TwoFactor" SET "secret" = '${await symmetricEncrypt({ key: secret, data })}' ` +
      `WHERE "userId" = (SELECT "id" FROM "User" WHERE "email" = '${email}'); ` +
      `DELETE FROM "RateLimitCounter" WHERE "key" LIKE 'admin-code-%';`,
  );
  const bits = [...Buffer.from(data)].map((byte) => byte.toString(2).padStart(8, "0")).join("");
  return (bits.match(/.{1,5}/g) ?? []).map((five) => BASE32[parseInt(five.padEnd(5, "0"), 2)]!).join("");
}

/** Ouvre une session de ce compte et rend son cookie, signé comme par Better Auth. `verifiedMinutesAgo` : dernier code. */
export function openSession(
  email: string,
  secret: string,
  verifiedMinutesAgo: number | null = null,
): { name: string; value: string } {
  const token = randomBytes(24).toString("base64url");
  const verifiedAt =
    verifiedMinutesAgo === null ? "NULL" : `now() - interval '${String(verifiedMinutesAgo)} minutes'`;
  runSql(
    `INSERT INTO "Session" ("id", "token", "userId", "expiresAt", "updatedAt", "adminVerifiedAt") ` +
      `SELECT gen_random_uuid(), '${token}', "id", now() + interval '60 days', now(), ${verifiedAt} ` +
      `FROM "User" WHERE "email" = '${email}';`,
  );
  const signature = createHmac("sha256", secret).update(token).digest("base64");
  return { name: "rendo.session_token", value: encodeURIComponent(`${token}.${signature}`) };
}

/** Administrateur connecté dans ce navigateur, avec un code saisi il y a `verifiedMinutesAgo` minutes. */
export async function signInAsAdmin(
  context: BrowserContext,
  baseURL: string | undefined,
  { email, secret }: AdminServer,
  verifiedMinutesAgo: number | null = 0,
): Promise<void> {
  ensureUser(email);
  if (verifiedMinutesAgo !== null) ensureSecondFactor(email);
  await context.addCookies([{ ...openSession(email, secret, verifiedMinutesAgo), url: baseURL! }]);
}

/** Retire le second facteur et les essais comptés : une mise en place repart de zéro d'un lancement à l'autre. */
export function resetSecondFactor(email: string): void {
  const user = `(SELECT "id" FROM "User" WHERE "email" = '${email}')`;
  runSql(
    `DELETE FROM "TwoFactor" WHERE "userId" = ${user}; ` +
      `UPDATE "User" SET "twoFactorEnabled" = false WHERE "email" = '${email}'; ` +
      `DELETE FROM "RateLimitCounter" WHERE "key" LIKE 'admin-code-%';`,
  );
}

/** L'adresse est fixe : sans cela, la limite d'envois par adresse bloquerait un quatrième lancement en un quart d'heure. */
export function forgetSentCodes({ email, secret }: AdminServer): void {
  const fingerprint = createHmac("sha256", secret).update(email).digest("base64url");
  runSql(`DELETE FROM "RateLimitCounter" WHERE "key" LIKE 'pro-login-send-email%:${fingerprint}';`);
}

/** Code de l'application d'authentification, calculé d'après la RFC 6238. */
export function appCode(key: string, at = Date.now()): string {
  const bits = [...key].map((char) => BASE32.indexOf(char).toString(2).padStart(5, "0")).join("");
  const bytes = (bits.match(/.{8}/g) ?? []).map((byte) => parseInt(byte, 2));
  const counter = Buffer.alloc(8);
  counter.writeBigUInt64BE(BigInt(Math.floor(at / 30_000)));
  const digest = createHmac("sha1", Buffer.from(bytes)).update(counter).digest();
  const offset = digest[digest.length - 1]! & 15;
  return String((digest.readUInt32BE(offset) & 0x7fffffff) % 1_000_000).padStart(6, "0");
}

/** Code qui n'est aucun de ceux valables en ce moment. */
export function wrongAppCode(key: string): string {
  const valid = [-60_000, -30_000, 0, 30_000, 60_000].map((shift) => appCode(key, Date.now() + shift));
  return ["000000", "111111", "222222", "333333", "444444", "555555"].find((code) => !valid.includes(code))!;
}

/** Professionnel fictif de la liste, dans l'état voulu, l'abonnement étant ouvert depuis longtemps. */
export interface ListedProfessional {
  name: string;
  email: string;
  phoneE164?: string;
  /** Numéro prouvé par un code WhatsApp ; sinon seulement déclaré. */
  isPhoneProven?: boolean;
  /** Jours depuis l'enregistrement du profil : l'échéance de l'essai est à 30 jours de là. */
  createdDaysAgo: number;
  /** Un paiement d'un mois, reçu et noté à la fin de l'essai. */
  hasPaid?: boolean;
  isSuspendedManually?: boolean;
  isDeleting?: boolean;
}

export function createListedProfessional(options: ListedProfessional): void {
  const { name, email, phoneE164, createdDaysAgo, hasPaid, isSuspendedManually, isDeleting } = options;
  const professional = `(SELECT p."id" FROM "Professional" p JOIN "User" u ON u."id" = p."userId" WHERE u."email" = '${email}')`;
  const createdAt = `now() - interval '${String(createdDaysAgo)} days'`;
  ensureUser(email);
  const statements = [
    `INSERT INTO "Professional" ("id", "userId", "displayName", "profession", "slug", "createdAt", "declaredPhoneE164", "deletionRequestedAt") ` +
      `SELECT gen_random_uuid(), "id", '${name.replace(/'/g, "''")}', 'Coach', 'a-${randomBytes(8).toString("hex")}', ` +
      `${createdAt}, ${phoneE164 ? `'${phoneE164}'` : "NULL"}, ${isDeleting ? "now()" : "NULL"} ` +
      `FROM "User" WHERE "email" = '${email}'`,
  ];
  if (hasPaid) {
    const paidAt = `now() - interval '${String(Math.max(createdDaysAgo - 30, 0))} days'`;
    statements.push(
      `INSERT INTO "SubscriptionEntry" ("id", "professionalId", "kind", "submissionKey", "recordedAt", "plan", "months", "amountCentimes", "currency", "method", "receivedOn") ` +
        `VALUES (gen_random_uuid(), ${professional}, 'PAYMENT', gen_random_uuid(), ${paidAt}, 'WITH_VIDEO', 1, 1, 'MAD', 'CASH', (${paidAt})::date)`,
    );
  }
  if (phoneE164 && options.isPhoneProven) {
    statements.push(
      `UPDATE "User" SET "phoneNumber" = '${phoneE164}', "phoneNumberVerified" = true WHERE "email" = '${email}'`,
    );
  }
  if (isSuspendedManually) {
    statements.push(
      `INSERT INTO "SubscriptionSuspension" ("id", "professionalId", "reason") ` +
        `VALUES (gen_random_uuid(), ${professional}, 'Motif e2e')`,
    );
  }
  runSql(`${statements.join("; ")};`);
}
