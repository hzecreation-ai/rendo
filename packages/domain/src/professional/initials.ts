/** Lettres d'un mot (lettres de n'importe quel alphabet ; ni chiffre, ni emoji, ni signe). */
const LETTER = /\p{L}/gu;
const ARABIC_LETTER = /^\p{Script=Arabic}$/u;
/**
 * Allongement arabe (tatweel, U+0640) : trait décoratif, pas une lettre du nom (« الـتازي » = « التازي »). Unicode
 * le classe parmi les lettres ; il est retiré avant de chercher l'initiale (revue + QA de BUG-006).
 */
const TATWEEL = "ـ";
/** Article défini arabe, écrit collé au nom (« التازي ») : alif puis lam. */
const ARABIC_ARTICLE = ["ا", "ل"] as const;
/** Premier morceau des prénoms en deux mots (« عبد الله », « عبد الرحيم »…). */
const ABD = "عبد";

function isArabicLetter(letter: string): boolean {
  return ARABIC_LETTER.test(letter);
}

/** Initiale d'un mot (ses lettres) : sa première lettre, ou celle qui suit l'article arabe collé « ال ». */
function wordInitial(letters: string[]): string {
  const hasArticle =
    letters.length > ARABIC_ARTICLE.length &&
    letters[0] === ARABIC_ARTICLE[0] &&
    letters[1] === ARABIC_ARTICLE[1];
  return (hasArticle ? letters[ARABIC_ARTICLE.length] : letters[0]) as string;
}

/**
 * Initiales du professionnel pour sa pastille, **seule règle de toutes les pastilles** (P2, C1, C2, image de
 * l'aperçu du lien) : avis PO du 2026-12-16, `docs/sources.md` S-039 [P], BUG-006.
 *
 * - Le nom est découpé en mots ; un mot sans lettre (« - », « 2 », emoji) est sauté ; les chiffres ne sont
 *   jamais pris.
 * - Arabe : l'article collé « ال » est sauté (« التازي » → « ت ») ; « عبد » suivi d'un autre mot forme un seul
 *   prénom (« عبد الله بنعلي » → « ع ب »).
 * - On garde la première lettre des deux premiers noms ainsi obtenus (une seule si le nom n'en a qu'un).
 * - Dès qu'une initiale est arabe, elles sont séparées d'une espace (« ن ت », « C ك ») : collées, elles se
 *   lieraient en un mot. Sinon collées (« NT »). Les lettres non arabes sont en capitales.
 * - En lettres latines, aucune particule n'est sautée (« Salma El Idrissi » → « SE »).
 *
 * Nom sans aucune lettre : chaîne vide.
 */
export function initialsOf(displayName: string): string {
  const words = displayName
    .split(/\s+/u)
    .map((word) => (word.match(LETTER) ?? []).filter((letter) => letter !== TATWEEL))
    .filter((letters) => letters.length > 0);
  const initials: string[] = [];
  for (let index = 0; index < words.length && initials.length < 2; index += 1) {
    const letters = words[index] as string[];
    initials.push(wordInitial(letters));
    // « عبد » + mot suivant : un seul prénom ; le mot suivant ne donne pas d'initiale.
    if (letters.join("") === ABD && index + 1 < words.length) index += 1;
  }
  const upperCased = initials.map((letter) =>
    isArabicLetter(letter) ? letter : letter.toLocaleUpperCase("fr"),
  );
  return upperCased.join(initials.some(isArabicLetter) ? " " : "");
}
