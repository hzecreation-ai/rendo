"use client";

import { type ReactNode, useEffect, useRef } from "react";

/**
 * Titre (`h1`) qui reçoit le focus à l'arrivée : le lecteur d'écran repart du haut de la page (page « Votre compte est
 * en cours de suppression », ticket 036 ; maquette `suppression-compte.md`, partie 6).
 */
export function FocusedTitle({ className, children }: { className?: string; children: ReactNode }) {
  const ref = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    ref.current?.focus();
  }, []);
  return (
    <h1 ref={ref} tabIndex={-1} className={`focus:outline-none focus-visible:outline-2 ${className ?? ""}`}>
      {children}
    </h1>
  );
}
