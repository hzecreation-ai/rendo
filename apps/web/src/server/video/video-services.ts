import { type DbClient, findAccessLinkVideoAppointment, forProfessional, hashAccessToken } from "@rdv/db";
import { type VideoService, createVideoService } from "@rdv/integrations";
import { consumeRateLimit } from "../rate-limit";
import type { VideoEntryServices } from "./video-entry";

const globalForVideo = globalThis as typeof globalThis & { rdvVideoService?: VideoService };

/**
 * Service de visio de l'application, créé au premier usage (jamais pendant la construction du site) selon
 * `LIVEKIT_MODE` (ticket 022-a) : le faux par défaut, sans aucun appel réseau ; le vrai serveur LiveKit avec
 * `LIVEKIT_MODE=real` et les clés saisies par le porteur (ticket 022-z).
 */
export function getVideoService(): VideoService {
  globalForVideo.rdvVideoService ??= createVideoService({
    mode: process.env.LIVEKIT_MODE,
    serverUrl: process.env.LIVEKIT_URL,
    apiKey: process.env.LIVEKIT_API_KEY,
    apiSecret: process.env.LIVEKIT_API_SECRET,
  });
  return globalForVideo.rdvVideoService;
}

export interface VideoEntryServiceDependencies {
  db: DbClient;
  video: VideoService;
  rateLimitHashKey: string;
  now?: () => Date;
}

/** Services réels de l'entrée dans la salle : la base, la limitation de débit, le service de visio, le journal. */
export function createVideoEntryServices(deps: VideoEntryServiceDependencies): VideoEntryServices {
  const now = deps.now ?? (() => new Date());
  return {
    now,
    async findByVideoLink(token) {
      const tokenHash = hashAccessToken(token);
      return tokenHash ? findAccessLinkVideoAppointment(deps.db, tokenHash, now()) : null;
    },
    findForProfessional: (professionalId, appointmentId) =>
      forProfessional(deps.db, professionalId).findVideoRoomAppointment(appointmentId),
    claimRoomName: (appointment, roomName) =>
      forProfessional(deps.db, appointment.professionalId).claimVideoRoomName(
        appointment.appointmentId,
        roomName,
      ),
    consumeRateLimit: (rule, subject) =>
      consumeRateLimit(deps.db, deps.rateLimitHashKey, rule, subject, now()),
    video: deps.video,
    log(level, message, details) {
      if (level === "error") console.error(message, details);
      else console.warn(message, details);
    },
  };
}
