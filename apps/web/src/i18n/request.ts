import { MESSAGES, LOCALE_COOKIE, resolveLocale } from "@rdv/i18n";
import { cookies, headers } from "next/headers";
import { getRequestConfig } from "next-intl/server";
import { ADMIN_LOCALE_HEADER } from "../admin/admin-address";
import { APPOINTMENT_LOCALE_HEADER } from "./appointment-locale-header";
import { imposedLocale } from "./imposed-locale";

/**
 * Langue de chaque requête (ticket 007, CA1).
 * - Page de présentation (`/`, `/ar`, ticket 033) : la langue est imposée par sa mise en page
 *   (`setRequestLocale`) ou par l'appel (`getTranslations({ locale, namespace })`). Ni cookie ni en-tête n'est
 *   lu : la page reste rendue à l'avance (ADR 007, « Complément du 2026-12-14 », point 1).
 * - Administration (ticket 059-k) : en français, imposé par le relais `proxy.ts`.
 * - Reste du site : le choix retenu dans le cookie, sinon (écrans C4 et C5 seulement, ticket 021-e et
 *   BUG-013) la langue du rendez-vous passée par le relais `proxy.ts`, sinon la langue du navigateur, sinon le français.
 */
export default getRequestConfig(async ({ locale, requestLocale }) => {
  const imposed = await imposedLocale(locale, () => requestLocale);
  if (imposed) return { locale: imposed, messages: MESSAGES[imposed] };

  const [cookieStore, headerStore] = await Promise.all([cookies(), headers()]);
  if (headerStore.get(ADMIN_LOCALE_HEADER) === "fr") return { locale: "fr", messages: MESSAGES.fr };
  const resolved = resolveLocale({
    cookieValue: cookieStore.get(LOCALE_COOKIE)?.value,
    appointmentLocale: headerStore.get(APPOINTMENT_LOCALE_HEADER),
    acceptLanguage: headerStore.get("accept-language"),
  });
  return { locale: resolved, messages: MESSAGES[resolved] };
});
