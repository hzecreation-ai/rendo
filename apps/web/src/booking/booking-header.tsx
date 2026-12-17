import { initialsOf } from "@rdv/domain";
import type { ReactNode } from "react";

/**
 * En-tête du professionnel des écrans C2 et C3 (ticket 015 ; maquettes, partie 2) : initiales, nom et métier, comme
 * sur C1, **sans lien de langue** (la langue est celle choisie sur C1 ; changer de langue ferait perdre la saisie).
 * Bande du haut sur téléphone ; sur ordinateur, au-dessus de la colonne du contenu. La pastille disparaît quand
 * l'en-tête fait moins de 20 em (police très grande).
 *
 * `aside` (écran C4, ticket 021-e) : le lien de langue au bout de l'en-tête, comme sur C1 ; il passe à la ligne
 * plutôt que de serrer le nom et le métier.
 */
export function BookingHeader({
  displayName,
  profession,
  aside,
}: {
  displayName: string;
  profession: string;
  aside?: ReactNode;
}) {
  return (
    <header className="border-b border-border bg-surface">
      <div
        className={`@container mx-auto flex w-full items-center gap-3 px-4 py-3 min-[56em]:max-w-[35rem] min-[56em]:px-6 min-[56em]:py-4 ${aside ? "flex-wrap gap-y-1" : ""}`}
      >
        <span
          aria-hidden="true"
          dir="auto"
          className="grid size-[2.75em] shrink-0 place-items-center rounded-avatar bg-avatar-bg font-semibold text-avatar-text @max-[19.5em]:hidden"
        >
          {initialsOf(displayName)}
        </span>
        <div className={`min-w-0 flex-1 ${aside ? "basis-[10em]" : ""}`}>
          {/* BUG-008 : le paragraphe suit le sens de la page (alignement au début de la page, près de la pastille) ;
              le `<bdi>` garde l'ordre des lettres d'un nom écrit dans l'autre sens (BUG-003). */}
          <p className="text-[1.0625em] leading-snug font-semibold [overflow-wrap:anywhere]">
            <bdi dir="auto">{displayName}</bdi>
          </p>
          {profession ? (
            <p className="text-small leading-snug text-text-muted [overflow-wrap:anywhere]">
              <bdi dir="auto">{profession}</bdi>
            </p>
          ) : null}
        </div>
        {aside ? <div className="shrink-0">{aside}</div> : null}
      </div>
    </header>
  );
}

/** Colonne du contenu de C2 et C3 : toute la largeur sur téléphone, 35 rem au centre sur ordinateur. */
export const BOOKING_COLUMN_CLASSES = "mx-auto flex w-full min-w-0 flex-1 flex-col min-[56em]:max-w-[35rem]";

/** Remplace `marker` dans un texte traduit par un élément (nom dans un `<bdi>`, numéro de gauche à droite). */
export function withElement(text: string, marker: string, element: ReactNode): ReactNode {
  const index = text.indexOf(marker);
  if (index < 0) return text;
  return (
    <>
      {text.slice(0, index)}
      {element}
      {text.slice(index + marker.length)}
    </>
  );
}

/** Repère placé à la place d'une variable, remplacé ensuite par `withElement` (jamais affiché). */
export const TEXT_MARKER = "⁣⁣";
