"use server";

import { getDb } from "@rdv/db";
import {
  type AuthCodeDelivery,
  EMAIL_ADDRESS_MAX_LENGTH,
  LOGIN_CODE_MAX_ATTEMPTS,
  PRO_MOBILE_INPUT_MAX_LENGTH,
  isAuthCodeDeliveryId,
  readWaAuthDailyCap,
} from "@rdv/domain";
import { DEFAULT_LOCALE, isLocale } from "@rdv/i18n";
import { headers } from "next/headers";
import { notFound, redirect } from "next/navigation";
import { getLocale } from "next-intl/server";
import {
  type WhatsAppCodeFormState,
  parseWhatsAppCodeIntent,
  sanitizeWhatsAppCodeState,
} from "../../../../../auth-code/whatsapp-code-flow";
import { readWhatsAppCodeDelivery } from "../../../../../auth-code/whatsapp-code-delivery";
import { createWhatsAppCodeServices } from "../../../../../auth-code/whatsapp-code-services";
import {
  INITIAL_LOGIN_STATE,
  type LoginFormState,
  parseLoginIntent,
  runLoginStep,
} from "../../../../../auth/login-flow";
import { GOOGLE_ERROR_PARAM, isGoogleLoginAvailable } from "../../../../../auth/google";
import { startGoogleSignIn } from "../../../../../auth/google-sign-in";
import { createLoginServices } from "../../../../../auth/login-services";
import { professionalHomePath } from "../../../../../auth/paths";
import {
  PRO_RETURN_PARAM,
  arrivalPathAfterLogin,
  proGoogleSignInTarget,
} from "../../../../../auth/pro-return-path";
import { runProWhatsAppLoginStep } from "../../../../../auth/pro-whatsapp-login";
import { getAuth, getEmailSender } from "../../../../../auth/server";
import { clientIpFrom } from "../../../../../server/client-ip";
import { isProWhatsAppLoginVisible } from "../../../../../server/feature-flags";
import { readPhoneProofSettings } from "../../../../../server/pro-phone-proof";
import { rateLimitHashKey } from "../../../../../server/rate-limit";
import { getAuthCodeWhatsAppClient } from "../../../../../server/whatsapp/auth-code-whatsapp-client";

/** Texte d'un champ du formulaire, borné (rien d'énorme ne part vers la base ou les journaux). */
function formText(formData: FormData, name: string, maxLength: number): string {
  const value = formData.get(name);
  return typeof value === "string" ? value.slice(0, maxLength) : "";
}

/**
 * L'état précédent vient du navigateur : on n'en garde que des valeurs de la bonne forme. Il ne sert qu'à
 * l'affichage ; les vraies limites (essais, expiration, débit) sont tenues par le serveur.
 */
function sanitizeState(value: unknown): LoginFormState {
  if (typeof value !== "object" || value === null) return INITIAL_LOGIN_STATE;
  const raw = value as Partial<Record<keyof LoginFormState, unknown>>;
  const failedAttempts = Number(raw.failedAttempts);
  return {
    step: raw.step === "code" ? "code" : "email",
    email: typeof raw.email === "string" ? raw.email.slice(0, EMAIL_ADDRESS_MAX_LENGTH + 10) : "",
    code: "",
    failedAttempts:
      Number.isInteger(failedAttempts) && failedAttempts >= 0
        ? Math.min(failedAttempts, LOGIN_CODE_MAX_ATTEMPTS)
        : 0,
    isCodeBlocked: raw.isCodeBlocked === true,
  };
}

/**
 * Action unique de l'écran P1 (ticket 008) : le bouton appuyé dit quoi faire (`intent`). Elle marche aussi
 * sans JavaScript (formulaire envoyé au serveur, page renvoyée).
 */
export async function loginAction(previous: LoginFormState, formData: FormData): Promise<LoginFormState> {
  const requestHeaders = await headers();
  const requestLocale = await getLocale();
  const locale = isLocale(requestLocale) ? requestLocale : DEFAULT_LOCALE;

  const outcome = await runLoginStep(
    sanitizeState(previous),
    {
      intent: parseLoginIntent(formData.get("intent")),
      email: formText(formData, "email", EMAIL_ADDRESS_MAX_LENGTH + 10),
      code: formText(formData, "code", 32),
      clientIp: clientIpFrom(requestHeaders),
    },
    createLoginServices({
      auth: getAuth(),
      db: getDb(),
      emailSender: getEmailSender(),
      locale,
      requestHeaders: new Headers(requestHeaders),
      rateLimitHashKey: rateLimitHashKey(process.env),
    }),
  );

  // Ticket 024 : retour à l'adresse de l'espace demandée (`?retour=`, relue et vérifiée ici), sinon l'arrivée habituelle.
  if (outcome.kind === "redirect")
    redirect(arrivalPathAfterLogin(outcome.path, formData.get(PRO_RETURN_PARAM)));
  return outcome.state;
}

/**
 * Action du formulaire WhatsApp de P1 (ticket 040-b) : le parcours du code de C6 (`runWhatsAppCodeStep`, mêmes
 * règles et mêmes compteurs), avec la règle du numéro du professionnel (`parseProMobile`). L'interrupteur
 * `PRO_WHATSAPP_LOGIN_VISIBLE` est relu ici : éteint, rien ne part. Une fois connecté : la même arrivée que le code
 * par e-mail (agenda, ou P2 tant que la mise en route n'est pas finie ; `?retour=` accepté comme au ticket 024).
 * Elle marche aussi sans JavaScript (formulaire envoyé au serveur, page renvoyée).
 */
export async function proWhatsAppLoginAction(
  previous: WhatsAppCodeFormState,
  formData: FormData,
): Promise<WhatsAppCodeFormState> {
  if (!isProWhatsAppLoginVisible()) notFound();
  const requestHeaders = await headers();
  const requestLocale = await getLocale();
  const locale = isLocale(requestLocale) ? requestLocale : DEFAULT_LOCALE;
  const db = getDb();

  const outcome = await runProWhatsAppLoginStep(
    sanitizeWhatsAppCodeState(previous, PRO_MOBILE_INPUT_MAX_LENGTH),
    {
      intent: parseWhatsAppCodeIntent(formData.get("intent")),
      phone: formText(formData, "phone", PRO_MOBILE_INPUT_MAX_LENGTH),
      code: formText(formData, "code", 32),
      clientIp: clientIpFrom(requestHeaders),
    },
    {
      ...createWhatsAppCodeServices({
        auth: getAuth(),
        db,
        whatsApp: getAuthCodeWhatsAppClient(),
        locale,
        requestHeaders: new Headers(requestHeaders),
        rateLimitHashKey: rateLimitHashKey(process.env),
        dailyCap: readWaAuthDailyCap(process.env.WA_AUTH_DAILY_CAP),
      }),
      homePathFor: (userId) =>
        professionalHomePath(db, userId, (account) => readPhoneProofSettings(db, account)),
    },
  );

  if (outcome.kind === "redirect")
    redirect(arrivalPathAfterLogin(outcome.path, formData.get(PRO_RETURN_PARAM)));
  return outcome.state;
}

/**
 * État de remise du code WhatsApp envoyé depuis P1 (ticket 027-f, repris par 040-b) : l'écran du code le demande
 * toutes les 3 s et affiche « numéro sans WhatsApp » ou « envoi impossible » après coup. Même lecture que C6
 * (`clientLoginDeliveryAction`) ; introuvable quand l'interrupteur est éteint.
 */
export async function proLoginDeliveryAction(deliveryId: string): Promise<AuthCodeDelivery> {
  if (!isProWhatsAppLoginVisible()) notFound();
  if (!isAuthCodeDeliveryId(deliveryId)) return "UNKNOWN";
  return readWhatsAppCodeDelivery(getDb(), deliveryId, new Date());
}

/** Code ajouté à l'adresse de P1 quand le départ vers Google n'a pas pu être préparé (base injoignable…). */
const GOOGLE_START_FAILED = "start_failed";

/**
 * « Continuer avec Google » sur P1 (ticket 013) : l'adresse d'arrivée (`/pro`, ou `?retour=` accepté) et celle de
 * l'échec (P1) sont calculées ici, côté serveur ; puis départ vers la page de Google. Sans les clés Google :
 * introuvable (aucun bouton n'y mène). Marche sans JavaScript (formulaire envoyé au serveur, puis redirection).
 */
export async function proGoogleSignInAction(formData: FormData): Promise<void> {
  if (!isGoogleLoginAvailable(process.env)) notFound();
  const target = proGoogleSignInTarget(formData.get(PRO_RETURN_PARAM));
  let destination: string;
  try {
    destination = await startGoogleSignIn(getAuth(), target);
  } catch (error) {
    console.error("Départ vers Google impossible.", {
      error: error instanceof Error ? error.name : "inconnue",
    });
    const separator = target.errorCallbackURL.includes("?") ? "&" : "?";
    destination = `${target.errorCallbackURL}${separator}${GOOGLE_ERROR_PARAM}=${GOOGLE_START_FAILED}`;
  }
  redirect(destination);
}
