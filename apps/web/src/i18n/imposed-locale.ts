import { type AppLocale, isLocale } from "@rdv/i18n";

/**
 * Langue imposée par l'appelant (ADR 007, « Complément du 2026-12-14 », point 1 ; ticket 033, CA1 bis) :
 * d'abord celle passée explicitement (`getTranslations({ locale, namespace })`), sinon celle fixée par la mise
 * en page (`setRequestLocale`). La page de présentation (`/`, `/ar`) en impose toujours une : la langue de la
 * requête est alors connue sans lire ni cookie ni en-tête, et la page peut être rendue à l'avance.
 * Sans langue imposée valide : `undefined`, et la langue vient du cookie (reste du site, inchangé).
 */
export async function imposedLocale(
  explicitLocale: string | undefined,
  readRequestLocale: () => Promise<string | undefined>,
): Promise<AppLocale | undefined> {
  if (isLocale(explicitLocale)) return explicitLocale;
  const requestLocale = await readRequestLocale();
  return isLocale(requestLocale) ? requestLocale : undefined;
}
