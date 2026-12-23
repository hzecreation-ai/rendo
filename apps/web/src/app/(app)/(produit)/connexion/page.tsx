import { CLIENT_PHONE_INITIAL_VALUE } from "@rdv/domain";
import { type AppLocale, DEFAULT_LOCALE, isLocale } from "@rdv/i18n";
import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { getLocale, getTranslations } from "next-intl/server";
import type { EmailCodeLabels } from "../../../../auth-code/email-code-form";
import type { WhatsAppCodeLabels } from "../../../../auth-code/whatsapp-code-form";
import {
  CLIENT_LOGIN_METHOD_PARAM,
  CLIENT_RETURN_PARAM,
  clientArrivalPath,
  clientLoginMethodPath,
  parseClientLoginMethod,
  safeClientReturnPath,
} from "../../../../auth/client-return-path";
import type { LoginError } from "../../../../auth/login-flow";
import { PRO_LOGIN_PATH } from "../../../../auth/paths";
import { getSessionUser } from "../../../../auth/server";
import { ProductLogo } from "../../../../components/product-logo";
import { LanguageSwitcher } from "../../../../components/ui/language-switcher";
import { privacyPathOf } from "../../../../privacy/privacy-links";
import { LANDING_PATHS } from "../../../../seo/site";
import { isClientAccountVisible } from "../../../../server/feature-flags";
import { ClientLoginMethods } from "./client-login-methods";

/** Repères remplacés par le numéro ou l'adresse dans les phrases « Nous avons envoyé un code … ». */
const PHONE_MARKER = "\u0000phone\u0000";
const EMAIL_MARKER = "\u0000email\u0000";

export async function generateMetadata(): Promise<Metadata> {
  if (!isClientAccountVisible()) return {};
  const t = await getTranslations("clientLogin");
  return { title: t("pageTitle"), robots: { index: false, follow: false } };
}

/**
 * Écran C6 : connexion et création du compte client par un code reçu sur WhatsApp (ticket 027-a) ou par e-mail
 * (ticket 027-d) ; maquette `c6-compte-client.md`. Le même chemin pour une première visite et un retour. Caché tant
 * que `CLIENT_ACCOUNT_VISIBLE` est éteint (« introuvable »). Une personne déjà connectée va sur C7 (ou l'adresse
 * `?retour=` si elle est une page du client).
 *
 * WhatsApp d'abord ; `?moyen=email` ouvre directement le formulaire e-mail (sans JavaScript, ou depuis le lien
 * « Recevoir plutôt un code par e-mail »). Un seul formulaire visible à la fois (`ClientLoginMethods`).
 *
 * Identité du produit (`brand`, ADR 007), avec ou sans session, posée par la mise en page `(produit)` : jamais un
 * thème de professionnel, même si le client arrive depuis la page d'un professionnel.
 *
 * Le numéro de la réservation prérempli depuis C3 arrive au ticket 027-z (le champ accepte déjà une valeur donnée par
 * le serveur).
 */
export default async function ClientLoginPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  if (!isClientAccountVisible()) notFound();
  const query = await searchParams;
  const returnPath = safeClientReturnPath(query[CLIENT_RETURN_PARAM]);
  if (await getSessionUser()) redirect(clientArrivalPath(returnPath));
  const initialMethod = parseClientLoginMethod(query[CLIENT_LOGIN_METHOD_PARAM]);

  const [t, tCode, tCommon, tBooking, tAccount, tProduct] = await Promise.all([
    getTranslations("clientLogin"),
    getTranslations("authCode"),
    getTranslations("common"),
    getTranslations("booking"),
    getTranslations("proAccount"),
    getTranslations("product"),
  ]);
  const requestLocale = await getLocale();
  const locale: AppLocale = isLocale(requestLocale) ? requestLocale : DEFAULT_LOCALE;
  const [sentToPhoneBefore = "", sentToPhoneAfter = ""] = tCode("sentToPhone", { phone: PHONE_MARKER }).split(
    PHONE_MARKER,
  );
  const [sentToEmailBefore = "", sentToEmailAfter = ""] = tCode("sentToEmail", { email: EMAIL_MARKER }).split(
    EMAIL_MARKER,
  );

  // Erreurs du code communes aux deux moyens (jeu `authCode.*`, fiche 027-a).
  const codeErrors = {
    emptyCode: tCode("error.emptyCode"),
    wrongCode: tCode("error.wrongCode"),
    expiredCode: tCode("error.expiredCode"),
    tooManyAttempts: tCode("error.tooManyAttempts"),
    tooManyRequests: tCode("error.tooManyRequests"),
    sendFailed: tCode("error.sendFailed"),
    generic: tCommon("error.generic"),
    deletionInProgress: tAccount("deletionInProgress"),
  };

  const whatsAppLabels: WhatsAppCodeLabels = {
    phoneLabel: tCode("phoneLabel"),
    phoneHint: t("phoneHint"),
    send: tCode("sendWhatsApp"),
    sending: tCode("sending"),
    codeTitle: tCode("title"),
    sentToBefore: sentToPhoneBefore,
    sentToAfter: sentToPhoneAfter,
    codeHint: tCode("hintWhatsApp"),
    codeLabel: tCode("label"),
    submit: tCode("submit"),
    signingIn: tCode("signingIn"),
    resend: tCode("resend"),
    resent: tCode("resent"),
    changePhone: tCode("changePhone"),
    offline: tCommon("offline"),
    errors: {
      ...codeErrors,
      emptyPhone: tCode("error.emptyPhone"),
      invalidPhone: tBooking("error.invalidPhone"),
      noWhatsApp: tCode("error.noWhatsApp"),
      codesPaused: tCode("error.codesPausedUseEmail"),
      // Jamais à la connexion (ajout du numéro seulement) ; texte commun pour un tableau complet.
      phoneTaken: tCode("error.phoneTaken"),
    },
  };

  const emailLabels: EmailCodeLabels<LoginError> = {
    emailLabel: tCode("emailLabel"),
    emailHint: t("emailHint"),
    send: tCode("sendEmail"),
    sending: tCode("sending"),
    codeTitle: tCode("title"),
    sentToBefore: sentToEmailBefore,
    sentToAfter: sentToEmailAfter,
    codeHint: tCode("hintEmail"),
    codeLabel: tCode("label"),
    submit: tCode("submit"),
    signingIn: tCode("signingIn"),
    resend: tCode("resend"),
    resent: tCode("resent"),
    changeEmail: tCode("changeEmail"),
    offline: tCommon("offline"),
    errors: {
      ...codeErrors,
      emptyEmail: tCode("error.emptyEmail"),
      invalidEmail: tCode("error.invalidEmail"),
    },
  };

  const linkClasses =
    "inline-flex min-h-12 items-center px-1 text-text-muted underline underline-offset-3 [overflow-wrap:anywhere]";

  return (
    <div className="flex flex-1 flex-col">
      <header className="flex flex-wrap items-center justify-between gap-x-3 border-b border-border px-4 py-1.5 min-[56em]:px-8">
        <a
          href={LANDING_PATHS[locale]}
          className="inline-flex min-h-12 items-center text-[1.125rem] no-underline"
        >
          <ProductLogo name={tProduct("name")} locale={locale} />
        </a>
        <LanguageSwitcher returnTo={clientLoginMethodPath(initialMethod, returnPath)} />
      </header>
      {/* Téléphone : la page entière (fond blanc). Au-delà de 36 em : une carte centrée sur le fond crème. */}
      <main className="flex flex-1 flex-col bg-surface min-[36em]:items-center min-[36em]:bg-transparent min-[36em]:px-5 min-[36em]:pt-10 min-[36em]:pb-12">
        <div className="flex w-full flex-col gap-5 px-[min(1.25rem,20px)] pt-6 pb-6 [overflow-wrap:anywhere] min-[36em]:max-w-[30rem] min-[36em]:rounded-card min-[36em]:border min-[36em]:border-border min-[36em]:bg-surface min-[36em]:px-8 min-[36em]:pt-8 min-[36em]:shadow-card">
          <ClientLoginMethods
            initialMethod={initialMethod}
            heading={
              <>
                <h1 className="font-heading text-title leading-tight font-semibold hyphens-auto [overflow-wrap:anywhere]">
                  {t("title")}
                </h1>
                <p className="text-text-muted">{t("intro")}</p>
              </>
            }
            whatsAppLabels={whatsAppLabels}
            emailLabels={emailLabels}
            switchLabels={{
              useEmail: tCode("useEmail"),
              useWhatsApp: tCode("useWhatsApp"),
              notReceivedUseEmail: tCode("notReceivedUseEmail"),
              switchedToEmail: tCode("switchedToEmail"),
              switchedToWhatsApp: tCode("switchedToWhatsApp"),
            }}
            initialPhone={CLIENT_PHONE_INITIAL_VALUE}
            methodPaths={{
              whatsapp: clientLoginMethodPath("whatsapp", returnPath),
              email: clientLoginMethodPath("email", returnPath),
            }}
            hiddenFields={returnPath ? { [CLIENT_RETURN_PARAM]: returnPath } : {}}
          />
        </div>
        {/* Pied de page (maquette C6) : comme P1, un simple groupe de liens, sans nom ajouté. */}
        <div className="mt-auto flex w-full flex-wrap justify-between gap-x-4 border-t border-border px-[min(1.25rem,20px)] pt-2 pb-4 min-[36em]:mt-4 min-[36em]:max-w-[30rem] min-[36em]:border-t-0 min-[36em]:px-1">
          <a href={privacyPathOf(locale)} className={linkClasses}>
            {tCommon("privacy")}
          </a>
          <a href={PRO_LOGIN_PATH} className={linkClasses}>
            {t("proLink")}
          </a>
        </div>
      </main>
    </div>
  );
}
