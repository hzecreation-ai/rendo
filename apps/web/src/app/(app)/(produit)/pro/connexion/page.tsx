import { findProAccountByUserId, getDb } from "@rdv/db";
import { type AppLocale, DEFAULT_LOCALE, isLocale } from "@rdv/i18n";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getLocale, getTranslations } from "next-intl/server";
import type { WhatsAppCodeLabels } from "../../../../../auth-code/whatsapp-code-form";
import { DELETION_IN_PROGRESS_CODE } from "../../../../../auth/auth";
import { GOOGLE_ERROR_PARAM, googleLoginErrorOf, isGoogleLoginAvailable } from "../../../../../auth/google";
import { homePathOf, isClientOnlyAccount } from "../../../../../auth/paths";
import {
  PRO_LOGIN_METHOD_PARAM,
  PRO_RETURN_PARAM,
  arrivalPathAfterLogin,
  parseProLoginMethod,
  proLoginMethodPath,
  safeProReturnPath,
} from "../../../../../auth/pro-return-path";
import { getSessionUser } from "../../../../../auth/server";
import { GoogleContinueForm } from "../../../../../components/google-continue-form";
import { isolateLatin } from "../../../../../components/ui/isolated-latin";
import { isolateName } from "../../../../../components/ui/isolated-name";
import { LanguageSwitcher } from "../../../../../components/ui/language-switcher";
import { Message } from "../../../../../components/ui/message";
import { INSTALLABLE_APP_METADATA } from "../../../../../installable/web-manifest";
import { privacyPathOf } from "../../../../../privacy/privacy-links";
import { isProWhatsAppLoginVisible } from "../../../../../server/feature-flags";
import { readPhoneProofSettings } from "../../../../../server/pro-phone-proof";
import { readSubscriptionConfig } from "../../../../../server/subscription-config";
import { proGoogleSignInAction } from "./actions";
import { type LoginLabels, LoginForm } from "./login-form";
import { ProLoginMethods } from "./pro-login-methods";

/** Repères remplacés par l'adresse ou le numéro dans les phrases « Nous avons envoyé un code … ». */
const EMAIL_MARKER = "\u0000email\u0000";
const PHONE_MARKER = "\u0000phone\u0000";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("proLogin");
  // Site installable (ticket 023) : P1 fait partie des pages d'où l'on peut installer Rendo.
  return {
    title: `${t("title")} · Rendo`,
    robots: { index: false, follow: false },
    ...INSTALLABLE_APP_METADATA,
  };
}

/**
 * Écran P1 : connexion et inscription du professionnel (ticket 008 ; maquette `p1-connexion.md`).
 * Un professionnel déjà connecté va directement dans son espace (CA4) : la page de présentation, identique
 * pour tous, mène ici. Ticket 024 : `?retour=/pro/…` (appui sur une notification) le mène, connecté ou une fois
 * connecté, à cette adresse de son espace plutôt qu'à l'agenda.
 *
 * Identité du produit (`brand`, ADR 007 et décision 19.2), avec ou sans session : posée par la mise en page des
 * pages du produit (`(produit)/layout.tsx`, ticket 032-b), jamais un thème de professionnel. Aucun texte sur les
 * thèmes (décision 21).
 *
 * Ticket 040-b : textes du code repris du jeu commun `authCode.*` (fiche 027-a). Interrupteur
 * `PRO_WHATSAPP_LOGIN_VISIBLE` allumé : le code peut aussi arriver sur WhatsApp (`ProLoginMethods`, e-mail par défaut,
 * `?moyen=whatsapp` pour le numéro) ; un compte ouvert par son numéro va lui aussi dans son espace (P2 tant que la
 * mise en route n'est pas finie), comme un compte ouvert par son adresse (décision 34).
 *
 * Ticket 013 : avec les clés Google (`isGoogleLoginAvailable`), « Continuer avec Google » est l'action principale,
 * avant le séparateur « ou » et le formulaire du code ; sans elles, P1 reste comme au ticket 008 (CA4). Après un
 * refus, une annulation ou un échec chez Google, Better Auth revient ici avec `?error=…` : encadré d'erreur au-dessus
 * du bouton (jamais le code brut).
 *
 * Ticket 059-o : une fois l'abonnement ouvert, une phrase annonce l'essai gratuit, sans prix ni lien.
 */
export default async function ProLoginPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const query = await searchParams;
  const returnPath = safeProReturnPath(query[PRO_RETURN_PARAM]);
  const isWhatsAppVisible = isProWhatsAppLoginVisible();
  const user = await getSessionUser();
  if (user) {
    const db = getDb();
    const account = await findProAccountByUserId(db, user.id);
    // Ticket 027-a, CA4 : un compte seulement client voit le formulaire ; ailleurs, l'espace du professionnel.
    // Ticket 040-b, CA7 : interrupteur allumé, un compte ouvert par son numéro entre aussi dans son espace (P2).
    if (!account || !isClientOnlyAccount(account) || isWhatsAppVisible) {
      redirect(
        arrivalPathAfterLogin(homePathOf(account, await readPhoneProofSettings(db, account)), returnPath),
      );
    }
  }

  const [t, tCode, tCommon, tAccount, tProfile, tGoogle, requestLocale] = await Promise.all([
    getTranslations("proLogin"),
    getTranslations("authCode"),
    getTranslations("common"),
    getTranslations("proAccount"),
    getTranslations("proProfile"),
    getTranslations("authGoogle"),
    getLocale(),
  ]);
  const locale: AppLocale = isLocale(requestLocale) ? requestLocale : DEFAULT_LOCALE;
  const [sentToBefore = "", sentToAfter = ""] = tCode("sentToEmail", { email: EMAIL_MARKER }).split(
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
    // Ticket 036 : connexion pendant l'heure d'effacement du compte.
    deletionInProgress: tAccount("deletionInProgress"),
  };

  const labels: LoginLabels = {
    title: t("title"),
    intro: t("intro"),
    emailLabel: tCode("emailLabel"),
    sendCode: tCode("sendEmail"),
    sending: tCode("sending"),
    codeTitle: tCode("title"),
    sentToBefore,
    sentToAfter,
    codeHint: tCode("hintEmail"),
    codeLabel: tCode("label"),
    validate: tCode("submit"),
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

  function whatsAppLabels(): WhatsAppCodeLabels {
    const [phoneBefore = "", phoneAfter = ""] = tCode("sentToPhone", { phone: PHONE_MARKER }).split(
      PHONE_MARKER,
    );
    return {
      phoneLabel: tCode("phoneLabel"),
      phoneHint: t("phoneHint"),
      send: tCode("sendWhatsApp"),
      sending: tCode("sending"),
      codeTitle: tCode("title"),
      sentToBefore: phoneBefore,
      sentToAfter: phoneAfter,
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
        // Forme du numéro : les messages de P2 (ticket 009), mêmes règles (`parseProMobile`).
        invalidPhone: tProfile("error.invalidPhone"),
        notMoroccanMobile: tProfile("error.notMoroccanMobile"),
        noWhatsApp: tCode("error.noWhatsApp"),
        codesPaused: tCode("error.codesPausedUseEmail"),
        // Jamais à la connexion (ajout du numéro seulement) ; texte commun pour un tableau complet.
        phoneTaken: tCode("error.phoneTaken"),
      },
    };
  }

  const initialMethod = parseProLoginMethod(query[PRO_LOGIN_METHOD_PARAM], isWhatsAppVisible);
  // Sans césure automatique (revue + QA du ticket 008, reprise au ticket 013) : même titre que le formulaire e-mail.
  const titleClasses =
    "font-heading text-title leading-tight font-semibold [overflow-wrap:anywhere] min-[56em]:text-title-lg";

  // Ticket 013 : bloc Google (bouton, puis « ou ») au premier temps des formulaires de code. BUG-029 : l'encadré
  // d'erreur est à part, pour n'être rendu qu'une fois (avec le formulaire d'arrivée), comme sur C6.
  const isGoogleAvailable = isGoogleLoginAvailable(process.env);
  const googleError = isGoogleAvailable
    ? googleLoginErrorOf(query[GOOGLE_ERROR_PARAM], DELETION_IN_PROGRESS_CODE)
    : null;
  const googleNotice = googleError ? (
    <Message variant="error">
      {googleError === "deletionInProgress"
        ? tAccount("deletionInProgress")
        : // Adresse non confirmée par Google : cas rare, même message côté professionnel (décision du PO du
          // 2026-12-23).
          isolateName(t("error.googleCancelled"))}
    </Message>
  ) : null;
  const googleLead = isGoogleAvailable ? (
    <>
      <GoogleContinueForm
        action={proGoogleSignInAction}
        label={tGoogle("continue")}
        hiddenFields={returnPath ? { [PRO_RETURN_PARAM]: returnPath } : {}}
      />
      <p className="flex items-center gap-3 text-text-muted before:h-px before:flex-1 before:bg-border after:h-px after:flex-1 after:bg-border">
        {t("orEmail")}
      </p>
    </>
  ) : null;

  const trialNotice = readSubscriptionConfig().isOpen ? (
    <p data-trial-notice="">{isolateLatin(t("trialNotice"), locale === "ar")}</p>
  ) : null;

  return (
    <div className="flex flex-1 flex-col min-[56em]:grid min-[56em]:grid-cols-[minmax(0,1fr)_minmax(0,34rem)]">
      {/* Sur ordinateur, colonne du produit ; sur téléphone, simple bandeau (nom et langue). */}
      <header className="flex flex-col gap-6 border-b border-border px-4 py-2 min-[56em]:border-e min-[56em]:border-b-0 min-[56em]:px-10 min-[56em]:pt-8 min-[56em]:pb-10">
        <div className="flex flex-wrap items-center justify-between gap-x-3">
          <p className="font-heading text-subtitle font-semibold min-[56em]:text-[1.25rem]">
            <bdi>Rendo</bdi>
          </p>
          <LanguageSwitcher returnTo={proLoginMethodPath(initialMethod, returnPath)} />
        </div>
        <div className="hidden flex-1 flex-col justify-end gap-6 min-[56em]:flex">
          <p className="max-w-[16ch] font-heading text-[2.25rem] leading-tight font-semibold">
            {t("sideTitle")}
          </p>
          <p className="max-w-[36ch] text-text-muted">{t("sideText")}</p>
        </div>
      </header>
      <main className="flex flex-1 flex-col gap-8 bg-surface px-[min(1.25rem,20px)] pt-6 pb-8 min-[56em]:px-14 min-[56em]:pt-12">
        {isWhatsAppVisible ? (
          <ProLoginMethods
            initialMethod={initialMethod}
            heading={
              <>
                <h1 className={titleClasses}>{t("title")}</h1>
                <p className="text-text-muted">{t("intro")}</p>
              </>
            }
            notice={trialNotice}
            emailLabels={labels}
            whatsAppLabels={whatsAppLabels()}
            switchLabels={{
              useEmail: tCode("useEmail"),
              useWhatsApp: tCode("useWhatsApp"),
              notReceivedUseEmail: tCode("notReceivedUseEmail"),
              switchedToEmail: tCode("switchedToEmail"),
              switchedToWhatsApp: tCode("switchedToWhatsApp"),
            }}
            methodPaths={{
              email: proLoginMethodPath("email", returnPath),
              whatsapp: proLoginMethodPath("whatsapp", returnPath),
            }}
            returnPath={returnPath}
            lead={googleLead}
            leadNotice={googleNotice}
          />
        ) : (
          <LoginForm
            labels={labels}
            emailStepNotice={trialNotice}
            returnPath={returnPath}
            emailStepLead={
              googleLead ? (
                <>
                  {googleNotice}
                  {googleLead}
                </>
              ) : null
            }
            sendVariant={googleLead ? "secondary" : "primary"}
          />
        )}
        {/* Pied de P1 (maquette p1-connexion.md) : lien « Confidentialité » du ticket 037 (CA3). */}
        <div className="mt-auto flex flex-wrap gap-x-4 border-t border-border pt-2">
          <a
            href={privacyPathOf(locale)}
            className="inline-flex min-h-12 items-center text-text-muted underline underline-offset-3"
          >
            {tCommon("privacy")}
          </a>
        </div>
      </main>
    </div>
  );
}
