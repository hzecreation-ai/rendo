"use client";

import { RoomContext } from "@livekit/components-react";
import { type DisconnectReason, type Room, RoomEvent } from "livekit-client";
import { type ReactNode, useCallback, useEffect, useRef, useState } from "react";
import { Button, buttonClassName } from "../components/ui/button";
import { CheckIcon, VideoIcon } from "../components/ui/icons";
import { afterDisconnect } from "./video-connection";
import type { DeviceFailures } from "./video-device-failures";
import type { VideoEntryBody } from "./video-entry-client";
import type { VideoCallLabels } from "./video-labels";
import { type MediaChoice, VideoPrejoin } from "./video-prejoin";
import { VideoRoomView } from "./video-room";
import {
  CancelledView,
  ConnectionLostView,
  EndedView,
  OpenedElsewhereView,
  RoomFullView,
  TooEarlyView,
  UnsupportedBrowserView,
} from "./video-status-views";

/**
 * Page de l'arrivée, calculée par le serveur (`video-page-state.ts`, ticket 022-e) : l'entrée, ou une page qui dit
 * pourquoi on ne peut pas entrer. Textes déjà écrits par le serveur.
 */
export type VideoCallInitialState =
  | { kind: "ENTRY" }
  | { kind: "UNSUPPORTED_BROWSER" }
  | { kind: "ENDED" }
  | { kind: "CANCELLED" }
  /** `text` : `video.error.tooEarly.text` ; `opensInMs` : délai avant de passer seul à l'entrée, ou `null`. */
  | { kind: "TOO_EARLY"; text: string; opensInMs: number | null };

type Phase =
  | { kind: "PREJOIN"; isRejoining: boolean }
  | { kind: "ROOM"; room: Room; deviceFailures: DeviceFailures }
  | { kind: "LEFT" }
  | { kind: "OPENED_ELSEWHERE" }
  | { kind: "CONNECTION_LOST" }
  | { kind: "ROOM_FULL" }
  | { kind: "UNSUPPORTED" }
  | { kind: "TOO_EARLY"; text: string; opensInMs: number | null }
  | { kind: "ENDED" }
  | { kind: "CANCELLED" };

function phaseOf(initialState: VideoCallInitialState): Phase {
  switch (initialState.kind) {
    case "UNSUPPORTED_BROWSER":
      return { kind: "UNSUPPORTED" };
    case "TOO_EARLY":
      return { kind: "TOO_EARLY", text: initialState.text, opensInMs: initialState.opensInMs };
    case "ENDED":
    case "CANCELLED":
      return { kind: initialState.kind };
    default:
      return { kind: "PREJOIN", isRejoining: false };
  }
}

/** Page « Vous avez quitté la visio » (maquette C5, planche 4j) : le titre reçoit le focus. */
function LeftView({
  header,
  labels,
  backHref,
  onRejoin,
}: {
  header: ReactNode;
  labels: VideoCallLabels;
  backHref?: string;
  onRejoin: () => void;
}) {
  const title = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    title.current?.focus();
  }, []);
  return (
    <div className="flex flex-1 flex-col">
      {header}
      <main className="flex flex-1 flex-col items-center justify-center gap-4 px-5 py-8 text-center [overflow-wrap:anywhere]">
        <span
          aria-hidden="true"
          className="grid size-16 place-items-center rounded-full bg-primary-soft text-primary-text"
        >
          <CheckIcon className="size-8" />
        </span>
        <h1 ref={title} tabIndex={-1} className="font-heading text-[1.375rem] leading-snug font-semibold">
          {labels.leftTitle}
        </h1>
        {labels.leftText ? <p className="max-w-[30ch] text-text-muted">{labels.leftText}</p> : null}
        <div className="flex w-full max-w-[22rem] flex-col gap-3">
          {backHref && labels.back ? (
            <a href={backHref} className={buttonClassName({ isBlock: true })}>
              {labels.back}
            </a>
          ) : null}
          <Button variant="secondary" isBlock onClick={onRejoin}>
            <VideoIcon />
            {labels.rejoin}
          </Button>
        </div>
      </main>
    </div>
  );
}

/**
 * Écran C5 « Visio » (ticket 022-c ; maquette `c5-visio.md`, validée le 2026-12-17, décision 46) : entrée, salle à
 * deux, puis « Vous avez quitté la visio ». Le même écran pour le client (`/visio/{jeton}`) et pour le professionnel
 * (`/pro/rendez-vous/{id}/visio`) ; seuls l'en-tête, le titre et le corps de la demande d'entrée changent.
 *
 * « Raccrocher » sort tout de suite, sans confirmation (décision 46) ; « Revenir dans la visio » rentre directement,
 * sans repasser par l'aperçu.
 *
 * Ticket 022-e : pages « navigateur qui ne convient pas », « trop tôt » (qui passe seule à l'entrée à l'heure
 * d'ouverture), « terminé », « annulé », « déjà deux personnes », « ouverte sur un autre appareil » et « connexion
 * coupée » (après l'échec de la reconnexion automatique) ; « Réessayer » et « Revenir dans la visio » rentrent
 * directement.
 */
export function VideoCall({
  entry,
  otherName,
  header,
  afterCallHeader = header,
  when,
  backHref,
  rebookHref,
  initialState = { kind: "ENTRY" },
  labels,
}: {
  entry: VideoEntryBody;
  otherName: string;
  /** En-tête rendu par le serveur : celui du professionnel (client) ou « Retour au rendez-vous » (professionnel). */
  header: ReactNode;
  /**
   * En-tête de la page « Vous avez quitté la visio » (par défaut, le même). Le professionnel n'en a pas : la page a
   * déjà « Retour au rendez-vous » en bouton plein (maquette C5, planche 4j), un seul lien de ce nom par page.
   */
  afterCallHeader?: ReactNode;
  /** Jour et heure du rendez-vous, écrits par le serveur à l'heure du Maroc. */
  when: ReactNode;
  /** Écran P6 du rendez-vous (professionnel seulement). */
  backHref?: string;
  /** Page de réservation du professionnel : « Choisir un autre créneau » sur la page « annulé » (client). */
  rebookHref?: string;
  initialState?: VideoCallInitialState;
  labels: VideoCallLabels;
}) {
  const [phase, setPhase] = useState<Phase>(() => phaseOf(initialState));
  const [choice, setChoice] = useState<MediaChoice>({ isMicOn: true, isCameraOn: true });
  /** Annonce polie, dans une zone toujours présente (« La visio est ouverte. » quand « trop tôt » s'ouvre). */
  const [announcement, setAnnouncement] = useState("");

  const onEntered = useCallback((room: Room, entered: MediaChoice, deviceFailures: DeviceFailures) => {
    setChoice(entered);
    setPhase({ kind: "ROOM", room, deviceFailures });
  }, []);
  const onUnsupported = useCallback(() => setPhase({ kind: "UNSUPPORTED" }), []);
  const onRoomFull = useCallback(() => setPhase({ kind: "ROOM_FULL" }), []);
  const rejoin = useCallback(() => setPhase({ kind: "PREJOIN", isRejoining: true }), []);
  const onOpen = useCallback(() => {
    setAnnouncement(labels.openNow);
    setPhase({ kind: "PREJOIN", isRejoining: false });
  }, [labels.openNow]);

  // Sortie de la salle : « Raccrocher », place prise par un autre appareil, ou connexion perdue pour de bon.
  useEffect(() => {
    if (phase.kind !== "ROOM") return;
    const { room } = phase;
    const onDisconnected = (reason?: DisconnectReason) => setPhase({ kind: afterDisconnect(reason) });
    room.on(RoomEvent.Disconnected, onDisconnected);
    return () => {
      room.off(RoomEvent.Disconnected, onDisconnected);
      void room.disconnect();
    };
  }, [phase]);

  const backButton =
    backHref && labels.back ? (
      <a href={backHref} className={buttonClassName({ isBlock: true })}>
        {labels.back}
      </a>
    ) : undefined;

  let content: ReactNode;
  if (phase.kind === "ROOM") {
    content = (
      <RoomContext.Provider value={phase.room}>
        <VideoRoomView
          otherName={otherName}
          labels={labels}
          initialDeviceFailures={phase.deviceFailures}
          onHangUp={() => {
            // Choix gardés pour « Revenir dans la visio ».
            const local = phase.room.localParticipant;
            setChoice({ isMicOn: local.isMicrophoneEnabled, isCameraOn: local.isCameraEnabled });
            void phase.room.disconnect();
          }}
        />
      </RoomContext.Provider>
    );
  } else if (phase.kind === "LEFT") {
    content = <LeftView header={afterCallHeader} labels={labels} backHref={backHref} onRejoin={rejoin} />;
  } else if (phase.kind === "OPENED_ELSEWHERE") {
    content = (
      <OpenedElsewhereView header={afterCallHeader} labels={labels} back={backButton} onRejoin={rejoin} />
    );
  } else if (phase.kind === "CONNECTION_LOST") {
    content = <ConnectionLostView labels={labels} onRetry={rejoin} />;
  } else if (phase.kind === "ROOM_FULL") {
    content = <RoomFullView header={header} labels={labels} onRetry={rejoin} />;
  } else if (phase.kind === "UNSUPPORTED") {
    content = <UnsupportedBrowserView header={header} labels={labels} />;
  } else if (phase.kind === "TOO_EARLY") {
    content = (
      <TooEarlyView
        header={header}
        labels={labels}
        text={phase.text}
        when={when}
        opensInMs={phase.opensInMs}
        onOpen={onOpen}
        onUnsupported={onUnsupported}
      />
    );
  } else if (phase.kind === "ENDED") {
    // Professionnel : « Retour au rendez-vous » en bouton plein, seul lien de ce nom sur la page.
    content = <EndedView header={backButton ? afterCallHeader : header} labels={labels} back={backButton} />;
  } else if (phase.kind === "CANCELLED") {
    const action =
      backButton ??
      (rebookHref && labels.rebook ? (
        <a href={rebookHref} className={buttonClassName({ isBlock: true })}>
          {labels.rebook}
        </a>
      ) : undefined);
    content = (
      <CancelledView header={backButton ? afterCallHeader : header} labels={labels} action={action} />
    );
  } else {
    content = (
      <VideoPrejoin
        key={phase.isRejoining ? "rejoin" : "first"}
        labels={labels}
        otherName={otherName}
        header={header}
        when={when}
        entry={entry}
        initialChoice={choice}
        autoEnter={phase.isRejoining}
        onEntered={onEntered}
        onUnsupported={onUnsupported}
        onRoomFull={onRoomFull}
      />
    );
  }

  return (
    <>
      <p role="status" className="sr-only">
        {announcement}
      </p>
      {content}
    </>
  );
}
