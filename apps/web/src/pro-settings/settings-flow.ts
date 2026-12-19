// Écran P9 « Réglages » (ticket 020) : règles sans base ni réseau, pour la page, ses actions et ses tests.
import { type AppLocale, isLocale } from "@rdv/i18n";
import { LANGUAGE_FIELD } from "./language-field";

export { LANGUAGE_FIELD };

/**
 * Paramètre posé par un sous-écran des Réglages après « Enregistrer » (maquette P9, état 2c) :
 * `/pro/reglages?enregistre=creneaux`. Le message s'affiche tant qu'on reste sur l'écran.
 */
export const SAVED_PARAM = "enregistre";
export const SLOTS_SAVED_VALUE = "creneaux";
/** Retour de P11 « Votre compte » (ticket 034) après un changement enregistré. */
export const ACCOUNT_SAVED_VALUE = "compte";
/** Retour de « Connexion par WhatsApp » (ticket 040-c) après un changement de numéro. */
export const WHATSAPP_CHANGED_VALUE = "whatsapp";

/**
 * Paramètre posé après un changement de langue (`/pro/reglages?langue=changee`) : le titre reçoit le focus
 * (maquette P9, critère 3), y compris quand la page est rechargée en entier (sans JavaScript).
 */
export const LANGUAGE_CHANGED_PARAM = "langue";
export const LANGUAGE_CHANGED_VALUE = "changee";

/** Paramètre de P4 ouvert depuis les Réglages (`/pro/lien?depuis=reglages`) : barre « Retour aux réglages ». */
export const FROM_PARAM = "depuis";
export const FROM_SETTINGS_VALUE = "reglages";

/** Valeur d'un paramètre d'adresse tel que Next.js le donne (absent, une fois, plusieurs fois). */
export type QueryValue = string | string[] | undefined;

function hasValue(value: QueryValue, expected: string): boolean {
  return Array.isArray(value) ? value.includes(expected) : value === expected;
}

/** Message à montrer en haut des Réglages au retour d'un sous-écran, ou `null`. */
export function settingsNoticeOf(value: QueryValue): "slotsSaved" | "accountSaved" | "phoneChanged" | null {
  if (hasValue(value, SLOTS_SAVED_VALUE)) return "slotsSaved";
  if (hasValue(value, ACCOUNT_SAVED_VALUE)) return "accountSaved";
  if (hasValue(value, WHATSAPP_CHANGED_VALUE)) return "phoneChanged";
  return null;
}

/** Vrai si l'écran arrive d'un changement de langue (le titre prend alors le focus). */
export function isLanguageJustChanged(value: QueryValue): boolean {
  return hasValue(value, LANGUAGE_CHANGED_VALUE);
}

/** Vrai si P4 a été ouvert depuis les Réglages. */
export function isFromSettings(value: QueryValue): boolean {
  return hasValue(value, FROM_SETTINGS_VALUE);
}

/** L'autre langue de l'interface : deux langues seulement, le lien propose toujours l'autre. */
export function otherLocaleOf(locale: AppLocale): AppLocale {
  return locale === "fr" ? "ar" : "fr";
}

/** Langue demandée par le formulaire, ou `null` si elle est absente ou inconnue. */
export function readLanguageChoice(formData: FormData): AppLocale | null {
  const value = formData.get(LANGUAGE_FIELD);
  return isLocale(value) ? value : null;
}

/** Ce dont le changement de langue a besoin, injecté (base et cookie en vrai, doublures en test). */
export interface LanguageSwitchServices {
  /** Enregistre la langue sur le compte du professionnel (`Professional.locale`). */
  saveLocale(locale: AppLocale): Promise<void>;
  /** Retient la langue de l'interface (cookie de langue, ticket 007). */
  rememberLocale(locale: AppLocale): Promise<void>;
  /** Journal d'un échec, sans donnée personnelle. */
  logFailure?(error: unknown): void;
}

export type LanguageSwitchOutcome = { kind: "switched"; locale: AppLocale } | { kind: "failed" | "invalid" };

/**
 * Changement de langue (ticket 020, CA4 ; maquette P9, critère 3). La langue est d'abord enregistrée sur le
 * compte ; le cookie n'est posé qu'ensuite : si l'enregistrement échoue, rien n'a changé (« la langue reste celle
 * d'avant, rien n'est à moitié changé », planche 3c). Une langue inconnue ne change rien.
 */
export async function runLanguageSwitch(
  target: AppLocale | null,
  services: LanguageSwitchServices,
): Promise<LanguageSwitchOutcome> {
  if (!target) return { kind: "invalid" };
  try {
    await services.saveLocale(target);
  } catch (error) {
    services.logFailure?.(error);
    return { kind: "failed" };
  }
  await services.rememberLocale(target);
  return { kind: "switched", locale: target };
}
