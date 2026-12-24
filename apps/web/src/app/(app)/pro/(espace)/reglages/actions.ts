"use server";

import { forProfessional, getDb } from "@rdv/db";
import { LOCALE_COOKIE } from "@rdv/i18n";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { resolveBaseURL } from "../../../../../auth/auth";
import { PRO_SETTINGS_AFTER_LANGUAGE_PATH } from "../../../../../auth/paths";
import { localeCookieOptions } from "../../../../../i18n/locale-cookie";
import { readLanguageChoice, runLanguageSwitch } from "../../../../../pro-settings/settings-flow";
import { requireReadyPro } from "../../../../../server/pro-guard";

/** État du formulaire de langue : vrai si l'enregistrement a échoué (la langue n'a pas changé). */
export interface LanguageSwitchState {
  isFailed: boolean;
}

/**
 * Changement de langue des Réglages (ticket 020, CA4) : la langue est enregistrée sur le compte du professionnel
 * (`Professional.locale` : aperçu du lien, ticket 017), puis retenue dans le cookie de langue de l'interface ;
 * les Réglages se rouvrent alors dans cette langue. Le professionnel vient de la session.
 */
export async function switchLanguageAction(
  _previous: LanguageSwitchState,
  formData: FormData,
): Promise<LanguageSwitchState> {
  const { professional } = await requireReadyPro();
  const outcome = await runLanguageSwitch(readLanguageChoice(formData), {
    async saveLocale(locale) {
      await forProfessional(getDb(), professional.id).updateProfile({ locale });
    },
    async rememberLocale(locale) {
      const isSecure = resolveBaseURL(process.env).startsWith("https://");
      (await cookies()).set(LOCALE_COOKIE, locale, localeCookieOptions(isSecure));
    },
    logFailure(error) {
      console.error("Réglages : langue non enregistrée", { name: (error as Error | null)?.name });
    },
  });
  if (outcome.kind === "switched") redirect(PRO_SETTINGS_AFTER_LANGUAGE_PATH);
  return { isFailed: outcome.kind === "failed" };
}
