"use server";

import { getDb } from "@rdv/db";
import {
  CLIENT_PHONE_INPUT_MAX_LENGTH,
  formatClientPhone,
  parseClientPhone,
  readWaAuthDailyCap,
} from "@rdv/domain";
import { DEFAULT_LOCALE, isLocale } from "@rdv/i18n";
import { headers } from "next/headers";
import { notFound, redirect } from "next/navigation";
import { getLocale } from "next-intl/server";
import {
  type WhatsAppCodeFormState,
  parseWhatsAppCodeIntent,
  runWhatsAppCodeStep,
  sanitizeWhatsAppCodeState,
} from "../../../../auth-code/whatsapp-code-flow";
import { createWhatsAppCodeServices } from "../../../../auth-code/whatsapp-code-services";
import { CLIENT_RETURN_PARAM, clientArrivalPath } from "../../../../auth/client-return-path";
import { getAuth } from "../../../../auth/server";
import { clientIpFrom } from "../../../../server/client-ip";
import { isClientAccountVisible } from "../../../../server/feature-flags";
import { rateLimitHashKey } from "../../../../server/rate-limit";
import { getAuthCodeWhatsAppClient } from "../../../../server/whatsapp/auth-code-whatsapp-client";

/** Texte d'un champ du formulaire, borné (rien d'énorme ne part vers la base ou les journaux). */
function formText(formData: FormData, name: string, maxLength: number): string {
  const value = formData.get(name);
  return typeof value === "string" ? value.slice(0, maxLength) : "";
}

/**
 * Action unique de l'écran C6 (ticket 027-a) : le bouton appuyé dit quoi faire (`intent`). Elle marche aussi sans
 * JavaScript (formulaire envoyé au serveur, page renvoyée). L'interrupteur `CLIENT_ACCOUNT_VISIBLE` est relu ici :
 * éteint, rien ne part. Après le bon code : C7, ou l'adresse `retour` si elle est une page du client.
 */
export async function clientLoginAction(
  previous: WhatsAppCodeFormState,
  formData: FormData,
): Promise<WhatsAppCodeFormState> {
  if (!isClientAccountVisible()) notFound();
  const requestHeaders = await headers();
  const requestLocale = await getLocale();
  const locale = isLocale(requestLocale) ? requestLocale : DEFAULT_LOCALE;

  const outcome = await runWhatsAppCodeStep(
    sanitizeWhatsAppCodeState(previous, CLIENT_PHONE_INPUT_MAX_LENGTH),
    {
      intent: parseWhatsAppCodeIntent(formData.get("intent")),
      phone: formText(formData, "phone", CLIENT_PHONE_INPUT_MAX_LENGTH),
      code: formText(formData, "code", 32),
      clientIp: clientIpFrom(requestHeaders),
    },
    createWhatsAppCodeServices({
      auth: getAuth(),
      db: getDb(),
      whatsApp: getAuthCodeWhatsAppClient(),
      locale,
      requestHeaders: new Headers(requestHeaders),
      rateLimitHashKey: rateLimitHashKey(process.env),
      dailyCap: readWaAuthDailyCap(process.env.WA_AUTH_DAILY_CAP),
    }),
    // Numéro du client : la règle de la réservation (ticket 015), marocain ou étranger.
    { parsePhone: parseClientPhone, formatPhone: formatClientPhone },
  );

  if (outcome.kind === "signed-in") redirect(clientArrivalPath(formData.get(CLIENT_RETURN_PARAM)));
  return outcome.state;
}
