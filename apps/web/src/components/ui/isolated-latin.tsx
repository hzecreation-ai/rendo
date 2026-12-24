import { Fragment, type ReactNode } from "react";

/**
 * Suite de mots en lettres latines (« Rendo », « iPhone 16 », « Exemple SARL »). Un mot peut commencer par un chiffre
 * après une espace. Un point ou un trait d'union n'en fait partie qu'entre deux caractères (« cndp.ma », « 16.4 »,
 * « Wi-Fi ») : à la fin, le point termine la phrase arabe et doit rester dehors (BUG-034).
 */
const LATIN_RUN = /([A-Za-z][A-Za-z0-9]*(?:[.-][A-Za-z0-9]+)*(?: [A-Za-z0-9]+(?:[.-][A-Za-z0-9]+)*)*)/;

/**
 * Isole les mots en lettres latines d'un texte arabe (`<bdi dir="ltr">`, `principes.md` partie 5), pour qu'ils gardent
 * leur sens d'écriture sans déplacer le reste de la phrase. Le texte lui-même ne change pas ; en français, ou sans mot
 * latin, il est rendu tel quel. Pour un seul nom connu d'avance, voir `isolateName`.
 */
export function isolateLatin(text: string, isArabic: boolean): ReactNode {
  if (!isArabic) return text;
  const parts = text.split(LATIN_RUN);
  if (parts.length === 1) return text;
  return parts.map((part, index) =>
    index % 2 === 1 ? (
      <bdi key={index} dir="ltr">
        {part}
      </bdi>
    ) : (
      <Fragment key={index}>{part}</Fragment>
    ),
  );
}
