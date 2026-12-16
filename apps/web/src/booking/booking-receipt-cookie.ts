import { createHmac, timingSafeEqual } from "node:crypto";

/**
 * Témoin (cookie) de réservation de la page C3 « Rendez-vous réservé » (ticket 015 ; réponse de l'architecte du
 * 2026-12-15, question 2 ; architecture, partie 9.3). Rien dans l'adresse de C3 : la page retrouve la réservation
 * par ce témoin, posé par le serveur quand la réservation réussit.
 *
 * Valeur : `{appointmentId}.{expiresAtMs}.{signature}`, signature HMAC-SHA-256 avec une clé tirée de
 * `BETTER_AUTH_SECRET` et d'un préfixe propre. Ni nom ni numéro : seul le serveur, qui a la clé, peut l'utiliser.
 */

export const BOOKING_RECEIPT_COOKIE = "rdv_booking";

/** Durée de validité du témoin : le temps de la visite, une heure au plus. */
export const BOOKING_RECEIPT_TTL_MS = 60 * 60 * 1000;

/** Préfixe de la clé : une signature de ce témoin ne vaut pour rien d'autre. */
const KEY_PREFIX = "booking-receipt:";

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function sign(payload: string, secret: string): string {
  return createHmac("sha256", `${KEY_PREFIX}${secret}`).update(payload).digest("base64url");
}

/** Valeur du témoin pour ce rendez-vous, valable une heure à partir de `now`. */
export function createBookingReceipt(appointmentId: string, now: Date, secret: string): string {
  const payload = `${appointmentId}.${now.getTime() + BOOKING_RECEIPT_TTL_MS}`;
  return `${payload}.${sign(payload, secret)}`;
}

/**
 * Identifiant du rendez-vous d'un témoin valable (signature juste, heure non dépassée), sinon `null` (absent,
 * abîmé, faux, expiré).
 */
export function readBookingReceipt(value: string | undefined, now: Date, secret: string): string | null {
  if (!value || value.length > 200) return null;
  const parts = value.split(".");
  if (parts.length !== 3) return null;
  const [appointmentId = "", expiresAtText = "", signature = ""] = parts;
  if (!UUID_PATTERN.test(appointmentId) || !/^\d{1,15}$/.test(expiresAtText)) return null;
  const expected = Buffer.from(sign(`${appointmentId}.${expiresAtText}`, secret));
  const received = Buffer.from(signature);
  if (expected.length !== received.length || !timingSafeEqual(expected, received)) return null;
  return Number(expiresAtText) > now.getTime() ? appointmentId : null;
}

/**
 * Réglages du témoin : `HttpOnly`, `SameSite=Lax`, limité aux pages de ce professionnel (`Path=/{slug}`), sans
 * durée (effacé à la fermeture du navigateur ; la signature borne de toute façon sa durée). `Secure` quand le site
 * est servi en HTTPS (pas sur un poste local en HTTP).
 */
export function bookingReceiptCookieOptions(slug: string, isSecure: boolean) {
  return { httpOnly: true, sameSite: "lax" as const, path: `/${slug}`, secure: isSecure };
}
