"use client";

import {
  type FormEvent,
  type ReactNode,
  useActionState,
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";
import { useIsHydrated } from "../components/browser-state";
import { Button, buttonClassName } from "../components/ui/button";
import { TrashIcon } from "../components/ui/icons";
import { Message } from "../components/ui/message";

/**
 * « Supprimer ce client » en deux temps sur la fiche P8 (ticket 035 ; maquette P8, parties 2.2 et 6), sur le même
 * écran : le bouton à contour framboise (corbeille, jamais plein) est remplacé par l'encadré de confirmation ; seul
 * « Oui, supprimer ce client » supprime. Sans JavaScript, le bouton est un lien vers `?supprimer` (le serveur rend
 * l'encadré) et « Oui » envoie un formulaire ordinaire ; « Non » revient à l'adresse sans `?supprimer`.
 */

/** État renvoyé par l'action « Oui » quand elle ne redirige pas : la confirmation reste ouverte avec l'erreur. */
export interface DeleteClientFormState {
  error: "deleteFailed" | null;
}

export interface DeleteClientLabels {
  action: string;
  help: string;
  question: string;
  yes: string;
  no: string;
  deleting: string;
  deleteFailed: string;
}

const QUESTION_ID = "p8-delete-question";

/**
 * Bouton « Supprimer ce client » et son encadré. `children` : les lignes de l'encadré rendues par le serveur (ce qui
 * sera effacé, les rendez-vous à venir, « aucun message », « définitive »). Échap ou « Non » referment et rendent le
 * focus au bouton. Hors ligne, rien ne part et l'erreur s'affiche ; l'encadré reste ouvert pour réessayer.
 */
export function DeleteClientControls({
  labels,
  initialOpen,
  openHref,
  closeHref,
  action,
  children,
}: {
  labels: DeleteClientLabels;
  initialOpen: boolean;
  openHref: string;
  closeHref: string;
  action: (state: DeleteClientFormState, formData: FormData) => Promise<DeleteClientFormState>;
  children: ReactNode;
}) {
  const [isOpen, setIsOpen] = useState(initialOpen);
  const [closeCount, setCloseCount] = useState(0);
  const [state, formAction, isPending] = useActionState(action, { error: null });
  const [isOfflineError, setIsOfflineError] = useState(false);
  const isHydrated = useIsHydrated();
  const questionRef = useRef<HTMLHeadingElement>(null);
  const triggerRef = useRef<HTMLAnchorElement>(null);

  const close = useCallback(() => {
    setIsOpen(false);
    setIsOfflineError(false);
    setCloseCount((count) => count + 1);
  }, []);

  useEffect(() => {
    if (isOpen) questionRef.current?.focus();
  }, [isOpen]);

  // Refermé par « Non » ou Échap : le focus revient au bouton (partie 6).
  useEffect(() => {
    if (closeCount > 0) triggerRef.current?.focus();
  }, [closeCount]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape" && !isPending) close();
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [isOpen, isPending, close]);

  if (!isOpen) {
    return (
      <div data-delete-zone="" className="flex flex-col gap-2">
        <a
          ref={triggerRef}
          href={openHref}
          data-delete-trigger=""
          // Repère de lecture : l'encadré s'ouvre sur place (sinon, lien vers `?supprimer`).
          data-hydrated={isHydrated ? "" : undefined}
          onClick={(event) => {
            event.preventDefault();
            setIsOpen(true);
          }}
          className={`${buttonClassName({ variant: "cancel", isBlock: true })} @min-[56em]/frame:inline-flex @min-[56em]/frame:w-auto @min-[56em]/frame:self-start`}
        >
          <TrashIcon />
          {labels.action}
        </a>
        <p className="text-small text-text-muted">{labels.help}</p>
      </div>
    );
  }

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    // Hors ligne : rien ne part, la même demande repartira au prochain appui (deux envois = un seul effet).
    if (!navigator.onLine) {
      event.preventDefault();
      setIsOfflineError(true);
      return;
    }
    setIsOfflineError(false);
  };
  const hasError = isOfflineError || (state.error !== null && !isPending);

  return (
    <section
      aria-labelledby={QUESTION_ID}
      aria-busy={isPending || undefined}
      data-delete-confirm=""
      className="flex flex-col gap-4 rounded-card border-2 border-danger bg-surface p-5"
    >
      <h2
        id={QUESTION_ID}
        ref={questionRef}
        tabIndex={-1}
        className="font-heading text-[1.25em] leading-tight font-semibold"
      >
        {labels.question}
      </h2>
      {hasError ? <Message variant="error">{labels.deleteFailed}</Message> : null}
      {children}
      <form action={formAction} onSubmit={handleSubmit} className="flex flex-col gap-3">
        <Button type="submit" variant="danger" isLoading={isPending} loadingLabel={labels.deleting} isBlock>
          <TrashIcon />
          {labels.yes}
        </Button>
        <a
          href={closeHref}
          onClick={(event) => {
            event.preventDefault();
            if (!isPending) close();
          }}
          className={buttonClassName({ variant: "secondary", isBlock: true })}
        >
          {labels.no}
        </a>
      </form>
    </section>
  );
}

/**
 * « La fiche de {client} est supprimée. » en haut de P7 (CA5 ; maquette P8, CA 10) : message vert, lu par le lecteur
 * d'écran (`role="status"`) et focalisé à l'arrivée.
 */
export function DeletedNotice({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    ref.current?.focus();
  }, []);
  return (
    <Message variant="success" role="status" ref={ref}>
      <span data-client-deleted="">{children}</span>
    </Message>
  );
}
