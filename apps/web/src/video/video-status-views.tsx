"use client";

import { type ReactNode, useEffect, useRef, useState } from "react";
import { Button } from "../components/ui/button";
import {
  BrowserIcon,
  CheckIcon,
  ClockIcon,
  CopyIcon,
  CrossIcon,
  PeopleIcon,
  RetryIcon,
  SignalIcon,
  SuccessIcon,
  VideoIcon,
} from "../components/ui/icons";
import type { VideoCallLabels } from "./video-labels";
import { isVideoSupported, readBrowserVideoFeatures } from "./video-support";

/** Rond de l'icône d'une page : couleur du thème, gris (rien à faire) ou erreur. */
type IconTone = "primary" | "muted" | "danger";

const ICON_TONES: Record<IconTone, string> = {
  primary: "bg-primary-soft text-primary-text",
  muted: "bg-cancelled-bg text-cancelled",
  danger: "bg-danger-bg text-danger",
};

/**
 * Page d'information de l'écran C5, au thème du professionnel (maquette C5, planches 4d à 4j) : icône, titre,
 * textes, puis les actions. `focusTitle` : le titre reçoit le focus quand la page remplace un autre état sans
 * rechargement (partie 6) ; une page servie telle quelle par le serveur le laisse en haut de la page.
 */
export function VideoInfoView({
  header,
  icon,
  tone = "primary",
  title,
  focusTitle = false,
  children,
  actions,
}: {
  header: ReactNode;
  icon: ReactNode;
  tone?: IconTone;
  title: string;
  focusTitle?: boolean;
  children?: ReactNode;
  actions?: ReactNode;
}) {
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    if (focusTitle) heading.current?.focus();
  }, [focusTitle]);
  return (
    <div className="flex flex-1 flex-col">
      {header}
      <main className="flex flex-1 flex-col items-center justify-center gap-4 px-5 py-8 text-center [overflow-wrap:anywhere]">
        <span
          aria-hidden="true"
          className={`grid size-16 shrink-0 place-items-center rounded-full ${ICON_TONES[tone]}`}
        >
          {icon}
        </span>
        <h1
          ref={heading}
          tabIndex={focusTitle ? -1 : undefined}
          className="font-heading text-[1.375rem] leading-snug font-semibold"
        >
          {title}
        </h1>
        {children}
        {actions ? <div className="flex w-full max-w-[22rem] flex-col gap-3">{actions}</div> : null}
      </main>
    </div>
  );
}

/** Texte d'une page d'information (largeur de lecture bornée). */
function InfoText({ children, isMuted = true }: { children: ReactNode; isMuted?: boolean }) {
  return <p className={`max-w-[34ch] ${isMuted ? "text-text-muted" : ""}`}>{children}</p>;
}

/** Copie l'adresse de la page ; repli pour les navigateurs intégrés sans `navigator.clipboard`. */
async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    const field = document.createElement("textarea");
    field.value = text;
    field.setAttribute("readonly", "");
    field.style.position = "fixed";
    field.style.opacity = "0";
    document.body.append(field);
    field.select();
    try {
      return document.execCommand("copy");
    } catch {
      return false;
    } finally {
      field.remove();
    }
  }
}

/**
 * Navigateur qui ne permet pas la visio (ticket 022-e, CA2 ; planche 4d), vu **avant** toute demande d'accès.
 * « Copier le lien » copie l'adresse de cette page (le même lien personnel, qui marche aussitôt dans Chrome ou
 * Safari) puis le dit dans une zone `status`. Si la copie est impossible, l'adresse s'affiche pour être copiée à
 * la main.
 */
export function UnsupportedBrowserView({ header, labels }: { header: ReactNode; labels: VideoCallLabels }) {
  const [copy, setCopy] = useState<"IDLE" | "COPIED" | "FAILED">("IDLE");
  const [address, setAddress] = useState("");
  return (
    <VideoInfoView
      header={header}
      icon={<BrowserIcon className="size-8" />}
      title={labels.unsupportedTitle}
      actions={
        <Button
          isBlock
          onClick={() => {
            const href = window.location.href;
            setAddress(href);
            void copyText(href).then((isCopied) => setCopy(isCopied ? "COPIED" : "FAILED"));
          }}
        >
          <CopyIcon />
          {labels.copyLink}
        </Button>
      }
    >
      <InfoText isMuted={false}>{labels.unsupportedText}</InfoText>
      <p className="max-w-[34ch] text-small text-text-muted">{labels.unsupportedMenuHint}</p>
      <div role="status" className="w-full max-w-[22rem] empty:hidden">
        {copy === "COPIED" ? (
          <p className="flex items-start gap-2.5 rounded-lg border-s-4 border-success bg-success-bg px-3.5 py-3 text-start text-message">
            <SuccessIcon className="mt-[0.15em] text-success" />
            <span>{labels.linkCopied}</span>
          </p>
        ) : null}
        {copy === "FAILED" ? (
          <p
            dir="ltr"
            className="rounded-lg border border-border bg-surface px-3.5 py-3 text-start select-all"
          >
            {address}
          </p>
        ) : null}
      </div>
    </VideoInfoView>
  );
}

/**
 * Trop tôt (ticket 022-e, CA3 ; planche 4e) : heure d'ouverture, et la page passe seule à l'entrée à cette heure
 * (question 4, décision 46). `opensInMs` est donné par le serveur (heure du serveur, jamais celle du téléphone) ;
 * une page mise en veille vérifie l'heure à son retour au premier plan. Le navigateur est vérifié dès l'arrivée :
 * s'il ne permet pas la visio, on le dit tout de suite.
 */
export function TooEarlyView({
  header,
  labels,
  text,
  when,
  opensInMs,
  onOpen,
  onUnsupported,
}: {
  header: ReactNode;
  labels: VideoCallLabels;
  /** `video.error.tooEarly.text`, jour et heure d'ouverture déjà écrits par le serveur. */
  text: string;
  when: ReactNode;
  opensInMs: number | null;
  onOpen: () => void;
  onUnsupported: () => void;
}) {
  useEffect(() => {
    if (!isVideoSupported(readBrowserVideoFeatures())) onUnsupported();
  }, [onUnsupported]);

  useEffect(() => {
    if (opensInMs === null) return;
    const startedAt = Date.now();
    const check = () => {
      if (Date.now() - startedAt >= opensInMs) onOpen();
    };
    const timer = window.setTimeout(onOpen, opensInMs);
    document.addEventListener("visibilitychange", check);
    return () => {
      window.clearTimeout(timer);
      document.removeEventListener("visibilitychange", check);
    };
  }, [opensInMs, onOpen]);

  return (
    <VideoInfoView header={header} icon={<ClockIcon className="size-8" />} title={labels.tooEarlyTitle}>
      <InfoText isMuted={false}>{text}</InfoText>
      {labels.tooEarlyHint ? <InfoText>{labels.tooEarlyHint}</InfoText> : null}
      <div className="w-full max-w-[22rem] rounded-card border border-border bg-surface px-4.5 py-4 text-start shadow-card">
        {when}
      </div>
    </VideoInfoView>
  );
}

/** Rendez-vous terminé (planche 4f) : rien à faire ; le professionnel retourne à son rendez-vous. */
export function EndedView({
  header,
  labels,
  back,
}: {
  header: ReactNode;
  labels: VideoCallLabels;
  back?: ReactNode;
}) {
  return (
    <VideoInfoView
      header={header}
      icon={<CheckIcon className="size-8" />}
      tone="muted"
      title={labels.endedTitle}
      actions={back}
    >
      <InfoText>{labels.endedText}</InfoText>
    </VideoInfoView>
  );
}

/** Rendez-vous annulé (planche 4g) : le client choisit un autre créneau ; le professionnel retourne au rendez-vous. */
export function CancelledView({
  header,
  labels,
  action,
}: {
  header: ReactNode;
  labels: VideoCallLabels;
  action?: ReactNode;
}) {
  return (
    <VideoInfoView
      header={header}
      icon={<CrossIcon className="size-8" />}
      tone="muted"
      title={labels.cancelledTitle}
      actions={action}
    >
      <InfoText>{labels.cancelledText}</InfoText>
    </VideoInfoView>
  );
}

/** Déjà deux personnes (planche 4i) : « Réessayer » rentre directement. */
export function RoomFullView({
  header,
  labels,
  onRetry,
}: {
  header: ReactNode;
  labels: VideoCallLabels;
  onRetry: () => void;
}) {
  return (
    <VideoInfoView
      header={header}
      icon={<PeopleIcon className="size-8" />}
      tone="danger"
      title={labels.roomFullTitle}
      focusTitle
      actions={
        <Button isBlock onClick={onRetry}>
          <RetryIcon />
          {labels.retry}
        </Button>
      }
    >
      <InfoText>{labels.roomFullText}</InfoText>
    </VideoInfoView>
  );
}

/**
 * La visio s'est ouverte sur un autre appareil (recette du 022-b, S-053) : **aucune** reconnexion automatique ;
 * seul « Revenir dans la visio » reprend la place. Le professionnel garde « Retour au rendez-vous ».
 */
export function OpenedElsewhereView({
  header,
  labels,
  back,
  onRejoin,
}: {
  header: ReactNode;
  labels: VideoCallLabels;
  back?: ReactNode;
  onRejoin: () => void;
}) {
  return (
    <VideoInfoView
      header={header}
      icon={<VideoIcon className="size-8" />}
      title={labels.openedElsewhereTitle}
      focusTitle
      actions={
        <>
          {back}
          <Button variant={back ? "secondary" : "primary"} isBlock onClick={onRejoin}>
            <VideoIcon />
            {labels.rejoin}
          </Button>
        </>
      }
    >
      <InfoText>{labels.openedElsewhereText}</InfoText>
    </VideoInfoView>
  );
}

/**
 * La reconnexion a échoué (planche 4c), aux couleurs de la salle : le titre reçoit le focus ; « Réessayer »
 * rentre directement dans la salle, sans repasser par l'entrée.
 */
export function ConnectionLostView({ labels, onRetry }: { labels: VideoCallLabels; onRetry: () => void }) {
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    heading.current?.focus();
  }, []);
  return (
    <div
      data-video-room=""
      className="fixed inset-0 z-10 flex flex-col bg-room-bg text-room-text [color-scheme:dark] [font-family:var(--font-system)]"
    >
      <main className="flex flex-1 flex-col items-center justify-center gap-4 overflow-y-auto px-5 py-8 text-center [overflow-wrap:anywhere]">
        <span
          aria-hidden="true"
          className="grid size-16 shrink-0 place-items-center rounded-full bg-room-button text-room-warning"
        >
          <SignalIcon className="size-8" />
        </span>
        <h1 ref={heading} tabIndex={-1} className="text-[1.375rem] leading-snug font-semibold">
          {labels.connectionLostTitle}
        </h1>
        <p className="max-w-[34ch] text-room-muted">{labels.connectionLostText}</p>
      </main>
      <div className="flex shrink-0 justify-center px-4 pt-3 pb-[max(1.125rem,env(safe-area-inset-bottom))]">
        <button
          type="button"
          onClick={onRetry}
          className="inline-flex min-h-12 w-full max-w-[22rem] cursor-pointer items-center justify-center gap-2 rounded-button border border-room-button-border bg-room-button px-5 py-2 font-semibold text-room-text"
        >
          <RetryIcon />
          {labels.retry}
        </button>
      </div>
    </div>
  );
}
