import type { ProAccount } from "@rdv/db";
import { PRO_AFTER_PROFILE_PATH, PRO_HOME_PATH } from "../auth/paths";
import { safeProReturnPath } from "../auth/pro-return-path";

/**
 * Le compte n'a qu'un numéro **déclaré** (créé avant l'interrupteur, ou passé par « codes suspendus ») : P2 lui
 * demande une seule fois de le prouver (ticket 040-a, CA5 ; maquette, planche 1c).
 */
export function hasOnlyDeclaredPhone(account: ProAccount): boolean {
  return !account.hasProvenPhone && account.professional?.declaredPhoneE164 != null;
}

/**
 * Écran ouvert après P2, interrupteur `PRO_WHATSAPP_LOGIN_VISIBLE` allumé (ticket 040-a, CA3 et CA5) : P3 pour la
 * mise en route (et pour « Retour » depuis P3) ; pour un compte qui n'avait qu'à prouver son numéro déclaré, la page
 * demandée au départ (`?retour=`, acceptée par `safeProReturnPath`), sinon l'agenda, ou P3 si aucun créneau n'est
 * enregistré (numéro déclaré pendant la suspension des codes, mise en route pas finie : BUG-058).
 */
export function profileNextPath(
  account: ProAccount,
  {
    isBackFromSlots,
    hasSlots,
    returnPath,
  }: { isBackFromSlots: boolean; hasSlots: boolean; returnPath?: unknown },
): string {
  if (isBackFromSlots || !hasOnlyDeclaredPhone(account)) return PRO_AFTER_PROFILE_PATH;
  return safeProReturnPath(returnPath) ?? (hasSlots ? PRO_HOME_PATH : PRO_AFTER_PROFILE_PATH);
}
