import { getDb } from "@rdv/db";
import { DEFAULT_LOCALE, isLocale } from "@rdv/i18n";
import { type EmailSender, createEmailSender } from "@rdv/integrations";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { getLocale } from "next-intl/server";
import { cache } from "react";
import { type Auth, createAuth, resolveBaseURL } from "./auth";
import { readGoogleCredentials } from "./google";
import { buildLoginCodeEmail } from "./login-code-email";
import { PRO_LOGIN_PATH } from "./paths";

/**
 * Connexion et envoi d'e-mails partagés par l'application (créés au premier usage, jamais pendant la
 * construction du site), et lecture de la session dans les pages.
 */

const globalForAuth = globalThis as typeof globalThis & { rdvAuth?: Auth; rdvEmailSender?: EmailSender };

/**
 * Service d'e-mail choisi par `EMAIL_MODE` (ticket 012-a). Absent ou `fake` : le faux, qui écrit l'objet de chaque
 * e-mail, donc le code, dans le journal du serveur ; `FAKE_EMAIL_OUTBOX_DIR` n'est posée que par les tests de bout
 * en bout, qui y lisent le code. `real` : envoi par Resend, avec `RESEND_API_KEY` et `EMAIL_FROM`.
 */
export function getEmailSender(): EmailSender {
  globalForAuth.rdvEmailSender ??= createEmailSender({
    mode: process.env.EMAIL_MODE,
    apiKey: process.env.RESEND_API_KEY,
    from: process.env.EMAIL_FROM,
    fake: { outboxDirectory: process.env.FAKE_EMAIL_OUTBOX_DIR || undefined },
  });
  return globalForAuth.rdvEmailSender;
}

export function getAuth(): Auth {
  globalForAuth.rdvAuth ??= createAuth({
    db: getDb(),
    baseURL: resolveBaseURL(process.env),
    secret: process.env.BETTER_AUTH_SECRET,
    // Ticket 013 : fournisseur Google seulement avec les deux clés (sinon absent, CA4).
    google: readGoogleCredentials(process.env),
    async sendLoginCode(email, code) {
      const requestLocale = await getLocale().catch(() => DEFAULT_LOCALE);
      const locale = isLocale(requestLocale) ? requestLocale : DEFAULT_LOCALE;
      await getEmailSender().send(buildLoginCodeEmail(locale, email, code));
    },
  });
  return globalForAuth.rdvAuth;
}

export interface SessionUser {
  id: string;
  email: string;
  /** Numéro WhatsApp **prouvé** par un code (E.164), ou `null` ; jamais un numéro seulement déclaré (ticket 027-x). */
  provenPhoneE164: string | null;
}

/**
 * Personne connectée sur cette requête, ou `null`. Lue une seule fois par requête (`cache` de React) : la mise
 * en page et la page qui la demandent toutes deux partagent la même lecture (ticket 032-b, CA5).
 */
export const getSessionUser = cache(async (): Promise<SessionUser | null> => {
  const session = await getAuth().api.getSession({ headers: await headers() });
  if (!session) return null;
  const { id, email, phoneNumber, phoneNumberVerified } = session.user;
  return { id, email, provenPhoneE164: phoneNumberVerified && phoneNumber ? phoneNumber : null };
});

/** Pour les pages du professionnel : sans session, retour à P1 (ticket 008, CA7). */
export async function requireSessionUser(): Promise<SessionUser> {
  const user = await getSessionUser();
  if (!user) redirect(PRO_LOGIN_PATH);
  return user;
}
