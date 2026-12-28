// Accès aux données : client Prisma et couche d'accès « par professionnel » (ticket 002).
// Dépend de `@rdv/domain` (types) seulement (architecture, partie 4).
//
// Règle (ticket 002, CA4) : aucune fonction exportée ne lit `Client` ou `Appointment` sans le filtre du
// professionnel, hors fonctions réservées à la tâche planifiée et aux webhooks, nommées comme telles.
// La liste des exports est vérifiée par `index.test.ts` : un ajout se fait en connaissance de cause.
export { createDbClient, getDb, type DbClient } from "./client";
export { isDatabaseReachable } from "./health";
// Ticket 037 : purge quotidienne des codes de connexion expirés (table `Verification` de Better Auth).
export { deleteExpiredVerifications } from "./login-code-purge";
// BUG-031 : purge quotidienne des événements de webhook déjà traités, et empreinte des identifiants de Meta.
export { deleteOldProcessedWebhooks } from "./processed-webhook";
export { hashWhatsAppMessageId } from "./whatsapp-message-id";
// Ticket 027-f : état d'envoi des codes WhatsApp (empreinte du numéro seulement ; aucune lecture de `Client`).
export {
  deleteExpiredAuthCodeMessages,
  findAuthCodeMessageState,
  findLatestAuthCodeMessageState,
  recordAuthCodeMessage,
  type AuthCodeMessageState,
} from "./auth-code-message";
// Ticket 059-g : session, second facteur et journal des accès de l'administration (ni `Client` ni `Appointment`).
export {
  deactivateSecondFactor,
  findAdminSession,
  grantAdminAccess,
  markSecondFactorPending,
  recordAdminCodeRefused,
  resetSecondFactor,
  type AdminAccessGrant,
  type AdminSessionFacts,
} from "./admin-access";
export {
  // Ticket 059-g : code du second facteur utilisable une seule fois.
  claimSingleUseKey,
  deleteExpiredRateLimitCounters,
  incrementRateLimitCounter,
  // Ticket 040-a : lecture du plafond général des codes WhatsApp, sans le consommer.
  readRateLimitCounter,
  type RateLimitCounterHit,
} from "./rate-limit-counter";
// Ticket 021-b : liens personnels du rendez-vous (jeton, hash, création par la tâche planifiée, purge).
export {
  createAccessLinkForJob,
  // Ticket 044 : lien `MANAGE` du rendez-vous tout juste réservé (C3, recette seulement), cloisonné.
  createManageLinkForBookedAppointment,
  deleteExpiredAccessLinks,
  findAccessLinkAppointment,
  generateAccessToken,
  hashAccessToken,
  type AccessLinkAppointment,
  type CreatedAccessLink,
} from "./access-links";
// Ticket 021-c : envoi des messages WhatsApp dus, réservé à la tâche planifiée (`FOR UPDATE SKIP LOCKED`).
export {
  claimDueReminderForJob,
  failInterruptedRemindersForJob,
  releaseClaimedReminderForJob,
  sendClaimedReminderForJob,
  type DueReminderForJob,
  type ReminderClaimForJob,
  type ReminderOutcomeForJob,
  type ReminderSendTools,
} from "./reminder-dispatch";
// Ticket 036 : effacement des comptes dont la suppression est due, réservé à la tâche planifiée.
export { type AccountErasureOutcome, eraseDueAccountsForJob } from "./account-erasure";
// Ticket 059-b : faits d'abonnement d'un professionnel (aucune lecture de `Client` ni d'`Appointment`).
// Ticket 059-e : l'état calculé, et l'assemblage des faits réutilisé par l'administration et la tâche planifiée.
export {
  getProfessionalSubscription,
  loadSubscriptionFacts,
  toSubscriptionFacts,
  type StoredSubscriptionFacts,
  type SubscriptionEntryFacts,
  type SubscriptionFactsReader,
  type SubscriptionOpening,
} from "./subscription-facts";
// Ticket 059-f : administration, quatrième exception au cloisonnement (architecture, partie 9.3) : tous les
// professionnels, sans filtre, mais jamais `Client`, `Appointment`, `Reminder` ni `AccessLink`. Droits : `requireAdmin`.
export {
  forAdmin,
  type AdminActionContext,
  type AdminActionEffect,
  type AdminActionResult,
  type AdminJournalAction,
  type AdminJournalCursor,
  type AdminJournalPage,
  type AdminPhone,
  type AdminProfessionalRecord,
  type AdminProfessionalRow,
  type AdminScope,
  type AdminUnsentNotice,
  type AdminUsageTotals,
  type EntryToVoid,
  type NewExtension,
  type NewPayment,
  type NewSuspension,
  type NewVideoActivation,
  type SuspensionToLift,
} from "./admin-scope";
// Ticket 059-d : e-mails d'abonnement réservés avant l'envoi, puis marqués (aucune lecture de `Client` ni
// d'`Appointment`).
export {
  INTERRUPTED_NOTICE_AFTER_MIN,
  MAX_SUBSCRIPTION_NOTICE_ATTEMPTS,
  // Ticket 059-h : lectures de la tâche planifiée.
  countSubscriptionNoticesSince,
  findSubscriptionNoticeRecipientForJob,
  hasSentPaymentInstructions,
  listSubscriptionFactsForJob,
  listSubscriptionNoticesForJob,
  markSubscriptionNotice,
  reserveSubscriptionNotice,
  type SubscriptionNoticeKey,
  type SubscriptionNoticeRecipient,
  type SubscriptionNoticeRefusal,
  type SubscriptionNoticeReservation,
} from "./subscription-notices";
// Ticket 021-e : écran C4 « Votre rendez-vous » (lu et géré par le lien `MANAGE`, réponse du client partagée avec
// 021-d).
export {
  applyClientReplyByAccessLink,
  // Ticket 022-d : « Rejoindre la visio » depuis C4 (nouveau lien `JOIN_VIDEO` pour le rendez-vous du lien `MANAGE`).
  createJoinVideoLinkFromManageLink,
  MAX_JOIN_VIDEO_LINKS_PER_APPOINTMENT,
  findManagedAppointment,
  type ClientReplyResult,
  type ManagedAppointment,
} from "./client-appointment";
// Ticket 022-b : entrée dans la salle de visio (lien `JOIN_VIDEO`) et minutes comptées par le webhook LiveKit.
export {
  findAccessLinkVideoAppointment,
  recordLiveKitEventForWebhook,
  type LiveKitEventRecord,
  type LiveKitEventRecordOutcome,
  type VideoRoomAppointment,
} from "./video-room";
// Ticket 021-d : webhook WhatsApp (réponses au rappel, statuts de livraison, trace des messages libres).
export {
  recordWhatsAppEventForWebhook,
  type WhatsAppEventRecord,
  type WhatsAppEventRecordOutcome,
  type WhatsAppReplyIgnoredReason,
} from "./whatsapp-webhook";
export {
  findAccessLinkProfessional,
  findProfessionalBySlug,
  type AccessLinkProfessional,
  type PublicProfessional,
} from "./public-lookups";
export {
  AdminActionRefusedError,
  BookingClosedError,
  BookingKeyTakenError,
  PhoneTakenError,
  RecordNotFoundError,
  SlotTakenError,
  UpcomingAppointmentsChangedError,
  VideoBookingClosedError,
  isSlotOverlapError,
  type AdminActionField,
  type AdminActionRefusal,
} from "./errors";
// Ticket 027-a : compte du client, troisième exception au cloisonnement (architecture, partie 9.3) : fiches
// reliées par un numéro prouvé seulement, lues par une seule porte filtrée par le compte **et** son numéro prouvé.
export {
  findProvenPhoneOwnerId,
  forClientAccount,
  recordWhatsAppAuthCodeSent,
  syncClientAccountLinks,
  type ClientAccountAppointment,
  type ClientAccountLinkChanges,
  type ClientAccountScope,
  // Ticket 027-b : groupe « Votre compte » de C7.
  type ClientAccountSummary,
} from "./client-account";
// Ticket 027-c : le client supprime son compte (fiches détachées, rendez-vous gardés chez chaque professionnel).
export { deleteClientAccount, type ClientAccountDeletionOutcome } from "./client-account-deletion";
// Ticket 027-a, BUG-019 : empreinte des identifiants de code qui portent un numéro (clé donnée par l'appelant).
export {
  verificationIdentifierHasher,
  type HashVerificationIdentifier,
  type VerificationIdentifierHasher,
} from "./verification-identifier";
// Ticket 015 : page « Rendez-vous réservé » (C3), lue par un identifiant signé et le professionnel du lien.
export { findBookingReceipt, findBookingReceiptPhone, type BookingReceipt } from "./booking-receipt";
// Ticket 009 : compte du professionnel connecté et écran P2 (aucune lecture de `Client` ni d'`Appointment`).
export {
  // Ticket 036 : connexion refusée pendant la suppression du compte (sans lecture de `Client` ni d'`Appointment`).
  endSessionsOfDeletingAccount,
  findProAccountByUserId,
  isAccountDeletionRequested,
  isPhoneTakenByAnotherAccount,
  // Ticket 040-a : le numéro déclaré s'efface quand le professionnel prouve son numéro sur P2.
  clearDeclaredPhone,
  saveProfessionalProfile,
  type ProAccount,
  type ProfessionalProfileInput,
  type SavedProfessionalProfile,
} from "./pro-account";
// Tickets 018 et 021-e : langue d'un rendez-vous (locale du rappel de la veille), sans lire Client ni Appointment.
export { getAppointmentLocale, type AppointmentLocaleReader } from "./appointment-locale";
// Ticket 024 : appareils où le professionnel a activé les notifications, et ce qu'il faut pour le prévenir.
export {
  MAX_PUSH_SUBSCRIPTIONS_PER_USER,
  deleteExpiredPushSubscriptionForSender,
  deletePushSubscription,
  findProPushTarget,
  hasPushSubscription,
  savePushSubscription,
  type ProPushTarget,
  type PushSubscriptionInput,
} from "./push-subscriptions";
export {
  findProfessionalByUserId,
  forProfessional,
  type AccountDeletionRequestOutcome,
  type AccountDeletionSummary,
  type AgendaAppointment,
  type AppointmentStatusChange,
  type BookingByKey,
  type ClientAppointment,
  type ClientAppointmentCounts,
  type ClientIdentity,
  type InstantRange,
  type NewAppointment,
  type NewBooking,
  type NewBookingReminder,
  type NewWeeklyAvailability,
  type ProAppointmentDetail,
  type ProAppointmentMessage,
  type ProCancellationOutcome,
  type ProfessionalProfileChanges,
  type ProfessionalScope,
} from "./professional-scope";
export {
  AccessLinkPurpose,
  AdminActionKind,
  AuthCodeMessageStatus,
  AppointmentMode,
  AppointmentStatus,
  CancelledBy,
  Currency,
  Locale,
  PaymentMethod,
  Prisma,
  ReminderKind,
  ReminderStatus,
  SubscriptionEntryKind,
  SubscriptionNoticeKind,
  SubscriptionNoticeStatus,
  SubscriptionPlan,
  SubscriptionState,
  Theme,
  UsageKind,
  WebhookEventKind,
  WebhookProvider,
  type AccessLink,
  type Appointment,
  type Client,
  type ProcessedWebhook,
  type Professional,
  type PushSubscription,
  type Reminder,
  type UsageEvent,
  type User,
  type WeeklyAvailability,
} from "./generated/prisma/client";
