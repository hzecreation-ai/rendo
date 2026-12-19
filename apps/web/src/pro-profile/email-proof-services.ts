import {
  type AttachProvenEmailServiceDependencies,
  createAttachProvenEmailServices,
} from "../auth/attach-proven-email-services";
import type { EmailProofServices } from "./email-proof-flow";
import { type ProfileServiceDependencies, createProfileServices } from "./profile-services";

export type EmailProofServiceDependencies = ProfileServiceDependencies &
  Omit<AttachProvenEmailServiceDependencies, "db" | "locale">;

/**
 * Services réels de P2 pour un compte entré par WhatsApp (ticket 040-b) : ceux du ticket 009 (profil) et ceux de
 * `attachProvenEmail` (027-e) pour le compte de la session (cookie transmis à Better Auth), sans rien y ajouter.
 */
export function createEmailProofServices(deps: EmailProofServiceDependencies): EmailProofServices {
  return {
    ...createProfileServices(deps),
    attach: createAttachProvenEmailServices({
      auth: deps.auth,
      db: deps.db,
      emailSender: deps.emailSender,
      // E-mail du code dans la langue de l'écran.
      locale: deps.locale,
      requestHeaders: deps.requestHeaders,
      rateLimitHashKey: deps.rateLimitHashKey,
    }),
  };
}
