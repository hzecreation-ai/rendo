"use client";

import { type ReactNode, useEffect, useRef } from "react";
import { Message } from "../../../../../components/ui/message";

const TITLE_CLASSES =
  "font-heading text-title leading-tight font-semibold hyphens-auto [overflow-wrap:anywhere] " +
  "focus:outline-none focus-visible:outline-2 @min-[56em]/frame:text-title-lg";

/**
 * Titre des Réglages (`h1`). Après un changement de langue, il reçoit le focus (maquette P9, critère 3) : le
 * lecteur d'écran repart du haut de l'écran, dans la nouvelle langue.
 */
export function SettingsTitle({ children, shouldFocus }: { children: ReactNode; shouldFocus: boolean }) {
  const ref = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    if (shouldFocus) ref.current?.focus();
  }, [shouldFocus]);
  return (
    <h1 ref={ref} tabIndex={-1} className={TITLE_CLASSES}>
      {children}
    </h1>
  );
}

/**
 * Message vert au retour d'un sous-écran après « Enregistrer » (maquette P9, état 2c) : `role="status"`, il reçoit
 * le focus à l'arrivée ; il reste tant qu'on ne quitte pas l'écran.
 */
export function SettingsSavedNotice({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    ref.current?.focus();
  }, []);
  return (
    <Message variant="success" ref={ref}>
      {children}
    </Message>
  );
}
