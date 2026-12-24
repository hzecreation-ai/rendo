import { CLIENT_PHONE_INITIAL_VALUE, formatClientPhone } from "@rdv/domain";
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
import { DELETION_IN_PROGRESS_CODE } from "../../../../auth/auth";
import { GOOGLE_ERROR_PARAM, googleLoginErrorOf, isClientGoogleLoginVisible } from "../../../../auth/google";
import type { LoginError } from "../../../../auth/login-flow";
import { readLoginPrefillPhone } from "../../../../auth/login-prefill";
import { PRO_LOGIN_PATH } from "../../../../auth/paths";
import { getSessionUser } from "../../../../auth/server";
import { GoogleContinueForm } from "../../../../components/google-continue-form";
import { ProductLogo } from "../../../../components/product-logo";
import { isolateName } from "../../../../components/ui/isolated-name";
import { LanguageSwitcher } from "../../../../components/ui/language-switcher";
import { Message } from "../../../../components/ui/message";
import { privacyPathOf } from "../../../../privacy/privacy-links";
import { LANDING_PATHS } from "../../../../seo/site";
import { isClientAccountVisible } from "../../../../server/feature-flags";
import { clientGoogleSignInAction } from "./actions";
import { ClientLoginMethods } from "./client-login-methods";

/** Repères remplacés par le numéro ou l'adresse dans les phrases « Nous avons envoyé un code … ». */
const PHONE_MARKER = "\u0000phone\u0000";
const EMAIL_MARKER = "\u0000email\u0000";

/** Aide sous le bouton Google, reliée à lui par `aria-describedby` (maquette C6, partie 12.5). */
const GOOGLE_HINT_ID = "c6-google-hint";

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
 * Ticket 027-g (maquette C6, partie 12) : avec les clés Google (`isClientGoogleLoginVisible`), « ou » puis « Continuer
 * avec Google » sous le formulaire visible et son lien de bascule, au premier temps seulement ; WhatsApp garde le seul
 * bouton plein. L'aide `googleHint` n'est que sous le formulaire WhatsApp (`emailHint` dit la même chose). Après un
 * refus, une annulation ou un échec chez Google, Better Auth revient ici avec `?error=…` : encadré sous la phrase
 * d'intro (jamais le code brut). Sans les clés, C6 reste comme au ticket 027-d (CA2).
 *
 * Ticket 027-x : ouvert par « Créer mon compte » de C3, le champ porte déjà le numéro de la réservation
 * (`readLoginPrefillPhone`). Le client peut le changer, et aucun code ne part sans son appui.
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

  const [t, tCode, tCommon, tBooking, tAccount, tProduct, tGoogle] = await Promise.all([
    getTranslations("clientLogin"),
    getTranslations("authCode"),
    getTranslations("common"),
    getTranslations("booking"),
    getTranslations("proAccount"),
    getTranslations("product"),
    getTranslations("authGoogle"),
  ]);
  const prefillPhone = await readLoginPrefillPhone();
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

  // Ticket 027-g : bloc Google et message d'un retour de Google en erreur.
  const isGoogleVisible = isClientGoogleLoginVisible(process.env);
  const googleError = isGoogleVisible
    ? googleLoginErrorOf(query[GOOGLE_ERROR_PARAM], DELETION_IN_PROGRESS_CODE)
    : null;
  const googleErrorText =
    googleError === "unverified"
      ? t("error.googleUnverified")
      : googleError === "deletionInProgress"
        ? tAccount("deletionInProgress")
        : googleError === "cancelled"
          ? t("error.googleCancelled")
          : null;
  const googleBlock = (hasHint: boolean) => (
    <div className="flex flex-col gap-3">
      <p className="flex items-center gap-3 text-text-muted before:h-px before:flex-1 before:bg-border after:h-px after:flex-1 after:bg-border">
        {t("or")}
      </p>
      <GoogleContinueForm
        action={clientGoogleSignInAction}
        label={tGoogle("continue")}
        hiddenFields={returnPath ? { [CLIENT_RETURN_PARAM]: returnPath } : {}}
        describedBy={hasHint ? GOOGLE_HINT_ID : undefined}
      />
      {hasHint ? (
        <p id={GOOGLE_HINT_ID} className="text-text-muted">
          {isolateName(t("googleHint"))}
        </p>
      ) : null}
    </div>
  );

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
            headingNotice={
              googleErrorText ? <Message variant="error">{isolateName(googleErrorText)}</Message> : null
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
            initialPhone={prefillPhone ? formatClientPhone(prefillPhone) : CLIENT_PHONE_INITIAL_VALUE}
            methodPaths={{
              whatsapp: clientLoginMethodPath("whatsapp", returnPath),
              email: clientLoginMethodPath("email", returnPath),
            }}
            hiddenFields={returnPath ? { [CLIENT_RETURN_PARAM]: returnPath } : {}}
            googleTrail={isGoogleVisible ? { whatsapp: googleBlock(true), email: googleBlock(false) } : null}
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
