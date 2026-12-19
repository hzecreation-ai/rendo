import { safeReturnPath } from "../i18n/return-path";
import { CLIENT_HOME_PATH, CLIENT_LOGIN_PATH } from "./paths";

/**
 * Retour après la connexion du client (ticket 027-a ; avis de l'architecte du 2026-12-19, partie 1) : C6 accepte
 * `?retour=` **seulement** pour « Mes rendez-vous » (`/mes-rendez-vous` et ses sous-adresses), même règle que
 * `safeProReturnPath` (jamais un autre site, aucun caractère de contrôle, 300 caractères au plus). Sinon C7.
 */
export const CLIENT_RETURN_PARAM = "retour";

const CLIENT_RETURN_MAX_LENGTH = 300;

/** Adresse de retour acceptée, ou `null`. */
export function safeClientReturnPath(value: unknown): string | null {
  if (typeof value !== "string" || value.length > CLIENT_RETURN_MAX_LENGTH) return null;
  // `%2e%2e` vaut « .. » pour le navigateur : refusé comme « /.. » (passe revue + QA du 2026-12-19).
  if (value.includes("\\") || value.includes("/..") || /%2e/i.test(value)) return null;
  const pathname = value.split(/[?#]/)[0] ?? "";
  if (pathname !== CLIENT_HOME_PATH && !pathname.startsWith(`${CLIENT_HOME_PATH}/`)) return null;
  if (safeReturnPath(value) !== value) return null;
  return value;
}

/** C6 avec une adresse de retour (encodée ; refusée, C6 seule). */
export function clientLoginPathWithReturn(returnPath: unknown): string {
  const safe = safeClientReturnPath(returnPath);
  return safe ? `${CLIENT_LOGIN_PATH}?${CLIENT_RETURN_PARAM}=${encodeURIComponent(safe)}` : CLIENT_LOGIN_PATH;
}

/** Page d'arrivée du client connecté : l'adresse de retour acceptée, sinon C7. */
export function clientArrivalPath(returnPath: unknown): string {
  return safeClientReturnPath(returnPath) ?? CLIENT_HOME_PATH;
}
