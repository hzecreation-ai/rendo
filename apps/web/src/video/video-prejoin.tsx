"use client";

import { useTrackVolume } from "@livekit/components-react";
import {
  type LocalAudioTrack,
  type LocalVideoTrack,
  type Room,
  Track,
  VideoPresets,
  createLocalTracks,
} from "livekit-client";
import { type ReactNode, useCallback, useEffect, useRef, useState } from "react";
import { TEXT_MARKER, withElement } from "../booking/booking-header";
import { Button } from "../components/ui/button";
import { LockIcon, MicIcon, MicOffIcon, RetryIcon, VideoIcon, VideoOffIcon } from "../components/ui/icons";
import { Message } from "../components/ui/message";
import {
  type MediaAccess,
  type MicPermission,
  accessAfterFailure,
  classifyMediaError,
  entryOptionOf,
  shouldTryMicAlone,
  toMicPermission,
} from "./media-access";
import { type VideoEntryBody, entryRefusalScreen, requestVideoEntry } from "./video-entry-client";
import { type DeviceFailures, deviceFailuresAtEntry } from "./video-device-failures";
import type { VideoCallLabels } from "./video-labels";
import { createVideoRoom } from "./video-room-options";
import { isVideoSupported, readBrowserVideoFeatures } from "./video-support";

/** Micro et caméra choisis à l'entrée : ce sont ceux de l'arrivée en salle (maquette C5, critère 4). */
export interface MediaChoice {
  isMicOn: boolean;
  isCameraOn: boolean;
}

interface PreviewTracks {
  audio?: LocalAudioTrack;
  video?: LocalVideoTrack;
}

/** Lit l'état du micro sans rien demander ; `UNKNOWN` si le navigateur ne sait pas répondre. */
async function readMicPermission(): Promise<MicPermission> {
  try {
    const status = await navigator.permissions?.query({ name: "microphone" as PermissionName });
    return toMicPermission(status?.state);
  } catch {
    return "UNKNOWN";
  }
}

/**
 * Une seule demande pour la caméra et le micro ensemble (CA1) ; en cas d'échec, le micro seul n'est ouvert que s'il
 * ne provoque pas une seconde fenêtre d'autorisation (`media-access.ts`). Image limitée à 540p (ADR 003).
 */
async function acquireTracks(): Promise<{ access: MediaAccess; tracks: PreviewTracks }> {
  if (typeof navigator === "undefined" || !navigator.mediaDevices?.getUserMedia) {
    return { access: { kind: "UNAVAILABLE", hasMic: false }, tracks: {} };
  }
  try {
    const tracks = await createLocalTracks({
      audio: true,
      video: { resolution: VideoPresets.h540.resolution },
    });
    return {
      access: { kind: "READY" },
      tracks: {
        audio: tracks.find((track) => track.kind === Track.Kind.Audio) as LocalAudioTrack | undefined,
        video: tracks.find((track) => track.kind === Track.Kind.Video) as LocalVideoTrack | undefined,
      },
    };
  } catch (error) {
    const failure = classifyMediaError(error);
    if (!shouldTryMicAlone(failure, await readMicPermission())) {
      return { access: accessAfterFailure(failure, false), tracks: {} };
    }
    try {
      const [audio] = await createLocalTracks({ audio: true, video: false });
      return { access: accessAfterFailure(failure, true), tracks: { audio: audio as LocalAudioTrack } };
    } catch {
      return { access: accessAfterFailure(failure, false), tracks: {} };
    }
  }
}

function stopTracks(tracks: PreviewTracks) {
  tracks.audio?.stop();
  tracks.video?.stop();
}

/** Aperçu de sa propre caméra, en miroir (maquette C5, 2.2). */
function PreviewVideo({ track }: { track: LocalVideoTrack }) {
  const ref = useRef<HTMLVideoElement>(null);
  useEffect(() => {
    const element = ref.current;
    if (!element) return;
    track.attach(element);
    return () => {
      track.detach(element);
    };
  }, [track]);
  return (
    <video
      ref={ref}
      muted
      playsInline
      autoPlay
      aria-hidden="true"
      className="absolute inset-0 size-full -scale-x-100 object-cover"
    />
  );
}

/** Petit indicateur qui bouge quand le micro entend : décoratif, jamais lu (maquette C5, planche 1b). */
function MicLevel({ track }: { track: LocalAudioTrack }) {
  const volume = useTrackVolume(track);
  const heights = [0.3, 0.7, 1, 0.55].map((factor) => Math.max(0.15, Math.min(1, volume * 4 * factor)));
  return (
    <span aria-hidden="true" className="inline-flex h-[0.9em] items-end gap-[2px]">
      {heights.map((height, index) => (
        <i
          key={index}
          className="block w-[3px] rounded-[2px] bg-room-level"
          style={{ height: `${Math.round(height * 100)}%` }}
        />
      ))}
    </span>
  );
}

const TOGGLE_CLASSES =
  "flex min-h-13 items-center justify-center gap-2 rounded-button border-2 px-3 py-1.5 text-center font-semibold " +
  "leading-tight [overflow-wrap:anywhere] cursor-pointer";
const TOGGLE_ON = "border-border-input bg-surface text-text";
const TOGGLE_OFF = "border-cancelled bg-cancelled-bg text-cancelled";

/**
 * Écran d'entrée de la visio (ticket 022-c, CA1 et CA4 ; maquette C5, planches 1a à 1f, 3a, 3c), au thème du
 * professionnel. La demande d'accès part dès l'arrivée, avec son explication à l'écran (décision 46) ; on se voit
 * avant d'être vu ; une seule action principale. `autoEnter` : retour dans la visio après « Raccrocher » (on rentre
 * directement, avec les choix d'avant).
 *
 * Ticket 022-e : le navigateur est vérifié **avant** la demande d'accès (`onUnsupported`) ; un refus du serveur
 * recharge la page (le serveur montre la bonne page), ouvre la page « salle pleine » (`onRoomFull`), ou dit que le
 * service de visio ne répond pas, sous le bouton, qui réessaie.
 */
export function VideoPrejoin({
  labels,
  otherName,
  header,
  when,
  entry,
  initialChoice,
  autoEnter,
  onEntered,
  onUnsupported,
  onRoomFull,
}: {
  labels: VideoCallLabels;
  otherName: string;
  header: ReactNode;
  when: ReactNode;
  entry: VideoEntryBody;
  initialChoice: MediaChoice;
  autoEnter: boolean;
  /** `deviceFailures` : le micro ou la caméra choisis qui n'ont pas pu être allumés dans la salle. */
  onEntered: (room: Room, choice: MediaChoice, deviceFailures: DeviceFailures) => void;
  /** Navigateur qui ne permet pas la visio (fonctions absentes) : aucune demande d'accès n'est faite. */
  onUnsupported: () => void;
  onRoomFull: () => void;
}) {
  const [access, setAccess] = useState<MediaAccess>({ kind: "WAITING" });
  const [tracks, setTracks] = useState<PreviewTracks>({});
  const [isMicOn, setIsMicOn] = useState(initialChoice.isMicOn);
  const [isCameraOn, setIsCameraOn] = useState(initialChoice.isCameraOn);
  const [isEntering, setIsEntering] = useState(false);
  const [hasEntryFailed, setHasEntryFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  /** Pistes encore à nous (pas encore confiées à la salle) : arrêtées si on quitte l'écran. */
  const ownedTracks = useRef<PreviewTracks>({});
  const isEnteringRef = useRef(false);
  const shouldAutoEnter = useRef(autoEnter);
  const name = <bdi>{otherName}</bdi>;
  const withName = (text: string) => withElement(text, TEXT_MARKER, name);

  const enter = useCallback(
    async (withCamera: boolean) => {
      if (isEnteringRef.current) return;
      isEnteringRef.current = true;
      setIsEntering(true);
      setHasEntryFailed(false);
      const result = await requestVideoEntry(entry);
      const screen = result.kind === "REFUSED" ? entryRefusalScreen(result.reason) : null;
      if (result.kind === "LINK_INVALID" || screen === "RELOAD") {
        // L'état a changé depuis l'affichage (lien expiré après la fermeture, rendez-vous annulé, trop tôt…) : la
        // page, rechargée, montre la page qui convient (« lien plus valable » de C4, « annulé », « trop tôt »…).
        window.location.reload();
        return;
      }
      if (screen === "ROOM_FULL") {
        isEnteringRef.current = false;
        setIsEntering(false);
        onRoomFull();
        return;
      }
      // Service de visio injoignable, trop de demandes, réseau coupé : on peut réessayer avec le même bouton.
      const fail = () => {
        isEnteringRef.current = false;
        setIsEntering(false);
        setHasEntryFailed(true);
      };
      if (result.kind === "REFUSED") return fail();
      const room = createVideoRoom();
      try {
        await room.connect(result.serverUrl, result.token);
      } catch {
        await room.disconnect();
        return fail();
      }
      // L'aperçu rend la main à la salle : ses pistes sont arrêtées, puis la salle rallume le micro et la caméra
      // choisis, sur les mêmes appareils (méthode de LiveKit ; l'accès est déjà accordé, rien n'est redemandé).
      // Caméra ou micro coupés avant d'entrer : laissés éteints ; les boutons de la salle les rallument.
      const { audio, video } = ownedTracks.current;
      ownedTracks.current = {};
      const micDeviceId = audio?.mediaStreamTrack.getSettings().deviceId;
      const cameraDeviceId = video?.mediaStreamTrack.getSettings().deviceId;
      stopTracks({ audio, video });
      const shouldPublishMic = Boolean(audio) && isMicOn;
      const shouldPublishCamera = Boolean(video) && withCamera && isCameraOn;
      // Chaque appareil est essayé à part, et son échec noté à part (BUG-015) : entré quand même, avec un message
      // dans la salle ; les boutons Micro et Caméra permettent de réessayer.
      const hasMicFailed = shouldPublishMic
        ? await room.localParticipant
            .setMicrophoneEnabled(true, micDeviceId ? { deviceId: micDeviceId } : undefined)
            .then(
              () => false,
              () => true,
            )
        : false;
      const hasCameraFailed = shouldPublishCamera
        ? await room.localParticipant
            .setCameraEnabled(true, cameraDeviceId ? { deviceId: cameraDeviceId } : undefined)
            .then(
              () => false,
              () => true,
            )
        : false;
      room.startAudio().catch(() => undefined);
      onEntered(
        room,
        { isMicOn: shouldPublishMic, isCameraOn: shouldPublishCamera },
        deviceFailuresAtEntry({ hasMicFailed, hasCameraFailed }),
      );
    },
    [entry, isMicOn, isCameraOn, onEntered, onRoomFull],
  );

  // Demande d'accès dès l'arrivée (et à chaque « Réessayer »), sauf dans un navigateur qui ne permet pas la visio.
  useEffect(() => {
    if (!isVideoSupported(readBrowserVideoFeatures())) {
      onUnsupported();
      return;
    }
    let isCancelled = false;
    void acquireTracks().then(({ access: nextAccess, tracks: nextTracks }) => {
      if (isCancelled) {
        stopTracks(nextTracks);
        return;
      }
      ownedTracks.current = nextTracks;
      setTracks(nextTracks);
      setAccess(nextAccess);
    });
    return () => {
      isCancelled = true;
    };
  }, [attempt, onUnsupported]);

  // Choix d'avant appliqués aux nouvelles pistes ; puis entrée directe au retour dans la visio.
  useEffect(() => {
    if (tracks.audio) void (isMicOn ? tracks.audio.unmute() : tracks.audio.mute());
    if (tracks.video) void (isCameraOn ? tracks.video.unmute() : tracks.video.mute());
  }, [tracks, isMicOn, isCameraOn]);

  useEffect(() => {
    if (!shouldAutoEnter.current) return;
    const option = entryOptionOf(access);
    if (option === "ENTER" || option === "AUDIO_ONLY") {
      shouldAutoEnter.current = false;
      // Hors du corps de l'effet : l'entrée change l'état de l'écran (« Connexion… »).
      void Promise.resolve().then(() => enter(option === "ENTER"));
    } else if (option === "RETRY") {
      shouldAutoEnter.current = false;
    }
  }, [access, enter]);

  // Pistes jamais confiées à la salle : arrêtées en quittant l'écran (voyant de la caméra éteint).
  useEffect(() => () => stopTracks(ownedTracks.current), []);

  const retry = () => {
    stopTracks(ownedTracks.current);
    ownedTracks.current = {};
    setTracks({});
    setAccess({ kind: "WAITING" });
    setAttempt((value) => value + 1);
  };

  const option = entryOptionOf(access);
  const isWaiting = access.kind === "WAITING";
  const showsToggles = access.kind === "READY";
  const showsVideo = access.kind === "READY" && tracks.video && isCameraOn;

  let preview: ReactNode;
  if (isWaiting) {
    preview = (
      <div role="status" className="relative flex max-w-[22em] flex-col items-center gap-2 p-4 text-center">
        <VideoIcon className="size-9 text-room-muted" />
        <span>{labels.waitingPermission}</span>
      </div>
    );
  } else if (showsVideo) {
    preview = <PreviewVideo track={tracks.video!} />;
  } else {
    const isMicOnly = access.kind !== "ALL_DENIED" && !(access.kind === "UNAVAILABLE" && !access.hasMic);
    preview = (
      <div className="relative flex flex-col items-center gap-2 p-4 text-center">
        {isMicOnly ? (
          <>
            <VideoOffIcon className="size-9 text-room-muted" />
            <span>{labels.cameraOff}</span>
          </>
        ) : (
          <MicOffIcon className="size-9 text-room-muted" />
        )}
      </div>
    );
  }

  const enterButton = (label: string, withCamera: boolean, Icon = VideoIcon) => (
    <Button
      isBlock
      isLoading={isEntering}
      loadingLabel={labels.entering}
      aria-disabled={isWaiting || undefined}
      onClick={() => {
        if (!isWaiting) void enter(withCamera);
      }}
    >
      <Icon />
      {label}
    </Button>
  );
  const retryButton = (variant: "primary" | "secondary") => (
    <Button isBlock variant={variant} onClick={retry} disabled={isEntering}>
      <RetryIcon />
      {labels.retry}
    </Button>
  );

  let actions: ReactNode;
  if (option === "AUDIO_ONLY") {
    actions = (
      <>
        {enterButton(labels.audioOnly, false, MicIcon)}
        {isEntering ? null : retryButton("secondary")}
      </>
    );
  } else if (option === "RETRY") {
    actions = (
      <>
        {retryButton("primary")}
        {access.kind === "ALL_DENIED" ? (
          <button
            type="button"
            onClick={() => void enter(false)}
            className="inline-flex min-h-12 items-center justify-center self-center px-2 font-semibold text-primary-text underline underline-offset-[3px]"
          >
            {labels.enterAnyway}
          </button>
        ) : null}
      </>
    );
  } else {
    actions = enterButton(labels.enter, true);
  }

  let problem: ReactNode = null;
  if (access.kind === "CAMERA_DENIED") problem = withName(labels.cameraDenied);
  else if (access.kind === "ALL_DENIED") problem = withName(labels.permissionsDenied);
  else if (access.kind === "UNAVAILABLE") problem = labels.deviceUnavailable;
  const showsHowTo = access.kind === "CAMERA_DENIED" || access.kind === "ALL_DENIED";

  return (
    <div className="flex flex-1 flex-col">
      {header}
      <main
        className={
          "@container mx-auto flex w-full max-w-[70rem] min-w-0 flex-1 flex-col gap-4 px-4 pt-5 pb-5 " +
          "[overflow-wrap:anywhere] min-[56em]:grid min-[56em]:grid-cols-[minmax(0,1.55fr)_minmax(0,1fr)] " +
          "min-[56em]:content-center min-[56em]:gap-x-10 min-[56em]:gap-y-4 min-[56em]:px-12 min-[56em]:py-10 " +
          "min-[56em]:[grid-template-areas:'preview_top'_'preview_bottom']"
        }
      >
        <div className="flex flex-col gap-1 min-[56em]:self-end min-[56em]:[grid-area:top]">
          <h1 className="font-heading text-title leading-tight font-semibold">{withName(labels.title)}</h1>
          <div className="text-text-muted">{when}</div>
        </div>
        <div
          role={showsVideo ? "img" : undefined}
          aria-label={showsVideo ? labels.preview : undefined}
          className={
            "relative grid aspect-[4/3] w-full place-items-center overflow-hidden rounded-card bg-room-tile " +
            "text-room-text [font-family:var(--font-system)] min-[56em]:aspect-video min-[56em]:self-center " +
            "min-[56em]:[grid-area:preview] @max-[24em]:aspect-video"
          }
        >
          {preview}
          {!isWaiting && tracks.audio ? (
            <span className="absolute start-2.5 bottom-2.5 inline-flex items-center gap-1.5 rounded-full bg-room-scrim px-3 py-0.5 text-small text-room-text">
              {labels.you}
              {isMicOn ? <MicLevel track={tracks.audio} /> : <MicOffIcon className="size-[1.05em]" />}
            </span>
          ) : null}
        </div>
        <div className="flex flex-1 flex-col gap-4 min-[56em]:flex-none min-[56em]:self-start min-[56em]:[grid-area:bottom]">
          {showsToggles ? (
            <div className="grid grid-cols-2 gap-2.5 @max-[22em]:grid-cols-1">
              <button
                type="button"
                aria-pressed={isMicOn}
                onClick={() => setIsMicOn((value) => !value)}
                className={`${TOGGLE_CLASSES} ${isMicOn ? TOGGLE_ON : TOGGLE_OFF}`}
              >
                {isMicOn ? <MicIcon /> : <MicOffIcon />}
                {isMicOn ? labels.micOn : labels.micOff}
              </button>
              <button
                type="button"
                aria-pressed={isCameraOn}
                onClick={() => setIsCameraOn((value) => !value)}
                className={`${TOGGLE_CLASSES} ${isCameraOn ? TOGGLE_ON : TOGGLE_OFF}`}
              >
                {isCameraOn ? <VideoIcon /> : <VideoOffIcon />}
                {isCameraOn ? labels.cameraOn : labels.cameraOff}
              </button>
            </div>
          ) : null}
          {isWaiting ? <Message variant="info">{withName(labels.permissionHint)}</Message> : null}
          {problem ? <Message variant="error">{problem}</Message> : null}
          {showsHowTo ? <p className="text-small text-text-muted">{labels.howTo}</p> : null}
          <div className="mt-auto flex flex-col gap-3 pt-2 min-[56em]:mt-0">
            {hasEntryFailed ? <Message variant="error">{labels.serverUnavailable}</Message> : null}
            {actions}
            <p className="flex items-center justify-center gap-1.5 text-center text-small text-text-muted">
              <LockIcon className="size-[1.1em]" />
              {labels.notRecorded}
            </p>
          </div>
        </div>
      </main>
    </div>
  );
}
