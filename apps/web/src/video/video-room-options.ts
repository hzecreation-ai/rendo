import { Room, type RoomOptions, VideoPresets } from "livekit-client";
import { VIDEO_RECONNECT_POLICY } from "./video-connection";

/**
 * Réglages de la salle (ADR 003 ; architecture, partie 8.2 ; ticket 022-e, CA1) : image de 540p au plus, envoyée en
 * plusieurs qualités (diffusion « simulcast ») pour que l'autre ne reçoive que celle que son réseau supporte ;
 * réception adaptée à la taille affichée ; couches inutiles coupées (« dynacast ») ; reconnexion automatique,
 * abandonnée après environ 30 secondes (`video-connection.ts`). Aucun enregistrement : rien ici ne l'active
 * (garde-fou `no-video-recording`).
 */
export const VIDEO_ROOM_OPTIONS: RoomOptions = {
  adaptiveStream: true,
  dynacast: true,
  videoCaptureDefaults: { resolution: VideoPresets.h540.resolution },
  publishDefaults: {
    simulcast: true,
    videoSimulcastLayers: [VideoPresets.h180, VideoPresets.h360],
  },
  reconnectPolicy: VIDEO_RECONNECT_POLICY,
};

export function createVideoRoom(): Room {
  return new Room(VIDEO_ROOM_OPTIONS);
}
