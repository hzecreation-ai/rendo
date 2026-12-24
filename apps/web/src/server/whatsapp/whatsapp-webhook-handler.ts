import {
  type DbClient,
  type WhatsAppEventRecord,
  type WhatsAppEventRecordOutcome,
  recordWhatsAppEventForWebhook,
} from "@rdv/db";
import { type ReminderReply, type ReminderReplyButtonLabels, readReminderReplyButton } from "@rdv/domain";
import { MESSAGES } from "@rdv/i18n";
import { type WhatsAppWebhookEvent, isValidWhatsAppSignature, parseWhatsAppWebhook } from "@rdv/integrations";

/**
 * Traitement d'un webhook WhatsApp (ticket 021-d ; architecture, parties 6.1, 8.1 et 9.3) : signature vérifiée sur
 * le corps **brut**, avant toute lecture ; puis chaque événement, dans l'ordre reçu, est noté une seule fois
 * (`ProcessedWebhook`) et appliqué : réponse au rappel (« Je confirme » / « J'annule »), statut de livraison du
 * rappel ou d'un code de connexion (ticket 027-f), ou simple trace d'un message libre.
 *
 * Réponse à Meta : 200 dès que tous les événements sont notés (ou l'étaient déjà) ; 401 signature fausse ou clé
 * absente (rien n'est lu ni écrit) ; 400 corps illisible ; 500 si la base ne répond pas (Meta renverra la requête,
 * les événements déjà notés seront reconnus). Aucun appel réseau sortant pendant la réponse (CA8) : seule la base.
 *
 * Journal : jamais de numéro, de texte de message ni d'identifiant de message WhatsApp ; seulement l'identifiant
 * interne du rappel, le bouton appuyé et la raison.
 */
export type WhatsAppWebhookResult =
  { status: 200; outcomes: WhatsAppEventRecordOutcome[] } | { status: 400 | 401 } | { status: 500 };

/** Réponse du client appliquée : point d'accroche de la notification au professionnel (ticket 024, CA7). */
export interface ClientReplyNotice {
  appointmentId: string;
  professionalId: string;
  reply: ReminderReply;
  status: "CONFIRMED" | "CANCELLED";
}

export interface WhatsAppWebhookDependencies {
  db: DbClient;
  /** Clé secrète de l'appli Meta (`WHATSAPP_APP_SECRET`) ; vide → tout est refusé. */
  appSecret: string;
  /**
   * Clé des empreintes des identifiants de Meta (BUG-031) : `rateLimitHashKey(process.env)`, la même que pour l'envoi
   * des codes de connexion. Comme `db`, lue seulement après la signature.
   */
  hashKey: string;
  now(): Date;
  log(level: "warn" | "error", message: string, details?: Record<string, unknown>): void;
  /**
   * Appelée après l'écriture, pour chaque réponse appliquée (ticket 024). Ne doit pas faire attendre la réponse à
   * Meta (CA8) : à elle de mettre l'envoi de côté. Une erreur levée ici est notée et n'empêche rien.
   */
  onClientReply?(notice: ClientReplyNotice): void;
}

/** Libellés « Je confirme » / « J'annule » de toutes les langues des modèles (clés `whatsapp.button.*`). */
export const REMINDER_REPLY_BUTTON_LABELS: ReminderReplyButtonLabels = {
  confirm: Object.values(MESSAGES).map((messages) => messages.whatsapp.button.confirm),
  cancel: Object.values(MESSAGES).map((messages) => messages.whatsapp.button.cancel),
};

/** Décodage strict : un corps qui n'est pas de l'UTF-8 valide est illisible (400), jamais « réparé ». */
const UTF8 = new TextDecoder("utf-8", { fatal: true });

/**
 * `rawBody` : le corps tel que reçu ; la route passe les **octets** (BUG-017), pour que la signature porte sur ce
 * que Meta a signé, sans décodage préalable (une BOM retirée ou un octet remplacé ferait refuser un envoi juste).
 * `deps.db` n'est lu qu'après la signature : une requête non signée ne touche jamais la base.
 */
export async function handleWhatsAppWebhook(
  rawBody: string | Uint8Array,
  signatureHeader: string | null,
  deps: WhatsAppWebhookDependencies,
): Promise<WhatsAppWebhookResult> {
  if (!isValidWhatsAppSignature(rawBody, signatureHeader, deps.appSecret)) {
    deps.log("warn", "Webhook WhatsApp refusé", {
      reason: deps.appSecret ? "BAD_SIGNATURE" : "MISSING_APP_SECRET",
    });
    return { status: 401 };
  }
  let payload: unknown;
  try {
    payload = JSON.parse(typeof rawBody === "string" ? rawBody : UTF8.decode(rawBody));
  } catch {
    deps.log("warn", "Webhook WhatsApp refusé", { reason: "MALFORMED_BODY" });
    return { status: 400 };
  }

  const outcomes: WhatsAppEventRecordOutcome[] = [];
  for (const event of parseWhatsAppWebhook(payload)) {
    const record = toRecord(event);
    let outcome: WhatsAppEventRecordOutcome;
    try {
      outcome = await recordWhatsAppEventForWebhook(deps.db, deps.hashKey, record, deps.now());
    } catch (error) {
      deps.log("error", "Webhook WhatsApp : enregistrement impossible", {
        kind: event.kind,
        name: (error as Error | null)?.name,
      });
      return { status: 500 };
    }
    outcomes.push(outcome);
    report(record, outcome, deps);
  }
  return { status: 200, outcomes };
}

function toRecord(event: WhatsAppWebhookEvent): WhatsAppEventRecord {
  switch (event.kind) {
    case "BUTTON_REPLY":
      return {
        kind: "BUTTON_REPLY",
        eventId: event.eventId,
        contextMessageId: event.contextMessageId,
        reply: readReminderReplyButton(event, REMINDER_REPLY_BUTTON_LABELS),
      };
    case "STATUS":
      return {
        kind: "STATUS",
        eventId: event.eventId,
        messageId: event.messageId,
        status: event.status,
        errorCodes: event.errorCodes,
      };
    case "INBOUND_TEXT":
      return { kind: "INBOUND_TEXT", eventId: event.eventId };
  }
}

/** Journal et point d'accroche, après l'écriture de chaque événement. */
function report(
  record: WhatsAppEventRecord,
  outcome: WhatsAppEventRecordOutcome,
  deps: WhatsAppWebhookDependencies,
): void {
  switch (outcome.kind) {
    case "REPLY_IGNORED":
      // CA4 : chaque réponse ignorée est notée avec sa raison et le bouton (comptage du pilote, S-021).
      deps.log("warn", "Réponse au rappel ignorée", {
        reason: outcome.reason,
        button: outcome.reply ?? "UNKNOWN",
        reminderId: outcome.reminderId,
      });
      return;
    case "UNKNOWN_MESSAGE":
      // Statuts d'autres messages (code de connexion effacé…) : seule une réponse est notée.
      if (record.kind === "BUTTON_REPLY") {
        deps.log("warn", "Réponse à un message inconnu ignorée", {
          reason: "UNKNOWN_REMINDER",
          button: record.reply ?? "UNKNOWN",
        });
      }
      return;
    case "STATUS_UPDATED":
      if (outcome.status === "FAILED" && record.kind === "STATUS") {
        deps.log("warn", "Rappel non remis (statut de Meta)", {
          reminderId: outcome.reminderId,
          errorCodes: record.errorCodes,
        });
      }
      return;
    case "AUTH_CODE_STATUS_UPDATED":
      // Ticket 027-f : un code de connexion non remis est noté (codes de Meta seulement, jamais le numéro).
      if (outcome.status === "FAILED" && record.kind === "STATUS") {
        deps.log("warn", "Code de connexion non remis (statut de Meta)", { errorCodes: record.errorCodes });
      }
      return;
    case "REPLY_APPLIED":
      if (!deps.onClientReply) return;
      try {
        deps.onClientReply({
          appointmentId: outcome.appointmentId,
          professionalId: outcome.professionalId,
          reply: outcome.reply,
          status: outcome.status,
        });
      } catch (error) {
        deps.log("error", "Webhook WhatsApp : échec du point d'accroche", {
          name: (error as Error | null)?.name,
        });
      }
      return;
    default:
      return;
  }
}
