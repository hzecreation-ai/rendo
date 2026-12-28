import { buttonClassName } from "../components/ui/button";
import { Message } from "../components/ui/message";
import { ADMIN_TEXTS } from "./admin-texts";

/** Titre d'un écran de l'administration, dans `AdminFrame`. */
export const ADMIN_TITLE_CLASSES =
  "font-heading text-title leading-tight font-semibold @min-[48em]/admin:text-title-lg";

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
