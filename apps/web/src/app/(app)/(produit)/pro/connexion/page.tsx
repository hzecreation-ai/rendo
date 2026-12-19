import { findProAccountByUserId, getDb } from "@rdv/db";
import { type AppLocale, DEFAULT_LOCALE, isLocale } from "@rdv/i18n";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getLocale, getTranslations } from "next-intl/server";
import { PRO_LOGIN_PATH, homePathOf, isClientOnlyAccount } from "../../../../../auth/paths";
import {
  PRO_RETURN_PARAM,
  arrivalPathAfterLogin,
  proLoginPathWithReturn,
  safeProReturnPath,
} from "../../../../../auth/pro-return-path";
import { getSessionUser } from "../../../../../auth/server";
import { LanguageSwitcher } from "../../../../../components/ui/language-switcher";
import { INSTALLABLE_APP_METADATA } from "../../../../../installable/web-manifest";
import { privacyPathOf } from "../../../../../privacy/privacy-links";
import { readPhoneProofSettings } from "../../../../../server/pro-phone-proof";
import { type LoginLabels, LoginForm } from "./login-form";

/** Repère remplacé par l'adresse dans la phrase « Nous avons envoyé un code à {email}. ». */
const EMAIL_MARKER = "\u0000email\u0000";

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
 */
export default async function ProLoginPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const returnPath = safeProReturnPath((await searchParams)[PRO_RETURN_PARAM]);
  const user = await getSessionUser();
  if (user) {
    const db = getDb();
    const account = await findProAccountByUserId(db, user.id);
    // Ticket 027-a, CA4 : un compte seulement client voit le formulaire ; ailleurs, l'espace du professionnel.
    if (!account || !isClientOnlyAccount(account)) {
      redirect(
        arrivalPathAfterLogin(homePathOf(account, await readPhoneProofSettings(db, account)), returnPath),
      );
    }
  }

  const t = await getTranslations("proLogin");
  const tCommon = await getTranslations("common");
  const requestLocale = await getLocale();
  const locale: AppLocale = isLocale(requestLocale) ? requestLocale : DEFAULT_LOCALE;
  const tAccount = await getTranslations("proAccount");
  const [sentToBefore = "", sentToAfter = ""] = t("code.sentTo", { email: EMAIL_MARKER }).split(EMAIL_MARKER);

  const labels: LoginLabels = {
    title: t("title"),
    intro: t("intro"),
    emailLabel: t("emailLabel"),
    sendCode: t("sendCode"),
    sending: t("sending"),
    codeTitle: t("code.title"),
    sentToBefore,
    sentToAfter,
    codeHint: t("code.hint"),
    codeLabel: t("codeLabel"),
    validate: t("validate"),
    signingIn: t("signingIn"),
    resend: t("resend"),
    resent: t("resent"),
    changeEmail: t("changeEmail"),
    offline: tCommon("offline"),
    errors: {
      emptyEmail: t("error.emptyEmail"),
      invalidEmail: t("error.invalidEmail"),
      emptyCode: t("error.emptyCode"),
      wrongCode: t("error.wrongCode"),
      expiredCode: t("error.expiredCode"),
      tooManyAttempts: t("error.tooManyAttempts"),
      tooManyRequests: t("error.tooManyRequests"),
      sendFailed: t("error.sendFailed"),
      generic: tCommon("error.generic"),
      // Ticket 036 : connexion pendant l'heure d'effacement du compte.
      deletionInProgress: tAccount("deletionInProgress"),
    },
  };

  return (
    <div className="flex flex-1 flex-col min-[56em]:grid min-[56em]:grid-cols-[minmax(0,1fr)_minmax(0,34rem)]">
      {/* Sur ordinateur, colonne du produit ; sur téléphone, simple bandeau (nom et langue). */}
      <header className="flex flex-col gap-6 border-b border-border px-4 py-2 min-[56em]:border-e min-[56em]:border-b-0 min-[56em]:px-10 min-[56em]:pt-8 min-[56em]:pb-10">
        <div className="flex flex-wrap items-center justify-between gap-x-3">
          <p className="font-heading text-subtitle font-semibold min-[56em]:text-[1.25rem]">
            <bdi>Rendo</bdi>
          </p>
          <LanguageSwitcher returnTo={returnPath ? proLoginPathWithReturn(returnPath) : PRO_LOGIN_PATH} />
        </div>
        <div className="hidden flex-1 flex-col justify-end gap-6 min-[56em]:flex">
          <p className="max-w-[16ch] font-heading text-[2.25rem] leading-tight font-semibold">
            {t("sideTitle")}
          </p>
          <p className="max-w-[36ch] text-text-muted">{t("sideText")}</p>
        </div>
      </header>
      <main className="flex flex-1 flex-col gap-8 bg-surface px-5 pt-6 pb-8 min-[56em]:px-14 min-[56em]:pt-12">
        <LoginForm labels={labels} returnPath={returnPath} />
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
