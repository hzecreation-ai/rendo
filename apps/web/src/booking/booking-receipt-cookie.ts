import { createHmac, timingSafeEqual } from "node:crypto";
import { CLIENT_LOGIN_PATH } from "../auth/paths";

/**
 * Témoins (cookies) signés qui désignent un rendez-vous, posés et relus par le serveur seul (architecture, partie
 * 9.3). Rien dans l'adresse des pages, rien de personnel dans le témoin.
 *
 * Valeur : `{appointmentId}.{expiresAtMs}.{signature}`, signature HMAC-SHA-256 avec une clé tirée de
 * `BETTER_AUTH_SECRET` et d'un préfixe propre à chaque sorte de témoin : l'un ne vaut jamais pour l'autre. Ni nom ni
 * numéro : seul le serveur, qui a la clé, peut l'utiliser.
 */
export interface SignedReceiptKind {
  /** Préfixe de la clé : une signature de cette sorte de témoin ne vaut pour rien d'autre. */
  keyPrefix: string;
  /** Durée de validité, bornée par la signature. */
  ttlMs: number;
}

/**
 * Témoin de réservation de la page C3 « Rendez-vous réservé » (ticket 015 ; réponse de l'architecte du 2026-12-15,
 * question 2) : la page retrouve la réservation par ce témoin, le temps de la visite, une heure au plus.
 */
export const BOOKING_RECEIPT_COOKIE = "rdv_booking";
export const BOOKING_RECEIPT: SignedReceiptKind = { keyPrefix: "booking-receipt:", ttlMs: 60 * 60 * 1000 };

/**
 * Témoin de préremplissage de C6 (ticket 027-x) : posé par « Créer mon compte » de C3, il permet à `/connexion`
 * d'écrire le numéro de la réservation dans le champ, 10 minutes au plus. Il ne prouve rien : seul un code reçu sur
 * WhatsApp relie des rendez-vous au compte.
 */
export const LOGIN_PREFILL_COOKIE = "rdv_login_prefill";
export const LOGIN_PREFILL: SignedReceiptKind = { keyPrefix: "login-prefill:", ttlMs: 10 * 60 * 1000 };

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function sign(kind: SignedReceiptKind, payload: string, secret: string): string {
  return createHmac("sha256", `${kind.keyPrefix}${secret}`).update(payload).digest("base64url");
}

/** Valeur du témoin de cette sorte pour ce rendez-vous, valable `kind.ttlMs` à partir de `now`. */
export function createSignedReceipt(
  kind: SignedReceiptKind,
  appointmentId: string,
  now: Date,
  secret: string,
): string {
  const payload = `${appointmentId}.${now.getTime() + kind.ttlMs}`;
  return `${payload}.${sign(kind, payload, secret)}`;
}

/**
 * Identifiant du rendez-vous d'un témoin valable de cette sorte (signature juste, heure non dépassée), sinon `null`
 * (absent, abîmé, faux, expiré, d'une autre sorte).
 */
export function readSignedReceipt(
  kind: SignedReceiptKind,
  value: string | undefined,
  now: Date,
  secret: string,
): string | null {
  if (!value || value.length > 200) return null;
  const parts = value.split(".");
  if (parts.length !== 3) return null;
  const [appointmentId = "", expiresAtText = "", signature = ""] = parts;
  if (!UUID_PATTERN.test(appointmentId) || !/^\d{1,15}$/.test(expiresAtText)) return null;
  const expected = Buffer.from(sign(kind, `${appointmentId}.${expiresAtText}`, secret));
  const received = Buffer.from(signature);
  if (expected.length !== received.length || !timingSafeEqual(expected, received)) return null;
  return Number(expiresAtText) > now.getTime() ? appointmentId : null;
}

/**
 * Réglages du témoin de réservation : `HttpOnly`, `SameSite=Lax`, limité aux pages de ce professionnel
 * (`Path=/{slug}`), effacé après une heure, comme le dit la page « Confidentialité » ; la signature refuse de toute
 * façon un témoin plus vieux. `Secure` quand le site est servi en HTTPS (pas sur un poste local en HTTP).
 */
export function bookingReceiptCookieOptions(slug: string, isSecure: boolean) {
  return {
    httpOnly: true,
    sameSite: "lax" as const,
    path: `/${slug}`,
    secure: isSecure,
    maxAge: BOOKING_RECEIPT.ttlMs / 1000,
  };
}

/** Réglages du témoin de préremplissage : les mêmes, limité à C6 (`Path=/connexion`) et effacé après 10 minutes. */
export function loginPrefillCookieOptions(isSecure: boolean) {
  return {
    httpOnly: true,
    sameSite: "lax" as const,
    path: CLIENT_LOGIN_PATH,
    secure: isSecure,
    maxAge: LOGIN_PREFILL.ttlMs / 1000,
  };
}

/** Témoin de préremplissage à effacer (`cookies().delete(…)`) : même nom et même chemin que celui qui a été posé. */
export const LOGIN_PREFILL_COOKIE_TO_DELETE = { name: LOGIN_PREFILL_COOKIE, path: CLIENT_LOGIN_PATH };
