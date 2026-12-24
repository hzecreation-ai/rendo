// Événements du webhook WhatsApp (ticket 021-d ; architecture, parties 5.2, 6.1, 8.1 et 9.3).
//
// Exception au cloisonnement (ticket 002, CA4), du même type que le webhook LiveKit : aucune session ici. La
// signature de Meta (vérifiée par l'appelant avant toute lecture) vaut autorisation ; une réponse est reliée à
// **son** rendez-vous par l'identifiant du message de rappel (`Reminder.waMessageId` = `context.id`). Rien du
// client n'est lu ni gardé (ni numéro, ni texte d'un message libre) ; l'identifiant de Meta, qui contient un numéro en
// base64, n'est noté que par son empreinte (BUG-031).
import {
  type AuthCodeMessageStatus,
  nextAuthCodeMessageStatus,
  nextReminderStatusOnDelivery,
  type ReminderDeliveryStatus,
  type ReminderReply,
  type ReminderReplyIgnoredReason,
  type ReminderStatus,
} from "@rdv/domain";
import { MAX_REPLY_ATTEMPTS, writeClientReply } from "./client-appointment";
import type { DbClient } from "./client";
import type { Prisma } from "./generated/prisma/client";
import { isUniqueViolationError } from "./errors";
import { hashWhatsAppMessageId } from "./whatsapp-message-id";

/** Événement WhatsApp déjà lu et dont la signature est vérifiée. */
export type WhatsAppEventRecord =
  | {
      kind: "BUTTON_REPLY";
      /** Identifiant de l'événement chez Meta ; seule son empreinte est gardée (idempotence, `ProcessedWebhook`). */
      eventId: string;
      /** Identifiant du message de rappel auquel le client répond (`context.id`). */
      contextMessageId: string;
      /** Bouton reconnu (`readReminderReplyButton`) ; `undefined` pour un autre bouton. */
      reply: ReminderReply | undefined;
    }
  | {
      kind: "STATUS";
      eventId: string;
      /** Identifiant du message envoyé (`Reminder.waMessageId`). */
      messageId: string;
      status: ReminderDeliveryStatus;
      /** Codes d'erreur de Meta (statut `FAILED`). */
      errorCodes: readonly number[];
    }
  | { kind: "INBOUND_TEXT"; eventId: string };

/** Raison pour laquelle une réponse au rappel n'a rien changé (notée au journal, CA4). */
export type WhatsAppReplyIgnoredReason =
  | ReminderReplyIgnoredReason
  /** Ni « Je confirme » ni « J'annule ». */
  | "UNKNOWN_BUTTON"
  /** Le message d'origine n'est pas un rappel (message d'annulation, sans bouton de réponse). */
  | "NOT_A_REMINDER"
  /** Professionnel en cours de suppression : comme le lien personnel, la réponse ne vaut plus. */
  | "PROFESSIONAL_DELETING";

/**
 * Issue de l'enregistrement :
 * - `DUPLICATE` : événement déjà traité (Meta l'a renvoyé) ; rien n'est écrit ;
 * - `UNKNOWN_MESSAGE` : ni rappel ni code de connexion ne porte cet identifiant (rendez-vous supprimé, code
 *   effacé après 24 heures…) ; événement noté, rien d'autre ;
 * - `INBOUND_TEXT_RECORDED` : message libre noté (la trace seule, jamais le texte) ;
 * - `STATUS_UPDATED` / `STATUS_UNCHANGED` : statut de livraison du rappel ;
 * - `AUTH_CODE_STATUS_UPDATED` / `AUTH_CODE_STATUS_UNCHANGED` : statut d'un code de connexion (ticket 027-f) ;
 * - `REPLY_APPLIED` / `REPLY_IGNORED` : réponse au rappel.
 */
export type WhatsAppEventRecordOutcome =
  | { kind: "DUPLICATE" }
  | { kind: "UNKNOWN_MESSAGE" }
  | { kind: "INBOUND_TEXT_RECORDED" }
  | { kind: "STATUS_UPDATED"; reminderId: string; status: ReminderStatus }
  | { kind: "STATUS_UNCHANGED"; reminderId: string; status: ReminderStatus }
  | { kind: "AUTH_CODE_STATUS_UPDATED"; status: AuthCodeMessageStatus }
  | { kind: "AUTH_CODE_STATUS_UNCHANGED"; status: AuthCodeMessageStatus }
  | {
      kind: "REPLY_APPLIED";
      reminderId: string;
      appointmentId: string;
      professionalId: string;
      reply: ReminderReply;
      status: "CONFIRMED" | "CANCELLED";
    }
  | {
      kind: "REPLY_IGNORED";
      reminderId: string;
      reply: ReminderReply | undefined;
      reason: WhatsAppReplyIgnoredReason;
    };

/** Un autre envoi a changé le rendez-vous pendant la transaction : on la recommence. */
class ReplyConflict extends Error {}

/** Code d'erreur gardé pour un statut `FAILED` : le premier code de Meta, en texte (ex. « 131049 »). */
export function deliveryErrorCode(errorCodes: readonly number[]): string {
  return errorCodes.length > 0 ? String(errorCodes[0]) : "UNKNOWN";
}

type StatusRecord = Extract<WhatsAppEventRecord, { kind: "STATUS" }>;

/** Statut d'un code de connexion (ticket 027-f, CA2) ; `UNKNOWN_MESSAGE` s'il n'en est pas un non plus. */
async function recordAuthCodeStatus(
  tx: Prisma.TransactionClient,
  hashKey: string,
  record: StatusRecord,
): Promise<WhatsAppEventRecordOutcome> {
  const rows = await tx.$queryRaw<{ id: string; status: AuthCodeMessageStatus }[]>`
    SELECT "id", "status"::text AS "status" FROM "AuthCodeMessage"
    WHERE "waMessageId" = ${hashWhatsAppMessageId(hashKey, record.messageId)} FOR UPDATE`;
  const message = rows[0];
  if (!message) return { kind: "UNKNOWN_MESSAGE" };
  const next = nextAuthCodeMessageStatus(message.status, record.status);
  if (!next) return { kind: "AUTH_CODE_STATUS_UNCHANGED", status: message.status };
  await tx.authCodeMessage.update({
    where: { id: message.id },
    data:
      next === "FAILED"
        ? { status: next, errorCode: deliveryErrorCode(record.errorCodes) }
        : { status: next },
  });
  return { kind: "AUTH_CODE_STATUS_UPDATED", status: next };
}

/**
 * **Réservé au webhook WhatsApp** (signature déjà vérifiée) : note l'événement dans `ProcessedWebhook` et applique
 * son effet dans la **même transaction** : un événement reçu deux fois, même en même temps, n'a d'effet qu'une
 * fois (CA2) ; si l'effet échoue, la trace n'est pas gardée et Meta pourra renvoyer l'événement.
 *
 * - Bouton (CA3, CA4) : « Je confirme » / « J'annule » par `writeClientReply`, la même règle que l'écran C4
 *   (ticket 021-e). Aucun message n'est renvoyé au client.
 * - Statut (CA5) : `nextReminderStatusOnDelivery`, jamais de retour en arrière ; `FAILED` garde le code de Meta.
 *   La ligne du rappel est verrouillée : deux statuts du même message reçus en même temps passent l'un après l'autre.
 * - Message libre (CA6) : la trace seule (`INBOUND_TEXT`).
 * - Statut d'un message qui n'est pas un rappel (ticket 027-f, CA2) : cherché parmi les codes de connexion
 *   (`AuthCodeMessage`), même règle (`nextAuthCodeMessageStatus`), ligne verrouillée de la même façon.
 *
 * `hashKey` (BUG-031) : clé des empreintes des identifiants de Meta, la même qu'à l'envoi des codes. L'événement et le
 * code de connexion sont cherchés et notés par leur empreinte ; le rappel (`Reminder`), par l'identifiant reçu.
 */
export async function recordWhatsAppEventForWebhook(
  db: DbClient,
  hashKey: string,
  record: WhatsAppEventRecord,
  now: Date,
): Promise<WhatsAppEventRecordOutcome> {
  for (let attempt = 1; attempt <= MAX_REPLY_ATTEMPTS; attempt += 1) {
    try {
      return await db.$transaction(async (tx): Promise<WhatsAppEventRecordOutcome> => {
        await tx.processedWebhook.create({
          data: {
            provider: "WHATSAPP",
            externalId: hashWhatsAppMessageId(hashKey, record.eventId),
            kind: record.kind,
          },
        });
        if (record.kind === "INBOUND_TEXT") return { kind: "INBOUND_TEXT_RECORDED" };

        if (record.kind === "STATUS") {
          const rows = await tx.$queryRaw<{ id: string; status: ReminderStatus }[]>`
            SELECT "id", "status"::text AS "status" FROM "Reminder"
            WHERE "waMessageId" = ${record.messageId} FOR UPDATE`;
          const reminder = rows[0];
          if (!reminder) return recordAuthCodeStatus(tx, hashKey, record);
          const next = nextReminderStatusOnDelivery(reminder.status, record.status);
          if (!next) return { kind: "STATUS_UNCHANGED", reminderId: reminder.id, status: reminder.status };
          await tx.reminder.update({
            where: { id: reminder.id },
            data:
              next === "FAILED"
                ? { status: next, errorCode: deliveryErrorCode(record.errorCodes) }
                : { status: next },
          });
          return { kind: "STATUS_UPDATED", reminderId: reminder.id, status: next };
        }

        const reminder = await tx.reminder.findUnique({
          where: { waMessageId: record.contextMessageId },
          select: {
            id: true,
            kind: true,
            appointmentId: true,
            appointment: {
              select: { professionalId: true, professional: { select: { deletionRequestedAt: true } } },
            },
          },
        });
        if (!reminder) return { kind: "UNKNOWN_MESSAGE" };
        const ignored = (reason: WhatsAppReplyIgnoredReason): WhatsAppEventRecordOutcome => ({
          kind: "REPLY_IGNORED",
          reminderId: reminder.id,
          reply: record.reply,
          reason,
        });
        if (reminder.kind === "CANCELLED_BY_PROFESSIONAL") return ignored("NOT_A_REMINDER");
        if (!record.reply) return ignored("UNKNOWN_BUTTON");
        if (reminder.appointment.professional.deletionRequestedAt !== null)
          return ignored("PROFESSIONAL_DELETING");

        const result = await writeClientReply(tx, reminder.appointmentId, record.reply, now);
        if (result === null) throw new ReplyConflict();
        // Rendez-vous supprimé entre la lecture du rappel et celle du rendez-vous : comme un rappel inconnu.
        if (result.kind === "NOT_FOUND") return { kind: "UNKNOWN_MESSAGE" };
        if (result.kind === "IGNORED") return ignored(result.reason);
        return {
          kind: "REPLY_APPLIED",
          reminderId: reminder.id,
          appointmentId: reminder.appointmentId,
          professionalId: reminder.appointment.professionalId,
          reply: record.reply,
          status: result.status,
        };
      });
    } catch (error) {
      if (isUniqueViolationError(error)) return { kind: "DUPLICATE" };
      if (error instanceof ReplyConflict) continue;
      throw error;
    }
  }
  throw new Error("Webhook WhatsApp : le rendez-vous change sans cesse, abandon.");
}
