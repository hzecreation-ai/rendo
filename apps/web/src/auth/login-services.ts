import type { DbClient } from "@rdv/db";
import type { AppLocale } from "@rdv/i18n";
import type { EmailSender } from "@rdv/integrations";
import { isAPIError } from "better-auth/api";
import { type Auth, DELETION_IN_PROGRESS_CODE } from "./auth";
import { clientArrivalPath } from "./client-return-path";
import { buildLoginCodeEmail } from "./login-code-email";
import type { LoginServices, SignInResult } from "./login-flow";
import { readPhoneProofSettings } from "../server/pro-phone-proof";
import { professionalHomePath } from "./paths";
import { consumeRateLimit } from "../server/rate-limit";

export interface LoginServiceDependencies {
  auth: Auth;
  db: DbClient;
  emailSender: EmailSender;
  /** Langue de l'écran : celle de l'e-mail du code. */
  locale: AppLocale;
  /** En-têtes de la requête (cookies) transmis à Better Auth. */
  requestHeaders: Headers;
  rateLimitHashKey: string;
}

/** Codes d'erreur de Better Auth (plugin « code par e-mail ») traduits en résultats du parcours P1. */
const SIGN_IN_ERRORS: Record<string, SignInResult["status"]> = {
  INVALID_OTP: "WRONG_CODE",
  OTP_EXPIRED: "EXPIRED_CODE",
  TOO_MANY_ATTEMPTS: "TOO_MANY_ATTEMPTS",
  // Ticket 036 : code juste, mais le compte est en cours de suppression (crochet de `createAuth`).
  [DELETION_IN_PROGRESS_CODE]: "DELETION_IN_PROGRESS",
};

/** Services réels du parcours P1 : notre base, Better Auth et le service d'e-mail. */
export function createLoginServices(deps: LoginServiceDependencies): LoginServices {
  return {
    consumeRateLimit: (rule, subject) => consumeRateLimit(deps.db, deps.rateLimitHashKey, rule, subject),

    issueLoginCode: (email) => deps.auth.api.createVerificationOTP({ body: { email, type: "sign-in" } }),

    sendLoginCodeEmail: (email, code) => deps.emailSender.send(buildLoginCodeEmail(deps.locale, email, code)),

    async signIn(email, code) {
      try {
        const result = await deps.auth.api.signInEmailOTP({
          body: { email, otp: code },
          headers: deps.requestHeaders,
        });
        return { status: "SIGNED_IN", userId: result.user.id };
      } catch (error) {
        const code = isAPIError(error) ? (error.body as { code?: unknown } | undefined)?.code : undefined;
        const status = typeof code === "string" ? SIGN_IN_ERRORS[code] : undefined;
        if (status && status !== "SIGNED_IN") return { status } as SignInResult;
        throw error;
      }
    },

    // Ticket 040-a : règles du numéro de l'interrupteur `PRO_WHATSAPP_LOGIN_VISIBLE` (numéro déclaré à prouver : P2).
    homePathFor: (userId) =>
      professionalHomePath(deps.db, userId, (account) => readPhoneProofSettings(deps.db, account)),
  };
}

/**
 * Services de C6 par e-mail (ticket 027-d, CA2) : ceux de P1, seule l'arrivée change. `returnPath` est le
 * `?retour=` reçu tel quel (non vérifié) : un chemin client sûr, sinon C7 ; jamais l'espace professionnel.
 */
export function createClientEmailLoginServices(
  deps: LoginServiceDependencies,
  returnPath: unknown,
): LoginServices {
  const arrivalPath = clientArrivalPath(returnPath);
  return { ...createLoginServices(deps), homePathFor: async () => arrivalPath };
}
