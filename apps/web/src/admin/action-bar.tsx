"use client";

import type { ReactNode } from "react";
import { useIsBarSticky } from "../components/browser-state";

/**
 * Bouton principal de la fiche (maquette, `.actionbar`) : au téléphone, barre du bas, fixée si
 * l'écran a assez de hauteur ; sur ordinateur, à sa place dans la page. Dans le code, elle suit la
 * situation. Pas pour les écrans d'action : leur bouton suit l'effet montré, sans être fixé (`ActionForm`).
 */
export function ActionBar({ children }: { children: ReactNode }) {
  const isBarSticky = useIsBarSticky();
  return (
    <div
      className={[
        "order-last -mx-4 mt-auto -mb-6 border-t border-border bg-surface px-4 pt-3 pb-4",
        isBarSticky ? "sticky bottom-0" : "",
        "@min-[48em]/admin:static @min-[48em]/admin:order-none @min-[48em]/admin:m-0 @min-[48em]/admin:border-0 @min-[48em]/admin:bg-transparent @min-[48em]/admin:p-0",
      ].join(" ")}
    >
      {children}
    </div>
  );
}
