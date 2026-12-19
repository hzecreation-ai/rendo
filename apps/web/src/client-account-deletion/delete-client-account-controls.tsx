"use client";

import { type FormEvent, useActionState, useCallback, useEffect, useRef, useState } from "react";
import { useIsHydrated } from "../components/browser-state";
import { useSendFailureSafeAction } from "../components/send-failure";
import { Button, buttonClassName } from "../components/ui/button";
import { TrashIcon } from "../components/ui/icons";
import { Message } from "../components/ui/message";

/**
 * « Supprimer mon compte » en bas du groupe « Votre compte » de C7 (ticket 027-c ; maquette `c7-mes-rendez-vous.md`,
 * parties 2.5, 6 et 8), en deux temps sur le même écran, comme P11 (ticket 036) : le bouton à contour framboise
 * (corbeille, jamais plein) est remplacé par l'encadré de confirmation ; seul « Oui, supprimer mon compte » supprime.
 * Sans JavaScript, le bouton est un lien vers `?supprimer` (le serveur rend l'encadré) et « Oui » envoie un formulaire
 * ordinaire ; « Non » revient à l'adresse sans `?supprimer`.
 *
 * Mise en forme pour la colonne de C7 (conteneur `@container/c7`) : sous 20 em (320 px avec la police à 200 %), la
 * corbeille est masquée et les boutons moins rembourrés ; au-delà de 40 em, le bouton ne prend plus toute la largeur.
 */

/** État renvoyé par l'action « Oui » quand elle ne redirige pas : l'encadré reste ouvert avec l'erreur. */
export interface DeleteClientAccountFormState {
  error: "deleteFailed" | null;
}

const INITIAL_DELETE_STATE: DeleteClientAccountFormState = { error: null };

/** Envoi de « Oui » qui n'aboutit pas (coupure du réseau, BUG-011) : l'encadré reste ouvert avec l'erreur. */
const toDeleteFailed = (): DeleteClientAccountFormState => ({ error: "deleteFailed" });

export interface DeleteClientAccountLabels {
  action: string;
  question: string;
  effect: string;
  kept: string;
  askPro: string;
  yes: string;
  no: string;
  deleting: string;
  deleteFailed: string;
}

const QUESTION_ID = "c7-delete-question";

const NARROW_HIDDEN_CLASSES = "@max-[20em]/c7:hidden";
const NARROW_BUTTON_CLASSES = "@max-[20em]/c7:px-2";

/**
 * Bouton « Supprimer mon compte » et son encadré. Échap ou « Non » referment et rendent le focus au bouton ; à
 * l'ouverture, le focus va à la question. Hors ligne, rien ne part et l'erreur s'affiche ; l'encadré reste ouvert pour
 * réessayer (deux envois = une seule suppression).
 */
export function DeleteClientAccountControls({
  labels,
  initialOpen,
  openHref,
  closeHref,
  action,
}: {
  labels: DeleteClientAccountLabels;
  initialOpen: boolean;
  openHref: string;
  closeHref: string;
  action: (state: DeleteClientAccountFormState, formData: FormData) => Promise<DeleteClientAccountFormState>;
}) {
  const [isOpen, setIsOpen] = useState(initialOpen);
  const [closeCount, setCloseCount] = useState(0);
  const [state, formAction, isPending] = useActionState(
    useSendFailureSafeAction(action, toDeleteFailed),
    INITIAL_DELETE_STATE,
  );
  const [isOfflineError, setIsOfflineError] = useState(false);
  const isHydrated = useIsHydrated();
  const questionRef = useRef<HTMLHeadingElement>(null);
  const confirmRef = useRef<HTMLElement>(null);
  const triggerRef = useRef<HTMLAnchorElement>(null);

  const close = useCallback(() => {
    setIsOpen(false);
    setIsOfflineError(false);
    setCloseCount((count) => count + 1);
  }, []);

  // À l'ouverture, le focus va à la question (lue par le lecteur d'écran).
  useEffect(() => {
    if (isOpen) questionRef.current?.focus();
  }, [isOpen]);

  // Refermé par « Non » ou Échap : le focus revient au bouton.
  useEffect(() => {
    if (closeCount > 0) triggerRef.current?.focus();
  }, [closeCount]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      // Seulement si le focus est dans l'encadré (revue + QA) : Échap ailleurs sur la page ne le referme pas.
      const isFocusInside = confirmRef.current?.contains(document.activeElement) ?? false;
      if (event.key === "Escape" && isFocusInside && !isPending) close();
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [isOpen, isPending, close]);

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    // Hors ligne : rien ne part, la même demande repartira au prochain appui.
    if (!navigator.onLine) {
      event.preventDefault();
      setIsOfflineError(true);
      return;
    }
    setIsOfflineError(false);
  };
  const hasError = isOfflineError || (state.error !== null && !isPending);

  if (!isOpen) {
    return (
      <a
        ref={triggerRef}
        href={openHref}
        data-client-delete-trigger=""
        // Repère de lecture : l'encadré s'ouvre sur place (sinon, lien vers `?supprimer`).
        data-hydrated={isHydrated ? "" : undefined}
        onClick={(event) => {
          event.preventDefault();
          setIsOpen(true);
        }}
        className={`${buttonClassName({ variant: "cancel", isBlock: true })} mt-2 @min-[40em]/c7:inline-flex @min-[40em]/c7:w-auto @min-[40em]/c7:self-start hyphens-auto ${NARROW_BUTTON_CLASSES}`}
      >
        <TrashIcon className={NARROW_HIDDEN_CLASSES} />
        {labels.action}
      </a>
    );
  }

  return (
    <section
      ref={confirmRef}
      aria-labelledby={QUESTION_ID}
      aria-busy={isPending || undefined}
      data-client-delete-confirm=""
      className="mt-2 flex flex-col gap-4 rounded-card border-2 border-danger bg-surface p-5 [overflow-wrap:anywhere] @max-[20em]/c7:p-3"
    >
      <h3
        id={QUESTION_ID}
        ref={questionRef}
        tabIndex={-1}
        className="font-heading text-[1.25em] leading-tight font-semibold hyphens-auto"
      >
        {labels.question}
      </h3>
      {hasError ? <Message variant="error">{labels.deleteFailed}</Message> : null}
      <p>{labels.effect}</p>
      <p>{labels.kept}</p>
      <p>{labels.askPro}</p>
      <form action={formAction} onSubmit={handleSubmit} className="flex flex-col gap-3">
        <Button
          type="submit"
          variant="danger"
          isLoading={isPending}
          loadingLabel={labels.deleting}
          isBlock
          className={`hyphens-auto ${NARROW_BUTTON_CLASSES}`}
        >
          <TrashIcon className={NARROW_HIDDEN_CLASSES} />
          {labels.yes}
        </Button>
        <a
          href={closeHref}
          onClick={(event) => {
            event.preventDefault();
            if (!isPending) close();
          }}
          className={`${buttonClassName({ variant: "secondary", isBlock: true })} hyphens-auto ${NARROW_BUTTON_CLASSES}`}
        >
          {labels.no}
        </a>
      </form>
    </section>
  );
}
