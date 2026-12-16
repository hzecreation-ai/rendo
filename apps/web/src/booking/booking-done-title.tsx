"use client";

import { useEffect, useRef } from "react";
import { bookingDraftKey } from "./booking-paths";

/**
 * Titre de C3 « Votre rendez-vous est réservé » (ticket 015, CA7 ter) : il reçoit le focus à l'arrivée et est lu en
 * premier. La saisie gardée de C2 pour ce professionnel est effacée à ce moment (réponse de l'architecte, question 4).
 */
export function BookingDoneTitle({ slug, children }: { slug: string; children: string }) {
  const ref = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    ref.current?.focus();
    try {
      window.sessionStorage.removeItem(bookingDraftKey(slug));
    } catch {
      // Stockage indisponible : rien n'y a été gardé.
    }
  }, [slug]);
  return (
    <h1
      ref={ref}
      tabIndex={-1}
      className="font-heading text-title leading-tight font-semibold hyphens-auto [overflow-wrap:anywhere] focus:outline-none focus-visible:outline-2"
    >
      {children}
    </h1>
  );
}
