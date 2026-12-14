// Messages fr / ar (ICU), langue de la page et sens d'écriture (ticket 007).
// Noms des modèles WhatsApp et formats de date : tickets suivants.
// Ne dépend d'aucun autre module (architecture, partie 4).
export {
  DEFAULT_LOCALE,
  LOCALE_COOKIE,
  LOCALES,
  isLocale,
  negotiateLocale,
  resolveLocale,
  textDirection,
} from "./locales";
export type { AppLocale } from "./locales";
export { MESSAGES } from "./messages";
export type { Messages } from "./messages";
