import { safeReturnPath } from "../i18n/return-path";
import type { GoogleSignInTarget } from "./google";
import { PRO_HOME_PATH, PRO_LOGIN_PATH } from "./paths";

/**
 * Retour après la connexion (ticket 024 ; avis de l'architecte du 2026-12-19, partie 3.3) : l'appui sur une
 * notification ouvre P1 avec `?retour=/pro/rendez-vous/{id}` ; une fois connecté (ou déjà connecté), le
 * professionnel arrive sur ce rendez-vous (P6) au lieu de l'agenda.
 *
 * Seules les adresses de l'espace du professionnel (`/pro/…`) sont acceptées, avec la règle de `safeReturnPath`
 * (jamais un autre site, aucun caractère de contrôle) ; jamais P1 elle-même ; 300 caractères au plus.
 */
export const PRO_RETURN_PARAM = "retour";

const PRO_RETURN_MAX_LENGTH = 300;

/** Adresse de retour acceptée, ou `null`. */
export function safeProReturnPath(value: unknown): string | null {
  if (typeof value !== "string" || value.length > PRO_RETURN_MAX_LENGTH) return null;
  if (!value.startsWith("/pro/")) return null;
  // `%2e%2e` vaut « .. » pour le navigateur : refusé comme « /.. », même règle que `safeClientReturnPath` (BUG-041).
  if (value.includes("\\") || value.includes("/..") || /%2e/i.test(value)) return null;
  if (safeReturnPath(value) !== value) return null;
  const pathname = value.split(/[?#]/)[0] ?? "";
  if (pathname === PRO_LOGIN_PATH || pathname.startsWith(`${PRO_LOGIN_PATH}/`)) return null;
  return value;
}

/** P1 avec une adresse de retour (l'adresse est encodée ; refusée, P1 seule). */
export function proLoginPathWithReturn(returnPath: string): string {
  const safe = safeProReturnPath(returnPath);
  return safe ? `${PRO_LOGIN_PATH}?${PRO_RETURN_PARAM}=${encodeURIComponent(safe)}` : PRO_LOGIN_PATH;
}

/**
 * Page d'arrivée après la connexion : l'adresse de retour si elle est acceptée **et** que le professionnel a fini sa
 * mise en route (sinon P2, comme sans retour).
 */
export function arrivalPathAfterLogin(homePath: string, returnPath: unknown): string {
  const safe = safeProReturnPath(returnPath);
  return safe && homePath === PRO_HOME_PATH ? safe : homePath;
}

/**
 * Moyen du code sur P1 (ticket 040-b) : e-mail par défaut ; `?moyen=whatsapp` ouvre P1 avec le formulaire du numéro
 * (sans JavaScript, et lien « Recevoir plutôt un code sur WhatsApp »). Lu seulement quand l'interrupteur
 * `PRO_WHATSAPP_LOGIN_VISIBLE` est allumé ; toute autre valeur = e-mail.
 */
export const PRO_LOGIN_METHOD_PARAM = "moyen";
export const PRO_LOGIN_WHATSAPP_METHOD = "whatsapp";

export type ProLoginMethod = "email" | "whatsapp";

/** Moyen demandé par l'adresse de P1 ; toujours l'e-mail quand la connexion par WhatsApp est cachée. */
export function parseProLoginMethod(value: unknown, isWhatsAppVisible: boolean): ProLoginMethod {
  return isWhatsAppVisible && value === PRO_LOGIN_WHATSAPP_METHOD ? "whatsapp" : "email";
}

/**
 * Adresses de la connexion Google lancée depuis P1 (ticket 013 ; décision de l'architecte du 2026-12-23) : arrivée
 * sur l'adresse de retour acceptée, sinon `/pro` (qui mène à P2 tant que la mise en route n'est pas finie) ; échec :
 * retour sur P1 (avec la même adresse de retour), où Better Auth ajoute `?error=…`.
 */
export function proGoogleSignInTarget(returnPath: unknown): GoogleSignInTarget {
  return {
    callbackURL: safeProReturnPath(returnPath) ?? PRO_HOME_PATH,
    errorCallbackURL: proLoginMethodPath("email", returnPath),
  };
}

/** Adresse de P1 pour ce moyen, avec l'adresse de retour si elle est acceptée. */
export function proLoginMethodPath(method: ProLoginMethod, returnPath: unknown): string {
  const params = new URLSearchParams();
  if (method === "whatsapp") params.set(PRO_LOGIN_METHOD_PARAM, PRO_LOGIN_WHATSAPP_METHOD);
  const safe = safeProReturnPath(returnPath);
  if (safe) params.set(PRO_RETURN_PARAM, safe);
  const query = params.toString();
  return query ? `${PRO_LOGIN_PATH}?${query}` : PRO_LOGIN_PATH;
}
