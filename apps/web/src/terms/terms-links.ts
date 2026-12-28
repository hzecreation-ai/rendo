import { SUBSCRIPTION_TERMS_PATHS, areSubscriptionSettingsComplete } from "@rdv/domain";
import type { AppLocale } from "@rdv/i18n";
import { readSubscriptionConfig } from "../server/subscription-config";

/** Liens de la page « Conditions de l'abonnement » (ticket 059-p ; maquette `conditions-abonnement.md`). */

/** Paramètre posé par « Votre abonnement » : l'en-tête montre « Retour à votre abonnement ». */
export const TERMS_ORIGIN_PARAM = "depuis";

/** Seule valeur lue du paramètre. Le lien de retour est fixe, jamais tiré du paramètre. */
const FROM_SUBSCRIPTION_VALUE = "abonnement";

/**
 * La page existe, et des liens y mènent, dès que les sept réglages de l'abonnement sont complets, même avant la date
 * d'ouverture (CA3) ; sinon elle est introuvable et aucun lien n'y mène.
 */
export function areTermsPublished(environment: NodeJS.ProcessEnv = process.env): boolean {
  return areSubscriptionSettingsComplete(readSubscriptionConfig(environment));
}

/** Vrai seulement pour `?depuis=abonnement` (une seule valeur, exactement celle-ci). */
export function isOpenedFromSubscription(value: string | string[] | undefined): boolean {
  return value === FROM_SUBSCRIPTION_VALUE;
}

export function termsPathOf(locale: AppLocale): string {
  return SUBSCRIPTION_TERMS_PATHS[locale];
}

/** Adresse ouverte par « Votre abonnement ». */
export function termsPathFromSubscription(locale: AppLocale): string {
  return `${SUBSCRIPTION_TERMS_PATHS[locale]}?${TERMS_ORIGIN_PARAM}=${FROM_SUBSCRIPTION_VALUE}`;
}
