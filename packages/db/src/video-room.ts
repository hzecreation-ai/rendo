// Salle de visio d'un rendez-vous (ticket 022-b ; architecture, parties 5.2, 8.2 et 9.3 ; ADR 003).
//
// Deux exceptions au cloisonnement (ticket 002, CA4), nommées comme telles :
// - `findAccessLinkVideoAppointment` : part du **hash** d'un lien personnel `JOIN_VIDEO` encore valide (même règle
//   que `findAccessLinkAppointment`, architecture 9.3) et ne rend que ce dont l'entrée dans la salle a besoin ;
// - `recordLiveKitEventForWebhook` : webhook LiveKit signé ; retrouve le professionnel par le nom de salle, qui
//   n'est jamais montré ni deviné (128 bits aléatoires), et n'écrit qu'un compteur d'usage sans donnée personnelle.
// Le professionnel connecté lit son rendez-vous par `forProfessional(…).findVideoRoomAppointment`.
import { isAccessLinkValid } from "@rdv/domain";
import type { DbClient } from "./client";
import { isUniqueViolationError } from "./errors";
import type { AppointmentMode, AppointmentStatus } from "./generated/prisma/client";

/** Ce que l'entrée dans la salle sait d'un rendez-vous : ni numéro, ni fiche client. */
export type VideoRoomAppointment = {
  appointmentId: string;
  professionalId: string;
  /** Nom affiché du professionnel (nom dans la salle quand il entre). */
  professionalDisplayName: string;
  /** Suppression du compte du professionnel en cours : plus personne n'entre. */
  isProfessionalDeleting: boolean;
  startsAt: Date;
  endsAt: Date;
  mode: AppointmentMode;
  status: AppointmentStatus;
  /** Salle déjà créée pour ce rendez-vous, ou `null` avant la première entrée. */
  videoRoomName: string | null;
  /** Nom tapé par le client sur C2 pour ce rendez-vous (nom dans la salle quand il entre). */
  bookedName: string;
};

/** Champs lus ; partagés par la lecture par lien et par la lecture du professionnel connecté. */
export const VIDEO_ROOM_APPOINTMENT_SELECT = {
  id: true,
  professionalId: true,
  startsAt: true,
  endsAt: true,
  mode: true,
  status: true,
  videoRoomName: true,
  bookedName: true,
  professional: { select: { displayName: true, deletionRequestedAt: true } },
} as const;

type VideoRoomAppointmentRow = {
  id: string;
  professionalId: string;
  startsAt: Date;
  endsAt: Date;
  mode: AppointmentMode;
  status: AppointmentStatus;
  videoRoomName: string | null;
  bookedName: string;
  professional: { displayName: string; deletionRequestedAt: Date | null };
};

export function toVideoRoomAppointment(row: VideoRoomAppointmentRow): VideoRoomAppointment {
  return {
    appointmentId: row.id,
    professionalId: row.professionalId,
    professionalDisplayName: row.professional.displayName,
    isProfessionalDeleting: row.professional.deletionRequestedAt !== null,
    startsAt: row.startsAt,
    endsAt: row.endsAt,
    mode: row.mode,
    status: row.status,
    videoRoomName: row.videoRoomName,
    bookedName: row.bookedName,
  };
}

/**
 * Rendez-vous d'un lien `JOIN_VIDEO` encore valide, ou `null` (lien inconnu, expiré ou d'un autre usage : la réponse
 * ne dit pas lequel, ticket 021-b, CA3). `tokenHash` est le hash du jeton reçu (`hashAccessToken`), jamais le jeton.
 */
export async function findAccessLinkVideoAppointment(
  db: DbClient,
  tokenHash: string,
  now: Date,
): Promise<VideoRoomAppointment | null> {
  const link = await db.accessLink.findUnique({
    where: { tokenHash },
    select: { purpose: true, expiresAt: true, appointment: { select: VIDEO_ROOM_APPOINTMENT_SELECT } },
  });
  if (!link || link.purpose !== "JOIN_VIDEO" || !isAccessLinkValid(link.expiresAt, now)) {
    return null;
  }
  return toVideoRoomAppointment(link.appointment);
}

/** Événement LiveKit à enregistrer ; `usage` seulement pour la sortie d'une personne (minutes à compter). */
export type LiveKitEventRecord = {
  /** Identifiant de l'événement chez LiveKit (idempotence, `ProcessedWebhook`). */
  eventId: string;
  usage?: {
    roomName: string;
    /** Minutes-participant de la présence qui vient de finir. */
    minutes: number;
    occurredAt: Date;
  };
};

/**
 * Issue de l'enregistrement :
 * - `DUPLICATE` : événement déjà traité (LiveKit l'a renvoyé) ; rien n'est écrit ;
 * - `RECORDED` : minutes enregistrées pour le professionnel du rendez-vous de cette salle ;
 * - `UNKNOWN_ROOM` : aucune salle de ce nom (rendez-vous supprimé entre-temps) ; événement noté, rien compté ;
 * - `NOTHING_TO_COUNT` : événement noté, sans minutes (entrée, fermeture de salle, présence de 0 minute…).
 */
export type LiveKitEventRecordOutcome = "DUPLICATE" | "RECORDED" | "UNKNOWN_ROOM" | "NOTHING_TO_COUNT";

/**
 * **Réservé au webhook LiveKit** (signature déjà vérifiée) : note l'événement dans `ProcessedWebhook` et, pour la
 * sortie d'une personne, ajoute un `UsageEvent` `VIDEO_PARTICIPANT_MINUTES` au professionnel du rendez-vous (CA4 ;
 * `refId` = identifiant du rendez-vous). Les deux écritures sont faites ensemble (transaction) : un événement reçu
 * deux fois, même en même temps, n'est compté qu'une fois.
 */
export async function recordLiveKitEventForWebhook(
  db: DbClient,
  record: LiveKitEventRecord,
): Promise<LiveKitEventRecordOutcome> {
  try {
    return await db.$transaction(async (tx) => {
      await tx.processedWebhook.create({
        data: { provider: "LIVEKIT", externalId: record.eventId, kind: "LIVEKIT_EVENT" },
      });
      const { usage } = record;
      if (!usage || usage.minutes <= 0) return "NOTHING_TO_COUNT";
      const appointment = await tx.appointment.findUnique({
        where: { videoRoomName: usage.roomName },
        select: { id: true, professionalId: true },
      });
      if (!appointment) return "UNKNOWN_ROOM";
      await tx.usageEvent.create({
        data: {
          professionalId: appointment.professionalId,
          kind: "VIDEO_PARTICIPANT_MINUTES",
          quantity: usage.minutes,
          occurredAt: usage.occurredAt,
          refId: appointment.id,
        },
      });
      return "RECORDED";
    });
  } catch (error) {
    if (isUniqueViolationError(error)) return "DUPLICATE";
    throw error;
  }
}
