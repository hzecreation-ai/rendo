/**
 * Lecture d'un webhook WhatsApp en événements typés (ADR 004 ; architecture, partie 8.1 ; ticket 021-a, CA5).
 *
 * Trois sortes d'événements, aux noms de `WebhookEventKind` du schéma :
 * - `BUTTON_REPLY` : le client a touché un bouton « réponse rapide » d'un modèle ; `contextMessageId` est
 *   l'identifiant du message d'origine (celui rendu à l'envoi), qui relie la réponse au rappel ;
 * - `STATUS` : statut de livraison d'un message envoyé (`sent`, `delivered`, `read`, `failed`) ;
 * - `INBOUND_TEXT` : tout autre message reçu (texte libre, image…). **Son contenu n'est jamais lu** (décision
 *   du PO du 2026-12-14) : on n'en garde que l'identifiant et le type, pour l'idempotence et le comptage.
 *
 * La fonction ne vérifie pas la signature (voir `webhook-signature.ts`, à appeler avant) et ne lève jamais
 * d'erreur : une charge inattendue donne une liste vide, un élément incomplet est ignoré.
 *
 * Forme des charges d'après la documentation officielle de Meta, lue le 2026-12-16 (exemples rejoués dans
 * `fixtures/`) :
 * https://developers.facebook.com/documentation/business-messaging/whatsapp/webhooks/reference/messages/button
 * https://developers.facebook.com/documentation/business-messaging/whatsapp/webhooks/reference/messages/status
 * https://developers.facebook.com/documentation/business-messaging/whatsapp/webhooks/reference/messages/text
 * Un utilisateur qui a choisi un nom d'utilisateur peut n'avoir **aucun numéro** dans la charge (`from` et
 * `recipient_id` absents, `from_user_id` seul) : le numéro est donc facultatif.
 */

export type WhatsAppDeliveryStatus = "SENT" | "DELIVERED" | "READ" | "FAILED";

export interface WhatsAppButtonReplyEvent {
  kind: "BUTTON_REPLY";
  /** Identifiant de l'événement, pour ne le traiter qu'une fois (`ProcessedWebhook.externalId`). */
  eventId: string;
  /** Identifiant du message de réponse (`wamid.…`). */
  messageId: string;
  /** Identifiant du message d'origine (le rappel), lu dans `context.id`. */
  contextMessageId: string;
  /** Charge du bouton ; sans charge déclarée à l'envoi, Meta y met le libellé du bouton. */
  payload: string;
  /** Libellé du bouton, dans la langue du modèle. */
  text: string;
  /** Numéro de l'expéditeur au format E.164, s'il figure dans la charge. */
  fromPhoneE164: string | undefined;
  receivedAt: Date;
}

export interface WhatsAppStatusEvent {
  kind: "STATUS";
  /** Un même message reçoit plusieurs statuts : l'identifiant de l'événement est `<messageId>:<statut>`. */
  eventId: string;
  /** Identifiant du message envoyé, celui rendu par `sendTemplate`. */
  messageId: string;
  status: WhatsAppDeliveryStatus;
  occurredAt: Date;
  /** Codes d'erreur de Meta (statut `FAILED`), vides sinon. */
  errorCodes: number[];
}

export interface WhatsAppInboundMessageEvent {
  kind: "INBOUND_TEXT";
  eventId: string;
  messageId: string;
  /** Type du message chez Meta (`text`, `image`…) ; jamais son contenu. */
  messageType: string;
  fromPhoneE164: string | undefined;
  receivedAt: Date;
}

export type WhatsAppWebhookEvent =
  WhatsAppButtonReplyEvent | WhatsAppStatusEvent | WhatsAppInboundMessageEvent;

const DELIVERY_STATUSES: Readonly<Record<string, WhatsAppDeliveryStatus>> = {
  sent: "SENT",
  delivered: "DELIVERED",
  read: "READ",
  failed: "FAILED",
};

/** Événements contenus dans la charge JSON (déjà lue) d'un webhook WhatsApp, dans l'ordre. */
export function parseWhatsAppWebhook(payload: unknown): WhatsAppWebhookEvent[] {
  if (!isRecord(payload) || payload.object !== "whatsapp_business_account") return [];
  const events: WhatsAppWebhookEvent[] = [];
  for (const entry of asArray(payload.entry)) {
    if (!isRecord(entry)) continue;
    for (const change of asArray(entry.changes)) {
      if (!isRecord(change) || change.field !== "messages" || !isRecord(change.value)) continue;
      for (const message of asArray(change.value.messages)) {
        const event = readMessage(message);
        if (event) events.push(event);
      }
      for (const status of asArray(change.value.statuses)) {
        const event = readStatus(status);
        if (event) events.push(event);
      }
    }
  }
  return events;
}

function readMessage(message: unknown): WhatsAppButtonReplyEvent | WhatsAppInboundMessageEvent | undefined {
  if (!isRecord(message)) return undefined;
  const messageId = readString(message.id);
  const messageType = readString(message.type);
  const receivedAt = readTimestamp(message.timestamp);
  if (!messageId || !messageType || !receivedAt) return undefined;
  const fromPhoneE164 = toE164(message.from);

  const contextMessageId = isRecord(message.context) ? readString(message.context.id) : undefined;
  if (messageType === "button" && isRecord(message.button) && contextMessageId) {
    const text = readString(message.button.text) ?? "";
    const payload = readString(message.button.payload) ?? text;
    return {
      kind: "BUTTON_REPLY",
      eventId: messageId,
      messageId,
      contextMessageId,
      payload,
      text,
      fromPhoneE164,
      receivedAt,
    };
  }
  // Tout le reste (texte libre, image, bouton sans message d'origine…) : seulement la trace.
  return { kind: "INBOUND_TEXT", eventId: messageId, messageId, messageType, fromPhoneE164, receivedAt };
}

function readStatus(status: unknown): WhatsAppStatusEvent | undefined {
  if (!isRecord(status)) return undefined;
  const messageId = readString(status.id);
  const rawStatus = readString(status.status);
  const deliveryStatus = rawStatus ? DELIVERY_STATUSES[rawStatus] : undefined;
  const occurredAt = readTimestamp(status.timestamp);
  // Autres statuts de Meta (`deleted`, `warning`…) : sans objet pour les rappels, ignorés.
  if (!messageId || !deliveryStatus || !occurredAt) return undefined;
  const errorCodes = asArray(status.errors)
    .map((error) => (isRecord(error) && typeof error.code === "number" ? error.code : undefined))
    .filter((code): code is number => code !== undefined);
  return {
    kind: "STATUS",
    eventId: `${messageId}:${deliveryStatus}`,
    messageId,
    status: deliveryStatus,
    occurredAt,
    errorCodes,
  };
}

/** Horodatage de Meta : secondes depuis 1970, en texte. */
function readTimestamp(value: unknown): Date | undefined {
  const text = readString(value);
  if (!text || !/^\d+$/.test(text)) return undefined;
  const date = new Date(Number(text) * 1000);
  // Trop grand pour une date (plus de 13 chiffres) : « Invalid Date », refusé comme un horodatage illisible.
  return Number.isNaN(date.getTime()) ? undefined : date;
}

/** Meta écrit les numéros sans « + » (`16505551234`). */
function toE164(value: unknown): string | undefined {
  const digits = readString(value);
  return digits && /^\d{6,15}$/.test(digits) ? `+${digits}` : undefined;
}

function readString(value: unknown): string | undefined {
  return typeof value === "string" && value !== "" ? value : undefined;
}

function asArray(value: unknown): unknown[] {
  return Array.isArray(value) ? value : [];
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}
