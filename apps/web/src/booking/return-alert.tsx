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
 */
export function ReturnAlert({
  children,
  variant = "error",
}: {
  children: ReactNode;
  variant?: "error" | "info";
}) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    ref.current?.focus();
  }, []);
  return (
    <Message variant={variant} role="alert" ref={ref}>
      {children}
    </Message>
  );
}
