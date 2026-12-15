import { MESSAGES, LOCALE_COOKIE, resolveLocale } from "@rdv/i18n";
import { cookies, headers } from "next/headers";
import { getRequestConfig } from "next-intl/server";
import { imposedLocale } from "./imposed-locale";

/**
 * Langue de chaque requête (ticket 007, CA1).
 * - Page de présentation (`/`, `/ar`, ticket 033) : la langue est imposée par sa mise en page
 *   (`setRequestLocale`) ou par l'appel (`getTranslations({ locale, namespace })`). Ni cookie ni en-tête n'est
 *   lu : la page reste rendue à l'avance (ADR 007, « Complément du 2026-12-14 », point 1).
 * - Reste du site (inchangé) : le choix retenu dans le cookie, sinon la langue du navigateur au premier passage,
 *   sinon le français.
 */
export default getRequestConfig(async ({ locale, requestLocale }) => {
  const imposed = await imposedLocale(locale, () => requestLocale);
  if (imposed) return { locale: imposed, messages: MESSAGES[imposed] };

  const [cookieStore, headerStore] = await Promise.all([cookies(), headers()]);
  const resolved = resolveLocale({
    cookieValue: cookieStore.get(LOCALE_COOKIE)?.value,
    acceptLanguage: headerStore.get("accept-language"),
  });
  return { locale: resolved, messages: MESSAGES[resolved] };
});
