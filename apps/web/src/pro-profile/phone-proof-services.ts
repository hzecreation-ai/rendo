import { clearDeclaredPhone } from "@rdv/db";
import type { AttachProvenPhoneServices } from "../auth-code/attach-proven-phone";
import { createAttachProvenPhoneServices } from "../auth-code/attach-proven-phone-services";
import type { WhatsAppCodeServiceDependencies } from "../auth-code/whatsapp-code-services";
import type { PhoneProofServices } from "./phone-proof-flow";
import { type ProfileServiceDependencies, createProfileServices } from "./profile-services";

export type PhoneProofServiceDependencies = ProfileServiceDependencies &
  Omit<WhatsAppCodeServiceDependencies, "db" | "locale" | "log" | "requesterUserId">;

/**
 * Services réels de P2 avec la preuve du numéro (ticket 040-a) : ceux du ticket 009 (profil), et ceux de
 * `attachProvenPhone` (027-d) pour le compte de la session, avec deux ajouts propres à P2 :
 * - chaque code envoyé est compté (`UsageEvent` `WA_AUTH`) avec le professionnel de la session (CA8) ;
 * - au bon code, le numéro déclaré du professionnel est effacé (CA3) : le numéro prouvé le remplace.
 */
export function createPhoneProofServices(deps: PhoneProofServiceDependencies): PhoneProofServices {
  const profile = createProfileServices(deps);
  const attach: AttachProvenPhoneServices = createAttachProvenPhoneServices({
    auth: deps.auth,
    db: deps.db,
    whatsApp: deps.whatsApp,
    // Modèle `code_connexion` dans la langue de l'écran.
    locale: deps.locale,
    requestHeaders: deps.requestHeaders,
    rateLimitHashKey: deps.rateLimitHashKey,
    dailyCap: deps.dailyCap,
    requesterUserId: deps.userId,
  });
  return {
    ...profile,
    attach: {
      ...attach,
      async verifyAndAttach(phoneE164, code) {
        const verification = await attach.verifyAndAttach(phoneE164, code);
        if (verification === "ATTACHED") await clearDeclaredPhone(deps.db, deps.userId);
        return verification;
      },
    },
  };
}
