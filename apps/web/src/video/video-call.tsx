"use client";

import { RoomContext } from "@livekit/components-react";
import { type Room, RoomEvent } from "livekit-client";
import { type ReactNode, useCallback, useEffect, useRef, useState } from "react";
import { Button, buttonClassName } from "../components/ui/button";
import { CheckIcon, VideoIcon } from "../components/ui/icons";
import type { VideoEntryBody } from "./video-entry-client";
import type { VideoCallLabels } from "./video-labels";
import { type MediaChoice, VideoPrejoin } from "./video-prejoin";
import { VideoRoomView } from "./video-room";

type Phase = { kind: "PREJOIN"; isRejoining: boolean } | { kind: "ROOM"; room: Room } | { kind: "LEFT" };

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
 * sans repasser par l'aperçu. Une coupure du réseau mène pour l'instant à la même page (message propre et
 * reconnexion au ticket 022-e).
 */
export function VideoCall({
  entry,
  otherName,
  header,
  afterCallHeader = header,
  when,
  backHref,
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
  labels: VideoCallLabels;
}) {
  const [phase, setPhase] = useState<Phase>({ kind: "PREJOIN", isRejoining: false });
  const [choice, setChoice] = useState<MediaChoice>({ isMicOn: true, isCameraOn: true });

  const onEntered = useCallback((room: Room, entered: MediaChoice) => {
    setChoice(entered);
    setPhase({ kind: "ROOM", room });
  }, []);

  // Sortie de la salle, par « Raccrocher » ou parce que la connexion s'est fermée.
  useEffect(() => {
    if (phase.kind !== "ROOM") return;
    const { room } = phase;
    const onDisconnected = () => setPhase({ kind: "LEFT" });
    room.on(RoomEvent.Disconnected, onDisconnected);
    return () => {
      room.off(RoomEvent.Disconnected, onDisconnected);
      void room.disconnect();
    };
  }, [phase]);

  if (phase.kind === "ROOM") {
    return (
      <RoomContext.Provider value={phase.room}>
        <VideoRoomView
          otherName={otherName}
          labels={labels}
          onHangUp={() => {
            // Choix gardés pour « Revenir dans la visio ».
            const local = phase.room.localParticipant;
            setChoice({ isMicOn: local.isMicrophoneEnabled, isCameraOn: local.isCameraEnabled });
            void phase.room.disconnect();
          }}
        />
      </RoomContext.Provider>
    );
  }

  if (phase.kind === "LEFT") {
    return (
      <LeftView
        header={afterCallHeader}
        labels={labels}
        backHref={backHref}
        onRejoin={() => setPhase({ kind: "PREJOIN", isRejoining: true })}
      />
    );
  }

  return (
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
    />
  );
}
