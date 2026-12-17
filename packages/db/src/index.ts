// Accès aux données : client Prisma et couche d'accès « par professionnel » (ticket 002).
// Dépend de `@rdv/domain` (types) seulement (architecture, partie 4).
//
// Règle (ticket 002, CA4) : aucune fonction exportée ne lit `Client` ou `Appointment` sans le filtre du
// professionnel, hors fonctions réservées à la tâche planifiée et aux webhooks, nommées comme telles.
// La liste des exports est vérifiée par `index.test.ts` : un ajout se fait en connaissance de cause.
export { createDbClient, getDb, type DbClient } from "./client";
export { isDatabaseReachable } from "./health";
export {
  deleteExpiredRateLimitCounters,
  incrementRateLimitCounter,
  type RateLimitCounterHit,
} from "./rate-limit-counter";
// Ticket 021-b : liens personnels du rendez-vous (jeton, hash, création par la tâche planifiée, purge).
export {
  createAccessLinkForJob,
  deleteExpiredAccessLinks,
  findAccessLinkAppointment,
  generateAccessToken,
  hashAccessToken,
  type AccessLinkAppointment,
  type CreatedAccessLink,
} from "./access-links";
// Ticket 021-e : écran C4 « Votre rendez-vous » (lu et géré par le lien `MANAGE`, réponse du client partagée avec
// 021-d) ; langue du rendez-vous (partagée avec 018).
export {
  applyClientReplyByAccessLink,
  findManagedAppointment,
  type ClientReplyResult,
  type ManagedAppointment,
} from "./client-appointment";
export { getAppointmentLocale } from "./appointment-locale";
export {
  findAccessLinkProfessional,
  findProfessionalBySlug,
  type AccessLinkProfessional,
  type PublicProfessional,
} from "./public-lookups";
export {
  BookingKeyTakenError,
  PhoneTakenError,
  RecordNotFoundError,
  SlotTakenError,
  isSlotOverlapError,
} from "./errors";
// Ticket 015 : page « Rendez-vous réservé » (C3), lue par un identifiant signé et le professionnel du lien.
export { findBookingReceipt, type BookingReceipt } from "./booking-receipt";
// Ticket 009 : compte du professionnel connecté et écran P2 (aucune lecture de `Client` ni d'`Appointment`).
export {
  findProAccountByUserId,
  isPhoneTakenByAnotherAccount,
  saveProfessionalProfile,
  type ProAccount,
  type ProfessionalProfileInput,
  type SavedProfessionalProfile,
} from "./pro-account";
export {
  findProfessionalByUserId,
  forProfessional,
  type AgendaAppointment,
  type AppointmentStatusChange,
  type BookingByKey,
  type ClientIdentity,
  type InstantRange,
  type NewAppointment,
  type NewBooking,
  type NewBookingReminder,
  type NewWeeklyAvailability,
  type ProfessionalProfileChanges,
  type ProfessionalScope,
} from "./professional-scope";
export {
  AccessLinkPurpose,
  AppointmentMode,
  AppointmentStatus,
  CancelledBy,
  Locale,
  Prisma,
  ReminderKind,
  ReminderStatus,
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
