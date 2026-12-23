"use server";

import { forClientAccount, getDb } from "@rdv/db";
import {
  type AuthCodeDelivery,
  CLIENT_PHONE_INPUT_MAX_LENGTH,
  formatClientPhone,
  parseClientPhone,
  readWaAuthDailyCap,
} from "@rdv/domain";
import { DEFAULT_LOCALE, isLocale } from "@rdv/i18n";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { getLocale } from "next-intl/server";
import { attachProvenPhoneDriver } from "../../../../../auth-code/attach-proven-phone";
import { createAttachProvenPhoneServices } from "../../../../../auth-code/attach-proven-phone-services";
import {
  type WhatsAppCodeFormState,
  parseWhatsAppCodeIntent,
  runCodeStep,
  sanitizeWhatsAppCodeState,
} from "../../../../../auth-code/whatsapp-code-flow";
import { CLIENT_HOME_PATH } from "../../../../../auth/paths";
import { getAuth, getSessionUser } from "../../../../../auth/server";
import { checkWhatsAppCodeDelivery } from "../../../../../auth-code/whatsapp-code-delivery-check";
import { isClientAccountVisible } from "../../../../../server/feature-flags";
import {
  CLIENT_ADD_PHONE_PATH,
  CLIENT_APPOINTMENTS_AFTER_PHONE_ADDED_PATH,
} from "../../../../../client-account/client-account-paths";
import { requireClientAccountUser } from "../../../../../server/client-account-guard";
import { clientIpFrom } from "../../../../../server/client-ip";
import { rateLimitHashKey } from "../../../../../server/rate-limit";
import { getAuthCodeWhatsAppClient } from "../../../../../server/whatsapp/auth-code-whatsapp-client";

/** Texte d'un champ du formulaire, borné (rien d'énorme ne part vers la base ou les journaux). */
function formText(formData: FormData, name: string, maxLength: number): string {
  const value = formData.get(name);
  return typeof value === "string" ? value.slice(0, maxLength) : "";
}

/**
 * Action du sous-écran « Ajouter votre numéro WhatsApp » de C7 (ticket 027-d, CA5). Même écran du code que C6, mais
 * le moteur est `attachProvenPhone` : le numéro est posé sur le compte **de la session**, jamais sur un autre ;
 * numéro prouvé par un autre compte → refus sans code. Interrupteur éteint : « introuvable » ; session perdue : C6,
 * puis retour ici. Après le bon code : C7, avec le message vert (`?fait=numero`).
 */
export async function addClientPhoneAction(
  previous: WhatsAppCodeFormState,
  formData: FormData,
): Promise<WhatsAppCodeFormState> {
  const user = await requireClientAccountUser(CLIENT_ADD_PHONE_PATH);
  // Même contrôle que la page, refait ici : un onglet resté ouvert (ou un appel direct de l'action) ne doit jamais
  // remplacer un numéro déjà prouvé (changer de numéro est hors V1 pour le client, ADR 005). Aucun envoi.
  const account = await forClientAccount(getDb(), user.id).getAccountSummary();
  if (account.provenPhoneE164) redirect(CLIENT_HOME_PATH);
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
  });
  const outcome = await runCodeStep(
    sanitizeWhatsAppCodeState(previous, CLIENT_PHONE_INPUT_MAX_LENGTH),
    {
      intent: parseWhatsAppCodeIntent(formData.get("intent")),
      phone: formText(formData, "phone", CLIENT_PHONE_INPUT_MAX_LENGTH),
      code: formText(formData, "code", 32),
      clientIp: clientIpFrom(requestHeaders),
    },
    attachProvenPhoneDriver(user.id, services),
    // Numéro du client : la règle de la réservation (ticket 015), marocain ou étranger.
    { parsePhone: parseClientPhone, formatPhone: formatClientPhone },
  );

  if (outcome.kind === "done") redirect(CLIENT_APPOINTMENTS_AFTER_PHONE_ADDED_PATH);
  return outcome.state;
}

/**
 * État de l'envoi du code du sous-écran « Ajouter votre numéro » de C7 (ticket 056, CA3 et CA4), demandé toutes les
 * 3 s pendant 30 s au plus. Même lecture que C6 et P1 (`checkWhatsAppCodeDelivery`) ; interrupteur
 * `CLIENT_ACCOUNT_VISIBLE` éteint : introuvable ; sans session : `UNKNOWN`.
 */
export async function addClientPhoneDeliveryAction(deliveryId: string): Promise<AuthCodeDelivery> {
  return checkWhatsAppCodeDelivery(deliveryId, {
    isScreenVisible: isClientAccountVisible(),
    hasSession: async () => (await getSessionUser()) !== null,
  });
}
