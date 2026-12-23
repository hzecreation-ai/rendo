import {
  PRO_MOBILE_INPUT_MAX_LENGTH,
  checkDisplayName,
  checkProfession,
  formatClientPhone,
  maskPhoneNumber,
  normalizeProfileText,
  parseProMobile,
} from "@rdv/domain";
import {
  type AttachProvenPhoneError,
  type AttachProvenPhoneServices,
  attachProvenPhone,
  attachProvenPhoneDriver,
} from "../auth-code/attach-proven-phone";
import {
  type WhatsAppCodeBoxError,
  type WhatsAppCodeFormState,
  type WhatsAppCodeIntent,
  WHATSAPP_CODE_BOX_ERRORS,
  initialWhatsAppCodeState,
  runCodeStep,
  sanitizeWhatsAppCodeState,
} from "../auth-code/whatsapp-code-flow";
import {
  type ProfileFormErrors,
  type ProfileFormState,
  type ProfileFormValues,
  type ProfileServices,
  validateProfile,
} from "./profile-flow";

/**
 * Écran P2 avec l'interrupteur `PRO_WHATSAPP_LOGIN_VISIBLE` allumé (ticket 040-a ; maquette
 * `p2-preuve-du-numero.md`) : le numéro saisi est **prouvé** par un code reçu sur WhatsApp, sur le même écran.
 *
 * - Premier « Continuer » : format (nom, métier, `parseProMobile`), puis nom et métier enregistrés (le lien aussi,
 *   CA2), puis `attachProvenPhone` (limites, « déjà pris », envoi) : second temps ; aucun numéro n'est écrit ici.
 * - Second temps : l'écran du code commun (`runCodeStep`, moteur `attachProvenPhoneDriver`) ; au bon code, le numéro
 *   est posé sur le compte de la session (les services effacent alors le numéro déclaré, CA3) ; « Changer de
 *   numéro » et le refus « pris entre-temps » ramènent au premier temps.
 * - Plafond général atteint (CA7 bis) : la règle du ticket 009 (contrôle « déjà pris », numéro **déclaré**), aucun
 *   code, et « codes suspendus, vous pouvez continuer ». Les limites par adresse IP et par numéro restent bloquantes.
 * - Numéro déjà prouvé (CA6) : lecture seule, le nom et le métier seulement ; jamais de code depuis P2.
 *
 * Les services (base, Better Auth, WhatsApp) sont fournis, pour être testés sans base ni réseau
 * (`phone-proof-flow.test.ts`).
 */

/** Ce que demande le formulaire : le premier « Continuer » (`save`), ou une action du second temps. */
export type PhoneProofIntent = "save" | Exclude<WhatsAppCodeIntent, "send">;

export function parsePhoneProofIntent(value: unknown): PhoneProofIntent {
  return value === "verify" || value === "resend" || value === "change-phone" ? value : "save";
}

export interface PhoneProofRequest {
  intent: PhoneProofIntent;
  values: ProfileFormValues;
  /** Code saisi au second temps. */
  code: string;
  /** Adresse IP du navigateur (limitation de débit). */
  clientIp: string;
}

export interface PhoneProofContext {
  /** Compte de la session (jamais une valeur envoyée par le navigateur). */
  userId: string;
  /** Numéro déjà prouvé du compte : lecture seule (CA6), ou `null`. */
  provenPhoneE164: string | null;
  /** Nom et métier enregistrés, remis dans les champs au retour du second temps vers le premier. */
  savedValues: Pick<ProfileFormValues, "displayName" | "profession">;
  /** Écran ouvert après la preuve : P3 pour la mise en route, sinon la page demandée (CA3, CA5). */
  nextPath: string;
}

export interface PhoneProofServices extends ProfileServices {
  /** Services de `attachProvenPhone` pour le compte de la session (comptage `WA_AUTH` avec son professionnel). */
  attach: AttachProvenPhoneServices;
}

export type PhoneProofOutcome = { kind: "done"; path: string } | { kind: "state"; state: ProfileFormState };

/** Règle du numéro de P2 pour l'écran du code : mobile marocain (`parseProMobile`, ticket 009). */
const CODE_OPTIONS = {
  parsePhone(raw: string): { ok: true; e164: string } | { ok: false } {
    const parsed = parseProMobile(raw);
    return parsed.ok ? { ok: true, e164: parsed.e164 } : { ok: false };
  },
  formatPhone: formatClientPhone,
};

/** Refus de l'envoi au premier « Continuer », en encadré (« numéro pris » et plafond général sont à part). */
const SEND_BOX_ERRORS: Record<
  Exclude<AttachProvenPhoneError, "PHONE_TAKEN" | "CAP_REACHED">,
  WhatsAppCodeBoxError
> = {
  RATE_LIMITED: "tooManyRequests",
  CODES_PAUSED: "codesPaused",
  NOT_ON_WHATSAPP: "noWhatsApp",
  SEND_FAILED: "sendFailed",
  // Jamais rendus par l'envoi.
  CODE_INVALID: "sendFailed",
  CODE_EXPIRED: "sendFailed",
  TOO_MANY_ATTEMPTS: "sendFailed",
};

const firstStep = (values: ProfileFormValues, extra: Partial<ProfileFormState> = {}): PhoneProofOutcome => ({
  kind: "state",
  state: { values, errors: {}, isSaveFailed: false, ...extra },
});

/** Un envoi de P2, interrupteur allumé. */
export async function runPhoneProofStep(
  previous: ProfileFormState,
  request: PhoneProofRequest,
  context: PhoneProofContext,
  services: PhoneProofServices,
): Promise<PhoneProofOutcome> {
  if (context.provenPhoneE164) return saveWithProvenPhone(request.values, context, services);
  if (request.intent === "save") return saveAndSendCode(request, context, services);
  return runSecondStep(previous, request, context, services);
}

/** CA6 : numéro déjà prouvé, en lecture seule ; seuls le nom et le métier sont enregistrés. Aucun code. */
async function saveWithProvenPhone(
  values: ProfileFormValues,
  context: PhoneProofContext,
  services: PhoneProofServices,
): Promise<PhoneProofOutcome> {
  const displayName = normalizeProfileText(values.displayName);
  const profession = normalizeProfileText(values.profession);
  const errors: ProfileFormErrors = {};
  const nameError = checkDisplayName(displayName);
  if (nameError) errors.displayName = nameError;
  const professionError = checkProfession(profession);
  if (professionError) errors.profession = professionError;
  if (nameError || professionError) return { kind: "state", state: { values, errors, isSaveFailed: false } };
  if (!(await saveSafely({ displayName, profession }, services, null))) {
    return firstStep(values, { isSaveFailed: true });
  }
  return { kind: "done", path: context.nextPath };
}

/** Enregistre ; une erreur inattendue est écrite au journal (numéro masqué) et rend `false`. */
async function saveSafely(
  profile: Parameters<ProfileServices["saveProfile"]>[0],
  services: ProfileServices,
  phoneE164: string | null,
): Promise<Awaited<ReturnType<ProfileServices["saveProfile"]>> | null> {
  try {
    return await services.saveProfile(profile);
  } catch (error) {
    services.logError("P2 : profil non enregistré", {
      error: error instanceof Error ? error.name : "inconnue",
      ...(phoneE164 ? { phone: maskPhoneNumber(phoneE164) } : {}),
    });
    return null;
  }
}

/** Premier « Continuer » (CA2, CA7, CA7 bis). */
async function saveAndSendCode(
  request: PhoneProofRequest,
  context: PhoneProofContext,
  services: PhoneProofServices,
): Promise<PhoneProofOutcome> {
  const { values } = request;
  const checked = validateProfile(values);
  if (!checked.ok) return { kind: "state", state: { values, errors: checked.errors, isSaveFailed: false } };
  const { displayName, profession, declaredPhoneE164: phoneE164 } = checked.profile;

  // Nom, métier et lien d'abord : rien n'est perdu si le code tarde ou si le professionnel quitte l'écran.
  if (!(await saveSafely({ displayName, profession }, services, phoneE164))) {
    return firstStep(values, { isSaveFailed: true });
  }

  let sent;
  try {
    sent = await attachProvenPhone(
      { step: "send", userId: context.userId, phoneE164, clientIp: request.clientIp },
      services.attach,
    );
  } catch (error) {
    services.logError("P2 : code WhatsApp non envoyé", {
      error: error instanceof Error ? error.name : "inconnue",
      phone: maskPhoneNumber(phoneE164),
    });
    return firstStep(values, { sendError: "generic" });
  }

  if (sent.status !== "REFUSED") {
    return firstStep(values, {
      phoneProof: {
        step: "code",
        code: {
          ...initialWhatsAppCodeState(values.phone.trim()),
          step: "code",
          sentTo: formatClientPhone(phoneE164),
          // Ticket 056, CA1 : l'écran demande l'état de l'envoi dès le premier code (encadré « sans WhatsApp »).
          ...(sent.status === "CODE_SENT" && sent.deliveryId ? { deliveryId: sent.deliveryId } : {}),
        },
        hasResent: false,
      },
    });
  }
  switch (sent.error) {
    case "PHONE_TAKEN":
      return { kind: "state", state: { values, errors: { phone: "phoneTaken" }, isSaveFailed: false } };
    case "CAP_REACHED":
      return continueWithDeclaredPhone(values, { displayName, profession, phoneE164 }, context, services);
    default:
      return firstStep(values, { sendError: SEND_BOX_ERRORS[sent.error] });
  }
}

/**
 * CA7 bis : plafond général atteint. Exactement la règle du ticket 009 (numéro prouvé ou déclaré par un autre compte
 * → `phoneTaken`), numéro **déclaré**, aucun code ni `UsageEvent` ; puis « codes suspendus, vous pouvez continuer ».
 */
async function continueWithDeclaredPhone(
  values: ProfileFormValues,
  profile: { displayName: string; profession: string; phoneE164: string },
  context: PhoneProofContext,
  services: PhoneProofServices,
): Promise<PhoneProofOutcome> {
  const { displayName, profession, phoneE164 } = profile;
  const saved = await saveSafely(
    { displayName, profession, declaredPhoneE164: phoneE164 },
    services,
    phoneE164,
  );
  if (!saved) return firstStep(values, { isSaveFailed: true });
  if (saved.status === "PHONE_TAKEN") {
    return { kind: "state", state: { values, errors: { phone: "phoneTaken" }, isSaveFailed: false } };
  }
  return firstStep(values, {
    phoneProof: { step: "paused", phone: formatClientPhone(phoneE164), nextPath: context.nextPath },
  });
}

/** Second temps : vérifier, renvoyer un code, ou changer de numéro (écran du code commun). */
async function runSecondStep(
  previous: ProfileFormState,
  request: PhoneProofRequest,
  context: PhoneProofContext,
  services: PhoneProofServices,
): Promise<PhoneProofOutcome> {
  const previousStage = previous.phoneProof?.step === "code" ? previous.phoneProof : null;
  const previousCode: WhatsAppCodeFormState = previousStage
    ? sanitizeWhatsAppCodeState(previousStage.code, PRO_MOBILE_INPUT_MAX_LENGTH)
    : initialWhatsAppCodeState(request.values.phone);
  const outcome = await runCodeStep(
    previousCode,
    {
      intent: request.intent as WhatsAppCodeIntent,
      phone: request.values.phone,
      code: request.code,
      clientIp: request.clientIp,
    },
    attachProvenPhoneDriver(context.userId, services.attach),
    CODE_OPTIONS,
  );
  if (outcome.kind === "done") return { kind: "done", path: context.nextPath };

  const codeState = outcome.state;
  const values: ProfileFormValues = { ...context.savedValues, phone: codeState.phone };
  if (codeState.step === "code") {
    const hasResent =
      (previousStage?.hasResent ?? false) || (request.intent === "resend" && codeState.notice === "resent");
    return firstStep(values, { phoneProof: { step: "code", code: codeState, hasResent } });
  }

  // Retour au premier temps : « Changer de numéro », numéro pris entre-temps (même message, rien n'est modifié).
  switch (codeState.error) {
    case undefined:
      return firstStep(values);
    case "phoneTaken":
      return { kind: "state", state: { values, errors: { phone: "phoneTaken" }, isSaveFailed: false } };
    case "emptyPhone":
      return { kind: "state", state: { values, errors: { phone: "phoneRequired" }, isSaveFailed: false } };
    case "notMoroccanMobile":
      return {
        kind: "state",
        state: { values, errors: { phone: "notMoroccanMobile" }, isSaveFailed: false },
      };
    // Erreurs propres au sous-écran « Connexion par WhatsApp » (ticket 040-c) : jamais rendues ici.
    case "samePhone":
    case "invalidPhone":
    case "emptyCode":
    case "wrongCode":
      return { kind: "state", state: { values, errors: { phone: "invalidPhone" }, isSaveFailed: false } };
    default:
      return firstStep(values, {
        sendError: WHATSAPP_CODE_BOX_ERRORS.includes(codeState.error) ? codeState.error : "generic",
      });
  }
}
