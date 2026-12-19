"use server";

import { getDb } from "@rdv/db";
import { EMAIL_ADDRESS_MAX_LENGTH, LOGIN_CODE_MAX_ATTEMPTS } from "@rdv/domain";
import { DEFAULT_LOCALE, isLocale } from "@rdv/i18n";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { getLocale } from "next-intl/server";
import {
  INITIAL_LOGIN_STATE,
  type LoginFormState,
  parseLoginIntent,
  runLoginStep,
} from "../../../../../auth/login-flow";
import { createLoginServices } from "../../../../../auth/login-services";
import { PRO_RETURN_PARAM, arrivalPathAfterLogin } from "../../../../../auth/pro-return-path";
import { getAuth, getEmailSender } from "../../../../../auth/server";
import { clientIpFrom } from "../../../../../server/client-ip";
import { rateLimitHashKey } from "../../../../../server/rate-limit";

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
