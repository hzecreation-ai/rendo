import { createHmac } from "node:crypto";
import { type DbClient, findAuthCodeMessageState, findLatestAuthCodeMessageState } from "@rdv/db";
import { type AuthCodeDelivery, authCodeDeliveryOf } from "@rdv/domain";

/**
 * État d'envoi des codes WhatsApp, côté serveur (ticket 027-f ; avis de l'architecte du 2026-12-19, partie 2).
 * Commun à tous les écrans du code (C6 aujourd'hui ; C7 « ajouter le numéro », P1, P2, P9 ensuite).
 */

/**
 * Empreinte du numéro gardée dans `AuthCodeMessage.phoneKey` : HMAC-SHA-256 du numéro E.164, avec la clé des
 * compteurs de débit (`rateLimitHashKey`, tirée de `BETTER_AUTH_SECRET`) et un préfixe propre à cet usage, comme
 * `verification-id:` (ADR 005, complément 3). Jamais le numéro en clair ; on ne le retrouve pas sans la clé.
 */
export function authCodePhoneKey(hashKey: string, phoneE164: string): string {
  return createHmac("sha256", `auth-code-phone:${hashKey}`).update(phoneE164).digest("base64url");
}

/**
 * Ce que l'écran du code peut savoir d'un envoi, par son identifiant opaque (CA3) : un état, rien d'autre. Un
 * identifiant deviné, mal formé ou expiré donne `UNKNOWN`, sans dire lequel.
 */
export async function readWhatsAppCodeDelivery(
  db: DbClient,
  deliveryId: string,
  now: Date,
): Promise<AuthCodeDelivery> {
  return authCodeDeliveryOf(await findAuthCodeMessageState(db, deliveryId, now));
}

/** Vrai si le dernier code de ce numéro (par son empreinte) a échoué en 131026 dans les 24 heures (CA4). */
export async function isLastCodeNotOnWhatsApp(db: DbClient, phoneKey: string, now: Date): Promise<boolean> {
  return authCodeDeliveryOf(await findLatestAuthCodeMessageState(db, phoneKey, now)) === "NO_WHATSAPP";
}
