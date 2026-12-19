import type { PushSubscriptionInput } from "@rdv/db";
import { isAllowedPushEndpoint, isValidPushAuthSecret, isValidPushPublicKey } from "@rdv/integrations";

/**
 * Abonnement envoyé par le navigateur (`PushSubscription.toJSON()` : `{ endpoint, keys: { p256dh, auth } }`), lu
 * avec méfiance (ticket 024 ; avis de l'architecte, partie 3.2) : adresse d'un service de notification connu, en
 * HTTPS, et clés de la bonne taille. Sinon `null` : rien n'est enregistré.
 */
export function readPushSubscriptionInput(input: unknown): PushSubscriptionInput | null {
  if (typeof input !== "object" || input === null) return null;
  const { endpoint, keys } = input as { endpoint?: unknown; keys?: unknown };
  if (typeof endpoint !== "string" || !isAllowedPushEndpoint(endpoint)) return null;
  if (typeof keys !== "object" || keys === null) return null;
  const { p256dh, auth } = keys as { p256dh?: unknown; auth?: unknown };
  if (typeof p256dh !== "string" || !isValidPushPublicKey(p256dh)) return null;
  if (typeof auth !== "string" || !isValidPushAuthSecret(auth)) return null;
  return { endpoint, p256dh, auth };
}
