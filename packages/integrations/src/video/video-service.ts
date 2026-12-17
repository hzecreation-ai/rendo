/**
 * Service de visio (ADR 003 ; architecture, partie 8.2 ; ticket 022-a, CA1). Le reste du code ne connaît que
 * cette interface : la vraie implémentation (`livekit-video-service.ts`) parle à un serveur LiveKit, le serveur
 * local de développement (`docker compose --profile livekit up -d livekit`) pour les tests de bout en bout, puis
 * LiveKit Cloud au ticket 022-z ; en local et en test unitaire, c'est le faux (`fake-video-service.ts`) qui
 * répond, sans aucun appel réseau.
 *
 * Une salle par rendez-vous, **à deux**, **jamais enregistrée** : aucune fonction d'enregistrement n'existe ici,
 * et un test du dépôt (`tests/no-video-recording.test.ts`) échoue si quelqu'un en importe une.
 */
import { randomBytes } from "node:crypto";

/** Une salle reçoit au plus deux personnes : le professionnel et son client (ADR 003). */
export const VIDEO_ROOM_MAX_PARTICIPANTS = 2;

/**
 * Durée de vie d'une salle créée où personne n'entre : passé ce délai, le serveur la ferme. La salle est
 * créée à la première entrée (ticket 022-b), donc quelqu'un la rejoint aussitôt.
 */
export const VIDEO_ROOM_EMPTY_TIMEOUT_SEC = 5 * 60;

/**
 * Délai avant fermeture quand la dernière personne est sortie. Assez long pour qu'une coupure de réseau
 * des deux côtés à la fois ne ferme pas la salle ; assez court pour que la salle ne reste pas ouverte.
 */
export const VIDEO_ROOM_DEPARTURE_TIMEOUT_SEC = 60;

/**
 * Durée de validité d'un jeton d'accès : il ne sert qu'à **entrer** (une séance déjà commencée n'est pas
 * coupée quand il expire, le serveur LiveKit renouvelle lui-même la connexion). Dix minutes laissent le temps
 * de l'aperçu caméra et micro avant le bouton « Entrer ».
 */
export const DEFAULT_VIDEO_TOKEN_TTL_SEC = 10 * 60;

/** Plus longue durée acceptée pour un jeton : un jeton d'accès reste court. */
export const MAX_VIDEO_TOKEN_TTL_SEC = 60 * 60;

export interface VideoRoom {
  /** Nom aléatoire et imprévisible, gardé dans `Appointment.videoRoomName` (ticket 022-b). */
  name: string;
  maxParticipants: number;
}

export interface VideoAccessRequest {
  /** Salle du rendez-vous. */
  roomName: string;
  /**
   * Identité unique dans la salle (par ex. `professional` ou `client`) ; jamais un numéro de téléphone ni
   * une adresse e-mail (ticket 022-b, CA3). Une même identité qui revient remplace sa connexion précédente.
   */
  identity: string;
  /** Nom affiché à l'autre personne. */
  displayName: string;
  /** Durée de validité en secondes (par défaut `DEFAULT_VIDEO_TOKEN_TTL_SEC`). */
  ttlSec?: number;
}

export interface VideoAccessToken {
  /** Jeton à remettre au navigateur ; jamais écrit dans un journal. */
  token: string;
  /** Adresse du serveur de visio (`wss://…`), que le navigateur rejoint avec le jeton. */
  serverUrl: string;
  /** Fin de validité du jeton (pour entrer). */
  expiresAt: Date;
}

export interface VideoService {
  /** Crée une salle à deux, au nom aléatoire, fermée automatiquement quand elle est vide. */
  createRoom(): Promise<VideoRoom>;
  /** Délivre un jeton d'accès court pour une identité et une salle (aucun appel réseau). */
  createAccessToken(request: VideoAccessRequest): Promise<VideoAccessToken>;
  /**
   * Identités présentes dans la salle en ce moment (liste vide si la salle n'existe pas ou plus) : permet
   * de refuser une troisième personne avant de lui donner un jeton (ticket 022-b, CA2).
   */
  listParticipantIdentities(roomName: string): Promise<string[]>;
}

/**
 * Cause d'un échec du service de visio :
 * - `UNAVAILABLE` : serveur injoignable, délai dépassé ou panne (5xx) ; réessayer plus tard ;
 * - `REJECTED` : le serveur refuse la demande (clés fausses, demande invalide) ; inutile de réessayer tel quel ;
 * - `ROOM_FULL` : la salle a déjà deux personnes.
 */
export type VideoServiceErrorKind = "UNAVAILABLE" | "REJECTED" | "ROOM_FULL";

export const VIDEO_SERVICE_ERROR_KINDS: readonly VideoServiceErrorKind[] = [
  "UNAVAILABLE",
  "REJECTED",
  "ROOM_FULL",
];

/** Échec du service de visio ; jamais montré tel quel à l'écran, et son message ne contient aucun jeton. */
export class VideoServiceError extends Error {
  readonly kind: VideoServiceErrorKind;

  constructor(kind: VideoServiceErrorKind, message: string, options: { cause?: unknown } = {}) {
    super(message, options.cause === undefined ? undefined : { cause: options.cause });
    this.name = "VideoServiceError";
    this.kind = kind;
  }

  /** Vaut-il la peine de réessayer plus tard ? */
  get isRetryable(): boolean {
    return this.kind === "UNAVAILABLE";
  }
}

/** Vérifie une demande de jeton ; lève une erreur de programmation si elle est incomplète. */
export function assertValidAccessRequest(request: VideoAccessRequest): number {
  if (!request.roomName.trim()) throw new Error("Jeton de visio : nom de salle manquant.");
  if (!request.identity.trim()) throw new Error("Jeton de visio : identité manquante.");
  const ttlSec = request.ttlSec ?? DEFAULT_VIDEO_TOKEN_TTL_SEC;
  if (!Number.isInteger(ttlSec) || ttlSec <= 0 || ttlSec > MAX_VIDEO_TOKEN_TTL_SEC) {
    throw new Error(
      `Jeton de visio : durée invalide (${ttlSec} s ; entre 1 et ${MAX_VIDEO_TOKEN_TTL_SEC} secondes).`,
    );
  }
  return ttlSec;
}

/** Préfixe des noms de salle (lisible dans la console LiveKit ; rien de personnel). */
export const VIDEO_ROOM_NAME_PREFIX = "rdv-";

/** Nom de salle aléatoire : 128 bits, impossible à deviner, sans rien qui identifie le rendez-vous. */
export function newVideoRoomName(): string {
  return `${VIDEO_ROOM_NAME_PREFIX}${randomBytes(16).toString("base64url")}`;
}
