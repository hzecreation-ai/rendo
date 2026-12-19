/**
 * Connexion du professionnel par code reçu par e-mail (ticket 008 ; ADR 005).
 *
 * Valeurs fixées par l'ADR 005 : code à 6 chiffres, valable 5 minutes, 3 essais par code.
 * Les règles ci-dessous préparent ce que la personne a tapé avant de le confier à la bibliothèque de connexion.
 */

/** Nombre de chiffres du code. */
export const LOGIN_CODE_LENGTH = 6;

/** Durée de validité d'un code. */
export const LOGIN_CODE_VALIDITY_MIN = 5;

/** Nombre d'essais permis pour un même code ; au-delà, il faut en demander un nouveau. */
export const LOGIN_CODE_MAX_ATTEMPTS = 3;

/**
 * Domaine de l'adresse provisoire d'un compte créé par son numéro WhatsApp (ticket 027-a) : `.invalid` ne reçoit
 * jamais de courrier (RFC 2606).
 */
export const CLIENT_ACCOUNT_EMAIL_DOMAIN = "rendo.invalid";

/** Modèle WhatsApp du code de connexion (catégorie « authentification » chez Meta, ADR 004 ; S-067). */
export const WHATSAPP_LOGIN_CODE_TEMPLATE = "code_connexion";

/** Longueur maximale d'une adresse e-mail (RFC 5321 : 254 caractères utiles). */
export const EMAIL_ADDRESS_MAX_LENGTH = 254;

/** Chiffres arabes orientaux (٠ à ٩) et persans (۰ à ۹) : un clavier arabe peut les taper. */
const EASTERN_DIGIT_OFFSETS = [0x0660, 0x06f0];

/**
 * Code tel qu'on le compare : les espaces et tirets collés sont retirés (« 482 915 », « 482-915 »),
 * et les chiffres arabes orientaux deviennent des chiffres occidentaux. Les autres caractères sont gardés :
 * le code est alors refusé comme incomplet, sans être deviné.
 */
export function normalizeLoginCode(raw: string): string {
  return [...raw]
    .filter((character) => !/[\s\-‐-―−]/u.test(character))
    .map((character) => {
      const codePoint = character.codePointAt(0) ?? 0;
      for (const offset of EASTERN_DIGIT_OFFSETS) {
        if (codePoint >= offset && codePoint <= offset + 9) return String(codePoint - offset);
      }
      return character;
    })
    .join("");
}

/** Vrai si le code (déjà normalisé) a exactement le bon nombre de chiffres. */
export function isCompleteLoginCode(code: string): boolean {
  return new RegExp(`^[0-9]{${LOGIN_CODE_LENGTH}}$`).test(code);
}

/** Adresse telle qu'on la garde : sans espace autour, en minuscules (une adresse = un compte). */
export function normalizeEmailAddress(raw: string): string {
  return raw.trim().toLowerCase();
}

export type EmailAddressCheck = "EMPTY" | "INVALID" | "VALID";

/**
 * Contrôle simple de l'adresse saisie : une partie avant « @ », un domaine avec un point, aucune espace.
 * Le seul vrai contrôle est l'arrivée du code : on ne refuse ici que ce qui ne peut pas être une adresse.
 */
export function checkEmailAddress(raw: string): EmailAddressCheck {
  const email = normalizeEmailAddress(raw);
  if (email === "") return "EMPTY";
  if (email.length > EMAIL_ADDRESS_MAX_LENGTH) return "INVALID";
  const isPlausible = /^[^\s@]+@[^\s@.]+(\.[^\s@.]+)+$/u.test(email);
  return isPlausible ? "VALID" : "INVALID";
}
