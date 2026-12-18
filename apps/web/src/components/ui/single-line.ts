/** Retours à la ligne (y compris ceux de Windows et les séparateurs Unicode de ligne et de paragraphe). */
const LINE_BREAKS = /\r\n|[\r\n\u2028\u2029]/g;

/**
 * Texte d'une seule ligne (ticket 049, CA2) : chaque retour à la ligne, par exemple collé depuis un autre texte,
 * devient une espace. Les autres caractères ne changent pas (la normalisation complète reste celle du serveur,
 * `normalizeProfileText`).
 */
export function toSingleLine(value: string): string {
  return value.replace(LINE_BREAKS, " ");
}

/**
 * Même chose, avec la position du curseur remise au bon endroit : `caret` est sa position dans `value`, le
 * résultat donne sa position dans le texte corrigé (un « \r\n » ne compte plus que pour un caractère).
 */
export function toSingleLineWithCaret(value: string, caret: number): { value: string; caret: number } {
  return { value: toSingleLine(value), caret: toSingleLine(value.slice(0, caret)).length };
}
