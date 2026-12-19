"use client";

import { useEffect, useRef } from "react";
import { Message } from "../components/ui/message";

/**
 * Message vert au retour du sous-écran « Ajouter votre adresse e-mail » (ticket 027-e ; maquette, planche 3c et
 * partie 6) : `role="status"`, il reçoit le focus à l'arrivée et reste tant qu'on ne quitte pas C7.
 */
export function EmailAddedNotice({ text }: { text: string }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    ref.current?.focus();
  }, []);
  return (
    <div data-email-added="">
      <Message variant="success" ref={ref}>
        {text}
      </Message>
    </div>
  );
}
