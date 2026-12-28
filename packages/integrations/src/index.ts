// Clients des services externes (WhatsApp, LiveKit, e-mail, notifications) derrière des interfaces,
// et leurs « faux » pour les tests : e-mail au ticket 008 (interface et faux ; client réel au 012-a),
// puis tickets 021-a, 022-a, 024.
// Dépend de `@rdv/domain` (types) seulement, jamais de `@rdv/db` (architecture, partie 4).
export {
  EMAIL_SEND_ERROR_KINDS,
  EmailSendError,
  isUndeliverableEmailAddress,
  maskEmailAddress,
  type EmailMessage,
  type EmailSender,
  type EmailSendErrorKind,
} from "./email/email-sender";
export { FakeEmailSender, outboxFileName, type FakeEmailSenderOptions } from "./email/fake-email-sender";
// Ticket 012-a : vrai envoi par Resend, choisi par `EMAIL_MODE`.
export {
  DEFAULT_EMAIL_TIMEOUT_MS,
  ResendEmailSender,
  type ResendEmailSenderOptions,
} from "./email/resend-email-sender";
export {
  createEmailSender,
  readEmailMode,
  type EmailMode,
  type EmailSenderConfig,
} from "./email/create-email-sender";
// Ticket 059-d : e-mail d'abonnement, envoyé une seule fois et suivi.
export {
  sendSubscriptionEmail,
  type SubscriptionEmailFailure,
  type SubscriptionEmailInput,
  type SubscriptionEmailResult,
  type SubscriptionEmailTracking,
  type SubscriptionNoticeClaim,
} from "./email/send-subscription-email";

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
  whatsAppFailureFileName,
  whatsAppOutboxFileName,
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
// Ticket 021-y : dépôt et état des modèles chez Meta (commandes `wa:*` de `apps/jobs`, lancées à la main).
export {
  MessageTemplatesApi,
  WhatsAppAdminError,
  sendHelloWorld,
  type CreatedMessageTemplate,
  type MessageTemplateDefinition,
  type MessageTemplateState,
  type WhatsAppAdminConnection,
  type WhatsAppAdminErrorKind,
} from "./whatsapp/message-templates-api";
export {
  WHATSAPP_SIGNATURE_HEADER,
  isValidWhatsAppSignature,
  signWhatsAppWebhookBody,
} from "./whatsapp/webhook-signature";
// Ticket 021-d : vérification de l'abonnement au webhook (GET de Meta).
export { readWhatsAppSubscriptionChallenge } from "./whatsapp/webhook-subscription";
export {
  parseWhatsAppWebhook,
  type WhatsAppButtonReplyEvent,
  type WhatsAppDeliveryStatus,
  type WhatsAppInboundMessageEvent,
  type WhatsAppStatusEvent,
  type WhatsAppWebhookEvent,
} from "./whatsapp/webhook-events";

// Ticket 022-a : visio (interface, faux, client LiveKit vers le serveur local ou LiveKit Cloud au 022-z, webhooks).
export {
  DEFAULT_VIDEO_TOKEN_TTL_SEC,
  MAX_VIDEO_TOKEN_TTL_SEC,
  VIDEO_ROOM_DEPARTURE_TIMEOUT_SEC,
  VIDEO_ROOM_EMPTY_TIMEOUT_SEC,
  VIDEO_ROOM_MAX_PARTICIPANTS,
  VIDEO_SERVICE_ERROR_KINDS,
  VideoServiceError,
  type VideoAccessRequest,
  type VideoAccessToken,
  type VideoRoom,
  type VideoService,
  type VideoServiceErrorKind,
} from "./video/video-service";
export {
  FAKE_VIDEO_SERVER_URL,
  FakeVideoService,
  type FakeIssuedVideoToken,
  type FakeVideoServiceOptions,
} from "./video/fake-video-service";
export {
  DEFAULT_LIVEKIT_TIMEOUT_SEC,
  LiveKitVideoService,
  type LiveKitVideoServiceOptions,
} from "./video/livekit-video-service";
export {
  createVideoService,
  readVideoServiceMode,
  type VideoServiceConfig,
  type VideoServiceMode,
} from "./video/create-video-service";
export {
  LIVEKIT_WEBHOOK_AUTH_HEADER,
  LiveKitWebhookError,
  parseLiveKitWebhook,
  signLiveKitWebhookBody,
  type LiveKitOtherEvent,
  type LiveKitParticipantEvent,
  type LiveKitRoomFinishedEvent,
  type LiveKitWebhookCredentials,
  type LiveKitWebhookErrorReason,
  type LiveKitWebhookEvent,
} from "./video/livekit-webhook";

// Ticket 024 : notifications au professionnel (Web Push ; interface, faux, vrai envoi par `web-push` 4.0.0).
export {
  PUSH_TIMEOUT_MS,
  PUSH_TTL_SEC,
  isExpiredPushStatus,
  pushTopicOf,
  type PushMessage,
  type PushSendResult,
  type PushSender,
  type PushTarget,
} from "./push/push-sender";
export {
  PUSH_ENDPOINT_MAX_LENGTH,
  isAllowedPushEndpoint,
  isValidPushAuthSecret,
  isValidPushPublicKey,
} from "./push/push-endpoint";
export { FakePushSender, type FakePushSenderOptions, type FakeSentPush } from "./push/fake-push-sender";
export { WebPushSender, type SendNotificationFunction } from "./push/web-push-sender";
export {
  generateVapidKeyPair,
  readVapidConfig,
  type VapidConfig,
  type VapidConfigProblem,
  type VapidConfigResult,
} from "./push/vapid-keys";
export {
  createPushSetup,
  readPushMode,
  type PushMode,
  type PushSenderConfig,
  type PushSetup,
} from "./push/create-push-sender";
