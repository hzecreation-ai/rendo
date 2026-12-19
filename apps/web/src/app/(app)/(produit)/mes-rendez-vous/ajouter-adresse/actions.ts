"use server";

import { getDb } from "@rdv/db";
import { EMAIL_ADDRESS_MAX_LENGTH } from "@rdv/domain";
import { DEFAULT_LOCALE, isLocale } from "@rdv/i18n";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { getLocale } from "next-intl/server";
import { createAttachProvenEmailServices } from "../../../../../auth/attach-proven-email-services";
import { clientLoginPathWithReturn } from "../../../../../auth/client-return-path";
import { CLIENT_HOME_PATH } from "../../../../../auth/paths";
import { getAuth, getEmailSender } from "../../../../../auth/server";
import {
  type AddEmailFormState,
  parseAddEmailIntent,
  runAddEmailStep,
  sanitizeAddEmailState,
} from "../../../../../client-account/add-email-flow";
import {
  CLIENT_ADD_EMAIL_PATH,
  CLIENT_EMAIL_ADDED_PATH,
} from "../../../../../client-account/add-email-paths";
import { requireClientAccountUser } from "../../../../../server/client-account-guard";
import { clientIpFrom } from "../../../../../server/client-ip";
import { rateLimitHashKey } from "../../../../../server/rate-limit";

/** Texte d'un champ du formulaire, borné (rien d'énorme ne part vers la base ou les journaux). */
function formText(formData: FormData, name: string, maxLength: number): string {
  const value = formData.get(name);
  return typeof value === "string" ? value.slice(0, maxLength) : "";
}

/**
 * Action unique du sous-écran « Ajouter votre adresse e-mail » (ticket 027-e) : le bouton appuyé dit quoi faire
 * (`intent`). Elle marche aussi sans JavaScript. L'interrupteur `CLIENT_ACCOUNT_VISIBLE` et la session sont relus ici
 * (garde du compte client). Réussite : C7 avec le message vert.
 */
export async function addEmailAction(
  previous: AddEmailFormState,
  formData: FormData,
): Promise<AddEmailFormState> {
  await requireClientAccountUser(CLIENT_ADD_EMAIL_PATH);
  const requestHeaders = await headers();
  const requestLocale = await getLocale();
  const locale = isLocale(requestLocale) ? requestLocale : DEFAULT_LOCALE;

  const outcome = await runAddEmailStep(
    sanitizeAddEmailState(previous),
    {
      intent: parseAddEmailIntent(formData.get("intent")),
      email: formText(formData, "email", EMAIL_ADDRESS_MAX_LENGTH + 10),
      code: formText(formData, "code", 32),
      clientIp: clientIpFrom(requestHeaders),
    },
    createAttachProvenEmailServices({
      auth: getAuth(),
      db: getDb(),
      emailSender: getEmailSender(),
      locale,
      requestHeaders: new Headers(requestHeaders),
      rateLimitHashKey: rateLimitHashKey(process.env),
    }),
  );

  if (outcome.kind === "added") redirect(CLIENT_EMAIL_ADDED_PATH);
  if (outcome.kind === "already-proven") redirect(CLIENT_HOME_PATH);
  // Session fermée entre-temps (autre onglet) : C6, puis retour au sous-écran.
  if (outcome.kind === "signed-out") redirect(clientLoginPathWithReturn(CLIENT_ADD_EMAIL_PATH));
  return outcome.state;
}
