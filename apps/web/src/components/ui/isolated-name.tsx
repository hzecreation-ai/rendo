import { Fragment, type ReactNode } from "react";

/** Nom de service écrit en lettres latines dans les textes arabes de P1 et C6 (maquette C6, partie 12.3). */
export const GOOGLE_NAME = "Google";

/**
 * Isole chaque occurrence d'un nom en lettres latines (`<bdi dir="ltr">`) dans un texte traduit, pour qu'il garde
 * son sens d'écriture au milieu d'une phrase arabe (maquette C6, partie 12.3 : « Google » isolé). Le texte lui-même
 * ne change pas ; sans le nom, il est rendu tel quel. En français, l'isolement est sans effet visible.
 */
export function isolateName(text: string, name: string = GOOGLE_NAME): ReactNode {
  const parts = text.split(name);
  if (parts.length === 1) return text;
  return parts.map((part, index) => (
    <Fragment key={index}>
      {index > 0 ? <bdi dir="ltr">{name}</bdi> : null}
      {part}
    </Fragment>
  ));
}
