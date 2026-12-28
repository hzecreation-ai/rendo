import type { AppLocale } from "@rdv/i18n";
import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { PRO_SUBSCRIPTION_PATH } from "../auth/paths";
import {
  Bullets,
  MARKER,
  READING_LINK_CLASSES,
  ReadingPageHeader,
  ReadingPageTitle,
  Section,
  Summary,
  withValue,
} from "../components/reading-page";
import { isolateLatin } from "../components/ui/isolated-latin";
import { privacyPathOf } from "../privacy/privacy-links";
import { ACCOUNT_DELETION_PATHS, LANDING_PATHS, isSearchIndexingEnabled, siteOrigin } from "../seo/site";
import { readPrivacySettings } from "../server/privacy-settings";
import { areTermsPublished, termsPathFromSubscription, termsPathOf } from "./terms-links";

const LINK_CLASSES = `inline-flex min-h-12 items-center ${READING_LINK_CLASSES}`;

/**
 * Adresse canonique sans paramètre ; ouverte aux moteurs de recherche en production, comme « Confidentialité ». Tant que
 * l'abonnement n'est pas réglé : celles de la page « introuvable ».
 */
export async function termsMetadata(locale: AppLocale): Promise<Metadata> {
  if (!areTermsPublished()) {
    const tNotFound = await getTranslations({ locale, namespace: "notFound" });
    return { title: tNotFound("metaTitle"), robots: { index: false, follow: false } };
  }
  const t = await getTranslations({ locale, namespace: "terms" });
  const isIndexable = isSearchIndexingEnabled(process.env);
  return {
    metadataBase: new URL(siteOrigin(process.env)),
    title: t("pageTitle"),
    alternates: {
      canonical: termsPathOf(locale),
      languages: { fr: termsPathOf("fr"), ar: termsPathOf("ar"), "x-default": termsPathOf("fr") },
    },
    robots: isIndexable ? { index: true, follow: true } : { index: false, follow: false },
  };
}

/**
 * Page publique « Conditions de l'abonnement » (ticket 059-p ; maquette `conditions-abonnement.md`, décision 61 ; textes
 * du PO, `docs/revues/2026-12-28-conditions-abonnement-po.md`). Page à lire, sans bouton.
 *
 * Elle s'ouvre aussi dans l'appli Android, où rien ne doit mener à un paiement : ni prix, ni consigne, et l'adresse de
 * contact est du texte, jamais un lien. Nom du vendeur et contact : réglages de « Confidentialité », jamais dans le
 * dépôt ; une valeur absente omet sa ligne, et la partie entière si les deux manquent.
 *
 * `isFromSubscription` (`?depuis=abonnement`) : « Retour à votre abonnement » à la place du logo.
 */
export async function TermsPage({
  locale,
  isFromSubscription,
}: {
  locale: AppLocale;
  isFromSubscription: boolean;
}) {
  const [t, tCommon, tPrivacy, tProduct] = await Promise.all([
    getTranslations({ locale, namespace: "terms" }),
    getTranslations({ locale, namespace: "common" }),
    getTranslations({ locale, namespace: "privacy" }),
    getTranslations({ locale, namespace: "product" }),
  ]);
  const isArabic = locale === "ar";
  const otherLocale: AppLocale = isArabic ? "fr" : "ar";
  const { controllerName: sellerName, contactEmail } = readPrivacySettings();
  const text = (value: string) => isolateLatin(value, isArabic);

  return (
    <>
      <ReadingPageHeader
        locale={locale}
        otherLanguageHref={
          isFromSubscription ? termsPathFromSubscription(otherLocale) : termsPathOf(otherLocale)
        }
        back={isFromSubscription ? { href: PRO_SUBSCRIPTION_PATH, label: t("backToSubscription") } : null}
      />

      <main
        id="contenu"
        className="mx-auto flex w-full max-w-[42.5rem] flex-1 flex-col gap-10 px-[min(1.25rem,20px)] pt-8 pb-12 md:pt-12"
      >
        <div className="flex flex-col gap-8">
          <div className="flex flex-col gap-3">
            <ReadingPageTitle locale={locale}>{t("title")}</ReadingPageTitle>
            <p className="text-text-muted">{t("updatedAt", { date: t("updatedOn") })}</p>
            <p className="md:text-[1.125rem]">{text(t("intro"))}</p>
          </div>
          <Summary
            title={t("summary.title")}
            items={(["trial", "noRenewal", "kept"] as const).map((key) => t(`summary.${key}`))}
          />
        </div>

        {sellerName || contactEmail ? (
          <Section id="vendeur" title={t("section.seller.title")}>
            {sellerName ? (
              <p>
                {withValue(
                  t("section.seller.name", { sellerName: MARKER }),
                  <bdi dir="auto">{sellerName}</bdi>,
                  isArabic,
                )}
              </p>
            ) : null}
            {contactEmail ? (
              <p>
                {withValue(
                  t("section.seller.contact", { contact: MARKER }),
                  <bdi dir="ltr">{contactEmail}</bdi>,
                  isArabic,
                )}
              </p>
            ) : null}
          </Section>
        ) : null}

        <Section id="essai" title={t("section.trial.title")}>
          {(["duration", "start", "payEarly"] as const).map((key) => (
            <p key={key}>{text(t(`section.trial.${key}`))}</p>
          ))}
        </Section>

        <Section id="formules" title={t("section.plans.title")}>
          <Bullets items={[t("section.plans.basic"), t("section.plans.video")]} />
          {(["duration", "method", "prices", "receipt", "acceptance"] as const).map((key) => (
            <p key={key}>{text(t(`section.plans.${key}`))}</p>
          ))}
        </Section>

        <Section id="fin" title={t("section.end.title")}>
          {(["grace", "stopped", "kept", "paidInTime", "paidLate"] as const).map((key) => (
            <p key={key}>{text(t(`section.end.${key}`))}</p>
          ))}
        </Section>

        <Section id="changer" title={t("section.change.title")}>
          {(["next", "late", "addVideo", "addVideoPrice", "ranges"] as const).map((key) => (
            <p key={key}>{text(t(`section.change.${key}`))}</p>
          ))}
          {/* Un seul paragraphe : la seconde phrase explique la première (maquette, partie 3). */}
          <p>
            {t("section.change.booked")} {t("section.change.bookingDay")}
          </p>
        </Section>

        <Section id="arreter" title={t("section.stop.title")}>
          {(["byYou", "noRefund", "mistake", "ourStop", "byUs"] as const).map((key) => (
            <p key={key}>{text(t(`section.stop.${key}`))}</p>
          ))}
        </Section>

        <Section id="supprimer" title={t("section.delete.title")}>
          <p>{t("section.delete.effect")}</p>
          <p>{t("section.delete.payments")}</p>
          <p>
            <a href={ACCOUNT_DELETION_PATHS[locale]} className={LINK_CLASSES}>
              {t("section.delete.link")}
            </a>
          </p>
        </Section>

        <Section id="changements" title={t("section.updates.title")}>
          {(["price", "notice", "terms", "videoAddOn"] as const).map((key) => (
            <p key={key}>{text(t(`section.updates.${key}`))}</p>
          ))}
        </Section>
      </main>

      <footer className="border-t border-border">
        <div className="mx-auto flex max-w-[64rem] flex-wrap items-center gap-x-5 px-5 pt-4 pb-6 text-[0.9375rem] md:px-10">
          <a href={privacyPathOf(locale)} className={LINK_CLASSES}>
            {tCommon("privacy")}
          </a>
          <a href={LANDING_PATHS[locale]} className={LINK_CLASSES}>
            {tPrivacy("footer.home")}
          </a>
          <span className="py-3 text-text-muted">{tProduct("name")}</span>
        </div>
      </footer>
    </>
  );
}
