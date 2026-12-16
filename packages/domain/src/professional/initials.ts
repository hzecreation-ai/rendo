/** Première lettre d'un mot (lettre de n'importe quel alphabet). */
const FIRST_LETTER = /\p{L}/u;
const ARABIC_LETTER = /^\p{Script=Arabic}$/u;

/**
 * Initiales du professionnel pour sa pastille (maquette C1, partie 5 ; pas de photo) : la première lettre des deux
 * premiers mots du nom affiché, une seule si le nom n'a qu'un mot. En lettres latines, en capitales (« NT ») ;
 * en arabe, les deux lettres séparées d'une espace (« ن ت »), car collées elles se lieraient en un mot.
 * Les mots sans lettre (« - », « 2 ») sont sautés ; nom sans aucune lettre : chaîne vide.
 */
export function initialsOf(displayName: string): string {
  const letters = displayName
    .split(/\s+/u)
    .map((word) => FIRST_LETTER.exec(word)?.[0])
    .filter((letter): letter is string => Boolean(letter))
    .slice(0, 2);
  if (letters.length === 2 && letters.every((letter) => ARABIC_LETTER.test(letter))) {
    return letters.join(" ");
  }
  return letters.map((letter) => letter.toLocaleUpperCase("fr")).join("");
}
