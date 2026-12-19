/**
 * Lien vérifié entre le site et l'appli Android (ticket 025 ; ADR 009 ; avis de l'architecte du 2026-12-19,
 * partie 2.3) : `/.well-known/assetlinks.json` (Digital Asset Links) dit à Android que l'appli `ma.rendo.app`,
 * signée par ces certificats, a le droit d'afficher le site en plein écran, sans barre d'adresse (Trusted Web
 * Activity). Sans ce fichier, l'appli s'ouvre quand même, mais avec une barre d'adresse en haut.
 *
 * Les empreintes ne sont **pas** écrites dans le dépôt : elles sont lues dans le réglage `ANDROID_CERT_SHA256`, saisi
 * par le porteur chez l'hébergeur (empreinte de sa clé de signature, puis, au ticket 026, celle de la clé du Play
 * Store), séparées par des virgules. Une empreinte est publique (ce n'est pas un secret), mais elle dépend de la clé
 * du porteur.
 */

/**
 * Identifiant de l'appli Android : même valeur que `packageId` de `apps/android/twa-manifest.json` (vérifié par
 * `android-asset-links.test.ts`). Public et **définitif après la première mise en ligne sur le Play Store** : une
 * constante, jamais un réglage.
 */
export const ANDROID_PACKAGE_ID = "ma.rendo.app";

type Environment = Readonly<Record<string, string | undefined>>;

/** Empreinte SHA-256 d'un certificat de signature : 32 octets en hexadécimal majuscule, séparés par « : ». */
const CERT_FINGERPRINT = /^([0-9A-F]{2}:){31}[0-9A-F]{2}$/;

export interface AndroidFingerprints {
  /** Empreintes valides, en majuscules, sans doublon, dans l'ordre du réglage. */
  fingerprints: string[];
  /** Nombre de morceaux du réglage écartés parce que mal écrits (pour l'avertissement au journal). */
  invalidCount: number;
}

/** Empreintes du réglage `ANDROID_CERT_SHA256` (une ou plusieurs, séparées par des virgules). */
export function readAndroidFingerprints(environment: Environment = process.env): AndroidFingerprints {
  const parts = (environment.ANDROID_CERT_SHA256 ?? "")
    .split(",")
    .map((part) => part.trim().toUpperCase())
    .filter((part) => part !== "");
  const valid = parts.filter((part) => CERT_FINGERPRINT.test(part));
  return { fingerprints: [...new Set(valid)], invalidCount: parts.length - valid.length };
}

export interface AssetLinkStatement {
  relation: ["delegate_permission/common.handle_all_urls"];
  target: { namespace: "android_app"; package_name: string; sha256_cert_fingerprints: string[] };
}

/** Contenu de `/.well-known/assetlinks.json` pour ces empreintes. */
export function buildAssetLinks(fingerprints: string[]): AssetLinkStatement[] {
  return [
    {
      relation: ["delegate_permission/common.handle_all_urls"],
      target: {
        namespace: "android_app",
        package_name: ANDROID_PACKAGE_ID,
        sha256_cert_fingerprints: fingerprints,
      },
    },
  ];
}

/**
 * Réponse de `/.well-known/assetlinks.json` : le fichier en `application/json` si le réglage contient au moins une
 * empreinte valide ; sinon 404 et un avertissement au journal (l'appli s'ouvrirait avec une barre d'adresse). Une
 * empreinte mal écrite à côté d'une bonne est ignorée, avec un avertissement. Le journal ne recopie jamais la
 * valeur du réglage.
 */
export function buildAssetLinksResponse(
  environment: Environment = process.env,
  warn: (message: string) => void = console.warn,
): Response {
  const { fingerprints, invalidCount } = readAndroidFingerprints(environment);
  if (invalidCount > 0) {
    warn(
      `ANDROID_CERT_SHA256 : ${invalidCount} empreinte(s) mal écrite(s) ignorée(s) (attendu : 32 paires de caractères hexadécimaux séparées par « : »).`,
    );
  }
  // Pas de cache long : une empreinte ajoutée (clé du Play Store, ticket 026) doit être vue vite par Android.
  const headers = { "Cache-Control": "public, max-age=300" };
  if (fingerprints.length === 0) {
    warn("ANDROID_CERT_SHA256 absent ou sans empreinte valide : /.well-known/assetlinks.json répond 404.");
    return new Response("Not found", { status: 404, headers });
  }
  return Response.json(buildAssetLinks(fingerprints), { headers });
}
