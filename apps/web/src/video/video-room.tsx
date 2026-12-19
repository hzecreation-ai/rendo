"use client";

import {
  RoomAudioRenderer,
  type TrackReferenceOrPlaceholder,
  VideoTrack,
  isTrackReference,
  useConnectionState,
  useIsMuted,
  useLocalParticipant,
  useRemoteParticipants,
  useRoomContext,
  useTracks,
} from "@livekit/components-react";
import { initialsOf } from "@rdv/domain";
import { ConnectionState, type Participant, RoomEvent, Track } from "livekit-client";
import { type CSSProperties, type ReactNode, type Ref, useEffect, useRef, useState } from "react";
import { TEXT_MARKER, withElement } from "../booking/booking-header";
import {
  AlertIcon,
  ClockIcon,
  HangUpIcon,
  InfoIcon,
  MicIcon,
  MicOffIcon,
  SignalIcon,
  VideoIcon,
  VideoOffIcon,
} from "../components/ui/icons";
import { networkNoticeOf, watchWeakConnection } from "./video-connection";
import {
  type DeviceFailures,
  NO_DEVICE_FAILURE,
  type RoomDevice,
  afterDeviceAction,
  hasDeviceFailure,
} from "./video-device-failures";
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

/** Rapport largeur / hauteur de l'image reçue par un élément `<video>` (suit les changements de format). */
function useVideoRatio(element: HTMLVideoElement | null): number | null {
  const [ratio, setRatio] = useState<number | null>(null);
  useEffect(() => {
    if (!element) return;
    const update = () => {
      if (element.videoWidth > 0 && element.videoHeight > 0)
        setRatio(element.videoWidth / element.videoHeight);
    };
    update();
    element.addEventListener("loadedmetadata", update);
    element.addEventListener("resize", update);
    return () => {
      element.removeEventListener("loadedmetadata", update);
      element.removeEventListener("resize", update);
    };
  }, [element]);
  return ratio;
}

/**
 * Image entière dans son cadre (`contain` : jamais coupée, un prof peut montrer une feuille), et une boîte qui a
 * exactement la taille de l'image **affichée** : l'étiquette du nom y est posée au coin bas de début, collée à
 * l'image, même quand elle n'occupe qu'un bandeau du cadre (téléphone tenu droit, autre personne sur ordinateur en
 * largeur ; ticket 022-e, CA5 ; maquette C5, 2.3). Tant que le format de l'image n'est pas connu, la boîte prend
 * tout le cadre.
 */
function FittedVideo({
  trackRef,
  label,
  isMirrored = false,
  tag,
  testId,
}: {
  trackRef: TrackReferenceOrPlaceholder;
  label?: string;
  isMirrored?: boolean;
  tag: ReactNode;
  testId?: string;
}) {
  const [element, setElement] = useState<HTMLVideoElement | null>(null);
  const ratio = useVideoRatio(element);
  // Largeur de l'image affichée : la plus grande qui tient dans le cadre (unités du conteneur `size` ci-dessous).
  const box: CSSProperties = ratio
    ? { aspectRatio: String(ratio), width: `min(100cqw, calc(100cqh * ${ratio.toFixed(4)}))` }
    : { width: "100%", height: "100%" };
  return (
    <div className="absolute inset-0 grid place-items-center [container-type:size]">
      <div data-video-box="" className="relative max-h-full max-w-full" style={box}>
        {isTrackReference(trackRef) ? (
          <VideoTrack
            ref={setElement}
            trackRef={trackRef}
            aria-label={label}
            aria-hidden={label ? undefined : true}
            className={`size-full object-contain ${isMirrored ? "-scale-x-100" : ""}`}
            data-testid={testId}
          />
        ) : null}
        {tag}
      </div>
    </div>
  );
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
        <FittedVideo
          trackRef={camera}
          label={imageName}
          testId="other-video"
          tag={
            <span className={NAME_TAG_CLASSES} data-name-tag="">
              {isMicMuted ? <MicOffIcon className="size-[1.05em]" /> : null}
              <bdi>{name}</bdi>
            </span>
          }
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
    </div>
  );
}

/** Sa propre image, en miroir : en petit dans le coin, ou en grand tant qu'on est seul. */
function SelfTile({ isAlone, labels }: { isAlone: boolean; labels: VideoCallLabels }) {
  const { localParticipant, isCameraEnabled, isMicrophoneEnabled } = useLocalParticipant();
  const { camera } = useParticipantMedia(localParticipant);
  const hasVideo = isCameraEnabled && isTrackReference(camera);
  const youTag = (
    <span
      data-name-tag=""
      className={`${NAME_TAG_CLASSES} ${isAlone ? "" : "start-1.5 bottom-1.5 px-2 text-[0.75rem] @max-[20rem]/room:hidden"}`}
    >
      {isMicrophoneEnabled ? null : <MicOffIcon className="size-[1.05em]" />}
      {labels.you}
    </span>
  );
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
      {hasVideo && isAlone ? (
        // Seul : sa propre image en grand, « Vous » collé à l'image affichée (CA5), comme le nom de l'autre.
        <FittedVideo trackRef={camera} isMirrored tag={youTag} />
      ) : hasVideo ? (
        <VideoTrack trackRef={camera} aria-hidden="true" className="size-full -scale-x-100 object-cover" />
      ) : (
        <VideoOffIcon className="size-7 text-room-muted" />
      )}
      {hasVideo && isAlone ? null : youTag}
    </div>
  );
}

/**
 * Connexion faible d'une personne de la salle (qualité mesurée par LiveKit) : vraie dès qu'elle est faible ou
 * perdue, fausse seulement après quelques secondes de bonne connexion (pas de bandeau qui clignote).
 */
function useIsWeakConnection(participant: Participant | undefined): boolean {
  const [weakIdentity, setWeakIdentity] = useState<string | null>(null);
  useEffect(() => {
    if (!participant) return;
    // La qualité déjà connue à l'arrivée compte aussi, pas seulement ses changements (BUG-015). L'état de départ
    // est toujours annoncé.
    const stop = watchWeakConnection(participant, (isWeak) =>
      setWeakIdentity(isWeak ? participant.identity : null),
    );
    return () => {
      stop();
      // L'écoute s'arrête (l'autre part, même pendant les 5 s de retrait) : rien ne reste pour son nom.
      setWeakIdentity(null);
    };
  }, [participant]);
  return participant !== undefined && weakIdentity === participant.identity;
}

/**
 * Le panneau d'annonce ne devient un arrêt de tabulation que s'il défile (police très agrandie) : sinon, Tab va de
 * Micro à Caméra puis à Raccrocher, sans arrêt de plus (maquette C5, partie 6 ; remarque de la revue du 022-c).
 */
function useIsScrollable(element: HTMLElement | null): boolean {
  const [isScrollable, setIsScrollable] = useState(false);
  useEffect(() => {
    if (!element) return;
    const update = () => setIsScrollable(element.scrollHeight > element.clientHeight + 1);
    update();
    const observer = new ResizeObserver(update);
    observer.observe(element);
    return () => observer.disconnect();
  }, [element]);
  return isScrollable;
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
  initialDeviceFailures = NO_DEVICE_FAILURE,
  onHangUp,
}: {
  otherName: string;
  labels: VideoCallLabels;
  /** Le micro ou la caméra choisis qui n'ont pas pu être allumés à l'entrée (réseau ou appareil). */
  initialDeviceFailures?: DeviceFailures;
  onHangUp: () => void;
}) {
  const participants = useRemoteParticipants();
  const other = participants[0];
  const { localParticipant, isMicrophoneEnabled, isCameraEnabled } = useLocalParticipant();
  const room = useRoomContext();
  const connectionState = useConnectionState(room);
  // Connexion perdue : LiveKit essaie seul de revenir (`video-connection.ts`) ; la dernière image reste, voilée.
  const isReconnecting =
    connectionState === ConnectionState.Reconnecting ||
    connectionState === ConnectionState.SignalReconnecting;
  const networkNotice = networkNoticeOf(useIsWeakConnection(localParticipant), useIsWeakConnection(other));
  // Micro ou caméra qui ne s'allument pas (à l'entrée ou par les boutons) : dit, au lieu d'un « Micro coupé » muet.
  // Un état par appareil : réussir sur l'un n'efface pas l'échec de l'autre (BUG-015).
  const [deviceFailures, setDeviceFailures] = useState(initialDeviceFailures);
  const hasMediaProblem = hasDeviceFailure(deviceFailures);
  const [noticeElement, setNoticeElement] = useState<HTMLParagraphElement | null>(null);
  const isNoticeScrollable = useIsScrollable(noticeElement);
  // L'autre déjà là à notre arrivée compte comme « vu » : s'il part ensuite, on dit qu'il n'est plus là.
  const [hasSeenOther, setHasSeenOther] = useState(() => room.remoteParticipants.size > 0);
  const [isJoinedNoticeVisible, setIsJoinedNoticeVisible] = useState(false);
  const firstControl = useRef<HTMLButtonElement>(null);
  // Nom donné par notre serveur, jamais par LiveKit, qui ne reçoit aucun nom (ticket 037).
  const name = otherName;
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

  const noteDeviceAction = (device: RoomDevice, isSuccess: boolean) =>
    setDeviceFailures((failures) => afterDeviceAction(failures, device, isSuccess));
  const toggleMicrophone = () => {
    localParticipant.setMicrophoneEnabled(!isMicrophoneEnabled).then(
      () => noteDeviceAction("MICROPHONE", true),
      () => noteDeviceAction("MICROPHONE", false),
    );
  };
  const toggleCamera = () => {
    localParticipant.setCameraEnabled(!isCameraEnabled).then(
      () => noteDeviceAction("CAMERA", true),
      () => noteDeviceAction("CAMERA", false),
    );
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
      <div className="flex min-h-0 min-w-0 flex-1 flex-col">
        {/* Bandeaux au-dessus de l'image (maquette, planche 4a) : annoncés poliment, sans déplacer le focus. */}
        <div role="status" className="shrink-0 text-[min(0.9375rem,18px)] leading-snug break-words">
          {hasMediaProblem ? (
            <p className="flex items-start gap-2.5 border-s-4 border-room-warning bg-room-warning-bg px-3.5 py-2.5">
              <AlertIcon className="mt-[0.1em] text-room-warning" />
              <span>{labels.deviceUnavailable}</span>
            </p>
          ) : null}
          {networkNotice ? (
            <p
              data-network-notice=""
              className="flex items-start gap-2.5 border-s-4 border-room-warning bg-room-warning-bg px-3.5 py-2.5"
            >
              <SignalIcon className="mt-[0.1em] text-room-warning" />
              <span>{networkNotice === "WEAK" ? labels.networkWeak : withName(labels.networkWeakOther)}</span>
            </p>
          ) : null}
        </div>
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
                ref={setNoticeElement}
                tabIndex={isNoticeScrollable ? 0 : undefined}
                data-room-notice
                className="pointer-events-auto flex max-h-full max-w-[34rem] items-start gap-2.5 overflow-y-auto rounded-[14px] border border-room-raised bg-room-panel px-4 py-3.5 text-[min(0.9375rem,18px)] leading-snug break-words"
              >
                {notice}
              </p>
            ) : null}
          </div>
          {/* Reconnexion automatique (planche 4b) : voile sur la dernière image ; « Raccrocher » reste possible. */}
          {/* Zone d'annonce toujours présente (pour être lue quand le voile apparaît) ; visible seulement alors. */}
          <div
            role="status"
            data-reconnecting={isReconnecting ? "" : undefined}
            className={
              isReconnecting ? "absolute inset-0 z-[4] grid place-items-center bg-room-veil p-4" : "sr-only"
            }
          >
            {isReconnecting ? (
              <p className="flex max-w-[18em] flex-col items-center gap-3 text-center text-[min(1rem,18px)] leading-snug">
                <span
                  aria-hidden="true"
                  className="size-9 rounded-full border-4 border-room-raised border-t-room-text motion-safe:animate-spin"
                />
                {labels.reconnecting}
              </p>
            ) : null}
          </div>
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
