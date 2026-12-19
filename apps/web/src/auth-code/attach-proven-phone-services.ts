import { findProvenPhoneOwnerId } from "@rdv/db";
import { isAPIError } from "better-auth/api";
import type { AttachProvenPhoneServices, PhoneProofVerification } from "./attach-proven-phone";
import { type WhatsAppCodeServiceDependencies, createWhatsAppCodeServices } from "./whatsapp-code-services";

/** Codes d'erreur de Better Auth (plugin « numéro de téléphone ») à la vérification du code. */
const VERIFY_ERRORS: Record<string, Exclude<PhoneProofVerification, "ATTACHED">> = {
  INVALID_OTP: "WRONG_CODE",
  OTP_EXPIRED: "EXPIRED_CODE",
  // Code effacé (3ᵉ essai faux dépassé) ou jamais demandé : il en faut un nouveau, comme pour un code expiré.
  OTP_NOT_FOUND: "EXPIRED_CODE",
  TOO_MANY_ATTEMPTS: "TOO_MANY_ATTEMPTS",
  // Numéro déjà posé sur un autre compte (course entre deux personnes) : rien n'est modifié.
  PHONE_NUMBER_EXIST: "PHONE_TAKEN",
};

/**
 * Services réels de `attachProvenPhone` (ticket 027-d) : ceux de la connexion par WhatsApp (limites, envoi et
 * comptage du code), plus la recherche du propriétaire d'un numéro prouvé et la vérification par Better Auth avec
 * `updatePhoneNumber: true`. `requestHeaders` doit porter le cookie de la session : sans session, Better Auth refuse
 * (exception, erreur générale à l'écran).
 */
export function createAttachProvenPhoneServices(
  deps: WhatsAppCodeServiceDependencies,
): AttachProvenPhoneServices {
  const { consumeRateLimit, dailyCap, logCapAlert, sendCode, isLastCodeNotOnWhatsApp } =
    createWhatsAppCodeServices(deps);
  return {
    consumeRateLimit,
    dailyCap,
    logCapAlert,
    sendCode,
    isLastCodeNotOnWhatsApp,

    findProvenPhoneOwnerId: (phoneE164) => findProvenPhoneOwnerId(deps.db, phoneE164),

    async verifyAndAttach(phoneE164, code) {
      try {
        await deps.auth.api.verifyPhoneNumber({
          body: { phoneNumber: phoneE164, code, updatePhoneNumber: true },
          headers: deps.requestHeaders,
        });
        return "ATTACHED";
      } catch (error) {
        const errorCode = isAPIError(error)
          ? (error.body as { code?: unknown } | undefined)?.code
          : undefined;
        const status = typeof errorCode === "string" ? VERIFY_ERRORS[errorCode] : undefined;
        if (status) return status;
        throw error;
      }
    },
  };
}
