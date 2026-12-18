"use client";

import { type KeyboardEvent, type MouseEvent, type ReactNode, useRef } from "react";
import { MenuIcon } from "../../../../components/ui/icons";

/**
 * Bouton « Menu » du petit écran (maquette « Éléments de base », partie 5 : très petit écran ou police agrandie) :
 * il ouvre la liste des entrées du menu sous la barre du haut. Un `<details>` : il marche sans JavaScript, et le
 * navigateur annonce l'état ouvert ou fermé. Avec JavaScript, le focus va sur la première entrée à l'ouverture, et
 * Échap ferme la liste en rendant le focus au bouton.
 */
export function CompactMenu({
  label,
  className,
  children,
}: {
  label: string;
  className?: string;
  children: ReactNode;
}) {
  const detailsRef = useRef<HTMLDetailsElement>(null);

  function handleToggle() {
    const details = detailsRef.current;
    if (details?.open) details.querySelector<HTMLAnchorElement>("a")?.focus();
  }

  // Appui sur une entrée (ticket 046 ; maquette « Indicateur de chargement », partie 2) : la liste se referme tout
  // de suite et le focus revient au bouton « Menu » ; on voit l'écran d'avant, avec la barre de chargement.
  function handleClick(event: MouseEvent<HTMLDetailsElement>) {
    const details = detailsRef.current;
    if (!details?.open || !(event.target instanceof Element) || !event.target.closest("a[href]")) return;
    details.open = false;
    details.querySelector<HTMLElement>("summary")?.focus();
  }

  function handleKeyDown(event: KeyboardEvent<HTMLDetailsElement>) {
    const details = detailsRef.current;
    if (event.key !== "Escape" || !details?.open) return;
    details.open = false;
    details.querySelector<HTMLElement>("summary")?.focus();
  }

  return (
    <details
      ref={detailsRef}
      className={className}
      onToggle={handleToggle}
      onClick={handleClick}
      onKeyDown={handleKeyDown}
    >
      <summary className="inline-flex min-h-12 cursor-pointer list-none items-center gap-1.5 rounded-control border-[1.5px] border-border-input bg-surface px-3 font-semibold text-text [&::-webkit-details-marker]:hidden">
        <MenuIcon />
        {label}
      </summary>
      <div className="absolute inset-x-0 top-full z-20 border-b border-border bg-surface px-4 py-3 shadow-card">
        {children}
      </div>
    </details>
  );
}
