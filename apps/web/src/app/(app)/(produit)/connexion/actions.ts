"use server";

import { getDb } from "@rdv/db";
import {
  type AuthCodeDelivery,
  CLIENT_PHONE_INPUT_MAX_LENGTH,
  formatClientPhone,
  parseClientPhone,
  readWaAuthDailyCap,
} from "@rdv/domain";
import { DEFAULT_LOCALE, isLocale } from "@rdv/i18n";
import { cookies, headers } from "next/headers";
import { notFound, redirect } from "next/navigation";
import { getLocale } from "next-intl/server";
import {
  type WhatsAppCodeFormState,
  parseWhatsAppCodeIntent,
  runWhatsAppCodeStep,
  sanitizeWhatsAppCodeState,
} from "../../../../auth-code/whatsapp-code-flow";
import { checkWhatsAppCodeDelivery } from "../../../../auth-code/whatsapp-code-delivery-check";
import { createWhatsAppCodeServices } from "../../../../auth-code/whatsapp-code-services";
import {
  CLIENT_RETURN_PARAM,
  clientArrivalPath,
  clientGoogleSignInTarget,
} from "../../../../auth/client-return-path";
import { resolveBaseURL } from "../../../../auth/auth";
import {
  GOOGLE_ORIGIN_COOKIE,
  googleOriginCookieOptions,
  isClientGoogleLoginVisible,
} from "../../../../auth/google";
import { googleSignInDestination } from "../../../../auth/google-sign-in";
import {
  LOGIN_EMAIL_INPUT_MAX_LENGTH,
  type LoginFormState,
  parseLoginIntent,
  runLoginStep,
  sanitizeLoginState,
} from "../../../../auth/login-flow";
import { createClientEmailLoginServices } from "../../../../auth/login-services";
import { getAuth, getEmailSender } from "../../../../auth/server";
import { clientIpFrom } from "../../../../server/client-ip";
import { LOGIN_PREFILL_COOKIE_TO_DELETE } from "../../../../booking/booking-receipt-cookie";
import { isClientAccountVisible } from "../../../../server/feature-flags";
import { rateLimitHashKey } from "../../../../server/rate-limit";
import { getAuthCodeWhatsAppClient } from "../../../../server/whatsapp/auth-code-whatsapp-client";

/** Texte d'un champ du formulaire, borné (rien d'énorme ne part vers la base ou les journaux). */
function formText(formData: FormData, name: string, maxLength: number): string {
  const value = formData.get(name);
  return typeof value === "string" ? value.slice(0, maxLength) : "";
}

/** Client connecté : le numéro de sa réservation n'a plus à être écrit d'avance (ticket 027-x, CA5). */
async function clearLoginPrefill(): Promise<void> {
  (await cookies()).delete(LOGIN_PREFILL_COOKIE_TO_DELETE);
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

  if (outcome.kind === "signed-in") {
    await clearLoginPrefill();
    redirect(clientArrivalPath(formData.get(CLIENT_RETURN_PARAM)));
  }
  return outcome.state;
}

/**
 * Action de C6 par e-mail (ticket 027-d, CA2) : même plugin et mêmes règles que P1 (ticket 008 : 6 chiffres,
 * 5 minutes, 3 essais, limites par adresse et par adresse IP, compte créé à la première connexion, adresse en
 * minuscules). Une adresse qui appartient déjà à un compte ouvre **ce** compte. Après le bon code : C7 (ou l'adresse
 * `retour` si elle est une page du client), jamais l'espace du professionnel. Aucune fiche `Client` n'est reliée par
 * l'adresse (CA3) : seul un numéro prouvé relie des fiches.
 */
export async function clientEmailLoginAction(
  previous: LoginFormState,
  formData: FormData,
): Promise<LoginFormState> {
  if (!isClientAccountVisible()) notFound();
  const requestHeaders = await headers();
  const requestLocale = await getLocale();
  const locale = isLocale(requestLocale) ? requestLocale : DEFAULT_LOCALE;

  const outcome = await runLoginStep(
    sanitizeLoginState(previous),
    {
      intent: parseLoginIntent(formData.get("intent")),
      email: formText(formData, "email", LOGIN_EMAIL_INPUT_MAX_LENGTH),
      code: formText(formData, "code", 32),
      clientIp: clientIpFrom(requestHeaders),
    },
    createClientEmailLoginServices(
      {
        auth: getAuth(),
        db: getDb(),
        emailSender: getEmailSender(),
        locale,
        requestHeaders: new Headers(requestHeaders),
        rateLimitHashKey: rateLimitHashKey(process.env),
      },
      formData.get(CLIENT_RETURN_PARAM),
    ),
  );

  if (outcome.kind === "redirect") {
    await clearLoginPrefill();
    redirect(outcome.path);
  }
  return outcome.state;
}

/**
 * État de l'envoi du code (ticket 027-f, CA3), demandé par l'écran C6 toutes les 3 s pendant 30 s au plus. Reçoit
 * l'identifiant opaque de l'envoi et ne rend qu'un état (`PENDING`, `DELIVERED`, `NO_WHATSAPP`, `FAILED`,
 * `UNKNOWN`) : ni numéro, ni code. Un identifiant deviné ne montre donc rien de personnel. Interrupteur éteint :
 * « introuvable », comme l'écran.
 */
export async function clientLoginDeliveryAction(deliveryId: string): Promise<AuthCodeDelivery> {
  return checkWhatsAppCodeDelivery(deliveryId, { isScreenVisible: isClientAccountVisible() });
}

/**
 * « Continuer avec Google » sur C6 (ticket 027-g) : même fournisseur et même route de retour que P1 (ticket 013) ;
 * seules les adresses changent, calculées ici, côté serveur : arrivée sur C7 (ou l'adresse `retour` si elle est une page
 * du client), échec sur C6. Introuvable sans les clés Google ou avec `CLIENT_ACCOUNT_VISIBLE` éteint (aucun bouton n'y
 * mène). Marche sans JavaScript (formulaire envoyé au serveur, puis redirection). BUG-026 : pose le cookie d'origine
 * `client`, relu au retour seulement si Better Auth a perdu l'écran de départ.
 */
export async function clientGoogleSignInAction(formData: FormData): Promise<void> {
  if (!isClientGoogleLoginVisible(process.env)) notFound();
  const destination = await googleSignInDestination(
    getAuth(),
    clientGoogleSignInTarget(formData.get(CLIENT_RETURN_PARAM)),
  );
  const isSecure = resolveBaseURL(process.env).startsWith("https://");
  (await cookies()).set(GOOGLE_ORIGIN_COOKIE, "client", googleOriginCookieOptions(isSecure));
  redirect(destination);
}
