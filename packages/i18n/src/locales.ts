/**
 * Langues de l'interface : français et arabe dès le lancement (décision du porteur 13.5 du 2026-12-14).
 * Mêmes valeurs que le type `Locale` de `@rdv/domain` (ticket 038) ; `i18n` ne dépend d'aucun module,
 * l'alignement est vérifié côté application (`apps/web/src/i18n/locale-alignment.test.ts`).
 */
export const LOCALES = ["fr", "ar"] as const;

export type AppLocale = (typeof LOCALES)[number];

/** Langue proposée quand ni le choix enregistré ni le navigateur ne donnent une langue connue. */
export const DEFAULT_LOCALE: AppLocale = "fr";

/** Nom du cookie qui retient la langue choisie. */
export const LOCALE_COOKIE = "NEXT_LOCALE";

export function isLocale(value: unknown): value is AppLocale {
  return typeof value === "string" && (LOCALES as readonly string[]).includes(value);
}

/** Sens d'écriture de la page : l'arabe s'écrit de droite à gauche. */
export function textDirection(locale: AppLocale): "ltr" | "rtl" {
  return locale === "ar" ? "rtl" : "ltr";
}

/**
 * Première langue connue de l'en-tête `Accept-Language` du navigateur (par exemple `ar-MA,ar;q=0.9,fr;q=0.8`),
 * par ordre de préférence, ou `null` si le navigateur n'en demande aucune (page « lien plus valable » de C4,
 * ticket 021-e : langue inconnue → les deux langues).
 */
export function findBrowserLocale(acceptLanguage: string | null | undefined): AppLocale | null {
  if (!acceptLanguage) return null;
  const candidates = acceptLanguage
    .split(",")
    .map((part, index) => {
      const [tag = "", ...params] = part.trim().split(";");
      const qualityParam = params.map((param) => param.trim()).find((param) => param.startsWith("q="));
      const quality = qualityParam ? Number(qualityParam.slice(2)) : 1;
      return { language: tag.trim().toLowerCase().split("-")[0] ?? "", quality, index };
    })
    .filter((candidate) => Number.isFinite(candidate.quality) && candidate.quality > 0)
    .sort((a, b) => b.quality - a.quality || a.index - b.index);
  const match = candidates.find((candidate) => isLocale(candidate.language));
  return match && isLocale(match.language) ? match.language : null;
}

/**
 * Langue proposée au premier passage d'après l'en-tête `Accept-Language` du navigateur. On garde la première
 * langue connue par ordre de préférence ; à défaut, le français.
 */
export function negotiateLocale(acceptLanguage: string | null | undefined): AppLocale {
  return findBrowserLocale(acceptLanguage) ?? DEFAULT_LOCALE;
}

/**
 * Langue de la page, dans cet ordre (ticket 021-e, décision de l'architecte du 2026-12-16 ; S-044) :
 * 1. le choix retenu (cookie) s'il est valide ;
 * 2. sinon la langue du rendez-vous (écran C4 seulement, passée par le relais `proxy.ts`), si elle est valide ;
 * 3. sinon celle du navigateur ;
 * 4. sinon `fr`.
 */
export function resolveLocale({
  cookieValue,
  appointmentLocale,
  acceptLanguage,
}: {
  cookieValue: string | null | undefined;
  appointmentLocale?: string | null | undefined;
  acceptLanguage: string | null | undefined;
}): AppLocale {
  if (isLocale(cookieValue)) return cookieValue;
  if (isLocale(appointmentLocale)) return appointmentLocale;
  return negotiateLocale(acceptLanguage);
}
