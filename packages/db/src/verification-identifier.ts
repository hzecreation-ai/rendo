import { createHmac } from "node:crypto";

/**
 * Empreinte des identifiants de `Verification` qui portent un numéro (ADR 005, complément 3 ; ticket 027-a, décision
 * de l'architecte du 2026-12-19) : le plugin « numéro de téléphone » de Better Auth range le code en clair cinq
 * minutes ; sans le numéro à côté, un code lu dans une copie de la base n'ouvre plus rien.
 *
 * HMAC-SHA-256 de l'identifiant complet (préfixe compris), avec une clé tirée de `BETTER_AUTH_SECRET` et réservée à
 * cet usage (préfixe `verification-id:`), en base64url. Sans secret : clé fixe sur un poste ou en test, refus en
 * production (même règle que `rateLimitHashKey`). Branché dans `auth.ts` (`apps/web`) pour les préfixes
 * `phone-number-otp-` et `phone-number-reset-` du plugin ; les autres identifiants restent en clair.
 *
 * Rangé dans `@rdv/db` (BUG-019, ticket 027-c) : l'effacement d'un compte doit recalculer la même empreinte, dans
 * l'application web (suppression du compte client) comme dans la tâche planifiée (effacement du compte du
 * professionnel). La clé reste donnée par l'appelant : ce module ne lit aucune variable d'environnement.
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

/** Calcul de l'empreinte d'un identifiant, tel que `auth.ts` le range (`VerificationIdentifierHasher.hash`). */
export type HashVerificationIdentifier = (identifier: string) => Promise<string>;

/**
 * Identifiants de `Verification` (codes de connexion en attente) liés à une adresse et à des numéros, tels que
 * Better Auth 1.7 les écrit (BUG-019) :
 * - plugin « code par e-mail » : `<type>-otp-<adresse>`, en clair (et l'adresse seule, forme ancienne) ;
 * - plugin « numéro de téléphone » : `phone-number-otp-<numéro>` et `phone-number-reset-<numéro>`, rangés sous leur
 *   **empreinte** (préfixes lus dans `better-auth/dist/plugins/phone-number/routes.mjs`).
 * Le changement d'adresse porte l'identifiant du compte (`change-email-otp-<id>:`), cherché à part par l'appelant.
 */
export async function loginCodeIdentifiersOf(
  email: string | null,
  phoneNumbers: readonly string[],
  hashIdentifier: HashVerificationIdentifier,
): Promise<string[]> {
  const emailIdentifiers = email
    ? [email, `sign-in-otp-${email}`, `email-verification-otp-${email}`, `forget-password-otp-${email}`]
    : [];
  const phoneIdentifiers = await Promise.all(
    phoneNumbers.flatMap((phone) => [
      hashIdentifier(`phone-number-otp-${phone}`),
      hashIdentifier(`phone-number-reset-${phone}`),
    ]),
  );
  return [...emailIdentifiers, ...phoneIdentifiers];
}
