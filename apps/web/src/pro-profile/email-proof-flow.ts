import { checkDisplayName, checkEmailAddress, checkProfession, normalizeProfileText } from "@rdv/domain";
import type { AttachProvenEmailServices } from "../auth/attach-proven-email";
import {
  type AddEmailBoxError,
  type AddEmailError,
  type AddEmailFormState,
  type AddEmailIntent,
  INITIAL_ADD_EMAIL_STATE,
  runAddEmailStep,
  sanitizeAddEmailState,
} from "../client-account/add-email-flow";
import type { PhoneProofOutcome } from "./phone-proof-flow";
import type {
  EmailFieldError,
  ProfileFormErrors,
  ProfileFormState,
  ProfileFormValues,
  ProfileServices,
} from "./profile-flow";

/**
 * Écran P2 pour un professionnel **entré par WhatsApp** (ticket 040-b, CA5 ; maquette `p2-preuve-du-numero.md`,
 * partie 2.2, planches 4a à 4d), interrupteur `PRO_WHATSAPP_LOGIN_VISIBLE` allumé : son numéro est déjà prouvé, il
 * lui manque l'adresse e-mail (décision 34, obligatoire).
 *
 * - Premier « Continuer » : nom, métier et adresse vérifiés, **rien n'est enregistré** ; puis `attachProvenEmail`
 *   (027-e) envoie le code à l'adresse. Adresse déjà prise : `emailTaken` sous le champ, aucun code envoyé.
 * - Second temps : l'écran du code de C7 « ajouter une adresse » (`runAddEmailStep`) ; nom et métier restent dans le
 *   formulaire (champs cachés). Au bon code, l'adresse provisoire (`u-…@rendo.invalid`) est remplacée par l'adresse
 *   prouvée, **puis seulement** nom et métier sont enregistrés (création du `Professional` et de son lien), puis P3.
 *
 * Décision de l'architecte du 2026-12-19 (fiche 040-b, point 1 a) : un compte seulement client qui ouvre P2 par
 * erreur et abandonne avant le code ne garde aucun `Professional` ; « Supprimer mon compte » (C7, 027-c) reste possible.
 *
 * Le numéro n'est jamais modifié ici (lecture seule). Les services sont fournis, pour être testés sans base ni réseau
 * (`email-proof-flow.test.ts`).
 */

/** Ce que demande le formulaire : le premier « Continuer » (`save`), ou une action du second temps. */
export type EmailProofIntent = "save" | Exclude<AddEmailIntent, "send">;

export function parseEmailProofIntent(value: unknown): EmailProofIntent {
  return value === "verify" || value === "resend" || value === "change-email" ? value : "save";
}

export interface EmailProofRequest {
  intent: EmailProofIntent;
  values: ProfileFormValues;
  /** Code saisi au second temps. */
  code: string;
  /** Adresse IP du navigateur (limitation de débit). */
  clientIp: string;
}

export interface EmailProofContext {
  /** Nom et métier gardés par le formulaire (ou déjà enregistrés), remis dans les champs au retour au premier temps. */
  savedValues: Pick<ProfileFormValues, "displayName" | "profession">;
  /** Écran ouvert après la preuve (P3 pour la mise en route). */
  nextPath: string;
  /** Écran ouvert si la session a disparu entre-temps (P1). */
  signedOutPath: string;
}

export interface EmailProofServices extends ProfileServices {
  /** Services de `attachProvenEmail` pour le compte de la session. */
  attach: AttachProvenEmailServices;
}

const EMAIL_FIELD_ERRORS: readonly AddEmailError[] = ["emptyEmail", "invalidEmail", "emailTaken"];

/** Nom et métier normalisés, ou leurs erreurs. */
function checkIdentity(values: Pick<ProfileFormValues, "displayName" | "profession">): {
  identity: { displayName: string; profession: string };
  errors: ProfileFormErrors;
} {
  const displayName = normalizeProfileText(values.displayName);
  const profession = normalizeProfileText(values.profession);
  const errors: ProfileFormErrors = {};
  const nameError = checkDisplayName(displayName);
  if (nameError) errors.displayName = nameError;
  const professionError = checkProfession(profession);
  if (professionError) errors.profession = professionError;
  return { identity: { displayName, profession }, errors };
}

/** Erreurs de l'adresse vérifiées avant tout envoi (mêmes règles que `attachProvenEmail`). */
function checkEmail(raw: string): EmailFieldError | undefined {
  const check = checkEmailAddress(raw);
  if (check === "EMPTY") return "emptyEmail";
  if (check === "INVALID") return "invalidEmail";
  return undefined;
}

const stateOutcome = (state: ProfileFormState): PhoneProofOutcome => ({ kind: "state", state });

/**
 * Premier temps, avec l'erreur de l'envoi ou du code à montrer : sous le champ de l'adresse, ou en encadré (les textes
 * des encadrés sont ceux de l'écran du code, communs avec 040-a).
 */
function firstStepWith(values: ProfileFormValues, error: AddEmailError | undefined): PhoneProofOutcome {
  if (error && EMAIL_FIELD_ERRORS.includes(error)) {
    return stateOutcome({ values, errors: { email: error as EmailFieldError }, isSaveFailed: false });
  }
  if (error === "emptyCode" || error === "wrongCode") {
    return stateOutcome({ values, errors: {}, isSaveFailed: false, sendError: "generic" });
  }
  return stateOutcome({
    values,
    errors: {},
    isSaveFailed: false,
    ...(error ? { sendError: error as AddEmailBoxError } : {}),
  });
}

/** Un envoi de P2 pour un compte entré par WhatsApp. */
export async function runEmailProofStep(
  previous: ProfileFormState,
  request: EmailProofRequest,
  context: EmailProofContext,
  services: EmailProofServices,
): Promise<PhoneProofOutcome> {
  if (request.intent === "save") return saveAndSendCode(request, context, services);
  return runSecondStep(previous, request, context, services);
}

async function saveAndSendCode(
  request: EmailProofRequest,
  context: EmailProofContext,
  services: EmailProofServices,
): Promise<PhoneProofOutcome> {
  const values: ProfileFormValues = { ...request.values, phone: "", email: request.values.email ?? "" };
  const { errors } = checkIdentity(values);
  const emailError = checkEmail(values.email ?? "");
  if (emailError) errors.email = emailError;
  if (Object.keys(errors).length > 0) return stateOutcome({ values, errors, isSaveFailed: false });

  // Rien n'est enregistré avant la preuve de l'adresse (décision de l'architecte du 2026-12-19).
  const outcome = await runAddEmailStep(
    INITIAL_ADD_EMAIL_STATE,
    { intent: "send", email: values.email ?? "", code: "", clientIp: request.clientIp },
    services.attach,
  );
  // Adresse déjà prouvée entre-temps (autre onglet) : le profil s'enregistre maintenant.
  if (outcome.kind === "added" || outcome.kind === "already-proven") {
    return saveAfterProof(values, context, services);
  }
  return toProfileOutcome(outcome, values, context);
}

/**
 * Adresse prouvée : nom et métier gardés par le formulaire sont vérifiés de nouveau (ils viennent du navigateur), puis
 * enregistrés ; ensuite l'écran suivant. Un échec laisse le premier temps de P2 : l'adresse est prouvée, l'envoi
 * suivant passe par le flux du numéro (040-a), qui enregistre le profil.
 */
async function saveAfterProof(
  values: ProfileFormValues,
  context: EmailProofContext,
  services: EmailProofServices,
): Promise<PhoneProofOutcome> {
  const { identity, errors } = checkIdentity(values);
  if (Object.keys(errors).length > 0) return stateOutcome({ values, errors, isSaveFailed: false });
  try {
    await services.saveProfile(identity);
  } catch (error) {
    services.logError("P2 : profil non enregistré après la preuve de l'adresse", {
      error: error instanceof Error ? error.name : "inconnue",
    });
    return stateOutcome({ values, errors: {}, isSaveFailed: true });
  }
  return { kind: "done", path: context.nextPath };
}

async function runSecondStep(
  previous: ProfileFormState,
  request: EmailProofRequest,
  context: EmailProofContext,
  services: EmailProofServices,
): Promise<PhoneProofOutcome> {
  const previousCode: AddEmailFormState = previous.emailProof
    ? sanitizeAddEmailState(previous.emailProof.code)
    : { ...INITIAL_ADD_EMAIL_STATE, email: request.values.email ?? "" };
  const outcome = await runAddEmailStep(
    previousCode,
    {
      intent: request.intent as Exclude<EmailProofIntent, "save">,
      email: request.values.email ?? "",
      code: request.code,
      clientIp: request.clientIp,
    },
    services.attach,
  );
  const email = outcome.kind === "state" ? outcome.state.email : (request.values.email ?? "");
  const values: ProfileFormValues = { ...context.savedValues, phone: "", email };
  if (outcome.kind === "added" || outcome.kind === "already-proven") {
    return saveAfterProof(values, context, services);
  }
  return toProfileOutcome(outcome, values, context);
}

/** Réponse de l'écran du code traduite pour P2. */
function toProfileOutcome(
  outcome: Awaited<ReturnType<typeof runAddEmailStep>>,
  values: ProfileFormValues,
  context: EmailProofContext,
): PhoneProofOutcome {
  switch (outcome.kind) {
    case "added":
    case "already-proven":
      return { kind: "done", path: context.nextPath };
    case "signed-out":
      return { kind: "done", path: context.signedOutPath };
    case "state":
      if (outcome.state.step === "code") {
        return stateOutcome({
          values,
          errors: {},
          isSaveFailed: false,
          emailProof: { step: "code", code: outcome.state },
        });
      }
      // Retour au premier temps : « Changer d'adresse e-mail », adresse refusée ou prise (avant ou après le code).
      return firstStepWith({ ...values, email: outcome.state.email }, outcome.state.error);
  }
}
