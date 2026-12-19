import { normalizeProfileText } from "../professional/profile";

/**
 * Coordonnées du client sur l'écran C2 « Vos coordonnées » (ticket 015, CA1 ter et CA1 quater ; réponses de
 * l'architecte du 2026-12-15) : son nom et son numéro WhatsApp. Le serveur refait toujours ces vérifications.
 */

/** Longueur maximale du nom du client, comptée comme `maxlength` du navigateur (même limite que le professionnel). */
export const CLIENT_NAME_MAX_LENGTH = 60;

/** Valeur de départ du champ du numéro : « +212 » suivi d'une espace (maquette C2, partie 5). */
export const CLIENT_PHONE_INITIAL_VALUE = "+212 ";

/** Longueur au-delà de laquelle la saisie du numéro est refusée sans être analysée. */
export const CLIENT_PHONE_INPUT_MAX_LENGTH = 30;

export type ClientNameError = "nameRequired" | "nameTooLong";

/** Nom du client tel qu'il est gardé : contrôles retirés, espaces réduites (même nettoyage que P2). */
export function normalizeClientName(raw: string): string {
  return normalizeProfileText(raw);
}

/** Erreur du nom (déjà nettoyé) : vide, puis trop long. Une seule lettre suffit (pas de minimum de 2). */
export function checkClientName(name: string): ClientNameError | null {
  if (name.length === 0) return "nameRequired";
  if (name.length > CLIENT_NAME_MAX_LENGTH) return "nameTooLong";
  return null;
}

/**
 * Numéro laissé vide ou réduit à « +212 » (ou à « + ») : le client n'a rien tapé. Sert à choisir le message
 * « Indiquez votre numéro » plutôt que « Vérifiez ce numéro » (C6, ticket 027-a). Utilisable dans le navigateur.
 */
export function isClientPhoneInputEmpty(raw: string): boolean {
  const compact = raw.replace(/[\s.\-()\u00A0\u202F]/g, "");
  return compact === "" || compact === "+" || compact === "+212" || compact === "00212";
}
