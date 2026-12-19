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
import { useSendFailureSafeAction } from "../components/send-failure";
import { Button, buttonClassName } from "../components/ui/button";
import { TrashIcon } from "../components/ui/icons";
import { Message } from "../components/ui/message";

/**
 * « Supprimer votre compte » en bas de P11 (ticket 036 ; maquette `p11-votre-compte.md`, parties 2 et 8), en deux
 * temps sur le même écran, comme « Supprimer ce client » sur P8 (ticket 035) : le bouton à contour framboise
 * (corbeille, jamais plein) est remplacé par l'encadré de confirmation ; seul « Oui, supprimer mon compte » supprime.
 * Sans JavaScript, le bouton est un lien vers `?supprimer` (le serveur rend l'encadré) et « Oui » envoie un formulaire
 * ordinaire ; « Non » revient à l'adresse sans `?supprimer`.
 *
 * Sur téléphone, la barre « Enregistrer » disparaît tant que l'encadré est ouvert (repère `data-delete-confirm`, lu
 * par le formulaire de P11).
 */

/** État renvoyé par l'action « Oui » quand elle ne redirige pas : l'encadré reste ouvert avec l'erreur. */
export interface DeleteAccountFormState {
  error: "deleteFailed" | null;
}

const INITIAL_DELETE_STATE: DeleteAccountFormState = { error: null };

/** Envoi de « Oui » qui n'aboutit pas (coupure du réseau, BUG-011) : l'encadré reste ouvert avec l'erreur. */
const toDeleteFailed = (): DeleteAccountFormState => ({ error: "deleteFailed" });

export interface DeleteAccountLabels {
  title: string;
  text: string;
  action: string;
  question: string;
  yes: string;
  no: string;
  deleting: string;
  deleteFailed: string;
}

const TITLE_ID = "p11-delete-title";
const QUESTION_ID = "p11-delete-question";

/* Très petit écran (moins de 20 em : 320 px avec la police à 200 %) : corbeilles masquées, boutons moins rembourrés. */
const NARROW_HIDDEN_CLASSES = "@max-[20em]/frame:hidden";
const NARROW_BUTTON_CLASSES = "@max-[20em]/frame:px-2";

/**
 * Zone « Supprimer votre compte » et son encadré. `children` : les lignes de l'encadré rendues par le serveur
 * (rendez-vous annulés, messages, ce qui sera effacé, « définitive »). Échap ou « Non » referment et rendent le focus
 * au bouton. Hors ligne, rien ne part et l'erreur s'affiche ; l'encadré reste ouvert pour réessayer (deux envois = un
 * seul effet, CA7).
 */
export function DeleteAccountControls({
  labels,
  initialOpen,
  openHref,
  closeHref,
  action,
  children,
}: {
  labels: DeleteAccountLabels;
  initialOpen: boolean;
  openHref: string;
  closeHref: string;
  action: (state: DeleteAccountFormState, formData: FormData) => Promise<DeleteAccountFormState>;
  children: ReactNode;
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
      if (event.key === "Escape" && !isPending) close();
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

  return (
    <section
      aria-labelledby={isOpen ? QUESTION_ID : TITLE_ID}
      data-delete-account=""
      className="flex flex-col gap-3 border-t border-border pt-6"
    >
      {isOpen ? (
        <div
          aria-busy={isPending || undefined}
          data-delete-confirm=""
          className="flex flex-col gap-4 rounded-card border-2 border-danger bg-surface p-5 @max-[20em]/frame:-mx-2 @max-[20em]/frame:p-3"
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
            <Button
              type="submit"
              variant="danger"
              isLoading={isPending}
              loadingLabel={labels.deleting}
              isBlock
              className={NARROW_BUTTON_CLASSES}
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
              className={`${buttonClassName({ variant: "secondary", isBlock: true })} ${NARROW_BUTTON_CLASSES}`}
            >
              {labels.no}
            </a>
          </form>
        </div>
      ) : (
        <>
          <h2 id={TITLE_ID} className="text-subtitle leading-snug font-semibold">
            {labels.title}
          </h2>
          <p className="text-text-muted">{labels.text}</p>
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
            className={`${buttonClassName({ variant: "cancel", isBlock: true })} @min-[56em]/frame:inline-flex @min-[56em]/frame:w-auto @min-[56em]/frame:self-start ${NARROW_BUTTON_CLASSES}`}
          >
            <TrashIcon className={NARROW_HIDDEN_CLASSES} />
            {labels.action}
          </a>
        </>
      )}
    </section>
  );
}
