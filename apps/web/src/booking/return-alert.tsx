"use client";

import type { ReactNode } from "react";
import { useEffect, useRef } from "react";
import { Message } from "../components/ui/message";

/**
 * Retour de C2 parce que le créneau a été pris ou n'est plus proposé (ticket 014, CA5 bis) : encadré annoncé tout
 * de suite (`role="alert"`) en haut de C1, qui reçoit le focus à l'arrivée pour être lu en premier. Sans
 * JavaScript, l'encadré est là quand même, sans le focus.
 *
 * Variante `info` : la dernière heure libre vient d'être prise, il ne reste aucun créneau ; seul l'encadré
 * « aucun créneau » s'affiche, et c'est lui qui reçoit le focus et est annoncé (recette PO du 16/12/2026, R2).
 *
 * `pathAfterReload` (ticket 059-i, CA3) : adresse de la page sans l'erreur, mise à la place de l'adresse actuelle une
 * fois le message montré. Sans JavaScript, l'adresse garde l'erreur.
 */
export function ReturnAlert({
  children,
  variant = "error",
  pathAfterReload,
}: {
  children: ReactNode;
  variant?: "error" | "info";
  pathAfterReload?: string;
}) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    ref.current?.focus();
  }, []);
  useEffect(() => {
    if (pathAfterReload) window.history.replaceState(window.history.state, "", pathAfterReload);
  }, [pathAfterReload]);
  return (
    <Message variant={variant} role="alert" ref={ref}>
      {children}
    </Message>
  );
}
