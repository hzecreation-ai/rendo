import type { DbClient } from "@rdv/db";
import type { AppLocale } from "@rdv/i18n";
import type { EmailSender } from "@rdv/integrations";
import { isAPIError } from "better-auth/api";
import type { AttachProvenEmailServices, ChangeEmailResult } from "./attach-proven-email";
import { type Auth, issueEmailChangeCode } from "./auth";
import { buildAddEmailCodeEmail } from "./login-code-email";
import { consumeRateLimit } from "../server/rate-limit";

export interface AttachProvenEmailServiceDependencies {
  auth: Auth;
  db: DbClient;
  emailSender: EmailSender;
  /** Langue de l'écran : celle de l'e-mail du code. */
  locale: AppLocale;
  /** En-têtes de la requête (cookie de session) transmis à Better Auth. */
  requestHeaders: Headers;
  rateLimitHashKey: string;
}

/** Codes d'erreur du plugin « code par e-mail » au changement d'adresse, traduits pour `attachProvenEmail`. */
const CHANGE_EMAIL_ERRORS: Record<string, Exclude<ChangeEmailResult["status"], "CHANGED">> = {
  INVALID_OTP: "WRONG_CODE",
  OTP_EXPIRED: "EXPIRED_CODE",
  TOO_MANY_ATTEMPTS: "TOO_MANY_ATTEMPTS",
  UNAUTHORIZED: "NOT_SIGNED_IN",
};

/** Refus de Better Auth 1.7.30 après un bon code, quand l'adresse a été prise entre-temps (sans code d'erreur). */
const EMAIL_IN_USE_MESSAGE = "Email already in use";

/**
 * Services réels de `attachProvenEmail` (ticket 027-e) : notre base (limites, « déjà prise »), Better Auth (plugin
 * « code par e-mail », `changeEmail` ; session exigée) et le service d'e-mail. Rien de propre à C7 : repris par 040-b.
 */
export function createAttachProvenEmailServices(
  deps: AttachProvenEmailServiceDependencies,
): AttachProvenEmailServices {
  const isEmailTakenByAnother = async (email: string, userId: string) =>
    (await deps.db.user.count({ where: { email, NOT: { id: userId } } })) > 0;

  return {
    consumeRateLimit: (rule, subject) => consumeRateLimit(deps.db, deps.rateLimitHashKey, rule, subject),

    async getSignedInAccount() {
      const session = await deps.auth.api.getSession({ headers: deps.requestHeaders });
      if (!session) return null;
      const user = await deps.db.user.findUnique({
        where: { id: session.user.id },
        select: { emailVerified: true },
      });
      return user ? { userId: session.user.id, hasProvenEmail: user.emailVerified } : null;
    },

    isEmailTakenByAnother,

    issueCode: (email) => issueEmailChangeCode(deps.auth, email, deps.requestHeaders),

    sendCodeEmail: (email, code) => deps.emailSender.send(buildAddEmailCodeEmail(deps.locale, email, code)),

    async changeEmail(email, code) {
      try {
        await deps.auth.api.changeEmailEmailOTP({
          body: { newEmail: email, otp: code },
          headers: deps.requestHeaders,
        });
        return { status: "CHANGED" };
      } catch (error) {
        if (isAPIError(error)) {
          const body = error.body as { code?: unknown; message?: unknown } | undefined;
          const status = typeof body?.code === "string" ? CHANGE_EMAIL_ERRORS[body.code] : undefined;
          if (status) return { status };
          if (body?.message === EMAIL_IN_USE_MESSAGE) return { status: "EMAIL_TAKEN" };
        }
        // Course perdue jusque dans la base (contrainte d'unicité) : même réponse, rien n'est modifié.
        const session = await deps.auth.api.getSession({ headers: deps.requestHeaders }).catch(() => null);
        if (session && (await isEmailTakenByAnother(email, session.user.id)))
          return { status: "EMAIL_TAKEN" };
        throw error;
      }
    },
  };
}
