import { createHash } from "node:crypto";

/**
 * Forme d'un jeton de lien personnel reçu dans l'adresse (`/rdv/{jeton}`, `/visio/{jeton}`) : caractères d'adresse
 * sûrs (base64url), longueur raisonnable. Un jeton de 128 bits encodé en base64url fait 22 caractères
 * (architecture, partie 9.3 ; ticket 021-b, CA1).
 */
const ACCESS_TOKEN_PATTERN = /^[A-Za-z0-9_-]{16,128}$/;

/**
 * Hash d'un jeton de lien personnel, tel qu'il est rangé dans `AccessLink.tokenHash` (seul le hash est gardé),
 * ou `null` si le texte reçu ne peut pas être un jeton (la base n'est alors pas interrogée).
 *
 * Posé au ticket 032-b pour retrouver le thème du professionnel d'un lien personnel ; le ticket 021-b, qui crée
 * les jetons, reprend cette fonction (ou la remplace partout, lecture du thème comprise).
 */
export function hashAccessToken(token: string): string | null {
  if (!ACCESS_TOKEN_PATTERN.test(token)) return null;
  return createHash("sha256").update(token, "utf8").digest("base64url");
}
