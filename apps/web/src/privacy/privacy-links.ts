import type { AppLocale } from "@rdv/i18n";
import { PRIVACY_PATHS } from "../seo/site";

/**
 * Liens de la page « Confidentialité » (ticket 037 ; maquette `confidentialite.md`, critères 6 et 7 ; avis de
 * l'architecte du 2026-12-19, partie 1.5).
 */

/** Paramètre posé par la ligne « Confidentialité » des Réglages (P9) : l'en-tête montre « Retour aux réglages ». */
export const FROM_SETTINGS_PARAM = "depuis";

/** Seule valeur lue du paramètre. Le lien de retour est fixe (`/pro/reglages`), jamais tiré du paramètre. */
export const FROM_SETTINGS_VALUE = "reglages";

type QueryValue = string | string[] | undefined;

/** Vrai seulement pour `?depuis=reglages` (une seule valeur, exactement celle-ci). */
export function isOpenedFromSettings(value: QueryValue): boolean {
  return value === FROM_SETTINGS_VALUE;
}

/** Adresse de la page dans la langue affichée (liens de C1, C2, P1, présentation, `/suppression-compte`). */
export function privacyPathOf(locale: AppLocale): string {
  return PRIVACY_PATHS[locale];
}

/** Adresse ouverte par la ligne de P9 : langue du professionnel, avec `?depuis=reglages`. */
export function privacyPathFromSettings(locale: AppLocale): string {
  return `${PRIVACY_PATHS[locale]}?${FROM_SETTINGS_PARAM}=${FROM_SETTINGS_VALUE}`;
}
