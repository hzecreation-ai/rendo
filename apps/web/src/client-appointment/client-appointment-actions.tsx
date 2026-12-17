"use client";

import { useRouter } from "next/navigation";
import {
  type FormEvent,
  type KeyboardEvent,
  type MouseEvent,
  type ReactNode,
  useEffect,
  useRef,
  useState,
  useTransition,
} from "react";
import { useIsBarSticky, useIsHydrated } from "../components/browser-state";
import { Button, buttonClassName } from "../components/ui/button";
import { CheckIcon, CrossIcon, VideoIcon } from "../components/ui/icons";
import { Message } from "../components/ui/message";

/** Envoi d'un formulaire de C4 : réponse du client, ou « Rejoindre la visio » (ticket 022-d). */
type Reply = "CONFIRM" | "CANCEL" | "JOIN_VIDEO";

/**
 * Action serveur d'une réponse : avec le champ `js` (envoi par ce composant), elle renvoie l'adresse où aller ;
 * sans JavaScript, elle redirige elle-même (formulaire HTML ordinaire).
 */
export type ClientReplyAction = (formData: FormData) => Promise<string | undefined>;

/** Textes de C4, déjà traduits par la page (aucun fichier de traduction envoyé au navigateur). */
export interface ClientAppointmentActionLabels {
  confirm: string;
  cancel: string;
  sending: string;
  actionFailed: string;
  rebook: string;
  cancelQuestion: string;
  /** Phrase de la confirmation, avec le nom du professionnel isolé (`<bdi>`). */
  cancelText: ReactNode;
  cancelYes: string;
  cancelNo: string;
  /** « Rejoindre la visio » (ticket 022-d). */
  joinVideo: string;
}

const ICON_CLASSES = "size-[1.15em] shrink-0 stroke-2 @max-[20em]:hidden";
const QUESTION_ID = "c4-cancel-question";

/** Barre du bas : fixée sur téléphone si l'écran est assez haut, à la suite du contenu sur ordinateur (comme C2). */
function barClasses(isSticky: boolean): string {
  return [
    "@container flex flex-col gap-3 border-t border-border bg-surface px-4 pt-3 pb-4",
    isSticky ? "sticky bottom-0" : "",
    "min-[56em]:static! min-[56em]:flex-row min-[56em]:flex-wrap min-[56em]:border-0 min-[56em]:bg-transparent",
    "min-[56em]:px-6 min-[56em]:pt-0 min-[56em]:pb-12",
  ].join(" ");
}

/**
 * Action serveur posée sur le formulaire, pour l'envoi sans JavaScript (la page redirige alors elle-même) : React
 * attend une fonction sans valeur de retour ; l'adresse renvoyée avec `js` n'est lue que par `submit`.
 */
function asFormAction(action: ClientReplyAction): (formData: FormData) => Promise<void> {
  return action as unknown as (formData: FormData) => Promise<void>;
}

const DESKTOP_BUTTON = "min-[56em]:inline-flex min-[56em]:w-auto";

/**
 * Actions de l'écran C4 (ticket 021-e ; maquette, parties 2, 4 et 6) : « Je confirme », « Annuler le rendez-vous »
 * et sa confirmation sur le même écran, ou « Choisir un autre créneau ». Pendant la fenêtre de la visio (ticket 022-d ;
 * maquette `c5-visio.md`, 2.5) : « Rejoindre la visio » en haut de la barre, seul bouton plein (« Je confirme » n'est
 * alors pas proposé), « Annuler » à contour dessous jusqu'à l'heure de début ; c'est aussi un formulaire. Tout marche aussi sans JavaScript :
 * « Annuler le rendez-vous » est un lien vers `?annuler`, « Je confirme » et « Oui, annuler » sont des formulaires.
 *
 * Avec JavaScript : la confirmation s'ouvre sans recharger (focus sur la question ; « Non » ou Échap la referment
 * et rendent le focus à « Annuler ») ; pendant un envoi, le bouton appuyé dit « Envoi… » et un second appui ne
 * renvoie rien ; hors ligne ou en cas d'échec du réseau, l'erreur est annoncée (`role="alert"`) et la carte et les
 * boutons restent : un nouvel appui renvoie la même demande, sans double effet (fonction serveur idempotente).
 */
export function ClientAppointmentActions({
  canConfirm,
  canCancel,
  canJoinVideo = false,
  rebookHref,
  isConfirmInitiallyOpen,
  cancelConfirmHref,
  closeHref,
  confirmAction,
  cancelAction,
  joinVideoAction,
  labels,
}: {
  canConfirm: boolean;
  canCancel: boolean;
  canJoinVideo?: boolean;
  rebookHref: string | null;
  isConfirmInitiallyOpen: boolean;
  cancelConfirmHref: string;
  closeHref: string;
  confirmAction: ClientReplyAction;
  cancelAction: ClientReplyAction;
  /** Action de « Rejoindre la visio » : renvoie l'adresse de l'écran C5 (ou de C4 en cas de refus). */
  joinVideoAction?: ClientReplyAction;
  labels: ClientAppointmentActionLabels;
}) {
  const router = useRouter();
  const isBarSticky = useIsBarSticky();
  // Repère pour les tests : les envois passent par `submit` (hors ligne compris) une fois la page prise en main.
  const isHydrated = useIsHydrated();
  const [isConfirmOpen, setIsConfirmOpen] = useState(canCancel && isConfirmInitiallyOpen);
  const [hasFailed, setHasFailed] = useState(false);
  const [pendingReply, setPendingReply] = useState<Reply | null>(null);
  const [isPending, startTransition] = useTransition();
  const questionRef = useRef<HTMLHeadingElement>(null);
  const cancelLinkRef = useRef<HTMLAnchorElement>(null);
  // Focus à déplacer après le rendu qui ouvre ou ferme la confirmation : sur la question à l'ouverture (aussi à
  // l'arrivée par `?annuler`), sur « Annuler le rendez-vous » à la fermeture.
  const focusTarget = useRef<"question" | "cancel" | null>(isConfirmOpen ? "question" : null);

  useEffect(() => {
    const target = focusTarget.current;
    focusTarget.current = null;
    if (target === "question") questionRef.current?.focus();
    else if (target === "cancel") cancelLinkRef.current?.focus();
  }, [isConfirmOpen]);

  const openConfirm = (event: MouseEvent<HTMLAnchorElement>) => {
    event.preventDefault();
    setHasFailed(false);
    setIsConfirmOpen(true);
    focusTarget.current = "question";
  };

  const closeConfirm = () => {
    if (isPending) return;
    setHasFailed(false);
    setIsConfirmOpen(false);
    focusTarget.current = "cancel";
  };

  const submit = (reply: Reply) => (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (isPending) return;
    if (!navigator.onLine) {
      setHasFailed(true);
      return;
    }
    const formData = new FormData(event.currentTarget);
    formData.set("js", "1");
    setHasFailed(false);
    setPendingReply(reply);
    startTransition(async () => {
      try {
        const action =
          reply === "CONFIRM" ? confirmAction : reply === "CANCEL" ? cancelAction : joinVideoAction;
        if (!action) return;
        const path = await action(formData);
        const current = `${window.location.pathname}${window.location.search}`;
        if (!path || path === current) router.refresh();
        // Écran C5 : une autre page (on y va, et « Retour » ramène sur C4).
        else if (reply === "JOIN_VIDEO" && path.startsWith("/visio/")) router.push(path);
        else router.replace(path, { scroll: false });
      } catch {
        setHasFailed(true);
      }
    });
  };

  const failure = hasFailed ? <Message variant="error">{labels.actionFailed}</Message> : null;

  if (isConfirmOpen) {
    return (
      <section
        aria-labelledby={QUESTION_ID}
        data-hydrated={isHydrated || undefined}
        onKeyDown={(event: KeyboardEvent) => {
          if (event.key === "Escape") closeConfirm();
        }}
        className="@container mx-4 mb-6 flex flex-col gap-3 rounded-card border-2 border-danger bg-danger-bg px-4 py-4 min-[56em]:mx-6 min-[56em]:mb-12"
      >
        <h2
          id={QUESTION_ID}
          ref={questionRef}
          tabIndex={-1}
          className="font-heading text-[1.25em] leading-snug font-semibold"
        >
          {labels.cancelQuestion}
        </h2>
        <p className="text-message">{labels.cancelText}</p>
        {failure}
        <div className="flex flex-col gap-3 min-[56em]:flex-row min-[56em]:flex-wrap">
          <form action={asFormAction(cancelAction)} onSubmit={submit("CANCEL")} className="flex flex-col">
            <Button
              type="submit"
              variant="danger"
              isBlock
              isLoading={isPending && pendingReply === "CANCEL"}
              loadingLabel={labels.sending}
              className={DESKTOP_BUTTON}
            >
              <CrossIcon className={ICON_CLASSES} />
              {labels.cancelYes}
            </Button>
          </form>
          <a
            href={closeHref}
            onClick={(event) => {
              event.preventDefault();
              closeConfirm();
            }}
            className={`${buttonClassName({ variant: "secondary", isBlock: true })} ${DESKTOP_BUTTON}`}
          >
            {labels.cancelNo}
          </a>
        </div>
      </section>
    );
  }

  const canJoin = canJoinVideo && joinVideoAction !== undefined;
  if (!canJoin && !canConfirm && !canCancel && !rebookHref) return null;

  return (
    <div className={barClasses(isBarSticky)} data-hydrated={isHydrated || undefined}>
      {failure ? <div className="min-[56em]:basis-full">{failure}</div> : null}
      {canJoin && joinVideoAction ? (
        <form
          action={asFormAction(joinVideoAction)}
          onSubmit={submit("JOIN_VIDEO")}
          className="flex flex-col"
        >
          <Button
            type="submit"
            isBlock
            isLoading={isPending && pendingReply === "JOIN_VIDEO"}
            loadingLabel={labels.sending}
            className={`${DESKTOP_BUTTON} min-[56em]:min-w-[12em]`}
          >
            <VideoIcon className={ICON_CLASSES} />
            {labels.joinVideo}
          </Button>
        </form>
      ) : null}
      {canConfirm && !canJoin ? (
        <form action={asFormAction(confirmAction)} onSubmit={submit("CONFIRM")} className="flex flex-col">
          <Button
            type="submit"
            isBlock
            isLoading={isPending && pendingReply === "CONFIRM"}
            loadingLabel={labels.sending}
            className={`${DESKTOP_BUTTON} min-[56em]:min-w-[12em]`}
          >
            <CheckIcon className={ICON_CLASSES} />
            {labels.confirm}
          </Button>
        </form>
      ) : null}
      {canCancel ? (
        <a
          ref={cancelLinkRef}
          href={cancelConfirmHref}
          onClick={openConfirm}
          aria-disabled={isPending || undefined}
          className={`${buttonClassName({ variant: "cancel", isBlock: true })} ${DESKTOP_BUTTON}`}
        >
          <CrossIcon className={ICON_CLASSES} />
          {labels.cancel}
        </a>
      ) : null}
      {rebookHref ? (
        <a
          href={rebookHref}
          className={`${buttonClassName({ isBlock: true })} ${DESKTOP_BUTTON} min-[56em]:min-w-[12em]`}
        >
          {labels.rebook}
        </a>
      ) : null}
    </div>
  );
}
