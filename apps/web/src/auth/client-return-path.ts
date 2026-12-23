import { safeReturnPath } from "../i18n/return-path";
import type { GoogleSignInTarget } from "./google";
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

/**
 * Adresses de « Continuer avec Google » sur C6 (ticket 027-g, CA4 ; réponse de l'architecte du 2026-12-23, question 1),
 * calculées côté serveur : arrivée sur C7 (ou l'adresse `retour` si elle est une page du client), jamais dans
 * l'espace du professionnel, même pour un compte qui en a un ; échec sur C6, formulaire WhatsApp, retour gardé.
 */
export function clientGoogleSignInTarget(returnPath: unknown): GoogleSignInTarget {
  return {
    callbackURL: clientArrivalPath(returnPath),
    errorCallbackURL: clientLoginMethodPath("whatsapp", returnPath),
  };
}

/**
 * Moyen du code sur C6 (ticket 027-d ; avis de l'architecte du 2026-12-19, partie 1) : `?moyen=email` ouvre C6 avec le
 * formulaire e-mail (sans JavaScript, et lien « Le code n'arrive pas ? ») ; seule valeur lue, toute autre = WhatsApp.
 */
export const CLIENT_LOGIN_METHOD_PARAM = "moyen";
export const CLIENT_LOGIN_EMAIL_METHOD = "email";

export type ClientLoginMethod = "whatsapp" | "email";

/** Moyen demandé par l'adresse de C6. */
export function parseClientLoginMethod(value: unknown): ClientLoginMethod {
  return value === CLIENT_LOGIN_EMAIL_METHOD ? "email" : "whatsapp";
}

/** Adresse de C6 pour ce moyen, avec l'adresse de retour si elle est acceptée. */
export function clientLoginMethodPath(method: ClientLoginMethod, returnPath: unknown): string {
  const params = new URLSearchParams();
  if (method === "email") params.set(CLIENT_LOGIN_METHOD_PARAM, CLIENT_LOGIN_EMAIL_METHOD);
  const safe = safeClientReturnPath(returnPath);
  if (safe) params.set(CLIENT_RETURN_PARAM, safe);
  const query = params.toString();
  return query ? `${CLIENT_LOGIN_PATH}?${query}` : CLIENT_LOGIN_PATH;
}
