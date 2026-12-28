"use server";

import { getDb } from "@rdv/db";
import { type AuthCodeDelivery, readWaAuthDailyCap } from "@rdv/domain";
import { DEFAULT_LOCALE, isLocale } from "@rdv/i18n";
import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { getLocale } from "next-intl/server";
import { BACK_FROM_SLOTS_PARAM, BACK_FROM_SLOTS_VALUE } from "../../../../../auth/back-from-slots";
import {
  PRO_AFTER_PROFILE_PATH,
  PRO_HOME_PATH,
  PRO_LOGIN_PATH,
  PRO_PROFILE_PATH,
} from "../../../../../auth/paths";
import { PRO_RETURN_PARAM, safeProReturnPath } from "../../../../../auth/pro-return-path";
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
import {
  type SentProfile,
  hasUnsavedIdentifier,
  hasUnsavedInput,
  refusedProfileState,
} from "../../../../../pro-profile/unsaved-input";
import { clientIpFrom } from "../../../../../server/client-ip";
import { isProWhatsAppLoginVisible } from "../../../../../server/feature-flags";
import { readProfileStep } from "../../../../../server/pro-guard";
import { rateLimitHashKey } from "../../../../../server/rate-limit";
import { getAuthCodeWhatsAppClient } from "../../../../../server/whatsapp/auth-code-whatsapp-client";

/** Texte d'un champ du formulaire, borné (rien d'énorme ne part vers la base ou les journaux). */
function formText(formData: FormData, name: keyof ProfileFormValues): string {
  const value = formData.get(name);
  return typeof value === "string" ? value.slice(0, PROFILE_FIELD_LIMITS[name]) : "";
}

/** Champs présents dans l'envoi : le second temps (code) n'en renvoie qu'une partie. */
function sentProfile(formData: FormData): SentProfile {
  const sent: SentProfile = {};
  for (const name of ["displayName", "profession", "phone", "email"] as const) {
    if (formData.has(name)) sent[name] = formText(formData, name);
  }
  return sent;
}

/**
 * Écran suivant, profil enregistré. Au retour du navigateur, P2 est redemandé au serveur : il montre ce qui est
 * enregistré (BUG-057, BUG-058), ou mène plus loin si la mise en route est finie (`requireProfileStep`).
 */
function leaveProfile(path: string): never {
  revalidatePath(PRO_PROFILE_PATH);
  redirect(path);
}

/**
 * Action de l'écran P2 (ticket 009) : vérifie et enregistre le nom, le métier et le numéro déclaré, crée le lien,
 * puis ouvre l'écran suivant. Le compte vient de la session ; une fois la mise en route finie, un profil complet n'est
 * plus réécrit (CA6). Une page périmée qui ferait perdre une saisie montre l'encadré d'échec (BUG-058). Elle marche
 * aussi sans JavaScript (formulaire envoyé au serveur, page renvoyée).
 *
 * Ticket 040-a : interrupteur `PRO_WHATSAPP_LOGIN_VISIBLE` allumé (relu ici), le numéro est prouvé par un code
 * WhatsApp sur le même écran (`runPhoneProofStep`), puis P3, ou la page demandée (`?retour=`) pour un compte qui
 * n'avait qu'un numéro déclaré (CA5).
 */
export async function saveProfileAction(
  previous: ProfileFormState,
  formData: FormData,
): Promise<ProfileFormState> {
  const { user, account, isBackFromSlots, hasSlots, isClosed } = await readProfileStep(
    formData.get(BACK_FROM_SLOTS_PARAM) === BACK_FROM_SLOTS_VALUE,
  );
  const sent = sentProfile(formData);
  const returnPath = safeProReturnPath(formData.get(PRO_RETURN_PARAM));
  if (isClosed) {
    if (hasUnsavedInput(sent, account, user.email)) return refusedProfileState(sent, account);
    leaveProfile(returnPath ?? PRO_HOME_PATH);
  }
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
    if (outcome.kind === "saved") leaveProfile(PRO_AFTER_PROFILE_PATH);
    return outcome.state;
  }

  const requestHeaders = await headers();
  const code = formData.get("code");
  const nextPath = profileNextPath(account, { isBackFromSlots, hasSlots, returnPath });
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
    if (emailOutcome.kind === "done") leaveProfile(emailOutcome.path);
    return emailOutcome.state;
  }

  // Numéro et adresse déjà prouvés : P2 ne les change jamais (040-a, CA6). Page périmée qui en propose un autre :
  // refusée, et rafraîchie pour montrer le numéro prouvé, sauf si `?retour=` l'emmènerait ailleurs sans le message.
  if (account.hasProvenPhone) {
    if (hasUnsavedIdentifier(sent, account, user.email)) {
      if (!returnPath) revalidatePath(PRO_PROFILE_PATH);
      return refusedProfileState(sent, account);
    }
    // Second temps envoyé deux fois : le nom et le métier sont déjà enregistrés, il n'y a rien d'autre à faire.
    if (sent.displayName === undefined) leaveProfile(nextPath);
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
  if (outcome.kind === "done") leaveProfile(outcome.path);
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
