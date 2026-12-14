import { MESSAGES, LOCALE_COOKIE, resolveLocale } from "@rdv/i18n";
import { cookies, headers } from "next/headers";
import { getRequestConfig } from "next-intl/server";

/**
 * Langue de chaque requête (ticket 007, CA1) : le choix retenu dans le cookie, sinon la langue du navigateur
 * au premier passage, sinon le français. Pas de langue dans l'adresse : la page de présentation (`/`, `/ar`,
 * ticket 033) sera la seule exception (ADR 007).
 */
export default getRequestConfig(async () => {
  const [cookieStore, headerStore] = await Promise.all([cookies(), headers()]);
  const locale = resolveLocale({
    cookieValue: cookieStore.get(LOCALE_COOKIE)?.value,
    acceptLanguage: headerStore.get("accept-language"),
  });
  return { locale, messages: MESSAGES[locale] };
});
