import { Room, type RoomOptions, VideoPresets } from "livekit-client";

/**
 * Réglages de la salle (ADR 003 ; architecture, partie 8.2) : image de 540p au plus, envoyée en plusieurs qualités
 * (diffusion « simulcast ») pour que l'autre ne reçoive que celle que son réseau supporte ; réception adaptée à la
 * taille affichée ; couches inutiles coupées (« dynacast »). Le réglage fin du réseau faible et de la reconnexion
 * est au ticket 022-e. Aucun enregistrement : rien ici ne l'active (garde-fou `no-video-recording`).
 */
export const VIDEO_ROOM_OPTIONS: RoomOptions = {
  adaptiveStream: true,
  dynacast: true,
  videoCaptureDefaults: { resolution: VideoPresets.h540.resolution },
  publishDefaults: {
    simulcast: true,
    videoSimulcastLayers: [VideoPresets.h180, VideoPresets.h360],
  },
};

export function createVideoRoom(): Room {
  return new Room(VIDEO_ROOM_OPTIONS);
}
