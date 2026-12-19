// Sous-écran « Connexion par WhatsApp » des Réglages (ticket 040-c) : règles sans base ni réseau, pour l'action et
// ses tests.
import { type ProMobileError, formatClientPhone, isClientPhoneInputEmpty, parseProMobile } from "@rdv/domain";
import {
  type WhatsAppCodeDriver,
  type WhatsAppCodeFieldError,
  type WhatsAppCodeFormState,
  type WhatsAppCodeOptions,
  type WhatsAppCodeRequest,
  type WhatsAppCodeStepOutcome,
  initialWhatsAppCodeState,
  runCodeStep,
} from "../auth-code/whatsapp-code-flow";

/** Erreur de forme du nouveau numéro (règle du professionnel, `parseProMobile`) → erreur affichée sous le champ. */
const PRO_MOBILE_ERRORS: Record<ProMobileError, WhatsAppCodeFieldError> = {
  EMPTY: "emptyPhone",
  INVALID: "invalidPhone",
  NOT_MOROCCAN_MOBILE: "notMoroccanMobile",
};

/** Règle du numéro de l'écran : mobile marocain (06, 07), rappelé au second temps en « +212 6 12 34 56 78 ». */
export const PRO_PHONE_OPTIONS: WhatsAppCodeOptions = {
  parsePhone(raw) {
    const result = parseProMobile(raw);
    return result.ok ? result : { ok: false };
  },
  formatPhone: formatClientPhone,
};

/**
 * Vérifie le nouveau numéro **avant** tout envoi : vide, forme, mobile marocain (CA2), puis « c'est déjà votre
 * numéro » (CA4). Rend l'erreur à afficher, ou `null` si le numéro peut recevoir un code. Le champ démarre vide,
 * « +212 » fixe devant lui ; un « +212 » retapé seul compte aussi comme vide (`isClientPhoneInputEmpty`, comme C7).
 */
export function newPhoneError(raw: string, currentPhoneE164: string | null): WhatsAppCodeFieldError | null {
  if (isClientPhoneInputEmpty(raw)) return "emptyPhone";
  const parsed = parseProMobile(raw);
  if (!parsed.ok) return PRO_MOBILE_ERRORS[parsed.error];
  if (parsed.e164 === currentPhoneE164) return "samePhone";
  return null;
}

/**
 * État suivant du sous-écran (CA2 à CA4). Le premier envoi (`send`) passe d'abord par `newPhoneError` : un numéro
 * mal formé, fixe, étranger ou identique à l'actuel ne coûte aucun code ni aucun compteur. Ensuite, l'écran du code
 * commun (`runCodeStep`) avec le moteur reçu, `attachProvenPhoneDriver` pour le compte de la session : limites
 * communes, refus d'un numéro prouvé par un autre compte sans code, envoi et comptage `WA_AUTH`, puis vérification
 * par Better Auth (`updatePhoneNumber`). `currentPhoneE164` : le numéro **prouvé** du compte, ou `null`.
 */
export async function runWhatsAppLoginStep(
  previous: WhatsAppCodeFormState,
  request: WhatsAppCodeRequest,
  driver: WhatsAppCodeDriver,
  currentPhoneE164: string | null,
): Promise<WhatsAppCodeStepOutcome> {
  if (request.intent === "send" || request.intent === "resend") {
    // « Recevoir un nouveau code » reprend le numéro gardé par le navigateur : il est contrôlé de la même façon.
    const raw = request.intent === "resend" ? previous.phone || request.phone : request.phone;
    const error = newPhoneError(raw, currentPhoneE164);
    if (error) return { kind: "state", state: { ...initialWhatsAppCodeState(raw), error } };
  }
  return runCodeStep(previous, request, driver, PRO_PHONE_OPTIONS);
}
