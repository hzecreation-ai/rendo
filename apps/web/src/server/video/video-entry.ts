import type { VideoRoomAppointment } from "@rdv/db";
import {
  DEFAULT_PROFESSIONAL_TIME_ZONE,
  type Locale,
  type RateLimitDecision,
  type RateLimitRule,
  VIDEO_ENTRY_RATE_LIMITS,
  type VideoEntryRefusal,
  type VideoRole,
  calendarDateOf,
  checkVideoEntryTiming,
  formatTimeOfDay,
  hasRoomForRole,
} from "@rdv/domain";
import { DEFAULT_VIDEO_TOKEN_TTL_SEC, type VideoService, VideoServiceError } from "@rdv/integrations";

/**
 * Entrée dans la salle de visio d'un rendez-vous (ticket 022-b, CA1 à CA3, CA6 ; ADR 003). Parcours sans Next.js,
 * testé avec la vraie base et le faux service de visio ; la route `POST /api/visio/entree` ne fait que l'appeler.
 *
 * Deux façons d'entrer : le **client** présente son lien personnel `JOIN_VIDEO` (ticket 021-b) ; le
 * **professionnel** connecté désigne un de ses rendez-vous (identifiant pris dans P6, vérifié contre sa session :
 * celui d'un autre professionnel répond comme un rendez-vous inconnu, CA5).
 */
export type VideoEntryRequest =
  | { kind: "client"; token: string; ip: string; locale: Locale }
  | { kind: "professional"; professionalId: string; appointmentId: string; ip: string; locale: Locale };

/**
 * Raisons d'un refus, en plus de celles du domaine (`VideoEntryRefusal`) :
 * - `RATE_LIMITED` : trop d'entrées demandées (avec l'attente) ;
 * - `VIDEO_UNAVAILABLE` : service de visio injoignable ou en erreur ; réessayer dans un instant.
 */
export type VideoEntryRefusalReason = VideoEntryRefusal | "RATE_LIMITED" | "VIDEO_UNAVAILABLE";

/** Heure d'ouverture d'un refus « trop tôt », à l'heure du Maroc (décision 25 ; S-026), jamais convertie. */
export interface VideoOpeningTime {
  /** Instant d'ouverture (ISO 8601, UTC). */
  opensAt: string;
  /** Jour d'ouverture au Maroc (`AAAA-MM-JJ`), pour dire « aujourd'hui » ou la date. */
  opensOnDate: string;
  /** Heure d'ouverture au Maroc, mise en forme dans la langue de la page (« 14 h 45 », « 14:45 »). */
  opensAtTime: string;
}

export type VideoEntryOutcome =
  | {
      kind: "granted";
      role: VideoRole;
      /** Jeton d'accès court ; jamais écrit dans un journal. */
      token: string;
      serverUrl: string;
      expiresAt: Date;
    }
  | ({ kind: "refused"; reason: "TOO_EARLY" } & VideoOpeningTime)
  | { kind: "refused"; reason: "RATE_LIMITED"; retryAfterMs: number }
  | { kind: "refused"; reason: Exclude<VideoEntryRefusalReason, "TOO_EARLY" | "RATE_LIMITED"> };

export interface VideoEntryServices {
  now(): Date;
  /** Rendez-vous d'un lien `JOIN_VIDEO` valide (jeton reçu, haché par le service), ou `null`. */
  findByVideoLink(token: string): Promise<VideoRoomAppointment | null>;
  /** Rendez-vous de ce professionnel (couche « par professionnel »), ou `null`. */
  findForProfessional(professionalId: string, appointmentId: string): Promise<VideoRoomAppointment | null>;
  /** Garde le nom de la salle créée et rend le nom en vigueur (une entrée simultanée a pu poser le sien). */
  claimRoomName(appointment: VideoRoomAppointment, roomName: string): Promise<string>;
  consumeRateLimit(rule: RateLimitRule, subject: string): Promise<RateLimitDecision>;
  video: VideoService;
  log(level: "warn" | "error", message: string, details?: Record<string, unknown>): void;
}

/** Fuseau des heures montrées : le Maroc seulement (décision 25). */
const MOROCCO_TIME_ZONE = DEFAULT_PROFESSIONAL_TIME_ZONE;

/**
 * Durée du jeton : 10 minutes au plus (le temps de l'aperçu caméra et micro), jamais au-delà de la fermeture de
 * l'accès : après fin + 30 min, plus personne n'entre ni ne revient (décision du PO du 2026-12-14). Une séance
 * en cours n'est pas coupée : le jeton ne sert qu'à entrer.
 */
export function videoTokenTtlSec(now: Date, closesAt: Date): number {
  const untilCloseSec = Math.ceil((closesAt.getTime() - now.getTime()) / 1000);
  return Math.max(1, Math.min(DEFAULT_VIDEO_TOKEN_TTL_SEC, untilCloseSec));
}

export async function enterVideoRoom(
  request: VideoEntryRequest,
  services: VideoEntryServices,
): Promise<VideoEntryOutcome> {
  const perIp = await services.consumeRateLimit(VIDEO_ENTRY_RATE_LIMITS.perIp, request.ip);
  if (!perIp.isAllowed) return { kind: "refused", reason: "RATE_LIMITED", retryAfterMs: perIp.retryAfterMs };

  const role: VideoRole = request.kind === "client" ? "client" : "professional";
  const appointment =
    request.kind === "client"
      ? await services.findByVideoLink(request.token)
      : await services.findForProfessional(request.professionalId, request.appointmentId);
  // Compte du professionnel en cours de suppression : ses pages répondent « introuvable » (partie 5.5).
  if (!appointment || appointment.isProfessionalDeleting) {
    return { kind: "refused", reason: request.kind === "client" ? "LINK_INVALID" : "NOT_FOUND" };
  }

  const perSubject = await services.consumeRateLimit(
    VIDEO_ENTRY_RATE_LIMITS.perSubject,
    `${appointment.appointmentId}:${role}`,
  );
  if (!perSubject.isAllowed) {
    return { kind: "refused", reason: "RATE_LIMITED", retryAfterMs: perSubject.retryAfterMs };
  }

  const now = services.now();
  const timing = checkVideoEntryTiming(appointment, now);
  if (!timing.isAllowed) {
    if (timing.reason === "TOO_EARLY") {
      return { kind: "refused", reason: "TOO_EARLY", ...openingTime(timing.opensAt, request.locale) };
    }
    return { kind: "refused", reason: timing.reason };
  }

  try {
    const roomName = await ensureRoom(appointment, role, services);
    if (!roomName) return { kind: "refused", reason: "ROOM_FULL" };
    const access = await services.video.createAccessToken({
      roomName,
      identity: role,
      displayName: role === "client" ? appointment.bookedName : appointment.professionalDisplayName,
      ttlSec: videoTokenTtlSec(now, timing.closesAt),
    });
    return { kind: "granted", role, ...access };
  } catch (error) {
    if (error instanceof VideoServiceError) {
      if (error.kind === "ROOM_FULL") return { kind: "refused", reason: "ROOM_FULL" };
      // Le message ne contient ni jeton ni secret (022-a) ; aucune donnée du rendez-vous n'est journalisée.
      services.log(error.kind === "UNAVAILABLE" ? "warn" : "error", "Visio : entrée impossible", {
        kind: error.kind,
      });
      return { kind: "refused", reason: "VIDEO_UNAVAILABLE" };
    }
    throw error;
  }
}

/**
 * Salle du rendez-vous, créée à la première entrée (CA2), ou `null` si deux autres personnes y sont déjà. Une
 * salle déjà créée, puis fermée parce que vide, est recréée par le serveur de visio à l'entrée suivante avec les
 * mêmes réglages (deux personnes au plus : réglages portés par le jeton, ticket 022-a).
 */
async function ensureRoom(
  appointment: VideoRoomAppointment,
  role: VideoRole,
  services: VideoEntryServices,
): Promise<string | null> {
  if (appointment.videoRoomName === null) {
    const created = await services.video.createRoom();
    const roomName = await services.claimRoomName(appointment, created.name);
    // Une autre entrée a gagné la course : sa salle peut déjà avoir du monde.
    if (roomName === created.name) return roomName;
    return (await hasPlace(roomName, role, services)) ? roomName : null;
  }
  return (await hasPlace(appointment.videoRoomName, role, services)) ? appointment.videoRoomName : null;
}

async function hasPlace(roomName: string, role: VideoRole, services: VideoEntryServices): Promise<boolean> {
  return hasRoomForRole(await services.video.listParticipantIdentities(roomName), role);
}

function openingTime(opensAt: Date, locale: Locale): VideoOpeningTime {
  return {
    opensAt: opensAt.toISOString(),
    opensOnDate: calendarDateOf(opensAt, MOROCCO_TIME_ZONE).isoDate,
    opensAtTime: formatTimeOfDay(opensAt, MOROCCO_TIME_ZONE, locale),
  };
}
