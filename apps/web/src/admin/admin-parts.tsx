import type { ReactNode } from "react";
import { buttonClassName } from "../components/ui/button";
import { BackIcon } from "../components/ui/icons";
import { Message } from "../components/ui/message";
import { ADMIN_TEXTS } from "./admin-texts";

/** Titre d'un écran de l'administration, dans `AdminFrame`. */
export const ADMIN_TITLE_CLASSES =
  "font-heading text-title leading-tight font-semibold @min-[48em]/admin:text-title-lg";

/** Retour, en haut d'une fiche ou d'une action. Renoncer à une action par ce lien n'enregistre rien. */
export function BackLink({ href, children }: { href: string; children: ReactNode }) {
  return (
    <a
      href={href}
      className="inline-flex min-h-12 items-center gap-1.5 self-start px-1 font-semibold text-primary-text underline underline-offset-[3px]"
    >
      <BackIcon />
      {children}
    </a>
  );
}

/** Lecture impossible (maquette, partie 5) : encadré commun et « Réessayer ». `href` : l'écran demandé. */
export function LoadError({ href }: { href: string }) {
  const { genericError, retry } = ADMIN_TEXTS.shared;
  return (
    <>
      <Message variant="error">{genericError}</Message>
      <a href={href} className={`${buttonClassName({ variant: "secondary" })} self-start`}>
        {retry}
      </a>
    </>
  );
}

/** Motif ou note, cité tel que saisi. */
export function Quote({ text, className = "text-text-muted" }: { text: string; className?: string }) {
  return (
    <p className={className}>
      «&nbsp;<bdi dir="auto">{text}</bdi>&nbsp;»
    </p>
  );
}
