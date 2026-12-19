/**
 * Vraie implémentation du service de visio, avec `livekit-server-sdk` 2.20.2 (ADR 003 ; ticket 022-a, CA1).
 * Elle parle à n'importe quel serveur LiveKit : le serveur local de développement (tests de bout en bout,
 * clés publiques `devkey` / `secret`) ou LiveKit Cloud, branché seulement au ticket 022-z
 * (`LIVEKIT_MODE=real` et les clés saisies par le porteur). Jamais appelée en test unitaire sans une fausse
 * fonction `fetch`.
 *
 * Documentation officielle lue le 2026-12-16 :
 * - jetons et permissions (« l'expiration ne vaut que pour la première connexion » ; configuration de salle
 *   portée par le jeton, « appliquée seulement à la création de la salle » ; permissions omises : accordées pour la
 *   publication et la réception, refusées pour les autres) :
 *   https://docs.livekit.io/frontends/reference/tokens-grants.md
 * - salles (création automatique à l'entrée, active par défaut ; `max_participants`) :
 *   https://docs.livekit.io/intro/basics/rooms-participants-tracks/rooms.md
 */
import {
  AccessToken,
  RoomConfiguration,
  RoomServiceClient,
  TrackSource,
  TwirpError,
} from "livekit-server-sdk";
import {
  type VideoAccessRequest,
  type VideoAccessToken,
  type VideoRoom,
  type VideoService,
  VIDEO_ROOM_DEPARTURE_TIMEOUT_SEC,
  VIDEO_ROOM_EMPTY_TIMEOUT_SEC,
  VIDEO_ROOM_MAX_PARTICIPANTS,
  VideoServiceError,
  assertValidAccessRequest,
  newVideoRoomName,
} from "./video-service";

/** Délai d'attente par défaut d'un appel au serveur LiveKit : au-delà, le service est « injoignable ». */
export const DEFAULT_LIVEKIT_TIMEOUT_SEC = 10;

export interface LiveKitVideoServiceOptions {
  /** Adresse du serveur (`LIVEKIT_URL`, par ex. `wss://projet.livekit.cloud` ou `ws://localhost:7880`). */
  serverUrl: string;
  /** Clé d'API (`LIVEKIT_API_KEY`). */
  apiKey: string;
  /** Secret d'API (`LIVEKIT_API_SECRET`) ; jamais écrit dans un journal. */
  apiSecret: string;
  timeoutSec?: number;
}

/** Réglages communs à la création explicite de la salle et à sa création automatique par le jeton. */
function roomSettings() {
  return {
    maxParticipants: VIDEO_ROOM_MAX_PARTICIPANTS,
    emptyTimeout: VIDEO_ROOM_EMPTY_TIMEOUT_SEC,
    departureTimeout: VIDEO_ROOM_DEPARTURE_TIMEOUT_SEC,
  };
}

/** Traduit une erreur du SDK en `VideoServiceError` (sans recopier de jeton ni de secret). */
export function toVideoServiceError(error: unknown, action: string): VideoServiceError {
  if (error instanceof VideoServiceError) return error;
  if (error instanceof TwirpError) {
    const status = error.status;
    const kind = status >= 500 || status === 429 ? "UNAVAILABLE" : "REJECTED";
    return new VideoServiceError(kind, `LiveKit : ${action} refusé (HTTP ${status}, ${error.code ?? "?"}).`, {
      cause: error,
    });
  }
  // Erreur de transport : réseau coupé, nom introuvable, délai dépassé.
  return new VideoServiceError("UNAVAILABLE", `LiveKit : ${action} impossible, serveur injoignable.`, {
    cause: error,
  });
}

export class LiveKitVideoService implements VideoService {
  private readonly rooms: RoomServiceClient;

  constructor(private readonly options: LiveKitVideoServiceOptions) {
    if (!options.serverUrl || !options.apiKey || !options.apiSecret) {
      // Sans ce contrôle, le SDK irait chercher les clés dans les variables d'environnement.
      throw new Error("Service de visio LiveKit : adresse, clé ou secret manquant.");
    }
    this.rooms = new RoomServiceClient(options.serverUrl, options.apiKey, options.apiSecret, {
      requestTimeout: options.timeoutSec ?? DEFAULT_LIVEKIT_TIMEOUT_SEC,
    });
  }

  async createRoom(): Promise<VideoRoom> {
    const name = newVideoRoomName();
    try {
      const room = await this.rooms.createRoom({ name, ...roomSettings() });
      return {
        name: room.name || name,
        maxParticipants: room.maxParticipants || VIDEO_ROOM_MAX_PARTICIPANTS,
      };
    } catch (error) {
      throw toVideoServiceError(error, "création de la salle");
    }
  }

  async createAccessToken(request: VideoAccessRequest): Promise<VideoAccessToken> {
    const ttlSec = assertValidAccessRequest(request);
    const issuedAtMs = Date.now();
    const accessToken = new AccessToken(this.options.apiKey, this.options.apiSecret, {
      // Identité neutre seulement (`client`, `professional`) : LiveKit ne reçoit aucun nom (ticket 037).
      identity: request.identity,
      ttl: ttlSec,
    });
    accessToken.addGrant({
      room: request.roomName,
      roomJoin: true,
      canPublish: true,
      // Caméra et micro seulement : pas de partage d'écran (hors périmètre).
      canPublishSources: [TrackSource.CAMERA, TrackSource.MICROPHONE],
      canSubscribe: true,
      // Pas de messages ni de métadonnées : la salle ne sert qu'au son et à l'image.
      canPublishData: false,
      canUpdateOwnMetadata: false,
      // Ni administration, ni enregistrement, ni participant caché. Chaque refus est écrit en clair : une
      // permission omise est accordée pour `canPublish`, `canSubscribe` et `canPublishData`, refusée pour
      // les autres (`recorder`, `roomAdmin`…) ; tout écrire évite d'avoir à retenir laquelle est laquelle.
      roomAdmin: false,
      roomCreate: false,
      roomList: false,
      roomRecord: false,
      recorder: false,
      hidden: false,
    });
    // Si la salle a été fermée (vide trop longtemps) puis rouverte par une entrée, le serveur la recrée
    // avec ces réglages : la limite de deux personnes tient même sans passer par `createRoom`.
    accessToken.roomConfig = new RoomConfiguration(roomSettings());
    return {
      token: await accessToken.toJwt(),
      serverUrl: this.options.serverUrl,
      expiresAt: new Date(issuedAtMs + ttlSec * 1000),
    };
  }

  async listParticipantIdentities(roomName: string): Promise<string[]> {
    try {
      const participants = await this.rooms.listParticipants(roomName);
      return participants.map((participant) => participant.identity);
    } catch (error) {
      // Salle inconnue (jamais créée ou déjà fermée) : personne dedans.
      if (error instanceof TwirpError && (error.status === 404 || error.code === "not_found")) return [];
      throw toVideoServiceError(error, "liste des participants");
    }
  }
}
