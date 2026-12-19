import { CLIENT_HOME_PATH } from "../auth/paths";

/**
 * Adresses du sous-écran « Ajouter votre adresse e-mail » de C7 (ticket 027-e ; décision de l'architecte du
 * 2026-12-19, maquettes de l'étape 9), sans React ni base.
 */

/** Sous-écran d'ajout de l'adresse (groupe `(produit)`, identité du produit). */
export const CLIENT_ADD_EMAIL_PATH = `${CLIENT_HOME_PATH}/ajouter-adresse`;

/** Paramètre et valeur du retour à C7 après l'ajout (`?fait=adresse`, comme `fait=…` de C4). */
export const EMAIL_ADDED_PARAM = "fait";
export const EMAIL_ADDED_VALUE = "adresse";

/** C7 avec le message vert « Votre adresse e-mail est ajoutée… ». */
export const CLIENT_EMAIL_ADDED_PATH = `${CLIENT_HOME_PATH}?${EMAIL_ADDED_PARAM}=${EMAIL_ADDED_VALUE}`;

/** Vrai si l'adresse de C7 demande le message « adresse ajoutée ». */
export function isEmailAddedNotice(query: Record<string, string | string[] | undefined>): boolean {
  const value = query[EMAIL_ADDED_PARAM];
  return (Array.isArray(value) ? value[0] : value) === EMAIL_ADDED_VALUE;
}
