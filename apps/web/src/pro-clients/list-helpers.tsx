"use client";

import { ProgressLink } from "../navigation/progress-link";
import { type ReactNode, useEffect, useRef } from "react";
import { useIsOnline } from "../components/browser-state";
import { Message } from "../components/ui/message";

/** Attribut posé sur chaque lien de ligne des listes de P7 et P8 (cible du focus après « Voir plus »). */
export const ROW_ATTRIBUTE = "data-list-row";

/**
 * Après « Voir plus de clients » ou « Voir les rendez-vous plus anciens » (maquettes P7 et P8, partie 6), le focus va
 * sur la première ligne ajoutée. Ne fait rien au premier affichage, ni quand la liste change pour une autre raison
 * (`resetKey` : la recherche tapée).
 */
export function FocusAddedRow({
  listId,
  rowCount,
  resetKey = "",
}: {
  listId: string;
  rowCount: number;
  resetKey?: string;
}) {
  const previous = useRef({ rowCount, resetKey });
  useEffect(() => {
    const before = previous.current;
    previous.current = { rowCount, resetKey };
    if (before.resetKey !== resetKey || rowCount <= before.rowCount) return;
    const rows = document.getElementById(listId)?.querySelectorAll<HTMLElement>(`[${ROW_ATTRIBUTE}]`);
    rows?.[before.rowCount]?.focus();
  }, [listId, rowCount, resetKey]);
  return null;
}

/** « Effacer la recherche » : remet la liste entière et rend le focus au champ de recherche. */
export function ClearSearchLink({
  href,
  inputId,
  className,
  children,
}: {
  href: string;
  inputId: string;
  className: string;
  children: ReactNode;
}) {
  return (
    <ProgressLink
      href={href}
      replace
      scroll={false}
      className={className}
      onClick={() => document.getElementById(inputId)?.focus()}
    >
      {children}
    </ProgressLink>
  );
}

/** Encadré gris « hors ligne » (maquette P7, état 3d) ; ce qui est déjà affiché reste. */
export function OfflineNotice({ text }: { text: string }) {
  return useIsOnline() ? null : <Message variant="offline">{text}</Message>;
}
