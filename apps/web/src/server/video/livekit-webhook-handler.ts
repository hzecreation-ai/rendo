import { type DbClient, type LiveKitEventRecordOutcome, recordLiveKitEventForWebhook } from "@rdv/db";
import { countVideoParticipantMinutes } from "@rdv/domain";
import {
  type LiveKitWebhookCredentials,
  type LiveKitWebhookEvent,
  LiveKitWebhookError,
  parseLiveKitWebhook,
} from "@rdv/integrations";

/**
 * Traitement d'un webhook LiveKit (ticket 022-b, CA4 ; architecture, parties 8.2 et 9.3) : signature vérifiée,
 * événement noté une seule fois (`ProcessedWebhook`), minutes-participant comptées à chaque **sortie** d'une
 * personne (`participant_left`), de son heure d'entrée à l'heure de l'événement, pour le professionnel du
 * rendez-vous de la salle.
 *
 * Seule la sortie compte : elle porte l'heure d'entrée de la personne, donc la durée de sa présence, sans rien
 * garder entre deux événements. Chaque reconnexion est une présence à part. L'entrée (`participant_joined`) et la
 * fermeture de la salle (`room_finished`) sont notées sans rien compter.
 *
 * Réponse au serveur LiveKit : 200 dès que l'événement est noté (ou l'était déjà) ; 401 signature fausse ;
 * 400 corps illisible ; 500 si la base ne répond pas (LiveKit renverra l'événement).
 */
export type LiveKitWebhookResult =
  { status: 200; outcome: LiveKitEventRecordOutcome } | { status: 400 | 401 } | { status: 500 };

export interface LiveKitWebhookDependencies {
  db: DbClient;
  credentials: LiveKitWebhookCredentials;
  log(level: "warn" | "error", message: string, details?: Record<string, unknown>): void;
}

export async function handleLiveKitWebhook(
  rawBody: string,
  authorizationHeader: string | null,
  deps: LiveKitWebhookDependencies,
): Promise<LiveKitWebhookResult> {
  let event: LiveKitWebhookEvent;
  try {
    event = await parseLiveKitWebhook(rawBody, authorizationHeader, deps.credentials);
  } catch (error) {
    if (error instanceof LiveKitWebhookError) {
      deps.log("warn", "Webhook LiveKit refusé", { reason: error.reason });
      return { status: error.reason === "BAD_SIGNATURE" ? 401 : 400 };
    }
    throw error;
  }

  try {
    const outcome = await recordLiveKitEventForWebhook(deps.db, {
      eventId: event.eventId,
      ...(event.kind === "PARTICIPANT_LEFT"
        ? {
            usage: {
              roomName: event.roomName,
              minutes: countVideoParticipantMinutes(event.participantJoinedAt, event.occurredAt),
              occurredAt: event.occurredAt,
            },
          }
        : {}),
    });
    if (outcome === "UNKNOWN_ROOM") {
      // Rendez-vous supprimé entre-temps (client ou compte supprimé) : les minutes ne sont rattachées à personne.
      deps.log("warn", "Webhook LiveKit : salle sans rendez-vous, minutes non comptées", {
        kind: event.kind,
      });
    }
    return { status: 200, outcome };
  } catch (error) {
    deps.log("error", "Webhook LiveKit : enregistrement impossible", { name: (error as Error | null)?.name });
    return { status: 500 };
  }
}
