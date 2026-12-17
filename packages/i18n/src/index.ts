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
export { buildCancelledByProMessage } from "./whatsapp-messages";
export type { CancelledByProVariables, WhatsAppMessageText } from "./whatsapp-messages";
