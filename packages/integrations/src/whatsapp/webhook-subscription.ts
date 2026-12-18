/**
 * Vérification de l'abonnement au webhook WhatsApp (ticket 021-d, CA1 ; architecture, partie 9.3).
 *
 * Quand on déclare l'adresse du webhook dans l'appli Meta, Meta l'appelle une fois en `GET` avec
 * `hub.mode=subscribe`, `hub.verify_token` (la valeur saisie dans l'appli Meta, notre `WHATSAPP_VERIFY_TOKEN`) et
 * `hub.challenge` ; il faut renvoyer `hub.challenge` tel quel avec le code 200, sinon refuser. Documentation
 * officielle (page lue au ticket 021-a, le 2026-12-16) :
 * https://developers.facebook.com/documentation/business-messaging/whatsapp/webhooks/create-webhook-endpoint
 */
import { createHash, timingSafeEqual } from "node:crypto";

/** Le défi renvoyé : un nombre chez Meta ; on n'écrit jamais en retour un texte quelconque venu de la requête. */
const CHALLENGE_PATTERN = /^[A-Za-z0-9_-]{1,200}$/;

/**
 * Défi à renvoyer si la demande d'abonnement est juste, sinon `null` (réponse 403). Sans jeton configuré, tout est
 * refusé. Le jeton est comparé à temps constant.
 */
export function readWhatsAppSubscriptionChallenge(
  params: URLSearchParams,
  verifyToken: string,
): string | null {
  if (!verifyToken) return null;
  if (params.get("hub.mode") !== "subscribe") return null;
  const received = params.get("hub.verify_token");
  const challenge = params.get("hub.challenge");
  if (!received || !challenge || !CHALLENGE_PATTERN.test(challenge)) return null;
  // Empreintes de même longueur : la comparaison ne révèle ni la longueur ni le début du jeton.
  const isSameToken = timingSafeEqual(sha256(received), sha256(verifyToken));
  return isSameToken ? challenge : null;
}

function sha256(value: string): Buffer {
  return createHash("sha256").update(value, "utf8").digest();
}
