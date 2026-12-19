/**
 * Adresses d'abonnement acceptées (ticket 024 ; avis de l'architecte du 2026-12-19, partie 3.2) : l'adresse vient
 * du navigateur, donc de quelqu'un qu'on ne contrôle pas. Le serveur n'enverra jamais rien ailleurs que chez les
 * services de notification connus, en HTTPS, sans port ni identifiants :
 * - Google (Chrome, Edge sur Android, appli Android) : `fcm.googleapis.com` ;
 * - Mozilla (Firefox) : `updates.push.services.mozilla.com` ;
 * - Apple (Safari, iPhone) : `web.push.apple.com` ;
 * - Microsoft (Edge sur ordinateur) : `*.notify.windows.com`.
 */
const ALLOWED_PUSH_HOSTS: readonly string[] = [
  "fcm.googleapis.com",
  "updates.push.services.mozilla.com",
  "web.push.apple.com",
];
const ALLOWED_PUSH_HOST_SUFFIXES: readonly string[] = [".notify.windows.com"];

/** Longueur maximale d'une adresse d'abonnement acceptée (les vraies font 200 à 500 caractères). */
export const PUSH_ENDPOINT_MAX_LENGTH = 1024;

/** Vrai si l'adresse est celle d'un service de notification connu, en HTTPS. */
export function isAllowedPushEndpoint(endpoint: string): boolean {
  if (endpoint.length > PUSH_ENDPOINT_MAX_LENGTH) return false;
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
    ALLOWED_PUSH_HOST_SUFFIXES.some(
      (suffix) => url.hostname.endsWith(suffix) && url.hostname.length > suffix.length,
    )
  );
}

const BASE64URL = /^[A-Za-z0-9_-]+={0,2}$/;

/** Taille en octets d'un texte base64url bien formé, ou `null`. */
function base64UrlByteLength(value: string): number | null {
  if (!BASE64URL.test(value)) return null;
  const unpadded = value.replace(/=+$/, "");
  if (unpadded.length % 4 === 1) return null;
  return Math.floor((unpadded.length * 3) / 4);
}

/** Clé publique de l'appareil : point P-256 non compressé, 65 octets. */
export function isValidPushPublicKey(value: string): boolean {
  return base64UrlByteLength(value) === 65;
}

/** Secret d'authentification de l'appareil : 16 octets. */
export function isValidPushAuthSecret(value: string): boolean {
  return base64UrlByteLength(value) === 16;
}
