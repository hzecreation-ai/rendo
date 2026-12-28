"use client";

import { type ReactNode, useEffect, useRef } from "react";
import { Message } from "../components/ui/message";

/**
 * Suite d'une action, en haut de la fiche (ticket 059-m) : focalisée à l'arrivée pour être lue en premier. L'annonce
 * quitte ensuite l'adresse, sans recharger : recharger la fiche ne la remontre pas.
 */
export function ActionResultNotice({
  variant,
  pathAfterReload,
  children,
}: {
  variant: "success" | "warning";
  pathAfterReload: string;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    ref.current?.focus();
    window.history.replaceState(window.history.state, "", pathAfterReload);
  }, [pathAfterReload]);
  return (
    <Message variant={variant} role={variant === "success" ? "status" : "alert"} ref={ref}>
      {children}
    </Message>
  );
}
