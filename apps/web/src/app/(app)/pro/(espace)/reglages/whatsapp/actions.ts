"use server";

import { clearDeclaredPhone, getDb } from "@rdv/db";
import { type AuthCodeDelivery, CLIENT_PHONE_INPUT_MAX_LENGTH, readWaAuthDailyCap } from "@rdv/domain";
import { DEFAULT_LOCALE, isLocale } from "@rdv/i18n";
import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { notFound, redirect } from "next/navigation";
import { getLocale } from "next-intl/server";
import { attachProvenPhoneDriver } from "../../../../../../auth-code/attach-proven-phone";
import { createAttachProvenPhoneServices } from "../../../../../../auth-code/attach-proven-phone-services";
import {
  type WhatsAppCodeFormState,
  parseWhatsAppCodeIntent,
  sanitizeWhatsAppCodeState,
} from "../../../../../../auth-code/whatsapp-code-flow";
import { PRO_SETTINGS_AFTER_WHATSAPP_PATH, PRO_WHATSAPP_LOGIN_PATH } from "../../../../../../auth/paths";
import { getAuth, getSessionUser } from "../../../../../../auth/server";
import { checkWhatsAppCodeDelivery } from "../../../../../../auth-code/whatsapp-code-delivery-check";
import { runWhatsAppLoginStep } from "../../../../../../pro-settings/whatsapp-login-flow";
import { clientIpFrom } from "../../../../../../server/client-ip";
import { isProWhatsAppLoginVisible } from "../../../../../../server/feature-flags";
import { requireReadyPro } from "../../../../../../server/pro-guard";
import { proLoginPhoneOf } from "../../../../../../server/pro-login-phone";
import { rateLimitHashKey } from "../../../../../../server/rate-limit";
import { getAuthCodeWhatsAppClient } from "../../../../../../server/whatsapp/auth-code-whatsapp-client";

/** Texte d'un champ du formulaire, borné (rien d'énorme ne part vers la base ou les journaux). */
function formText(formData: FormData, name: string, maxLength: number): string {
  const value = formData.get(name);
  return typeof value === "string" ? value.slice(0, maxLength) : "";
}

/**
 * Action du sous-écran « Connexion par WhatsApp » (ticket 040-c, CA1 à CA4). Interrupteur éteint : « introuvable »
 * (relu ici, comme la page). Le moteur est `attachProvenPhone` (027-d) pour le compte **de la session** : numéro
 * prouvé par un autre compte → refus sans code ; limites, plafonds et comptage `WA_AUTH` communs ; au bon code,
 * `User.phoneNumber` est remplacé par Better Auth (`updatePhoneNumber`) et le crochet `user.update.after` remet les
 * fiches `Client` et les numéros déclarés en accord (`syncClientAccountLinks`). L'ancien numéro reste valable
 * jusque-là. Après le bon code : P9 avec le message vert.
 *
 * Aucun numéro dans les journaux : les services de 027-a n'en écrivent pas, et cette action n'écrit rien.
 */
export async function changeProPhoneAction(
  previous: WhatsAppCodeFormState,
  formData: FormData,
): Promise<WhatsAppCodeFormState> {
  if (!isProWhatsAppLoginVisible()) notFound();
  const { user, account } = await requireReadyPro();
  const current = proLoginPhoneOf(account);
  const requestHeaders = await headers();
  const requestLocale = await getLocale();
  const locale = isLocale(requestLocale) ? requestLocale : DEFAULT_LOCALE;

  const services = createAttachProvenPhoneServices({
    auth: getAuth(),
    db: getDb(),
    whatsApp: getAuthCodeWhatsAppClient(),
    locale,
    requestHeaders: new Headers(requestHeaders),
    rateLimitHashKey: rateLimitHashKey(process.env),
    dailyCap: readWaAuthDailyCap(process.env.WA_AUTH_DAILY_CAP),
    // Comme P2 (040-a, CA8) : le code est compté avec le professionnel de la session.
    requesterUserId: user.id,
  });
  const outcome = await runWhatsAppLoginStep(
    sanitizeWhatsAppCodeState(previous, CLIENT_PHONE_INPUT_MAX_LENGTH),
    {
      intent: parseWhatsAppCodeIntent(formData.get("intent")),
      phone: formText(formData, "phone", CLIENT_PHONE_INPUT_MAX_LENGTH),
      code: formText(formData, "code", 32),
      clientIp: clientIpFrom(requestHeaders),
    },
    attachProvenPhoneDriver(user.id, services),
    current.isProven ? current.phoneE164 : null,
  );

  if (outcome.kind === "done") {
    // Raccord avec 040-a : le numéro prouvé remplace le numéro seulement déclaré du professionnel (comme sur P2).
    await clearDeclaredPhone(getDb(), user.id);
    // BUG-057 : au retour du navigateur, l'écran est redemandé au serveur, avec le nouveau numéro.
    revalidatePath(PRO_WHATSAPP_LOGIN_PATH);
    redirect(PRO_SETTINGS_AFTER_WHATSAPP_PATH);
  }
  return outcome.state;
}

/**
 * État de l'envoi du code reçu sur le nouveau numéro (ticket 056, CA2 et CA4), demandé par le second temps du
 * sous-écran « Connexion par WhatsApp » toutes les 3 s pendant 30 s au plus. Même lecture que C6 et P1
 * (`checkWhatsAppCodeDelivery`) ; interrupteur `PRO_WHATSAPP_LOGIN_VISIBLE` éteint : introuvable ; sans session :
 * `UNKNOWN`. Ne change rien au numéro du compte.
 */
export async function changeProPhoneDeliveryAction(deliveryId: string): Promise<AuthCodeDelivery> {
  return checkWhatsAppCodeDelivery(deliveryId, {
    isScreenVisible: isProWhatsAppLoginVisible(),
    hasSession: async () => (await getSessionUser()) !== null,
  });
}
