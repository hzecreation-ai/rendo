import {
  DISPLAY_NAME_MAX_LENGTH,
  type DisplayNameError,
  PROFESSION_MAX_LENGTH,
  type ProfessionError,
  checkDisplayName,
  checkProfession,
  normalizeProfileText,
} from "@rdv/domain";

/**
 * Enregistrement de l'écran P11 « Votre compte » (ticket 034) : le professionnel corrige son nom affiché et son
 * métier. Mêmes règles que P2 (`@rdv/domain`, ticket 009) ; le lien (`slug`) n'est jamais touché (architecture
 * partie 5.5). Ce module décide de la réponse ; la base et le journal lui sont fournis, pour être testé sans base
 * (`account-flow.test.ts`). L'action serveur de la page le branche sur les vrais services.
 */

export interface AccountFormValues {
  displayName: string;
  profession: string;
}

export interface AccountFormErrors {
  displayName?: DisplayNameError;
  profession?: ProfessionError;
}

export interface AccountFormState {
  values: AccountFormValues;
  errors: AccountFormErrors;
  /** Échec de l'enregistrement (encadré `proAccount.error.saveFailed`) : la saisie est gardée. */
  isSaveFailed: boolean;
}

/** Taille maximale de ce que le serveur accepte d'un champ, avant toute vérification (rien d'énorme ne passe). */
export const ACCOUNT_FIELD_LIMITS = {
  displayName: DISPLAY_NAME_MAX_LENGTH * 4,
  profession: PROFESSION_MAX_LENGTH * 4,
} as const;

/** Nom et métier tels qu'ils sont enregistrés (déjà normalisés et vérifiés). */
export interface AccountProfile {
  displayName: string;
  profession: string;
}

export interface AccountServices {
  /** Enregistre le nom et le métier du professionnel **connecté** (jamais le lien). */
  saveProfile(profile: AccountProfile): Promise<void>;
  /** Journal du serveur : ni le nom, ni le message d'une erreur de la base. */
  logError(message: string, details: Record<string, string>): void;
}

/**
 * - `saved` : un changement enregistré, retour aux Réglages avec `proAccount.saved` ;
 * - `unchanged` : rien n'a changé, retour aux Réglages sans message (décision du PO du 2026-12-18) ;
 * - `state` : erreurs à montrer, ou échec de l'enregistrement.
 */
export type AccountOutcome =
  { kind: "saved" } | { kind: "unchanged" } | { kind: "state"; state: AccountFormState };

/** Vérifie la saisie ; renvoie le profil prêt à enregistrer, ou les erreurs à afficher sous les champs. */
export function validateAccount(
  values: AccountFormValues,
): { ok: true; profile: AccountProfile } | { ok: false; errors: AccountFormErrors } {
  const displayName = normalizeProfileText(values.displayName);
  const profession = normalizeProfileText(values.profession);
  const errors: AccountFormErrors = {};
  const nameError = checkDisplayName(displayName);
  if (nameError) errors.displayName = nameError;
  const professionError = checkProfession(profession);
  if (professionError) errors.profession = professionError;
  if (nameError || professionError) return { ok: false, errors };
  return { ok: true, profile: { displayName, profession } };
}

/** Un envoi de P11 : vérification, comparaison avec le profil actuel, puis enregistrement. */
export async function runAccountSave(
  values: AccountFormValues,
  current: AccountProfile,
  services: AccountServices,
): Promise<AccountOutcome> {
  const checked = validateAccount(values);
  if (!checked.ok) return { kind: "state", state: { values, errors: checked.errors, isSaveFailed: false } };

  const { profile } = checked;
  if (profile.displayName === current.displayName && profile.profession === current.profession) {
    return { kind: "unchanged" };
  }

  try {
    await services.saveProfile(profile);
    return { kind: "saved" };
  } catch (error) {
    services.logError("P11 : nom et métier non enregistrés", {
      error: error instanceof Error ? error.name : "inconnue",
    });
    return { kind: "state", state: { values, errors: {}, isSaveFailed: true } };
  }
}
