// Messages fr / ar (ICU), langue de la page et sens d'écriture (ticket 007).
// Noms des modèles WhatsApp et formats de date : tickets suivants.
// Ne dépend d'aucun autre module (architecture, partie 4).
export {
  DEFAULT_LOCALE,
  LOCALE_COOKIE,
  LOCALES,
  findBrowserLocale,
  isLocale,
  negotiateLocale,
  resolveLocale,
  textDirection,
} from "./locales";
export type { AppLocale } from "./locales";
export { MESSAGES } from "./messages";
// Ticket 014 : noms des jours et des mois (formats, pas de clés).
export { formatDayName, formatDayTitle, formatMonthYear, formatWeekdayShort } from "./calendar";
export type { CalendarDateParts } from "./calendar";
export type { Messages } from "./messages";
// Ticket 018 : texte des messages WhatsApp (aperçu sur P6), à partir des clés `whatsapp.*`.
// Ticket 021-c : texte des rappels et heure écrite dans les messages (variable `time` des modèles).
export { buildCancelledByProMessage, buildReminderMessage, formatMessageTime } from "./whatsapp-messages";
export type {
  CancelledByProVariables,
  ReminderVariables,
  WhatsAppMessageText,
  WhatsAppReminderText,
} from "./whatsapp-messages";
// Ticket 024 : texte des notifications au professionnel (clés `push.*`), date entière toujours.
export { calendarDateWords } from "./calendar";
// Ticket 059-d : date avec son année, pour un texte qui se lit parfois tard.
export { formatFullDate } from "./calendar";
export type { CalendarDateWords } from "./calendar";
export { buildProPushText, buildTestPushText, formatPushWhen } from "./push-messages";
export type { ProPushEvent, ProPushText, ProPushVariables } from "./push-messages";
// BUG-048 : nom isolé dans un texte arabe envoyé (notification, e-mail).
export { isolateNameInText } from "./text-isolation";
// Ticket 021-y : modèles WhatsApp tels que déposés chez Meta.
export { buildWhatsAppTemplates } from "./whatsapp-templates";
export type {
  WhatsAppTemplate,
  WhatsAppTemplateButton,
  WhatsAppTemplateComponent,
  WhatsAppTemplateSettings,
} from "./whatsapp-templates";
// Ticket 059-d : e-mails d'abonnement (clés `email.subscription*`).
export {
  buildSubscriptionGraceEmail,
  buildSubscriptionOpenedEmail,
  buildSubscriptionPaidEmail,
  buildSubscriptionReminderEmail,
  buildSubscriptionSuspendedEmail,
  buildSubscriptionSuspendedManuallyEmail,
} from "./subscription-emails";
export type {
  SubscriptionEmailDate,
  SubscriptionEmailText,
  SubscriptionPeriodKind,
  SubscriptionPlanLine,
  SubscriptionPrices,
} from "./subscription-emails";
// Ticket 059-h : prix écrits dans les e-mails d'abonnement.
export { formatDirhams } from "./money";
