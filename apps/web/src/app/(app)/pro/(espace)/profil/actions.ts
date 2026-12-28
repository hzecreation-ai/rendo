"use server";

import { getDb } from "@rdv/db";
import { type AuthCodeDelivery, readWaAuthDailyCap } from "@rdv/domain";
import { DEFAULT_LOCALE, isLocale } from "@rdv/i18n";
import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { getLocale } from "next-intl/server";
import { BACK_FROM_SLOTS_PARAM, BACK_FROM_SLOTS_VALUE } from "../../../../../auth/back-from-slots";
import { PRO_AFTER_PROFILE_PATH, PRO_LOGIN_PATH, PRO_PROFILE_PATH } from "../../../../../auth/paths";
import { PRO_RETURN_PARAM } from "../../../../../auth/pro-return-path";
import { getAuth, getEmailSender, getSessionUser } from "../../../../../auth/server";
import { checkWhatsAppCodeDelivery } from "../../../../../auth-code/whatsapp-code-delivery-check";
import { parseEmailProofIntent, runEmailProofStep } from "../../../../../pro-profile/email-proof-flow";
import { createEmailProofServices } from "../../../../../pro-profile/email-proof-services";
import { parsePhoneProofIntent, runPhoneProofStep } from "../../../../../pro-profile/phone-proof-flow";
import { createPhoneProofServices } from "../../../../../pro-profile/phone-proof-services";
import { profileNextPath } from "../../../../../pro-profile/profile-next-path";
import {
  PROFILE_FIELD_LIMITS,
  type ProfileFormState,
  type ProfileFormValues,
  runProfileStep,
} from "../../../../../pro-profile/profile-flow";
import { createProfileServices } from "../../../../../pro-profile/profile-services";
import { clientIpFrom } from "../../../../../server/client-ip";
import { isProWhatsAppLoginVisible } from "../../../../../server/feature-flags";
import { requireProfileStep } from "../../../../../server/pro-guard";
import { rateLimitHashKey } from "../../../../../server/rate-limit";
import { getAuthCodeWhatsAppClient } from "../../../../../server/whatsapp/auth-code-whatsapp-client";

/** Texte d'un champ du formulaire, borné (rien d'énorme ne part vers la base ou les journaux). */
function formText(formData: FormData, name: keyof ProfileFormValues): string {
  const value = formData.get(name);
  return typeof value === "string" ? value.slice(0, PROFILE_FIELD_LIMITS[name]) : "";
}

/**
 * Écran suivant, profil enregistré. P2 rouvert depuis P3 : au retour du navigateur, il est redemandé au serveur, avec
 * les nouvelles valeurs (BUG-057). À la première saisie, non : la garde renverrait ce retour à l'agenda sans passer
 * par P3, et un second envoi n'y réécrit de toute façon rien (CA6).
 */
function leaveProfile(path: string, isBackFromSlots: boolean): never {
  if (isBackFromSlots) revalidatePath(PRO_PROFILE_PATH);
  redirect(path);
}

/**
 * Action de l'écran P2 (ticket 009) : vérifie et enregistre le nom, le métier et le numéro déclaré, crée le lien,
 * puis ouvre l'écran suivant. Le compte vient de la session ; un profil déjà complet n'est pas réécrit (CA6). Elle
 * marche aussi sans JavaScript (formulaire envoyé au serveur, page renvoyée).
 *
 * Ticket 040-a : interrupteur `PRO_WHATSAPP_LOGIN_VISIBLE` allumé (relu ici), le numéro est prouvé par un code
 * WhatsApp sur le même écran (`runPhoneProofStep`), puis P3, ou la page demandée (`?retour=`) pour un compte qui
 * n'avait qu'un numéro déclaré (CA5).
 */
export async function saveProfileAction(
  previous: ProfileFormState,
  formData: FormData,
): Promise<ProfileFormState> {
  const isBackFromSlots = formData.get(BACK_FROM_SLOTS_PARAM) === BACK_FROM_SLOTS_VALUE;
  const { user, account } = await requireProfileStep({ isBackFromSlots });
  const requestLocale = await getLocale();
  const locale = isLocale(requestLocale) ? requestLocale : DEFAULT_LOCALE;

  const values: ProfileFormValues = {
    displayName: formText(formData, "displayName"),
    profession: formText(formData, "profession"),
    phone: formText(formData, "phone"),
    email: formText(formData, "email"),
  };

  if (!isProWhatsAppLoginVisible()) {
    const outcome = await runProfileStep(
      values,
      createProfileServices({ db: getDb(), userId: user.id, locale }),
    );
    if (outcome.kind === "saved") leaveProfile(PRO_AFTER_PROFILE_PATH, isBackFromSlots);
    return outcome.state;
  }

  const requestHeaders = await headers();
  const code = formData.get("code");
  const nextPath = profileNextPath(account, { isBackFromSlots, returnPath: formData.get(PRO_RETURN_PARAM) });
  const savedValues = {
    displayName: account.professional?.displayName ?? values.displayName,
    profession: account.professional?.profession ?? values.profession,
  };

  // Ticket 040-b, CA5 : compte entré par WhatsApp (numéro prouvé), sans adresse prouvée : P2 la demande et la prouve
  // par un code e-mail (`attachProvenEmail`), à la place du numéro.
  if (!account.hasProvenEmail && account.hasProvenPhone) {
    const emailOutcome = await runEmailProofStep(
      previous,
      {
        intent: parseEmailProofIntent(formData.get("intent")),
        values,
        code: typeof code === "string" ? code.slice(0, 32) : "",
        clientIp: clientIpFrom(requestHeaders),
      },
      { savedValues, nextPath, signedOutPath: PRO_LOGIN_PATH },
      createEmailProofServices({
        db: getDb(),
        userId: user.id,
        locale,
        auth: getAuth(),
        emailSender: getEmailSender(),
        requestHeaders: new Headers(requestHeaders),
        rateLimitHashKey: rateLimitHashKey(process.env),
      }),
    );
    if (emailOutcome.kind === "done") redirect(emailOutcome.path);
    return emailOutcome.state;
  }

  const outcome = await runPhoneProofStep(
    previous,
    {
      intent: parsePhoneProofIntent(formData.get("intent")),
      values,
      code: typeof code === "string" ? code.slice(0, 32) : "",
      clientIp: clientIpFrom(requestHeaders),
    },
    {
      userId: user.id,
      provenPhoneE164: account.provenPhoneE164,
      savedValues,
      nextPath,
    },
    createPhoneProofServices({
      db: getDb(),
      userId: user.id,
      locale,
      auth: getAuth(),
      whatsApp: getAuthCodeWhatsAppClient(),
      requestHeaders: new Headers(requestHeaders),
      rateLimitHashKey: rateLimitHashKey(process.env),
      dailyCap: readWaAuthDailyCap(process.env.WA_AUTH_DAILY_CAP),
    }),
  );
  if (outcome.kind === "done") leaveProfile(outcome.path, isBackFromSlots);
  return outcome.state;
}

/**
 * État de l'envoi du code WhatsApp de P2 (ticket 056, CA1 et CA4), demandé par le second temps de la preuve du numéro
 * toutes les 3 s pendant 30 s au plus : « numéro sans WhatsApp » ou « envoi impossible » après coup. Même lecture que
 * C6 et P1 (`checkWhatsAppCodeDelivery`) ; interrupteur `PRO_WHATSAPP_LOGIN_VISIBLE` éteint : introuvable ; sans
 * session : `UNKNOWN`.
 */
export async function profilePhoneDeliveryAction(deliveryId: string): Promise<AuthCodeDelivery> {
  return checkWhatsAppCodeDelivery(deliveryId, {
    isScreenVisible: isProWhatsAppLoginVisible(),
    hasSession: async () => (await getSessionUser()) !== null,
  });
}
