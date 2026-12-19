"use client";

import type { ReactNode } from "react";
import { useIsHydrated } from "../components/browser-state";

const SWITCH_CLASSES =
  "inline-flex min-h-12 items-center gap-2 self-start px-1 text-start font-semibold text-primary-text underline " +
  "underline-offset-[3px] cursor-pointer [overflow-wrap:anywhere]";

/**
 * Passage d'un moyen de connexion à l'autre (code sur WhatsApp ou par e-mail), commun à C6 (ticket 027-d) et P1
 * (ticket 040-b) : un simple lien vers l'adresse de l'écran avec l'autre moyen dans la page rendue par le serveur
 * (sans JavaScript, la page revient avec l'autre formulaire), puis un bouton une fois la page prise en main (maquettes
 * C6 et P1, partie 6 : la bascule est un `button`, sans rechargement).
 */
export function MethodSwitch({
  href,
  onSwitch,
  icon = null,
  children,
}: {
  href: string;
  onSwitch: () => void;
  icon?: ReactNode;
  children: ReactNode;
}) {
  const isHydrated = useIsHydrated();
  if (!isHydrated) {
    return (
      <a href={href} className={SWITCH_CLASSES}>
        {icon}
        {children}
      </a>
    );
  }
  return (
    <button type="button" onClick={onSwitch} className={SWITCH_CLASSES}>
      {icon}
      {children}
    </button>
  );
}
