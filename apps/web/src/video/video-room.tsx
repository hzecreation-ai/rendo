"use client";

import {
  RoomAudioRenderer,
  VideoTrack,
  isTrackReference,
  useIsMuted,
  useLocalParticipant,
  useRemoteParticipants,
  useRoomContext,
  useTracks,
} from "@livekit/components-react";
import { initialsOf } from "@rdv/domain";
import { type Participant, RoomEvent, Track } from "livekit-client";
import { type ReactNode, type Ref, useEffect, useRef, useState } from "react";
import { TEXT_MARKER, withElement } from "../booking/booking-header";
import {
  ClockIcon,
  HangUpIcon,
  InfoIcon,
  MicIcon,
  MicOffIcon,
  VideoIcon,
  VideoOffIcon,
} from "../components/ui/icons";
import type { VideoCallLabels } from "./video-labels";

/** Durée d'affichage de « {nom} a rejoint la visio. » (maquette C5, planche 5c) ; l'annonce, elle, est lue en entier. */
const JOINED_NOTICE_MS = 4_000;

const NAME_TAG_CLASSES =
  "absolute start-3 bottom-3 z-[1] inline-flex max-w-[calc(100%-1.5rem)] items-center gap-1.5 rounded-full " +
  "bg-room-scrim px-3 py-0.5 text-[min(0.875rem,18px)] leading-snug text-room-text [overflow-wrap:anywhere]";

/** Pistes caméra et micro d'une personne de la salle (placeholders quand elle n'a rien publié). */
function useParticipantMedia(participant: Participant) {
  const references = useTracks(
    [
      { source: Track.Source.Camera, withPlaceholder: true },
      { source: Track.Source.Microphone, withPlaceholder: true },
    ],
    { onlySubscribed: false },
  ).filter((reference) => reference.participant.identity === participant.identity);
  const camera = references.find((reference) => reference.source === Track.Source.Camera) ?? {
    participant,
    source: Track.Source.Camera,
  };
  const microphone = references.find((reference) => reference.source === Track.Source.Microphone) ?? {
    participant,
    source: Track.Source.Microphone,
  };
  return { camera, microphone };
}

/** Image de l'autre personne, entière (`contain` : jamais coupée, un prof peut montrer une feuille). */
function OtherTile({
  participant,
  name,
  labels,
}: {
  participant: Participant;
  name: string;
  labels: VideoCallLabels;
}) {
  const { camera, microphone } = useParticipantMedia(participant);
  const isCameraMuted = useIsMuted(camera);
  const isMicMuted = useIsMuted(microphone);
  const imageName = labels.otherImage.replace(TEXT_MARKER, name);
  const hasVideo = isTrackReference(camera) && !isCameraMuted;
  return (
    <div className="absolute inset-0 grid place-items-center">
      {hasVideo ? (
        <VideoTrack
          trackRef={camera}
          aria-label={imageName}
          className="size-full object-contain"
          data-testid="other-video"
        />
      ) : (
        <div className="flex flex-col items-center gap-3 p-4 text-center">
          <span
            aria-hidden="true"
            dir="auto"
            className="grid size-24 place-items-center rounded-full bg-room-raised text-[2rem] font-semibold text-room-text"
          >
            {initialsOf(name)}
          </span>
          <bdi className="[overflow-wrap:anywhere]">{name}</bdi>
          <span className="inline-flex items-center gap-1.5 text-small text-room-muted">
            <VideoOffIcon />
            {labels.cameraOff}
          </span>
        </div>
      )}
      {hasVideo ? (
        <span className={NAME_TAG_CLASSES}>
          {isMicMuted ? <MicOffIcon className="size-[1.05em]" /> : null}
          <bdi>{name}</bdi>
        </span>
      ) : null}
    </div>
  );
}

/** Sa propre image, en miroir : en petit dans le coin, ou en grand tant qu'on est seul. */
function SelfTile({ isAlone, labels }: { isAlone: boolean; labels: VideoCallLabels }) {
  const { localParticipant, isCameraEnabled, isMicrophoneEnabled } = useLocalParticipant();
  const { camera } = useParticipantMedia(localParticipant);
  const hasVideo = isCameraEnabled && isTrackReference(camera);
  const placement = isAlone
    ? "absolute inset-0"
    : "absolute end-3 top-3 z-[2] aspect-[3/4] w-24 overflow-hidden rounded-xl border border-room-button-border " +
      "bg-room-raised min-[56em]:top-auto min-[56em]:bottom-4 min-[56em]:end-4 min-[56em]:aspect-video " +
      "min-[56em]:w-[220px] @max-[20rem]/room:w-[72px]";
  return (
    <div
      role="img"
      aria-label={labels.preview}
      className={`${placement} grid place-items-center bg-room-tile`}
      data-testid="self-tile"
    >
      {hasVideo ? (
        <VideoTrack
          trackRef={camera}
          aria-hidden="true"
          className={`size-full -scale-x-100 ${isAlone ? "object-contain" : "object-cover"}`}
        />
      ) : (
        <VideoOffIcon className="size-7 text-room-muted" />
      )}
      <span
        className={`${NAME_TAG_CLASSES} ${isAlone ? "top-3 bottom-auto" : "start-1.5 bottom-1.5 px-2 text-[0.75rem] @max-[20rem]/room:hidden"}`}
      >
        {isMicrophoneEnabled ? null : <MicOffIcon className="size-[1.05em]" />}
        {labels.you}
      </span>
    </div>
  );
}

function ControlButton({
  label,
  isPressed,
  isHangUp = false,
  icon,
  onClick,
  buttonRef,
}: {
  label: string;
  isPressed?: boolean;
  isHangUp?: boolean;
  icon: ReactNode;
  onClick: () => void;
  buttonRef?: Ref<HTMLButtonElement>;
}) {
  const circle = isHangUp
    ? "border-room-hangup bg-room-hangup text-on-room-hangup"
    : isPressed === false
      ? "border-room-off bg-room-off text-on-room-off"
      : "border-room-button-border bg-room-button text-room-text";
  return (
    <button
      ref={buttonRef}
      type="button"
      aria-pressed={isPressed}
      onClick={onClick}
      className={
        "flex min-w-0 max-w-[8rem] flex-1 cursor-pointer flex-col items-center gap-1.5 rounded-xl p-0.5 text-center " +
        // Libellé plafonné à 16 px même avec une police très agrandie : « Raccrocher » tient sur une ligne à 320 px,
        // sans mot coupé (la zone à toucher reste le rond de 56 px et son libellé).
        "text-[min(0.8125rem,16px)] leading-tight text-room-text break-words min-[56em]:flex-none " +
        "min-[56em]:min-w-[6rem]"
      }
    >
      <span className={`grid size-[56px] shrink-0 place-items-center rounded-full border ${circle}`}>
        {icon}
      </span>
      {label}
    </button>
  );
}

/**
 * Salle à deux (ticket 022-c, CA2 ; maquette C5, planches 2a à 2d, 3b, 4k, 5b, 5c), construite avec
 * `@livekit/components-react` : sombre et la même pour tous ; l'image de l'autre entière, la sienne en petit ; trois
 * gros boutons nommés (Micro, Caméra, Raccrocher), dans l'ordre de lecture (inversé en arabe). Rien d'autre : ni
 * discussion écrite, ni partage d'écran, ni enregistrement.
 */
export function VideoRoomView({
  otherName,
  labels,
  onHangUp,
}: {
  otherName: string;
  labels: VideoCallLabels;
  onHangUp: () => void;
}) {
  const participants = useRemoteParticipants();
  const other = participants[0];
  const { localParticipant, isMicrophoneEnabled, isCameraEnabled } = useLocalParticipant();
  const room = useRoomContext();
  // L'autre déjà là à notre arrivée compte comme « vu » : s'il part ensuite, on dit qu'il n'est plus là.
  const [hasSeenOther, setHasSeenOther] = useState(() => room.remoteParticipants.size > 0);
  const [isJoinedNoticeVisible, setIsJoinedNoticeVisible] = useState(false);
  const firstControl = useRef<HTMLButtonElement>(null);
  const name = other?.name || otherName;
  const withName = (text: string) => withElement(text, TEXT_MARKER, <bdi>{name}</bdi>);

  // À l'arrivée dans la salle, le focus va sur les commandes (maquette C5, partie 6).
  useEffect(() => {
    firstControl.current?.focus();
  }, []);

  // Arrivée de l'autre : annoncée (sans déplacer le focus) et montrée quelques secondes.
  useEffect(() => {
    let timer: number | undefined;
    const onConnected = () => {
      setHasSeenOther(true);
      setIsJoinedNoticeVisible(true);
      window.clearTimeout(timer);
      timer = window.setTimeout(() => setIsJoinedNoticeVisible(false), JOINED_NOTICE_MS);
    };
    room.on(RoomEvent.ParticipantConnected, onConnected);
    return () => {
      room.off(RoomEvent.ParticipantConnected, onConnected);
      window.clearTimeout(timer);
    };
  }, [room]);

  const toggleMicrophone = () => {
    localParticipant.setMicrophoneEnabled(!isMicrophoneEnabled).catch(() => undefined);
  };
  const toggleCamera = () => {
    localParticipant.setCameraEnabled(!isCameraEnabled).catch(() => undefined);
  };

  let notice: ReactNode = null;
  if (!other) {
    notice = (
      <>
        {hasSeenOther ? (
          <InfoIcon className="mt-[0.1em] text-room-muted" />
        ) : (
          <ClockIcon className="mt-[0.1em] text-room-muted" />
        )}
        <span>{withName(hasSeenOther ? labels.otherLeft : labels.waitingForOther)}</span>
      </>
    );
  } else if (isJoinedNoticeVisible) {
    notice = (
      <>
        <InfoIcon className="mt-[0.1em] text-room-muted" />
        <span>{withName(labels.otherJoined)}</span>
      </>
    );
  }

  return (
    <div
      data-video-room=""
      className={
        "@container/room fixed inset-0 z-10 flex flex-col bg-room-bg text-room-text [color-scheme:dark] " +
        "[font-family:var(--font-system)] " +
        "[@media(orientation:landscape)_and_(max-height:32em)]:flex-row"
      }
    >
      <h1 className="sr-only">{withName(labels.roomTitle)}</h1>
      <RoomAudioRenderer />
      <div className="relative min-h-0 min-w-0 flex-1 overflow-hidden bg-room-tile min-[56em]:m-4 min-[56em]:mb-0 min-[56em]:rounded-xl">
        {other ? <OtherTile participant={other} name={name} labels={labels} /> : null}
        <SelfTile isAlone={!other} labels={labels} />
        {/* Une seule zone d'annonces polies : attente, arrivée, départ (lue sans déplacer le focus). */}
        {/* Avec une police très agrandie, la taille du texte est plafonnée (comme les étiquettes de nom) et le
            panneau ne dépasse jamais le cadre : au-delà, il défile (atteignable au clavier). */}
        <div
          role="status"
          className="pointer-events-none absolute inset-x-4 top-4 bottom-4 z-[3] flex items-end justify-center"
        >
          {notice ? (
            <p
              tabIndex={0}
              data-room-notice
              className="pointer-events-auto flex max-h-full max-w-[34rem] items-start gap-2.5 overflow-y-auto rounded-[14px] border border-room-raised bg-room-panel px-4 py-3.5 text-[min(0.9375rem,18px)] leading-snug break-words"
            >
              {notice}
            </p>
          ) : null}
        </div>
      </div>
      <div
        role="group"
        aria-label={labels.controls}
        className={
          "flex shrink-0 justify-center gap-3 bg-room-bg px-3 pt-3.5 pb-[max(1.125rem,env(safe-area-inset-bottom))] " +
          "min-[56em]:gap-6 min-[56em]:pt-4 min-[56em]:pb-5 @max-[22rem]/room:gap-1 @max-[22rem]/room:px-1 " +
          "[@media(orientation:landscape)_and_(max-height:32em)]:flex-col " +
          "[@media(orientation:landscape)_and_(max-height:32em)]:py-2"
        }
      >
        <ControlButton
          buttonRef={firstControl}
          label={isMicrophoneEnabled ? labels.micOn : labels.micOff}
          isPressed={isMicrophoneEnabled}
          icon={
            isMicrophoneEnabled ? <MicIcon className="size-[26px]" /> : <MicOffIcon className="size-[26px]" />
          }
          onClick={toggleMicrophone}
        />
        <ControlButton
          label={isCameraEnabled ? labels.cameraOn : labels.cameraOff}
          isPressed={isCameraEnabled}
          icon={
            isCameraEnabled ? <VideoIcon className="size-[26px]" /> : <VideoOffIcon className="size-[26px]" />
          }
          onClick={toggleCamera}
        />
        <ControlButton
          label={labels.hangUp}
          isHangUp
          icon={<HangUpIcon className="size-[26px]" />}
          onClick={onHangUp}
        />
      </div>
    </div>
  );
}
