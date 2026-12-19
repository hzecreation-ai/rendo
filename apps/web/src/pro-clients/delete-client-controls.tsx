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
import {
  CLEAR_DELETED_CLIENT_PATH,
  withoutDeleteChangedAnnounce,
  withoutDeletionAnnounce,
} from "./delete-client-flow";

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

const INITIAL_DELETE_STATE: DeleteClientFormState = { error: null };

/** Envoi de « Oui » qui n'aboutit pas (coupure du réseau, BUG-011) : la confirmation reste ouverte avec l'erreur. */
const toDeleteFailed = (): DeleteClientFormState => ({ error: "deleteFailed" });

export interface DeleteClientLabels {
  action: string;
  help: string;
  question: string;
  yes: string;
  no: string;
  deleting: string;
  deleteFailed: string;
  /** « Un rendez-vous vient d'être réservé. Vérifiez, puis confirmez de nouveau. » (ticket 048). */
  changed: string;
}

const QUESTION_ID = "p8-delete-question";

/*
 * Très petit écran (moins de 20 em : 320 px avec la police à 200 %) : corbeilles masquées et boutons moins
 * rembourrés, pour qu'aucun mot ne soit coupé en deux (critère 12 de la maquette P8 ; revue + QA du 18/12/2026).
 */
const NARROW_HIDDEN_CLASSES = "@max-[20em]/frame:hidden";
const NARROW_BUTTON_CLASSES = "@max-[20em]/frame:px-2";

/**
 * Bouton « Supprimer ce client » et son encadré. `children` : les lignes de l'encadré rendues par le serveur (ce qui
 * sera effacé, les rendez-vous à venir, « aucun message », « définitive »). Échap ou « Non » referment et rendent le
 * focus au bouton. Hors ligne, rien ne part et l'erreur s'affiche ; l'encadré reste ouvert pour réessayer.
 */
export function DeleteClientControls({
  labels,
  initialOpen,
  isChanged,
  openHref,
  closeHref,
  action,
  children,
}: {
  labels: DeleteClientLabels;
  initialOpen: boolean;
  /** Ticket 048 : la suppression vient d'être refusée, les nombres ont changé (ligne en tête de l'encadré). */
  isChanged: boolean;
  openHref: string;
  closeHref: string;
  action: (state: DeleteClientFormState, formData: FormData) => Promise<DeleteClientFormState>;
  children: ReactNode;
}) {
  const [isOpen, setIsOpen] = useState(initialOpen);
  // Ligne du refus (ticket 048) : montrée jusqu'à ce que l'encadré soit refermé.
  const [isChangedShown, setIsChangedShown] = useState(isChanged);
  const [closeCount, setCloseCount] = useState(0);
  const [state, formAction, isPending] = useActionState(
    useSendFailureSafeAction(action, toDeleteFailed),
    INITIAL_DELETE_STATE,
  );
  const [isOfflineError, setIsOfflineError] = useState(false);
  const isHydrated = useIsHydrated();
  const questionRef = useRef<HTMLHeadingElement>(null);
  const changedRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLAnchorElement>(null);

  const close = useCallback(() => {
    setIsOpen(false);
    setIsChangedShown(false);
    setIsOfflineError(false);
    setCloseCount((count) => count + 1);
  }, []);

  // À l'ouverture, le focus va à la question ; après un refus (ticket 048), à la ligne « Un rendez-vous vient
  // d'être réservé. », lue tout de suite par le lecteur d'écran.
  useEffect(() => {
    if (!isOpen) return;
    if (isChangedShown) changedRef.current?.focus();
    else questionRef.current?.focus();
  }, [isOpen, isChangedShown]);

  // Ligne lue une fois : l'annonce quitte l'adresse (sans recharger), recharger ne la remontre pas.
  useEffect(() => {
    if (!isChanged) return;
    window.history.replaceState(
      window.history.state,
      "",
      withoutDeleteChangedAnnounce(window.location.pathname, window.location.search),
    );
  }, [isChanged]);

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
          className={`${buttonClassName({ variant: "cancel", isBlock: true })} @min-[56em]/frame:inline-flex @min-[56em]/frame:w-auto @min-[56em]/frame:self-start ${NARROW_BUTTON_CLASSES}`}
        >
          <TrashIcon className={NARROW_HIDDEN_CLASSES} />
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
      className="flex flex-col gap-4 rounded-card border-2 border-danger bg-surface p-5 @max-[20em]/frame:-mx-2 @max-[20em]/frame:p-3"
    >
      {isChangedShown ? (
        // Sous 20 em, icône masquée et marges réduites : aucun mot coupé (comme les lignes de l'encadré).
        <div
          data-delete-changed=""
          className="@max-[20em]/frame:[&_svg]:hidden @max-[20em]/frame:[&>div]:px-2"
        >
          <Message variant="info" role="alert" ref={changedRef}>
            {labels.changed}
          </Message>
        </div>
      ) : null}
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
    // Message lu une fois : l'annonce quitte l'adresse (sans recharger la page) et le témoin est effacé. Un échec
    // réseau n'a pas d'effet visible : le témoin s'éteint seul au bout d'une minute.
    window.history.replaceState(window.history.state, "", withoutDeletionAnnounce(window.location.search));
    fetch(CLEAR_DELETED_CLIENT_PATH, { method: "POST", credentials: "same-origin" }).catch(() => undefined);
  }, []);
  return (
    <Message variant="success" role="status" ref={ref}>
      <span data-client-deleted="">{children}</span>
    </Message>
  );
}
