import {
  DISPLAY_NAME_MAX_LENGTH,
  type DisplayNameError,
  EMAIL_ADDRESS_MAX_LENGTH,
  PROFESSION_MAX_LENGTH,
  type ProMobileError,
  type ProfessionError,
  checkDisplayName,
  checkProfession,
  maskPhoneNumber,
  normalizeProfileText,
  parseProMobile,
} from "@rdv/domain";
import type { WhatsAppCodeBoxError, WhatsAppCodeFormState } from "../auth-code/whatsapp-code-state";
import type { AddEmailFormState } from "../client-account/add-email-state";

/**
 * Enregistrement de l'écran P2 « Votre profil » (ticket 009). Ce module décide de la réponse ; les services (base,
 * journal) lui sont fournis, pour être testé sans base (`profile-flow.test.ts`). L'action serveur de la page le
 * branche sur les vrais services (`app/(app)/pro/(espace)/profil/actions.ts`).
 *
 * Le serveur refait toujours toutes les vérifications du navigateur ; la forme du numéro (`parseProMobile`) n'est
 * vérifiée qu'ici.
 */

/** Erreurs du numéro, dans l'ordre de la maquette ; `phoneTaken` vient de la base. */
export type PhoneFieldError = "phoneRequired" | "invalidPhone" | "notMoroccanMobile" | "phoneTaken";

export interface ProfileFormValues {
  displayName: string;
  profession: string;
  /** Numéro tel qu'il a été tapé (gardé à l'écran en cas d'erreur). */
  phone: string;
  /**
   * Ticket 040-b : adresse e-mail telle qu'elle a été tapée, pour un compte entré par WhatsApp qui n'a pas encore
   * d'adresse prouvée (elle remplace alors le numéro, déjà prouvé). Absente sinon.
   */
  email?: string;
}

/** Erreurs de l'adresse (ticket 040-b, jeu commun `authCode.error.*`) ; `emailTaken` vient de la base. */
export type EmailFieldError = "emptyEmail" | "invalidEmail" | "emailTaken";

export interface ProfileFormErrors {
  displayName?: DisplayNameError;
  profession?: ProfessionError;
  phone?: PhoneFieldError;
  email?: EmailFieldError;
}

/**
 * Après le premier temps, interrupteur `PRO_WHATSAPP_LOGIN_VISIBLE` allumé (ticket 040-a) : le second temps (code
 * reçu sur WhatsApp, écran commun de 027-a), ou « codes suspendus, vous pouvez continuer » (CA7 bis).
 */
export type PhoneProofStage =
  | {
      step: "code";
      code: WhatsAppCodeFormState;
      /** Un nouveau code a déjà été demandé : la phrase « Le code n'arrive pas ? » s'affiche. */
      hasResent: boolean;
    }
  | {
      step: "paused";
      /** Numéro déclaré, rappelé en lecture seule (« +212 6 12 34 56 78 »). */
      phone: string;
      /** Écran suivant (P3, ou la page demandée), ouvert par « Continuer ». */
      nextPath: string;
    };

export interface ProfileFormState {
  values: ProfileFormValues;
  errors: ProfileFormErrors;
  /** Échec de l'enregistrement (encadré) : la saisie est gardée, numéro compris. */
  isSaveFailed: boolean;
  /** Ticket 040-a : second temps de P2, ou codes suspendus. Absent au premier temps. */
  phoneProof?: PhoneProofStage;
  /** Ticket 040-a : envoi du code refusé, encadré au premier temps (trop de demandes, envoi impossible…). */
  sendError?: WhatsAppCodeBoxError;
  /**
   * Ticket 040-b : second temps de P2 pour un compte entré par WhatsApp, le code reçu à l'adresse e-mail (écran du
   * code de `attachProvenEmail`, 027-e). Absent au premier temps.
   */
  emailProof?: { step: "code"; code: AddEmailFormState };
}

export const PHONE_ERRORS: Record<ProMobileError, PhoneFieldError> = {
  EMPTY: "phoneRequired",
  INVALID: "invalidPhone",
  NOT_MOROCCAN_MOBILE: "notMoroccanMobile",
};

/** Taille maximale de ce que le serveur accepte d'un champ, avant toute vérification (rien d'énorme ne passe). */
export const PROFILE_FIELD_LIMITS = {
  displayName: DISPLAY_NAME_MAX_LENGTH * 4,
  profession: PROFESSION_MAX_LENGTH * 4,
  phone: 64,
  email: EMAIL_ADDRESS_MAX_LENGTH + 10,
} as const;

/** Ce qui est enregistré, déjà vérifié. */
export interface ValidProfile {
  displayName: string;
  profession: string;
  declaredPhoneE164: string;
}

export type SaveProfileResult = { status: "SAVED" } | { status: "PHONE_TAKEN" };

/**
 * Ce qui est enregistré. Sans numéro (ticket 040-a, interrupteur allumé) : le nom et le métier seulement, le numéro
 * sera écrit à la preuve.
 */
export type ProfileToSave = Omit<ValidProfile, "declaredPhoneE164"> & { declaredPhoneE164?: string };

export interface ProfileServices {
  /** Enregistre le profil du compte connecté (crée le lien à la première fois). */
  saveProfile(profile: ProfileToSave): Promise<SaveProfileResult>;
  /** Journal du serveur : jamais de numéro en entier, jamais le message d'une erreur de la base. */
  logError(message: string, details: Record<string, string>): void;
}

export type ProfileOutcome = { kind: "saved" } | { kind: "state"; state: ProfileFormState };

/** Vérifie la saisie ; renvoie le profil prêt à enregistrer, ou les erreurs à afficher sous les champs. */
export function validateProfile(
  values: ProfileFormValues,
): { ok: true; profile: ValidProfile } | { ok: false; errors: ProfileFormErrors } {
  const displayName = normalizeProfileText(values.displayName);
  const profession = normalizeProfileText(values.profession);
  const phone = parseProMobile(values.phone);
  const errors: ProfileFormErrors = {};
  const nameError = checkDisplayName(displayName);
  if (nameError) errors.displayName = nameError;
  const professionError = checkProfession(profession);
  if (professionError) errors.profession = professionError;
  if (!phone.ok) errors.phone = PHONE_ERRORS[phone.error];
  if (!phone.ok || nameError || professionError) return { ok: false, errors };
  return { ok: true, profile: { displayName, profession, declaredPhoneE164: phone.e164 } };
}

/** Un envoi de P2 : vérification, puis enregistrement. */
export async function runProfileStep(
  values: ProfileFormValues,
  services: ProfileServices,
): Promise<ProfileOutcome> {
  const checked = validateProfile(values);
  if (!checked.ok) return { kind: "state", state: { values, errors: checked.errors, isSaveFailed: false } };

  try {
    const result = await services.saveProfile(checked.profile);
    if (result.status === "PHONE_TAKEN") {
      return { kind: "state", state: { values, errors: { phone: "phoneTaken" }, isSaveFailed: false } };
    }
    return { kind: "saved" };
  } catch (error) {
    // Ni le message de l'erreur (une contrainte de la base peut y recopier la ligne refusée), ni le numéro entier.
    services.logError("P2 : profil non enregistré", {
      error: error instanceof Error ? error.name : "inconnue",
      phone: maskPhoneNumber(checked.profile.declaredPhoneE164),
    });
    return { kind: "state", state: { values, errors: {}, isSaveFailed: true } };
  }
}
