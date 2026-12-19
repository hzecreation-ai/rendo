import { WHATSAPP_CODE_RATE_LIMITS } from "@rdv/domain";
import {
  type WhatsAppCodeDriver,
  type WhatsAppCodeSendResult,
  type WhatsAppCodeServices,
  checkRequestLimits,
  consumeDailyCaps,
  sendErrorOf,
} from "./whatsapp-code-flow";

/**
 * **Ajouter un numéro prouvé au compte ouvert** (ticket 027-d, CA6 ; ADR 005, complément 2, points 4 et 5). Fonction
 * partagée du module de connexion, sans rien de propre à un écran : C7 « Ajouter mon numéro WhatsApp » (027-d), P2
 * (040-a) et « Changer de numéro » de P9 (040-c) l'appellent avec leur règle du numéro.
 *
 * Deux temps :
 * 1. `send` : limites (mêmes compteurs que la connexion par WhatsApp : par adresse IP, par numéro, part « étranger »,
 *    plafond général), puis contrôle « déjà pris » (numéro **prouvé** par un autre compte ; un numéro seulement
 *    déclaré par un professionnel ne bloque pas), puis envoi du code et comptage `WA_AUTH`. Un numéro pris ne coûte
 *    aucun code. Le contrôle passe **après** les limites : on ne peut pas s'en servir pour deviner les numéros des
 *    autres (avis de l'architecte du 2026-12-19, partie 7).
 * 2. `verify` : limite des vérifications par adresse IP, puis vérification par Better Auth (`updatePhoneNumber`,
 *    session exigée). À la réussite, `User.phoneNumber` est posé et vérifié ; le crochet `user.update.after` relie les
 *    fiches `Client` de ce numéro (027-a). Refus final de Better Auth (numéro prouvé par un autre entre-temps) :
 *    `PHONE_TAKEN`, rien n'est modifié.
 *
 * Les erreurs sont rendues en codes neutres : chaque écran choisit son texte.
 */

/** Codes neutres des refus. */
export type AttachProvenPhoneError =
  | "PHONE_TAKEN"
  | "CODE_INVALID"
  | "CODE_EXPIRED"
  | "TOO_MANY_ATTEMPTS"
  | "RATE_LIMITED"
  /**
   * Plafond général des codes atteint (ou part « étranger » de ce plafond) : « envoi suspendu » (S-072). À part de
   * `CODES_PAUSED` (ticket 040-a, CA7 bis) : sur P2, seul ce plafond laisse continuer avec un numéro déclaré.
   */
  | "CAP_REACHED"
  /** Limite d'envoi de Meta : « envoi suspendu » (S-072). */
  | "CODES_PAUSED"
  /** Meta dit tout de suite que ce numéro n'a pas WhatsApp (131026). */
  | "NOT_ON_WHATSAPP"
  | "SEND_FAILED";

export type AttachProvenPhoneRequest =
  /** `userId` : le compte de la session ; un numéro prouvé par **lui-même** n'est pas « pris ». */
  | {
      step: "send";
      userId: string;
      phoneE164: string;
      clientIp: string;
      /** « Recevoir un nouveau code » depuis le second temps (règle 131026 du ticket 027-f). */
      isResend?: boolean;
    }
  | { step: "verify"; phoneE164: string; code: string; clientIp: string };

export type AttachProvenPhoneResult =
  /** `deliveryId` : identifiant opaque de l'envoi (ticket 027-f), absent s'il n'a pas pu être noté. */
  | { status: "CODE_SENT"; deliveryId?: string }
  | { status: "ATTACHED" }
  | { status: "REFUSED"; error: AttachProvenPhoneError };

/** Réponse de Better Auth à la vérification du code (`verifyPhoneNumber` avec `updatePhoneNumber: true`). */
export type PhoneProofVerification =
  "ATTACHED" | "WRONG_CODE" | "EXPIRED_CODE" | "TOO_MANY_ATTEMPTS" | "PHONE_TAKEN";

export interface AttachProvenPhoneServices extends Pick<
  WhatsAppCodeServices,
  "consumeRateLimit" | "dailyCap" | "logCapAlert" | "sendCode" | "isLastCodeNotOnWhatsApp"
> {
  /** Compte dont ce numéro est **prouvé**, ou `null` (aucun, ou seulement déclaré par un professionnel). */
  findProvenPhoneOwnerId(phoneE164: string): Promise<string | null>;
  /** Vérifie le code et pose le numéro sur le compte de la session. Une exception : erreur inattendue. */
  verifyAndAttach(phoneE164: string, code: string): Promise<PhoneProofVerification>;
}

const refused = (error: AttachProvenPhoneError): AttachProvenPhoneResult => ({ status: "REFUSED", error });

/** Refus des plafonds (`consumeDailyCaps`) : plafond général ou sa part « étranger ». */
const CAP_ERRORS = {
  codesPaused: "CAP_REACHED",
} as const satisfies Record<string, AttachProvenPhoneError>;

const SEND_ERRORS = {
  tooManyRequests: "RATE_LIMITED",
  codesPaused: "CODES_PAUSED",
  noWhatsApp: "NOT_ON_WHATSAPP",
  sendFailed: "SEND_FAILED",
} as const satisfies Record<string, AttachProvenPhoneError>;

const VERIFY_ERRORS = {
  WRONG_CODE: "CODE_INVALID",
  EXPIRED_CODE: "CODE_EXPIRED",
  TOO_MANY_ATTEMPTS: "TOO_MANY_ATTEMPTS",
  PHONE_TAKEN: "PHONE_TAKEN",
} as const satisfies Record<Exclude<PhoneProofVerification, "ATTACHED">, AttachProvenPhoneError>;

/** Envoie le code ou vérifie le code (voir plus haut). Le numéro est déjà au format E.164, selon la règle de l'écran. */
export async function attachProvenPhone(
  request: AttachProvenPhoneRequest,
  services: AttachProvenPhoneServices,
): Promise<AttachProvenPhoneResult> {
  if (request.step === "send") {
    // Limites par adresse IP et par numéro d'abord (rien à deviner), puis « déjà pris », puis les plafonds : un
    // numéro pris ne consomme rien des plafonds (le premier refus arrête la suite, décision de l'architecte).
    const limitError = await checkRequestLimits(request.phoneE164, request.clientIp, services);
    if (limitError) return refused(SEND_ERRORS[limitError]);
    const owner = await services.findProvenPhoneOwnerId(request.phoneE164);
    if (owner !== null && owner !== request.userId) return refused("PHONE_TAKEN");
    // Ticket 027-f, CA4 (même règle que C6) : un nouveau code demandé alors que le dernier n'a pas pu être remis
    // faute de WhatsApp, il y a moins de 24 h, ne part pas et ne consomme rien des plafonds.
    if (request.isResend && (await services.isLastCodeNotOnWhatsApp(request.phoneE164))) {
      return refused("NOT_ON_WHATSAPP");
    }
    // Plafond général (ou sa part « étranger ») : `CAP_REACHED`, à part de la limite de Meta (ticket 040-a, CA7 bis).
    const capError = await consumeDailyCaps(request.phoneE164, services);
    if (capError) return refused(CAP_ERRORS[capError]);
    try {
      const { deliveryId } = await services.sendCode(request.phoneE164);
      return deliveryId ? { status: "CODE_SENT", deliveryId } : { status: "CODE_SENT" };
    } catch (error) {
      return refused(SEND_ERRORS[sendErrorOf(error)]);
    }
  }

  const perIp = await services.consumeRateLimit(WHATSAPP_CODE_RATE_LIMITS.verifyCodePerIp, request.clientIp);
  if (!perIp.isAllowed) return refused("RATE_LIMITED");
  const verification = await services.verifyAndAttach(request.phoneE164, request.code);
  return verification === "ATTACHED" ? { status: "ATTACHED" } : refused(VERIFY_ERRORS[verification]);
}

/** Erreurs de l'envoi traduites pour l'écran du code commun (`WhatsAppCodeForm`). */
const SEND_REFUSALS_ON_SCREEN = {
  PHONE_TAKEN: "phoneTaken",
  RATE_LIMITED: "tooManyRequests",
  CAP_REACHED: "codesPaused",
  CODES_PAUSED: "codesPaused",
  NOT_ON_WHATSAPP: "noWhatsApp",
  SEND_FAILED: "sendFailed",
  // Jamais rendus par l'envoi ; gardés pour un tableau complet.
  CODE_INVALID: "sendFailed",
  CODE_EXPIRED: "sendFailed",
  TOO_MANY_ATTEMPTS: "sendFailed",
} as const satisfies Record<
  AttachProvenPhoneError,
  Extract<WhatsAppCodeSendResult, { error: unknown }>["error"]
>;

/**
 * Moteur de l'écran du code commun pour un compte **déjà ouvert** : l'écran (`runCodeStep`) reste celui de C6, seul
 * le moteur change. `userId` vient de la session.
 */
export function attachProvenPhoneDriver(
  userId: string,
  services: AttachProvenPhoneServices,
): WhatsAppCodeDriver {
  return {
    async send(phoneE164, clientIp, isResend) {
      const result = await attachProvenPhone(
        { step: "send", userId, phoneE164, clientIp, isResend },
        services,
      );
      if (result.status === "REFUSED") return { error: SEND_REFUSALS_ON_SCREEN[result.error] };
      return result.status === "CODE_SENT" && result.deliveryId ? { deliveryId: result.deliveryId } : {};
    },
    async verify(phoneE164, code, clientIp) {
      const result = await attachProvenPhone({ step: "verify", phoneE164, code, clientIp }, services);
      if (result.status !== "REFUSED") return { status: "DONE", userId };
      switch (result.error) {
        case "CODE_INVALID":
          return { status: "WRONG_CODE" };
        case "CODE_EXPIRED":
          return { status: "EXPIRED_CODE" };
        case "TOO_MANY_ATTEMPTS":
          return { status: "TOO_MANY_ATTEMPTS" };
        case "PHONE_TAKEN":
          return { status: "PHONE_TAKEN" };
        default:
          return { status: "RATE_LIMITED" };
      }
    },
  };
}
