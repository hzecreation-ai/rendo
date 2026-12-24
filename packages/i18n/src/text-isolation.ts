import type { AppLocale } from "./locales";

/** Début et fin d'isolement (FSI … PDI). */
const FIRST_STRONG_ISOLATE = "\u2068";
const POP_DIRECTIONAL_ISOLATE = "\u2069";

/**
 * Isole un nom (souvent en lettres latines) dans un texte arabe envoyé hors du site (notification, e-mail), où une
 * balise `<bdi>` n'est pas possible : il garde son sens d'écriture sans entraîner les signes ni les chiffres qui le
 * suivent. En français, il est rendu tel quel. Jamais autour d'une valeur à copier (code, lien).
 */
export function isolateNameInText(locale: AppLocale, name: string): string {
  return locale === "ar" ? `${FIRST_STRONG_ISOLATE}${name}${POP_DIRECTIONAL_ISOLATE}` : name;
}
