/**
 * Nom affiché et métier du professionnel (écran P2, ticket 009, CA2 et CA3 ; longueurs fixées par le PO le
 * 2026-12-15). Le métier n'est qu'un texte libre : aucune règle n'en dépend (décision 4).
 *
 * Les longueurs se comptent comme `maxlength` du navigateur (longueur JavaScript) : le navigateur et le serveur
 * comptent pareil. Le serveur refait toujours les vérifications.
 */
export const DISPLAY_NAME_MIN_LENGTH = 2;
export const DISPLAY_NAME_MAX_LENGTH = 60;
export const PROFESSION_MAX_LENGTH = 80;

/** Le compteur « {n} caractères sur {max} » n'apparaît qu'à 10 caractères de la limite (maquette P2, partie 5). */
export const PROFILE_COUNTER_MARGIN = 10;

/**
 * Texte tel qu'on le garde : caractères de contrôle (dont les retours à la ligne) retirés, suites d'espaces
 * ramenées à une seule, espaces retirés au début et à la fin. Les lettres arabes et latines, les chiffres, les
 * tirets, les apostrophes et les emoji sont gardés tels quels.
 */
export function normalizeProfileText(raw: string): string {
  return raw
    .replace(/[\r\n\t\v\f\u2028\u2029]+/g, " ")
    .replace(/\p{Cc}/gu, "")
    .replace(/\s+/gu, " ")
    .trim();
}

export type DisplayNameError = "nameRequired" | "nameTooShort" | "nameTooLong";
export type ProfessionError = "professionTooLong";

/** Erreur du nom (déjà normalisé), dans l'ordre fixé par le PO : vide, trop court, trop long. */
export function checkDisplayName(name: string): DisplayNameError | null {
  if (name.length === 0) return "nameRequired";
  if (name.length < DISPLAY_NAME_MIN_LENGTH) return "nameTooShort";
  if (name.length > DISPLAY_NAME_MAX_LENGTH) return "nameTooLong";
  return null;
}

/** Erreur du métier (déjà normalisé) : il est facultatif, seule sa longueur compte. */
export function checkProfession(profession: string): ProfessionError | null {
  return profession.length > PROFESSION_MAX_LENGTH ? "professionTooLong" : null;
}

/** Vrai si le compteur de caractères doit s'afficher pour cette longueur et cette limite. */
export function isProfileCounterShown(length: number, maxLength: number): boolean {
  return length >= maxLength - PROFILE_COUNTER_MARGIN;
}

/**
 * Initiales de la pastille de l'aperçu (maquette P2, partie 5) : première lettre (ou chiffre) des deux premiers
 * mots qui en ont une ; un emoji n'est jamais pris. « Nadia Tazi » → « NT » ; « نادية التازي » → « ن ت » (lettres
 * arabes séparées par une espace, comme dans la maquette, pour rester lisibles) ; un seul mot → sa première lettre.
 * Pour l'article arabe « ال », la lettre qui suit est prise (« التازي » → « ت »).
 */
export function getDisplayInitials(displayName: string): string {
  const initials: string[] = [];
  for (const word of normalizeProfileText(displayName).split(" ")) {
    const letters = [...word].filter((character) => /[\p{L}\p{N}]/u.test(character));
    const withoutArticle =
      letters.length > 2 && letters[0] === "ا" && letters[1] === "ل" ? letters.slice(2) : letters;
    const first = withoutArticle[0];
    if (first) initials.push(first.toLocaleUpperCase());
    if (initials.length === 2) break;
  }
  const isArabic = initials.some((initial) => /\p{Script=Arabic}/u.test(initial));
  return initials.join(isArabic ? " " : "");
}
