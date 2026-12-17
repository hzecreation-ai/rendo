"use client";

import { type ReactNode, useEffect, useRef } from "react";
import { Message, type MessageVariant } from "../components/ui/message";

/**
 * Message affiché en haut de C4 au retour d'un envoi (ticket 021-e ; maquette, partie 6) : la réussite
 * (`role="status"`) reçoit le focus à l'arrivée, pour que le client sache que c'est fait ; une erreur
 * (`role="alert"`) est annoncée sans déplacer le focus. Sans JavaScript, le message est là, sans le focus.
 */
export function ArrivalMessage({ variant, children }: { variant: MessageVariant; children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const isFocused = variant === "success";
  useEffect(() => {
    if (isFocused) ref.current?.focus();
  }, [isFocused]);
  return (
    <Message variant={variant} ref={isFocused ? ref : undefined}>
      {children}
    </Message>
  );
}
