/**
 * Signature des webhooks WhatsApp (ADR 004 ; architecture, partie 9.3 ; ticket 021-a, CA4).
 *
 * Meta signe chaque requête : en-tête `X-Hub-Signature-256: sha256=<empreinte>`, où l'empreinte est le
 * HMAC-SHA256 du **corps brut** de la requête, calculé avec la clé secrète de l'appli Meta (variable
 * `WHATSAPP_APP_SECRET`). Documentation officielle lue le 2026-12-16 :
 * https://developers.facebook.com/documentation/business-messaging/whatsapp/webhooks/create-webhook-endpoint
 *
 * Le corps doit être lu tel quel, **avant** toute lecture JSON : un espace de plus et la signature change.
 */
import { createHmac, timingSafeEqual } from "node:crypto";

/** Nom de l'en-tête porteur de la signature (Node et Next.js le rendent en minuscules). */
export const WHATSAPP_SIGNATURE_HEADER = "x-hub-signature-256";

const SIGNATURE_PREFIX = "sha256=";
const HEX_SHA256 = /^[0-9a-f]{64}$/i;

/** Vrai seulement si la signature est présente, bien formée et juste pour ce corps et cette clé. */
export function isValidWhatsAppSignature(
  rawBody: string | Uint8Array,
  signatureHeader: string | null | undefined,
  appSecret: string,
): boolean {
  // Sans clé, toute « signature » se calculerait avec une clé vide : on refuse tout.
  if (!appSecret || !signatureHeader) return false;
  const header = signatureHeader.trim();
  if (!header.startsWith(SIGNATURE_PREFIX)) return false;
  const received = header.slice(SIGNATURE_PREFIX.length);
  if (!HEX_SHA256.test(received)) return false;

  const expected = createHmac("sha256", appSecret).update(rawBody).digest();
  // Comparaison à temps constant : ne pas révéler par la durée combien d'octets sont justes.
  return timingSafeEqual(expected, Buffer.from(received, "hex"));
}

/** Signature que Meta enverrait pour ce corps : pour les tests et la recette (faux webhooks signés). */
export function signWhatsAppWebhookBody(rawBody: string | Uint8Array, appSecret: string): string {
  return `${SIGNATURE_PREFIX}${createHmac("sha256", appSecret).update(rawBody).digest("hex")}`;
}
