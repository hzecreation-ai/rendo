import { createHmac } from "node:crypto";

/**
 * Empreinte des identifiants de `Verification` qui portent un numéro (ADR 005, complément 3 ; ticket 027-a, décision
 * de l'architecte du 2026-12-19) : le plugin « numéro de téléphone » de Better Auth range le code en clair cinq
 * minutes ; sans le numéro à côté, un code lu dans une copie de la base n'ouvre plus rien.
 *
 * HMAC-SHA-256 de l'identifiant complet (préfixe compris), avec une clé tirée de `BETTER_AUTH_SECRET` et réservée à
 * cet usage (préfixe `verification-id:`), en base64url. Sans secret : clé fixe sur un poste ou en test, refus en
 * production (même règle que `rateLimitHashKey`). Branché dans `auth.ts` pour les préfixes `phone-number-otp-` et
 * `phone-number-reset-` du plugin ; les autres identifiants restent en clair.
 */
const LOCAL_SECRET = "rdv-local-verification-key";

export interface VerificationIdentifierHasher {
  /** Asynchrone : forme demandée par Better Auth (`StoreIdentifierOption`). */
  hash(identifier: string): Promise<string>;
}

export function verificationIdentifierHasher(
  env: Record<string, string | undefined>,
): VerificationIdentifierHasher {
  let secret = env.BETTER_AUTH_SECRET;
  if (!secret) {
    if (env.NODE_ENV === "production") {
      throw new Error("BETTER_AUTH_SECRET n'est pas définie (voir .env.example).");
    }
    secret = LOCAL_SECRET;
  }
  const key = `verification-id:${secret}`;
  return {
    hash: async (identifier) => createHmac("sha256", key).update(identifier).digest("base64url"),
  };
}
