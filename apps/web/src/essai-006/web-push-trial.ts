/**
 * ESSAI JETABLE du ticket 006 : envoyer une notification Web Push « vide » (sans contenu chiffré).
 *
 * Le service worker de l'essai affiche un texte fixe à la réception : pas besoin de chiffrer un contenu,
 * donc pas besoin de la bibliothèque `web-push` (réservée à `@rdv/integrations`, ticket 024). Seule la
 * signature VAPID (un jeton JWT signé en ES256) est faite ici, avec le module `crypto` de Node.
 * Spécifications : RFC 8292 (VAPID) et RFC 8030 (Web Push).
 *
 * Tout ce dossier disparaît avec l'essai : rien ici n'est réutilisé tel quel au ticket 024.
 */
import { createPrivateKey, sign } from "node:crypto";

/** Services de notification des navigateurs acceptés (l'adresse vient du navigateur, donc du client). */
const ALLOWED_PUSH_HOSTS = [
  "fcm.googleapis.com", // Chrome, Android (dont l'appli Trusted Web Activity)
  "updates.push.services.mozilla.com", // Firefox
  "web.push.apple.com", // Safari
];
const ALLOWED_PUSH_HOST_SUFFIXES = [".notify.windows.com", ".push.apple.com"]; // Edge, Safari

/** Délais d'envoi proposés par la page d'essai, en secondes (le temps de fermer l'appli). */
export const TRIAL_DELAYS_SEC = [0, 30, 120] as const;
export type TrialDelaySec = (typeof TRIAL_DELAYS_SEC)[number];

/** Durée de vie du message chez le service de notification si le téléphone est injoignable. */
const PUSH_TTL_SEC = 600;

export function toBase64Url(bytes: Uint8Array): string {
  return Buffer.from(bytes).toString("base64url");
}

export function fromBase64Url(text: string): Buffer {
  return Buffer.from(text, "base64url");
}

/** Vrai si l'adresse est celle d'un service de notification connu, en HTTPS. */
export function isAllowedPushEndpoint(endpoint: string): boolean {
  let url: URL;
  try {
    url = new URL(endpoint);
  } catch {
    return false;
  }
  if (url.protocol !== "https:" || url.port !== "" || url.username !== "" || url.password !== "")
    return false;
  return (
    ALLOWED_PUSH_HOSTS.includes(url.hostname) ||
    ALLOWED_PUSH_HOST_SUFFIXES.some((suffix) => url.hostname.endsWith(suffix))
  );
}

export function isTrialDelaySec(value: unknown): value is TrialDelaySec {
  return TRIAL_DELAYS_SEC.some((delay) => delay === value);
}

export type VapidKeys = {
  /** Clé publique : point P-256 non compressé (65 octets), en base64url. */
  publicKey: string;
  /** Clé privée : scalaire P-256 (32 octets), en base64url. */
  privateKey: string;
};

/** Vrai si les deux clés ont la forme attendue (sans dire laquelle est fausse : rien de secret dans les journaux). */
export function areVapidKeysWellFormed(keys: VapidKeys): boolean {
  const publicKey = fromBase64Url(keys.publicKey);
  const privateKey = fromBase64Url(keys.privateKey);
  return publicKey.length === 65 && publicKey[0] === 0x04 && privateKey.length === 32;
}

/**
 * Jeton VAPID (RFC 8292) : JWT ES256 dont l'audience est l'origine du service de notification.
 * `subject` : adresse de contact (`mailto:` ou `https:`) que le service peut utiliser en cas d'abus.
 */
export function buildVapidJwt(
  keys: VapidKeys,
  endpoint: string,
  subject: string,
  nowSec: number = Math.floor(Date.now() / 1000),
): string {
  const publicKey = fromBase64Url(keys.publicKey);
  const privateKey = createPrivateKey({
    format: "jwk",
    key: {
      kty: "EC",
      crv: "P-256",
      d: keys.privateKey,
      x: toBase64Url(publicKey.subarray(1, 33)),
      y: toBase64Url(publicKey.subarray(33, 65)),
    },
  });
  const header = toBase64Url(Buffer.from(JSON.stringify({ typ: "JWT", alg: "ES256" })));
  const claims = { aud: new URL(endpoint).origin, exp: nowSec + 12 * 60 * 60, sub: subject };
  const payload = toBase64Url(Buffer.from(JSON.stringify(claims)));
  const signingInput = `${header}.${payload}`;
  // ES256 en JWT : signature brute r || s (64 octets), et non le format DER par défaut de Node.
  const signature = sign("sha256", Buffer.from(signingInput), { key: privateKey, dsaEncoding: "ieee-p1363" });
  return `${signingInput}.${toBase64Url(signature)}`;
}

/** Envoie une notification sans contenu ; renvoie le code HTTP du service de notification (201 = accepté). */
export async function sendEmptyPush(endpoint: string, keys: VapidKeys, subject: string): Promise<number> {
  const response = await fetch(endpoint, {
    method: "POST",
    headers: {
      Authorization: `vapid t=${buildVapidJwt(keys, endpoint, subject)}, k=${keys.publicKey}`,
      TTL: String(PUSH_TTL_SEC),
      Urgency: "high",
    },
    signal: AbortSignal.timeout(10_000),
  });
  return response.status;
}
