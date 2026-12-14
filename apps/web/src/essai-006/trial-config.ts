/**
 * ESSAI JETABLE du ticket 006 : réglages lus dans l'environnement (saisis par le porteur chez Render).
 * Sans eux, les adresses de l'essai répondent « non configuré » (404 ou 503) : rien n'est actif par défaut.
 */
import { areVapidKeysWellFormed, type VapidKeys } from "./web-push-trial";

/** Identifiant de l'appli Android d'essai (doit être le `packageId` de `essais/006-android/twa-manifest.json`). */
export const TRIAL_ANDROID_PACKAGE = "ma.rendo.essai";

type Env = Record<string, string | undefined>;

/** Clés VAPID d'essai, ou `null` si absentes ou mal formées. */
export function readVapidKeys(env: Env = process.env): VapidKeys | null {
  const publicKey = env.VAPID_PUBLIC_KEY?.trim();
  const privateKey = env.VAPID_PRIVATE_KEY?.trim();
  if (!publicKey || !privateKey) return null;
  const keys = { publicKey, privateKey };
  return areVapidKeysWellFormed(keys) ? keys : null;
}

/** Empreinte SHA-256 d'un certificat de signature Android : 32 octets en hexadécimal, séparés par « : ». */
const CERT_FINGERPRINT = /^([0-9A-F]{2}:){31}[0-9A-F]{2}$/;

/** Empreintes du certificat de l'appli d'essai (une ou plusieurs, séparées par des virgules). */
export function readAndroidFingerprints(env: Env = process.env): string[] {
  return (env.ESSAI_ANDROID_SHA256 ?? "")
    .split(",")
    .map((value) => value.trim().toUpperCase())
    .filter((value) => CERT_FINGERPRINT.test(value));
}

/**
 * Contenu de `/.well-known/assetlinks.json` (Digital Asset Links) : il prouve que l'appli signée avec
 * ces certificats a le droit d'afficher ce site en plein écran (Trusted Web Activity).
 */
export function buildAssetLinks(fingerprints: string[]) {
  return [
    {
      relation: ["delegate_permission/common.handle_all_urls"],
      target: {
        namespace: "android_app",
        package_name: TRIAL_ANDROID_PACKAGE,
        sha256_cert_fingerprints: fingerprints,
      },
    },
  ];
}
