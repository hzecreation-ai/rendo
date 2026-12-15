/**
 * Forme d'un lien de professionnel (`/{slug}`, ticket 009, CA4) : lettres latines minuscules, chiffres et tirets,
 * sans tiret au début, à la fin ni en double. Les règles de création (mots réservés, collisions) viennent avec le
 * ticket 009 ; cette forme sert dès le ticket 032-b à refuser, sans interroger la base, une adresse qui ne peut
 * pas être un lien (`/favicon.ico`, `/Robots.TXT`…).
 */
export const SLUG_MAX_LENGTH = 100;

const SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

export function isWellFormedSlug(value: string): boolean {
  return value.length <= SLUG_MAX_LENGTH && SLUG_PATTERN.test(value);
}
