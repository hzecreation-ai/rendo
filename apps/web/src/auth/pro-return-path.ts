import { safeReturnPath } from "../i18n/return-path";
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
  if (!value.startsWith("/pro/") || value.includes("\\") || value.includes("/..")) return null;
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
