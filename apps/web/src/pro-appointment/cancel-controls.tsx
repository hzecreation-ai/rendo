"use client";

import {
  type FormEvent,
  type ReactNode,
  createContext,
  useActionState,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";
import { useIsBarSticky, useIsHydrated } from "../components/browser-state";
import { Button, buttonClassName } from "../components/ui/button";
import { CrossIcon, VideoIcon } from "../components/ui/icons";
import { useSendFailureSafeAction } from "../components/send-failure";
import { Message } from "../components/ui/message";

/**
 * Annulation en deux temps sur l'écran P6 (ticket 018, CA2 ; maquette P6, parties 2.3 et 6), sur le même écran :
 * « Annuler le rendez-vous » remplace le bouton par l'encadré de confirmation ; seul « Oui, annuler le rendez-vous »
 * annule. Sans JavaScript, « Annuler le rendez-vous » est un lien vers `?annuler` (le serveur rend l'encadré) et
 * « Oui » envoie un formulaire ordinaire ; « Non » revient à l'adresse sans `?annuler`.
 */

/** État renvoyé par l'action « Oui » quand elle ne redirige pas : la confirmation reste ouverte avec l'erreur. */
export interface CancelFormState {
  error: "cancelFailed" | null;
}

const INITIAL_CANCEL_STATE: CancelFormState = { error: null };

/** Envoi de « Oui » qui n'aboutit pas (coupure du réseau, BUG-011) : la confirmation reste ouverte avec l'erreur. */
const toCancelFailed = (): CancelFormState => ({ error: "cancelFailed" });

interface CancelContextValue {
  isOpen: boolean;
  open: () => void;
  close: () => void;
}

const CancelContext = createContext<CancelContextValue | null>(null);

function useCancelContext(): CancelContextValue {
  const context = useContext(CancelContext);
  if (!context) throw new Error("Composant d'annulation hors de CancelProvider.");
  return context;
}

/** Bouton « Annuler le rendez-vous » visible (il y en a un par place : ligne du nom, barre du bas). */
function focusVisibleTrigger(): void {
  const triggers = document.querySelectorAll<HTMLElement>("[data-cancel-trigger]");
  [...triggers].find((trigger) => trigger.offsetParent !== null)?.focus();
}

/** État ouvert ou fermé de la confirmation, partagé par les boutons et l'encadré. */
export function CancelProvider({ initialOpen, children }: { initialOpen: boolean; children: ReactNode }) {
  const [isOpen, setIsOpen] = useState(initialOpen);
  const [closeCount, setCloseCount] = useState(0);

  // Fermée par « Non » ou Échap : le focus revient au bouton « Annuler le rendez-vous » (partie 6).
  useEffect(() => {
    if (closeCount > 0) focusVisibleTrigger();
  }, [closeCount]);

  const value: CancelContextValue = {
    isOpen,
    open: () => setIsOpen(true),
    close: () => {
      setIsOpen(false);
      setCloseCount((count) => count + 1);
    },
  };
  return <CancelContext.Provider value={value}>{children}</CancelContext.Provider>;
}

/** Lien d'une action de P6 : son texte et son adresse. */
export interface ProActionLink {
  label: string;
  href: string;
}

/**
 * Actions de P6 à une place donnée. `inline` : au bout de la ligne du nom (ordinateur) ; `bar` : en bas, pleine
 * largeur, à portée du pouce (téléphone), fixée en bas seulement si l'écran est assez haut (pas à 200 %).
 *
 * - « Rejoindre la visio » (ticket 022-d ; maquette `c5-visio.md`, planches 6d et 6e), pendant la fenêtre de la
 *   visio : bouton plein avec la caméra, **avant** « Annuler » (au-dessus sur téléphone) ; seul après le début. Un
 *   simple lien vers l'entrée de la visio (marche sans JavaScript).
 * - « Annuler le rendez-vous » : à contour framboise avec une croix, jamais plein (`themes.md`, partie 4).
 *
 * Confirmation d'annulation ouverte : rien ici (l'encadré porte la seule action pleine, « Oui »).
 */
export function ProAppointmentActions({
  cancel,
  joinVideo = null,
  placement,
}: {
  cancel: ProActionLink | null;
  joinVideo?: ProActionLink | null;
  placement: "inline" | "bar";
}) {
  const { isOpen, open } = useCancelContext();
  const isBarSticky = useIsBarSticky();
  const isHydrated = useIsHydrated();
  if (isOpen || (!cancel && !joinVideo)) return null;
  const isBlock = placement === "bar";
  const links = (
    <>
      {joinVideo ? (
        <a href={joinVideo.href} data-join-video="" className={buttonClassName({ isBlock })}>
          <VideoIcon />
          {joinVideo.label}
        </a>
      ) : null}
      {cancel ? (
        <a
          href={cancel.href}
          data-cancel-trigger=""
          // Repère de lecture : la confirmation s'ouvre sur place (sinon, lien vers `?annuler`).
          data-hydrated={isHydrated ? "" : undefined}
          onClick={(event) => {
            event.preventDefault();
            open();
          }}
          className={buttonClassName({ variant: "cancel", isBlock })}
        >
          <CrossIcon />
          {cancel.label}
        </a>
      ) : null}
    </>
  );
  if (placement === "inline") {
    return <div className="hidden flex-none flex-wrap gap-3 @min-[56em]/frame:flex">{links}</div>;
  }
  return (
    <div
      className={`-mx-4 -mb-6 flex flex-col gap-3 border-t border-border bg-surface px-4 pt-3 pb-4 @min-[56em]/frame:hidden ${
        isBarSticky ? "sticky bottom-0 mt-auto" : "mt-2"
      }`}
    >
      {links}
    </div>
  );
}

export interface CancelConfirmLabels {
  question: string;
  yes: string;
  no: string;
  cancelFailed: string;
}

/**
 * Encadré de confirmation (bord framboise) : la question (`h2`, qui reçoit le focus), le texte et l'aperçu rendus
 * par le serveur, puis « Oui » (framboise plein, le seul bouton plein) et « Non » (contour). Échap ou « Non »
 * referment. Hors ligne, rien ne part et l'erreur s'affiche ; la confirmation reste ouverte pour réessayer.
 * En très grande police : marges réduites et croix cachée, pour ne couper aucun mot (BUG-059).
 */
export function CancelConfirm({
  labels,
  closeHref,
  action,
  children,
}: {
  labels: CancelConfirmLabels;
  closeHref: string;
  action: (state: CancelFormState, formData: FormData) => Promise<CancelFormState>;
  /** Texte de la confirmation, avertissement d'échec et aperçu du message, rendus par le serveur. */
  children: ReactNode;
}) {
  const { isOpen, close } = useCancelContext();
  const [state, formAction, isPending] = useActionState(
    useSendFailureSafeAction(action, toCancelFailed),
    INITIAL_CANCEL_STATE,
  );
  const [isOfflineError, setIsOfflineError] = useState(false);
  const questionRef = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    if (isOpen) questionRef.current?.focus();
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape" && !isPending) close();
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [isOpen, isPending, close]);

  if (!isOpen) return null;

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
      aria-labelledby="cancel-question"
      data-cancel-confirm=""
      className="flex flex-col gap-4 rounded-card border-2 border-danger bg-surface p-5 @max-[13em]/frame:-mx-[16px] @max-[13em]/frame:px-[12px]"
    >
      <h2
        id="cancel-question"
        ref={questionRef}
        tabIndex={-1}
        className="font-heading text-[1.25em] leading-tight font-semibold"
      >
        {labels.question}
      </h2>
      {hasError ? <Message variant="error">{labels.cancelFailed}</Message> : null}
      {children}
      <form
        action={formAction}
        onSubmit={handleSubmit}
        className="flex flex-wrap gap-3 @max-[48em]/frame:flex-col"
      >
        <Button
          type="submit"
          variant="danger"
          isLoading={isPending}
          loadingLabel={labels.yes}
          className="@max-[48em]/frame:w-full @max-[13em]/frame:px-[12px]!"
        >
          <CrossIcon className="@max-[13em]/frame:hidden" />
          {labels.yes}
        </Button>
        <a
          href={closeHref}
          onClick={(event) => {
            event.preventDefault();
            if (!isPending) close();
          }}
          className={`${buttonClassName({ variant: "secondary" })} @max-[48em]/frame:w-full @max-[13em]/frame:px-[12px]!`}
        >
          {labels.no}
        </a>
      </form>
    </section>
  );
}

/**
 * Message après l'appui sur « Oui » (réussite, ou refus parce que l'état a changé entre-temps) : lu par le lecteur
 * d'écran (`role="status"`) et focalisé à l'arrivée (partie 6).
 */
export function CancelNotice({ variant, children }: { variant: "success" | "info"; children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    ref.current?.focus();
  }, []);
  return (
    <Message variant={variant} role="status" ref={ref}>
      {children}
    </Message>
  );
}
