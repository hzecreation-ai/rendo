import type { AppLocale } from "@rdv/i18n";
import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import type { ReactNode } from "react";
import { PRO_LOGIN_PATH } from "../auth/paths";
import { ProductLogo } from "../components/product-logo";
import { linkInLocale } from "../landing/site-links";
import { privacyPathOf } from "../privacy/privacy-links";
import { readContactEmail } from "../server/contact-email";
import { areRemindersVisible, isClientAccountVisible } from "../server/feature-flags";
import { areTermsPublished } from "../terms/terms-links";
import { ACCOUNT_DELETION_PATHS, LANDING_PATHS, isSearchIndexingEnabled, siteOrigin } from "../seo/site";

/** Repère remplacé par l'adresse de contact dans `accountDeletion.noAccess.body` (rendue en lien). */
const CONTACT_MARKER = "\u0000contact\u0000";

/** Bouton principal « Se connecter » : un lien qui a l'allure du bouton principal (pilule prune), comme la présentation. */
const PRIMARY_LINK_CLASSES =
  "inline-flex min-h-13 w-full max-w-full items-center justify-center rounded-button bg-primary px-8 py-2 " +
  "text-center leading-tight font-semibold text-on-primary [overflow-wrap:anywhere] hover:bg-primary-hover " +
  "md:w-auto md:self-start";

/**
 * Titre de l'onglet, adresse canonique et équivalents par langue de `/suppression-compte` et `/ar/suppression-compte`.
 * Ouverte aux moteurs de recherche seulement en production, comme la page de présentation.
 */
export async function accountDeletionMetadata(locale: AppLocale): Promise<Metadata> {
  const t = await getTranslations({ locale, namespace: "accountDeletion" });
  const isIndexable = isSearchIndexingEnabled(process.env);
  return {
    metadataBase: new URL(siteOrigin(process.env)),
    title: t("pageTitle"),
    alternates: {
      canonical: ACCOUNT_DELETION_PATHS[locale],
      languages: {
        fr: ACCOUNT_DELETION_PATHS.fr,
        ar: ACCOUNT_DELETION_PATHS.ar,
        "x-default": ACCOUNT_DELETION_PATHS.fr,
      },
    },
    robots: isIndexable ? { index: true, follow: true } : { index: false, follow: false },
  };
}

/**
 * Page publique « Supprimer votre compte Rendo » (ticket 036, CA6 ; maquette `suppression-compte.md`, partie 2.1),
 * exigée par Google Play pour une appli où l'on crée un compte : elle explique comment supprimer son compte, même à
 * quelqu'un qui n'a plus l'appli. Identité du produit, sans session ; partagée par `/suppression-compte` (français)
 * et `/ar/suppression-compte` (arabe), qui ont les mises en page racines de la page de présentation.
 *
 * Quatre blocs (`h2`) : depuis Rendo (trois étapes avec les libellés exacts des écrans P9 et P11, et la seule action
 * « Se connecter » vers P1) ; ce qui se passe ensuite ; sans accès au compte (adresse \`CONTACT_EMAIL\`) ; pour les
 * clients. Rendue à chaque requête : l'adresse de contact et l'interrupteur `REMINDERS_VISIBLE` (ligne du message
 * d'annulation, S-046) sont des réglages du site, lus au moment de la requête.
 */
export async function AccountDeletionPage({ locale }: { locale: AppLocale }) {
  const [t, tCommon, tNav, tSettings, tAccount, tLanding, tProduct, tBooking, tClient] = await Promise.all([
    getTranslations({ locale, namespace: "accountDeletion" }),
    getTranslations({ locale, namespace: "common" }),
    getTranslations({ locale, namespace: "proNav" }),
    getTranslations({ locale, namespace: "proSettings" }),
    getTranslations({ locale, namespace: "proAccount" }),
    getTranslations({ locale, namespace: "landing" }),
    getTranslations({ locale, namespace: "product" }),
    getTranslations({ locale, namespace: "booking" }),
    getTranslations({ locale, namespace: "clientAppointments" }),
  ]);
  const otherLocale: AppLocale = locale === "fr" ? "ar" : "fr";
  const contactEmail = readContactEmail();
  const [beforeContact = "", afterContact = ""] = t("noAccess.body", { contact: CONTACT_MARKER }).split(
    CONTACT_MARKER,
  );

  return (
    <>
      <header className="border-b border-border">
        <div className="mx-auto flex max-w-[48rem] flex-wrap items-center gap-x-2 px-4 py-1.5 md:px-10 md:py-2.5">
          <a
            href={LANDING_PATHS[locale]}
            aria-label={tLanding("logo.homeLabel")}
            className="me-auto inline-flex min-h-12 items-center text-[1.125rem] no-underline md:text-[1.25rem]"
          >
            <ProductLogo name={tProduct("name")} locale={locale} />
          </a>
          <a
            href={ACCOUNT_DELETION_PATHS[otherLocale]}
            lang={otherLocale}
            hrefLang={otherLocale}
            className="inline-flex min-h-12 items-center px-3 text-[0.9375rem] font-semibold text-text underline underline-offset-[3px]"
          >
            {tCommon(`language.${otherLocale}`)}
          </a>
        </div>
      </header>

      <main className="mx-auto flex w-full max-w-[48rem] flex-1 flex-col gap-9 px-5 pt-8 pb-12 md:px-10 md:pt-12">
        <div className="flex flex-col gap-4">
          <h1
            className={`font-heading font-semibold hyphens-auto ${
              locale === "ar"
                ? "text-[1.75rem] leading-[1.55] md:text-[2.25rem]"
                : "text-[1.875rem] leading-[1.18] md:text-[2.375rem]"
            }`}
          >
            {t("title")}
          </h1>
          <p className="text-text-muted md:text-[1.125rem]">{t("intro")}</p>
        </div>

        <Block id="depuis-rendo" title={t("how.title")}>
          <ol className="flex list-decimal flex-col gap-2 ps-6 marker:font-semibold marker:text-primary-text">
            <li>{t("how.step1")}</li>
            <li>{t("how.step2", { settings: tNav("settings"), account: tSettings("account.label") })}</li>
            <li>{t("how.step3", { delete: tAccount("delete.action") })}</li>
          </ol>
          <a href={linkInLocale(locale, PRO_LOGIN_PATH)} className={PRIMARY_LINK_CLASSES}>
            {t("how.action")}
          </a>
        </Block>

        <Block id="ensuite" title={t("after.title")}>
          <ul className="flex list-disc flex-col gap-2 ps-6">
            <li>{t("after.cancel")}</li>
            {areRemindersVisible() ? <li data-after-message="">{t("after.message")}</li> : null}
            <li>{t("after.erase")}</li>
            {/* Paiements gardés sans le nom (ticket 059-p, CA6), dès que l'abonnement est réglé. */}
            {areTermsPublished() ? <li data-after-payments="">{t("after.payments")}</li> : null}
            <li>{t("after.backups", { duration: tCommon("hostBackupDuration") })}</li>
          </ul>
        </Block>

        <Block id="sans-acces" title={t("noAccess.title")}>
          {contactEmail ? (
            <p>
              {beforeContact}
              <bdi dir="ltr">
                <a
                  href={`mailto:${contactEmail}`}
                  className="font-semibold text-primary-text underline underline-offset-[3px] [overflow-wrap:anywhere]"
                >
                  {contactEmail}
                </a>
              </bdi>
              {afterContact}
            </p>
          ) : null}
        </Block>

        <Block id="clients" title={t("clients.title")}>
          <p>{t("clients.body")}</p>
          {/* Compte client (ticket 027-x, CA8), seulement quand il existe ; libellés exacts des écrans C1 et C7. */}
          {isClientAccountVisible() ? (
            <>
              <p>
                {t("clients.account", {
                  myAppointments: tBooking("footer.myAppointments"),
                  delete: tClient("deleteAccount"),
                })}
              </p>
              <p>{t("clients.accountEffect")}</p>
            </>
          ) : null}
        </Block>
      </main>

      <footer className="border-t border-border">
        <div className="mx-auto flex max-w-[48rem] flex-wrap items-center gap-x-5 px-5 pt-4 pb-6 text-[0.9375rem] text-text-muted md:px-10">
          {/* « Confidentialité » : lien du ticket 037 (CA3), vers la page dans la langue affichée. */}
          <a
            href={privacyPathOf(locale)}
            className="inline-flex min-h-12 items-center underline underline-offset-[3px]"
          >
            {tCommon("privacy")}
          </a>
        </div>
      </footer>
    </>
  );
}

function Block({ id, title, children }: { id: string; title: string; children: ReactNode }) {
  return (
    <section aria-labelledby={id} className="flex flex-col gap-4">
      <h2
        id={id}
        className="font-heading text-[1.375rem] leading-[1.3] font-semibold hyphens-auto md:text-[1.625rem] [html[lang=ar]_&]:leading-[1.6]"
      >
        {title}
      </h2>
      {children}
    </section>
  );
}
