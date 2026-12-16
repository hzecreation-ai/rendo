/**
 * Aperçu du lien du professionnel dans WhatsApp, Instagram… (ticket 017 ; maquette `apercu-du-lien.md`).
 * Règles des textes et de l'image, sans base ni réseau.
 */

/** Points (et espaces) en fin de métier : la phrase de l'aperçu ajoute le sien (« {profession}. Choisissez… »). */
const TRAILING_PERIODS = /[\s.]+$/u;

/**
 * Métier tel qu'il entre dans la phrase de l'aperçu (CA1), ou `null` s'il est vide : la phrase devient alors
 * « Choisissez votre créneau… », sans point ni espace en tête. Un métier qui finit déjà par un point n'en
 * reçoit pas un second.
 */
export function previewProfession(profession: string): string | null {
  const trimmed = profession.trim().replace(TRAILING_PERIODS, "");
  return trimmed === "" ? null : trimmed;
}

/** Écriture des initiales dessinées dans l'image : elle choisit la police (ticket 017, question 2). */
export type InitialsScript = "none" | "latin" | "arabic" | "other";

const ARABIC_LETTER = /\p{Script=Arabic}/u;
const LATIN_OR_DIGIT = /^[\p{Script=Latin}\p{Nd}]$/u;

/**
 * Écriture des initiales (`initialsOf`) : `arabic` dès qu'une lettre est arabe (les polices arabes des thèmes
 * ont aussi les lettres latines), `latin` pour des lettres latines ou des chiffres, `none` sans initiale,
 * `other` pour un autre alphabet, qu'aucune police de l'image ne sait dessiner.
 */
export function initialsScript(initials: string): InitialsScript {
  const characters = [...initials].filter((character) => character.trim() !== "");
  if (characters.length === 0) return "none";
  if (characters.some((character) => ARABIC_LETTER.test(character))) {
    return characters.every((character) => ARABIC_LETTER.test(character) || LATIN_OR_DIGIT.test(character))
      ? "arabic"
      : "other";
  }
  return characters.every((character) => LATIN_OR_DIGIT.test(character)) ? "latin" : "other";
}

/**
 * Initiales dans l'ordre de lecture, une par case (ticket 017, question 2) : le moteur d'image n'applique qu'un
 * sens d'écriture simplifié ; l'image place elle-même chaque initiale arabe (la première à droite) au lieu de
 * compter sur lui. Initiales latines (« NT ») : une seule case.
 */
export function initialsCells(initials: string): string[] {
  if (initialsScript(initials) !== "arabic") return initials === "" ? [] : [initials];
  return initials.split(" ").filter((cell) => cell !== "");
}

/**
 * Sens des initiales (BUG-006, revue + QA) : celui du nom, comme `dir="auto"` des pastilles HTML (P2, C1, C2) :
 * de droite à gauche si la **première** initiale est arabe (« ن ت », « ك C » : première lettre à droite), de
 * gauche à droite sinon (« C ك » : « C » à gauche). Pastille et image montrent ainsi le même ordre.
 */
export function areInitialsRightToLeft(initials: string): boolean {
  const first = [...initials].find((character) => character.trim() !== "");
  return first !== undefined && ARABIC_LETTER.test(first);
}
