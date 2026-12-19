import { createECDH } from "node:crypto";

/**
 * Clés VAPID (norme RFC 8292) : la paire de clés qui prouve aux services de notification que c'est bien notre site
 * qui envoie (ticket 024 ; avis de l'architecte du 2026-12-19, partie 3.1). Saisies par le porteur chez l'hébergeur
 * (`VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`), une paire par environnement, **jamais changées en service** : tous les
 * abonnements deviendraient inutilisables.
 *
 * Le paquet ne lit pas lui-même les variables d'environnement : l'appli les passe.
 */
export interface VapidConfig {
  /** Clé publique : point P-256 non compressé (65 octets), en base64url ; donnée au navigateur. */
  publicKey: string;
  /** Clé privée : scalaire P-256 (32 octets), en base64url. Secrète. */
  privateKey: string;
  /** Contact donné aux services (`subject`) : l'adresse `https://` du site, jamais une adresse e-mail. */
  subject: string;
}

/**
 * Pourquoi les notifications ne sont pas disponibles (pour le journal ; jamais la valeur d'une clé) :
 * - `MISSING` : une des deux clés n'est pas posée (cas normal en local et en test) ;
 * - `MALFORMED` : une clé n'a pas la bonne forme ;
 * - `MISMATCH` : la clé publique ne correspond pas à la clé privée ;
 * - `BAD_SUBJECT` : l'adresse du site n'est pas en `https://` (Apple et la bibliothèque la refusent) ;
 * - `BAD_MODE` : `PUSH_MODE` a une valeur inconnue (posé par `createPushSetup`, jamais par la lecture des clés).
 */
export type VapidConfigProblem = "MISSING" | "MALFORMED" | "MISMATCH" | "BAD_SUBJECT" | "BAD_MODE";

export type VapidConfigResult =
  { ok: true; config: VapidConfig } | { ok: false; problem: VapidConfigProblem };

const BASE64URL = /^[A-Za-z0-9_-]+$/;

function decode(value: string): Buffer | null {
  return BASE64URL.test(value) ? Buffer.from(value, "base64url") : null;
}

/**
 * Lit et vérifie les clés (calcul local : la clé publique doit être celle de la clé privée). Espaces et retours à
 * la ligne autour tolérés (collage depuis un fichier).
 */
export function readVapidConfig(input: {
  publicKey: string | undefined;
  privateKey: string | undefined;
  subject: string;
  /** Faux si les envois sont simulés (`PUSH_MODE=fake`, tests) : l’adresse locale `http://localhost` est alors permise. */
  isHttpsSubjectRequired?: boolean;
}): VapidConfigResult {
  const publicKey = input.publicKey?.trim() ?? "";
  const privateKey = input.privateKey?.trim() ?? "";
  if (publicKey === "" || privateKey === "") return { ok: false, problem: "MISSING" };

  const publicBytes = decode(publicKey);
  const privateBytes = decode(privateKey);
  if (publicBytes?.length !== 65 || publicBytes[0] !== 0x04 || privateBytes?.length !== 32) {
    return { ok: false, problem: "MALFORMED" };
  }
  try {
    const ecdh = createECDH("prime256v1");
    ecdh.setPrivateKey(privateBytes);
    if (!ecdh.getPublicKey().equals(publicBytes)) return { ok: false, problem: "MISMATCH" };
  } catch {
    return { ok: false, problem: "MALFORMED" };
  }

  let subjectUrl: URL;
  try {
    subjectUrl = new URL(input.subject);
  } catch {
    return { ok: false, problem: "BAD_SUBJECT" };
  }
  const isHttpsSubjectRequired = input.isHttpsSubjectRequired ?? true;
  if (isHttpsSubjectRequired && (subjectUrl.protocol !== "https:" || subjectUrl.hostname === "localhost")) {
    return { ok: false, problem: "BAD_SUBJECT" };
  }
  return { ok: true, config: { publicKey, privateKey, subject: subjectUrl.origin } };
}

/** Tire une paire de clés au hasard (tests seulement ; le porteur utilise le script du dépôt, sans affichage). */
export function generateVapidKeyPair(): { publicKey: string; privateKey: string } {
  const ecdh = createECDH("prime256v1");
  ecdh.generateKeys();
  return {
    publicKey: ecdh.getPublicKey().toString("base64url"),
    // La clé privée peut perdre ses zéros de tête : toujours 32 octets.
    privateKey: Buffer.concat([Buffer.alloc(32), ecdh.getPrivateKey()])
      .subarray(-32)
      .toString("base64url"),
  };
}
