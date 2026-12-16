// Clients des services externes (WhatsApp, LiveKit, e-mail, notifications) derrière des interfaces,
// et leurs « faux » pour les tests : e-mail au ticket 008 (interface et faux ; envoi réel au 012),
// puis tickets 021-a, 022-a, 024.
// Dépend de `@rdv/domain` (types) seulement, jamais de `@rdv/db` (architecture, partie 4).
export { EmailSendError, maskEmailAddress, type EmailMessage, type EmailSender } from "./email/email-sender";
export { FakeEmailSender, outboxFileName, type FakeEmailSenderOptions } from "./email/fake-email-sender";

// Ticket 021-a : WhatsApp (interface, faux, vrai client non branché avant le 021-z, webhooks).
export {
  WHATSAPP_SEND_ERROR_KINDS,
  WhatsAppSendError,
  type WhatsAppClient,
  type WhatsAppSendErrorKind,
  type WhatsAppSendResult,
  type WhatsAppTemplateMessage,
  type WhatsAppUrlButton,
} from "./whatsapp/whatsapp-client";
export {
  FakeWhatsAppClient,
  type FakeSentWhatsAppMessage,
  type FakeWhatsAppClientOptions,
} from "./whatsapp/fake-whatsapp-client";
export {
  CloudApiWhatsAppClient,
  DEFAULT_WHATSAPP_TIMEOUT_MS,
  WHATSAPP_GRAPH_API_VERSION,
  type CloudApiWhatsAppClientOptions,
} from "./whatsapp/cloud-api-whatsapp-client";
export {
  createWhatsAppClient,
  readWhatsAppMode,
  type WhatsAppClientConfig,
  type WhatsAppMode,
} from "./whatsapp/create-whatsapp-client";
export {
  WHATSAPP_SIGNATURE_HEADER,
  isValidWhatsAppSignature,
  signWhatsAppWebhookBody,
} from "./whatsapp/webhook-signature";
export {
  parseWhatsAppWebhook,
  type WhatsAppButtonReplyEvent,
  type WhatsAppDeliveryStatus,
  type WhatsAppInboundMessageEvent,
  type WhatsAppStatusEvent,
  type WhatsAppWebhookEvent,
} from "./whatsapp/webhook-events";
