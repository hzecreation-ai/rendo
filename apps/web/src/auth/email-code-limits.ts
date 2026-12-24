import { PRO_LOGIN_RATE_LIMITS, type RateLimitDecision, type RateLimitRule } from "@rdv/domain";

/**
 * Limites avant l'envoi d'un code par e-mail (ticket 008, CA6 ; BUG-041), les mêmes compteurs pour tous les écrans :
 * adresse IP, puis adresse e-mail (déjà en minuscules) sur un quart d'heure, puis sur un jour. Comme pour WhatsApp
 * (`checkRequestLimits`), la première qui refuse arrête la suite : une demande refusée ne consomme aucun compteur
 * placé après.
 */
export async function isEmailCodeSendAllowed(
  email: string,
  clientIp: string,
  consumeRateLimit: (rule: RateLimitRule, subject: string) => Promise<RateLimitDecision>,
): Promise<boolean> {
  for (const [rule, subject] of [
    [PRO_LOGIN_RATE_LIMITS.sendCodePerIp, clientIp],
    [PRO_LOGIN_RATE_LIMITS.sendCodePerEmail, email],
    [PRO_LOGIN_RATE_LIMITS.sendCodePerEmailDay, email],
  ] as const) {
    if (!(await consumeRateLimit(rule, subject)).isAllowed) return false;
  }
  return true;
}
