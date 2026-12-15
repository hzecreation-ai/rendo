"use client";

import { useEffect, useRef } from "react";
import { Message } from "../components/ui/message";

/**
 * Retour de C2 parce que le créneau a été pris ou n'est plus proposé (ticket 014, CA5 bis) : encadré d'erreur
 * (`role="alert"`) en haut de C1, qui reçoit le focus à l'arrivée pour être lu tout de suite. Sans JavaScript,
 * l'encadré est là quand même, sans le focus.
 */
export function ReturnAlert({ text }: { text: string }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    ref.current?.focus();
  }, []);
  return (
    <Message variant="error" ref={ref}>
      {text}
    </Message>
  );
}
