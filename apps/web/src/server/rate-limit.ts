import { createHmac } from "node:crypto";
import { type DbClient, incrementRateLimitCounter, readRateLimitCounter } from "@rdv/db";
import {
  type RateLimitDecision,
  type RateLimitRule,
  decideRateLimit,
  rateLimitWindowEnd,
  rateLimitWindowStart,
} from "@rdv/domain";

/**
 * Limitation de débit réutilisable (ticket 008, CA6 ; architecture, partie 9.3). Exemple :
 * `await consumeRateLimit(db, hashKey, PRO_LOGIN_RATE_LIMITS.sendCodePerEmail, email)`.
 *
 * Le sujet (adresse e-mail, adresse IP, numéro…) n'est jamais gardé en clair : la base ne reçoit que son
 * empreinte HMAC-SHA-256, avec une clé du serveur (une simple empreinte d'adresse IP se retrouverait en
 * essayant toutes les adresses).
 */
export async function consumeRateLimit(
  db: DbClient,
  hashKey: string,
  rule: RateLimitRule,
  subject: string,
  now: Date = new Date(),
): Promise<RateLimitDecision & { count: number }> {
  const count = await incrementRateLimitCounter(db, {
    key: rateLimitKey(hashKey, rule, subject),
    windowStart: rateLimitWindowStart(now, rule),
    expiresAt: rateLimitWindowEnd(now, rule),
  });
  // `count` : total de la fenêtre, action comprise (alertes du plafond général des codes WhatsApp, ticket 027-a).
  return { ...decideRateLimit(count, now, rule), count };
}

/**
 * Total de la fenêtre en cours pour la règle et le sujet donnés, **sans compter d'action** (ticket 040-a, CA7 bis :
 * la garde des pages du professionnel regarde si le plafond général des codes WhatsApp est atteint).
 */
export async function readRateLimitCount(
  db: DbClient,
  hashKey: string,
  rule: RateLimitRule,
  subject: string,
  now: Date = new Date(),
): Promise<number> {
  return readRateLimitCounter(db, {
    key: rateLimitKey(hashKey, rule, subject),
    windowStart: rateLimitWindowStart(now, rule),
  });
}

/** Clé du compteur : nom de la règle et empreinte du sujet. */
export function rateLimitKey(hashKey: string, rule: RateLimitRule, subject: string): string {
  return `${rule.name}:${createHmac("sha256", hashKey).update(subject).digest("base64url")}`;
}

/**
 * Clé des empreintes : celle de la connexion (`BETTER_AUTH_SECRET`). Sur un poste de développement ou en test
 * sans cette variable, une clé fixe sans valeur secrète ; jamais en production.
 */
export function rateLimitHashKey(env: Record<string, string | undefined>): string {
  if (env.BETTER_AUTH_SECRET) return env.BETTER_AUTH_SECRET;
  if (env.NODE_ENV === "production") {
    throw new Error("BETTER_AUTH_SECRET n'est pas définie (voir .env.example).");
  }
  return "rdv-local-rate-limit-key";
}
