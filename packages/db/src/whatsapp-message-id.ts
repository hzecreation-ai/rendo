import { createHmac } from "node:crypto";

/**
 * Empreinte d'un identifiant de message ou d'événement WhatsApp (BUG-031, décision de l'architecte du 2026-12-24).
 * L'identifiant de Meta (`wamid.…`) contient un numéro de téléphone lisible en base64 : partout où il survivrait au
 * client ou se trouverait sans lui (`ProcessedWebhook.externalId`, `AuthCodeMessage.waMessageId`,
 * `UsageEvent.refId` d'un code de connexion), la base ne reçoit que cette empreinte.
 *
 * HMAC-SHA-256 de l'identifiant complet, en base64url, avec une clé réservée à cet usage (préfixe
 * `whatsapp-message-id:`). Même entrée, même empreinte : l'idempotence et la recherche par égalité marchent encore.
 * `hashKey` est donnée par l'appelant (`rateLimitHashKey` dans `apps/web`) : ce module ne lit aucune variable
 * d'environnement. L'envoi d'un code et le webhook doivent passer la même, sinon l'état du code n'est pas retrouvé.
 */
export function hashWhatsAppMessageId(hashKey: string, id: string): string {
  return createHmac("sha256", `whatsapp-message-id:${hashKey}`).update(id).digest("base64url");
}
