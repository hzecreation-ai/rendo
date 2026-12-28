import type { Locale } from "../locale/locale";

/**
 * Adresse de la page publique « Conditions de l'abonnement » dans chaque langue (ticket 059-p) : une seule source pour
 * le site et pour les e-mails envoyés par la tâche planifiée.
 */
export const SUBSCRIPTION_TERMS_PATHS: Readonly<Record<Locale, string>> = {
  fr: "/conditions",
  ar: "/ar/conditions",
};
