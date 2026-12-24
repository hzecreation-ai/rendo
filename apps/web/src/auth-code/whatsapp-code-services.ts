import { type DbClient, recordAuthCodeMessage, recordWhatsAppAuthCodeSent } from "@rdv/db";
import { WHATSAPP_LOGIN_CODE_TEMPLATE } from "@rdv/domain";
import type { AppLocale } from "@rdv/i18n";
import { type WhatsAppClient, WhatsAppSendError } from "@rdv/integrations";
import { isAPIError } from "better-auth/api";
import { type Auth, DELETION_IN_PROGRESS_CODE, issuePhoneLoginCode } from "../auth/auth";
import { consumeRateLimit } from "../server/rate-limit";
import { authCodePhoneKey, isLastCodeNotOnWhatsApp } from "./whatsapp-code-delivery";
import type { WhatsAppCodeServices, WhatsAppCodeVerifyResult } from "./whatsapp-code-flow";

export interface WhatsAppCodeServiceDependencies {
  auth: Auth;
  db: DbClient;
  whatsApp: WhatsAppClient;
  /** Langue de l'écran : celle du modèle `code_connexion` (validé par Meta en `fr` et en `ar`). */
  locale: AppLocale;
  /** En-têtes de la requête (cookies) transmis à Better Auth. */
  requestHeaders: Headers;
  rateLimitHashKey: string;
  /** Plafond général des codes par 24 h (réglage `WA_AUTH_DAILY_CAP`). */
  dailyCap: number;
  /**
   * Compte de la session qui demande un code pour **prouver** son numéro (P2, ticket 040-a, CA8) : son professionnel
   * est noté sur le `UsageEvent` `WA_AUTH` tant que le numéro n'est prouvé par personne. Absent pour la connexion.
   */
  requesterUserId?: string;
  /** Journal du serveur (par défaut, la console). */
  log?: (message: string, details?: Record<string, unknown>) => void;
  now?: () => Date;
}

/** Codes d'erreur de Better Auth (plugin « numéro de téléphone ») traduits en résultats de l'écran du code. */
const VERIFY_ERRORS: Record<string, Exclude<WhatsAppCodeVerifyResult["status"], "SIGNED_IN">> = {
  INVALID_OTP: "WRONG_CODE",
  OTP_EXPIRED: "EXPIRED_CODE",
  // Code effacé (3ᵉ essai faux dépassé) ou jamais demandé : il en faut un nouveau, comme pour un code expiré.
  OTP_NOT_FOUND: "EXPIRED_CODE",
  TOO_MANY_ATTEMPTS: "TOO_MANY_ATTEMPTS",
  [DELETION_IN_PROGRESS_CODE]: "DELETION_IN_PROGRESS",
};

/**
 * Services réels de l'écran du code WhatsApp : notre base (limites, comptage), Better Auth (code, compte, session) et
 * WhatsApp (envoi du modèle `code_connexion`). Rien de propre à C6 : repris par 027-d et la fiche 040.
 */
export function createWhatsAppCodeServices(deps: WhatsAppCodeServiceDependencies): WhatsAppCodeServices {
  const log = deps.log ?? ((message, details) => console.warn(message, details ?? {}));
  const now = deps.now ?? (() => new Date());
  return {
    consumeRateLimit: (rule, subject) =>
      consumeRateLimit(deps.db, deps.rateLimitHashKey, rule, subject, now()),

    dailyCap: deps.dailyCap,

    logCapAlert: (level, cap) =>
      log(
        level === "100"
          ? "Codes WhatsApp : plafond général atteint, plus aucun code jusqu'à la fin de la fenêtre de 24 h."
          : "Codes WhatsApp : 80 % du plafond général atteints.",
        { plafond: cap },
      ),

    async sendCode(phoneE164) {
      const code = await issuePhoneLoginCode(deps.auth, phoneE164);
      // Modèle « authentification » de Meta : le code dans le corps et dans le bouton « Copier le code » (S-067),
      // envoyé par le client que choisit `WHATSAPP_MODE` (ticket 027-y). Corps exact testé dans
      // `cloud-api-whatsapp-client.test.ts` ; à confirmer avec l'aperçu de Meta au ticket 027-z.
      let messageId: string;
      try {
        ({ messageId } = await deps.whatsApp.sendTemplate({
          to: phoneE164,
          templateName: WHATSAPP_LOGIN_CODE_TEMPLATE,
          language: deps.locale,
          bodyVariables: [code],
          urlButton: { index: 0, value: code },
        }));
      } catch (error) {
        // Ticket 027-y : la cause et le code de Meta seulement ; jamais le code, le numéro, le jeton ni le texte de
        // l'erreur. L'écran affiche ensuite son message habituel.
        if (error instanceof WhatsAppSendError) {
          log("Code WhatsApp non envoyé.", { kind: error.kind, metaCode: error.metaCode });
        }
        throw error;
      }
      const sentAt = now();
      try {
        await recordWhatsAppAuthCodeSent(deps.db, deps.rateLimitHashKey, {
          phoneE164,
          messageId,
          occurredAt: sentAt,
          requesterUserId: deps.requesterUserId,
        });
      } catch (error) {
        // Le code est parti : ne pas le faire redemander pour un comptage manqué.
        log("Code WhatsApp envoyé mais non compté (UsageEvent).", {
          error: error instanceof Error ? error.name : "inconnue",
        });
      }
      // Ticket 027-f, CA1 : l'état de l'envoi, pour le webhook et l'écran (empreintes du numéro et de
      // l'identifiant de Meta seulement, BUG-031).
      try {
        const deliveryId = await recordAuthCodeMessage(deps.db, deps.rateLimitHashKey, {
          waMessageId: messageId,
          phoneKey: authCodePhoneKey(deps.rateLimitHashKey, phoneE164),
          sentAt,
        });
        return { deliveryId };
      } catch (error) {
        // Même règle : le code est parti ; l'écran ne pourra simplement pas dire s'il a été remis.
        log("Code WhatsApp envoyé mais état d'envoi non noté (AuthCodeMessage).", {
          error: error instanceof Error ? error.name : "inconnue",
        });
        return {};
      }
    },

    isLastCodeNotOnWhatsApp: (phoneE164) =>
      isLastCodeNotOnWhatsApp(deps.db, authCodePhoneKey(deps.rateLimitHashKey, phoneE164), now()),

    async verifyCode(phoneE164, code) {
      try {
        const result = await deps.auth.api.verifyPhoneNumber({
          body: { phoneNumber: phoneE164, code },
          headers: deps.requestHeaders,
        });
        const userId = (result as { user?: { id?: unknown } | null }).user?.id;
        if (typeof userId !== "string") throw new Error("Connexion sans compte.");
        return { status: "SIGNED_IN", userId };
      } catch (error) {
        const errorCode = isAPIError(error)
          ? (error.body as { code?: unknown } | undefined)?.code
          : undefined;
        const status = typeof errorCode === "string" ? VERIFY_ERRORS[errorCode] : undefined;
        if (status) return { status };
        throw error;
      }
    },
  };
}
