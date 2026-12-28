import type { AppLocale } from "@rdv/i18n";
import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { Fragment, type ReactNode } from "react";
import { PRO_SETTINGS_PATH } from "../auth/paths";
import { ProductLogo } from "../components/product-logo";
import { BackIcon, CheckIcon, MailIcon } from "../components/ui/icons";
import { isolateLatin } from "../components/ui/isolated-latin";
import { ACCOUNT_DELETION_PATHS, LANDING_PATHS, isSearchIndexingEnabled, siteOrigin } from "../seo/site";
import { readPrivacySettings } from "../server/privacy-settings";
import { readSubscriptionConfig } from "../server/subscription-config";
import { privacyPathFromSettings, privacyPathOf } from "./privacy-links";
import { type PrivacyVariants, privacyVariants } from "./privacy-recipients";
import { PrivacyToc, type PrivacyTocItem } from "./privacy-toc";

type PrivacyTranslator = Awaited<ReturnType<typeof getTranslations<"privacy">>>;

/** Adresse du site de la CNDP, en lien sur le texte « cndp.ma » de `privacy.section.rights.cndp`. */
const CNDP_URL = "https://www.cndp.ma";
const CNDP_TEXT = "cndp.ma";

/** Repère remplacé par un élément (nom, adresse, numéro) dans une phrase traduite ; jamais affiché. */
const MARKER = "\u0000value\u0000";

const LINK_CLASSES =
  "font-semibold text-primary-text underline underline-offset-[3px] [overflow-wrap:anywhere]";

/** Parties de la page, dans l'ordre du CA2 ; l'identifiant est l'ancre du titre (`#responsable`…). */
const SECTION_IDS = {
  controller: "responsable",
  data: "donnees",
  purposes: "pourquoi",
  recipients: "destinataires",
  retention: "duree",
  rights: "droits",
  cookies: "cookies",
} as const;

type SectionKey = keyof typeof SECTION_IDS;

/** Destinataires, le professionnel en premier (maquette, critère 5). */
const RECIPIENTS = ["pro", "render", "meta", "livekit", "resend", "google", "push"] as const;

/** Éléments de chaque liste, dans l'ordre (une clé par élément : `.1`, `.2`…, fiche 037). */
const ONE_TO_THREE = ["1", "2", "3"] as const;
const ONE_TO_FOUR = ["1", "2", "3", "4"] as const;
const ONE_TO_FIVE = ["1", "2", "3", "4", "5"] as const;
const ONE_TO_SIX = ["1", "2", "3", "4", "5", "6"] as const;
const ONE_TO_SEVEN = ["1", "2", "3", "4", "5", "6", "7"] as const;
const LIST_ITEMS = {
  clientData: ONE_TO_FOUR,
  proData: ONE_TO_FIVE,
  neverKept: ONE_TO_THREE,
  purposes: ONE_TO_SEVEN,
  video: ONE_TO_THREE,
  retention: ONE_TO_SIX,
  cookies: ONE_TO_SIX,
} as const;

/**
 * Titre de l'onglet, adresse canonique (sans paramètre) et équivalents par langue de `/confidentialite` et
 * `/ar/confidentialite`. Ouverte aux moteurs de recherche en production (CA5), comme la page de présentation.
 */
export async function privacyMetadata(locale: AppLocale): Promise<Metadata> {
  const t = await getTranslations({ locale, namespace: "privacy" });
  const isIndexable = isSearchIndexingEnabled(process.env);
  return {
    metadataBase: new URL(siteOrigin(process.env)),
    title: t("pageTitle"),
    alternates: {
      canonical: privacyPathOf(locale),
      languages: { fr: privacyPathOf("fr"), ar: privacyPathOf("ar"), "x-default": privacyPathOf("fr") },
    },
    robots: isIndexable ? { index: true, follow: true } : { index: false, follow: false },
  };
}

/**
 * Page publique « Confidentialité » (ticket 037 ; maquette `confidentialite.md`, validée le 2026-12-19, décision
 * 52 ; textes exacts du PO dans la fiche). Exigée par Google Play (lien dans la fiche du Play Store et dans l'appli)
 * et demandée par la CNDP pour informer les personnes qui laissent leurs coordonnées. Identité du produit, sans
 * session, partagée par `/confidentialite` (français) et `/ar/confidentialite` (arabe), qui ont les mises en page
 * racines de la page de présentation.
 *
 * Ticket 059-o : lignes de l'abonnement dès que ses sept réglages sont complets, même avant la date d'ouverture.
 *
 * Rendue à chaque requête : le nom du responsable, l'adresse de contact et le récépissé de la CNDP sont des
 * réglages du site (`privacy-settings.ts`), jamais écrits dans le dépôt ; une valeur absente omet sa ligne.
 * Aucune action principale (page à lire, architecture 7.0) : uniquement des liens.
 *
 * `isFromSettings` (`?depuis=reglages`, ligne de P9) : « Retour aux réglages » à la place du logo, parce que dans
 * l'appli il n'y a pas de bouton « précédent ».
 */
export async function PrivacyPage({
  locale,
  isFromSettings,
}: {
  locale: AppLocale;
  isFromSettings: boolean;
}) {
  const [t, tCommon, tLanding, tProduct] = await Promise.all([
    getTranslations({ locale, namespace: "privacy" }),
    getTranslations({ locale, namespace: "common" }),
    getTranslations({ locale, namespace: "landing" }),
    getTranslations({ locale, namespace: "product" }),
  ]);
  const isArabic = locale === "ar";
  const otherLocale: AppLocale = isArabic ? "fr" : "ar";
  const settings = readPrivacySettings();
  // Tickets 027-g (CA10) et 027-x (CA8, CA9, CA12) : lignes du compte client et variantes, selon les interrupteurs.
  const variants = privacyVariants(process.env, readSubscriptionConfig());
  const { hasClientAccount, hasSubscription } = variants;
  const text = (value: string) => isolateLatin(value, isArabic);

  const tocItems: PrivacyTocItem[] = (Object.keys(SECTION_IDS) as SectionKey[]).map((key) => ({
    id: SECTION_IDS[key],
    label: t(`section.${key}.title`),
  }));

  const contactLink = settings.contactEmail ? (
    <bdi dir="ltr">
      <a href={`mailto:${settings.contactEmail}`} className={LINK_CLASSES}>
        {settings.contactEmail}
      </a>
    </bdi>
  ) : null;

  return (
    <>
      <a
        href="#contenu"
        className="sr-only z-10 rounded-control bg-surface px-4 py-3 font-semibold text-primary-text focus:not-sr-only focus:absolute focus:start-2 focus:top-2"
      >
        {tLanding("skipLink")}
      </a>

      <header className="border-b border-border">
        <div className="mx-auto flex max-w-[64rem] flex-wrap items-center gap-x-2 px-4 py-1.5 md:px-10 md:py-2.5">
          {isFromSettings ? (
            <a
              href={PRO_SETTINGS_PATH}
              className="me-auto inline-flex min-h-12 items-center gap-1.5 px-1 font-semibold text-primary-text underline underline-offset-[3px]"
            >
              <BackIcon className="rtl:-scale-x-100" />
              {t("backToSettings")}
            </a>
          ) : (
            <a
              href={LANDING_PATHS[locale]}
              aria-label={tLanding("logo.homeLabel")}
              className="me-auto inline-flex min-h-12 items-center text-[1.125rem] no-underline md:text-[1.25rem]"
            >
              <ProductLogo name={tProduct("name")} locale={locale} />
            </a>
          )}
          <a
            href={isFromSettings ? privacyPathFromSettings(otherLocale) : privacyPathOf(otherLocale)}
            lang={otherLocale}
            hrefLang={otherLocale}
            className="inline-flex min-h-12 items-center px-3 text-[0.9375rem] font-semibold text-text underline underline-offset-[3px]"
          >
            {tCommon(`language.${otherLocale}`)}
          </a>
        </div>
      </header>

      <main
        id="contenu"
        className="mx-auto flex w-full max-w-[64rem] flex-1 flex-col gap-8 px-5 pt-8 pb-12 md:px-10 md:pt-12 min-[56em]:grid min-[56em]:grid-cols-[15em_minmax(0,40em)] min-[56em]:grid-rows-[auto_1fr] min-[56em]:justify-center min-[56em]:gap-x-12 min-[56em]:gap-y-9"
      >
        <div className="flex flex-col gap-8 min-[56em]:col-start-2 min-[56em]:row-start-1">
          <div className="flex flex-col gap-3">
            <h1
              className={`font-heading font-semibold hyphens-auto ${
                isArabic
                  ? "text-[1.75rem] leading-[1.55] md:text-[2.25rem]"
                  : "text-[1.875rem] leading-[1.18] md:text-[2.375rem]"
              }`}
            >
              {t("title")}
            </h1>
            <p className="text-text-muted">{t("updatedAt", { date: t(variants.updatedOnKey) })}</p>
            <p className="md:text-[1.125rem]">{text(t("intro"))}</p>
          </div>

          <section
            aria-labelledby="en-bref"
            className="flex flex-col gap-3 rounded-card bg-primary-soft px-5 py-4.5"
          >
            <h2 id="en-bref" className="text-[1.0625rem] font-semibold">
              {t("summary.title")}
            </h2>
            <ul className="flex flex-col gap-2.5">
              {(["minimum", "noSale", "noRecording", "rights"] as const).map((key) => (
                <li key={key} className="flex items-start gap-2.5">
                  <CheckIcon className="mt-[0.2em] text-primary-text" />
                  <span>{t(`summary.${key}`)}</span>
                </li>
              ))}
            </ul>
          </section>
        </div>

        <div className="min-[56em]:col-start-1 min-[56em]:row-span-2 min-[56em]:row-start-1 min-[56em]:self-stretch">
          <PrivacyToc title={t("toc.title")} items={tocItems} />
        </div>

        <div className="flex min-w-0 flex-col gap-10 min-[56em]:col-start-2 min-[56em]:row-start-2">
          <Section id={SECTION_IDS.controller} title={t("section.controller.title")}>
            {settings.controllerName ? (
              <p data-privacy-controller="">
                {withValue(
                  t("section.controller.editor", { controllerName: MARKER }),
                  <bdi dir="auto">{settings.controllerName}</bdi>,
                  isArabic,
                )}
              </p>
            ) : null}
            {contactLink ? (
              <p>{withValue(t("section.controller.contact", { contact: MARKER }), contactLink, isArabic)}</p>
            ) : null}
            {settings.cndpReceipt ? (
              <p data-privacy-cndp="">
                {withValue(
                  t("section.controller.cndp", { cndpReceipt: MARKER }),
                  <bdi dir="ltr">{settings.cndpReceipt}</bdi>,
                  isArabic,
                )}
              </p>
            ) : null}
            <p>
              {text(t("section.controller.proRole.1"))} {text(t("section.controller.proRole.2"))}
            </p>
          </Section>

          <Section id={SECTION_IDS.data} title={t("section.data.title")}>
            <SubPart title={t("section.data.client.title")}>
              <Bullets
                items={[
                  ...LIST_ITEMS.clientData.map((n) => text(t(`section.data.client.${n}`))),
                  ...(hasClientAccount
                    ? [text(t("section.data.client.account")), text(t("section.data.client.accountLinks"))]
                    : []),
                ]}
              />
              <p className="text-text-muted">{t("section.data.client.required")}</p>
            </SubPart>
            <SubPart title={t("section.data.pro.title")}>
              <Bullets
                items={[
                  ...LIST_ITEMS.proData.map((n) =>
                    text(t(`section.data.pro.${n === "2" ? variants.proPhoneKey : n}`)),
                  ),
                  ...(hasSubscription
                    ? [text(t("section.data.pro.subscription")), text(t("section.data.pro.admin"))]
                    : []),
                ]}
              />
              <p className="text-text-muted">{t("section.data.pro.required")}</p>
            </SubPart>
            <SubPart title={t("section.data.never.title")}>
              <Bullets isHollow items={LIST_ITEMS.neverKept.map((n) => text(t(`section.data.never.${n}`)))} />
            </SubPart>
          </Section>

          <Section id={SECTION_IDS.purposes} title={t("section.purposes.title")}>
            <Bullets
              items={[
                ...LIST_ITEMS.purposes.map((n) => text(t(`section.purposes.${n}`))),
                ...(hasSubscription ? [text(t("section.purposes.subscription"))] : []),
              ]}
            />
          </Section>

          <Section id={SECTION_IDS.recipients} title={t("section.recipients.title")}>
            <Recipients t={t} text={text} variants={variants} />
            <div className="flex flex-col gap-2 rounded-card border border-border bg-surface px-4.5 py-4">
              <h3 className="text-[1.0625rem] font-semibold">{t("section.recipients.video.title")}</h3>
              <p>
                {LIST_ITEMS.video
                  .map((n) => t(`section.recipients.video.${n}`))
                  .map((sentence, index) => (
                    <Fragment key={sentence}>
                      {index > 0 ? " " : null}
                      {text(sentence)}
                    </Fragment>
                  ))}
              </p>
            </div>
            <p>{text(t("section.recipients.whatsappStatus"))}</p>
          </Section>

          <Section id={SECTION_IDS.retention} title={t("section.retention.title")}>
            <Bullets
              items={LIST_ITEMS.retention.flatMap((n) => {
                const key = n === "4" ? variants.loginCodesRetentionKey : n;
                const line = text(t(`section.retention.${key}`, { duration: tCommon("hostBackupDuration") }));
                if (n !== "2") return [line];
                // Le compte du client vient après celui du professionnel (fiche 027-c, recette PO, section 4). Entre les
                // deux, les paiements gardés : ils précisent « Tout est alors effacé » (ticket 059-o).
                return [
                  line,
                  ...(hasSubscription ? [text(t("section.retention.subscription"))] : []),
                  ...(hasClientAccount ? [text(t("section.retention.clientAccount"))] : []),
                ];
              })}
            />
          </Section>

          <Section id={SECTION_IDS.rights} title={t("section.rights.title")}>
            <p>{text(t("section.rights.intro"))}</p>
            <SubPart title={t("section.rights.client.title")}>
              <p>{text(t("section.rights.client.text"))}</p>
              {hasClientAccount ? <p>{text(t("section.rights.client.account"))}</p> : null}
            </SubPart>
            <SubPart title={t("section.rights.pro.title")}>
              <p>{text(t("section.rights.pro.text"))}</p>
              <p>
                <a
                  href={ACCOUNT_DELETION_PATHS[locale]}
                  className={`inline-flex min-h-12 items-center ${LINK_CLASSES}`}
                >
                  {t("section.rights.deletionLink")}
                </a>
              </p>
            </SubPart>
            {contactLink ? (
              <div className="flex items-start gap-2.5 rounded-card border border-border bg-surface px-4.5 py-4">
                <MailIcon className="mt-[0.2em] text-primary-text" />
                <p data-privacy-contact="">
                  {withValue(t("section.rights.contact", { contact: MARKER }), contactLink, isArabic)}
                </p>
              </div>
            ) : null}
            <p>
              {withValue(
                t("section.rights.cndp").replace(CNDP_TEXT, MARKER),
                <bdi dir="ltr">
                  <a href={CNDP_URL} className={LINK_CLASSES}>
                    {CNDP_TEXT}
                  </a>
                </bdi>,
                isArabic,
              )}
            </p>
          </Section>

          <Section id={SECTION_IDS.cookies} title={t("section.cookies.title")}>
            <p>{text(t("section.cookies.intro"))}</p>
            <Bullets
              items={[
                ...LIST_ITEMS.cookies.map((n) => text(t(`section.cookies.${n}`))),
                // Témoin `rdv_login_prefill`, posé seulement avec le compte client.
                ...(hasClientAccount ? [text(t("section.cookies.7"))] : []),
              ]}
            />
          </Section>
        </div>
      </main>

      <footer className="border-t border-border">
        <div className="mx-auto flex max-w-[64rem] flex-wrap items-center gap-x-5 px-5 pt-4 pb-6 text-[0.9375rem] md:px-10">
          <a
            href={ACCOUNT_DELETION_PATHS[locale]}
            className={`inline-flex min-h-12 items-center ${LINK_CLASSES}`}
          >
            {t("footer.deleteAccount")}
          </a>
          <a href={LANDING_PATHS[locale]} className={`inline-flex min-h-12 items-center ${LINK_CLASSES}`}>
            {t("footer.home")}
          </a>
          <span className="py-3 text-text-muted">{tProduct("name")}</span>
        </div>
      </footer>
    </>
  );
}

/** Destinataires : tableau sur ordinateur (≥ 56 em), une carte par destinataire (`dl`) sur téléphone. */
function Recipients({
  t,
  text,
  variants,
}: {
  t: PrivacyTranslator;
  text: (value: string) => ReactNode;
  /** Textes de Meta, Resend et Google selon les interrupteurs et l'abonnement (tickets 027-g, 027-x et 059-o). */
  variants: PrivacyVariants;
}) {
  const dataOf = (recipient: (typeof RECIPIENTS)[number]) => {
    switch (recipient) {
      case "meta":
        return t(`section.recipients.meta.${variants.metaDataKey}`);
      case "resend":
        return t(`section.recipients.resend.${variants.resendDataKey}`);
      case "google":
        return t(`section.recipients.google.${variants.googleDataKey}`);
      default:
        return t(`section.recipients.${recipient}.data`);
    }
  };
  return (
    <>
      <table className="hidden w-full border-separate border-spacing-0 overflow-hidden rounded-card border border-border bg-surface text-[0.9375rem] min-[56em]:table">
        <thead>
          <tr>
            {(["service", "data", "where"] as const).map((column) => (
              <th key={column} scope="col" className="bg-bg px-3.5 py-3 text-start align-top font-semibold">
                {t(`section.recipients.col.${column}`)}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {RECIPIENTS.map((recipient) => (
            <tr key={recipient}>
              <th
                scope="row"
                className="border-t border-border px-3.5 py-3 text-start align-top font-semibold"
              >
                {text(t(`section.recipients.${recipient}.name`))}
              </th>
              <td className="border-t border-border px-3.5 py-3 align-top">{text(dataOf(recipient))}</td>
              <td className="border-t border-border px-3.5 py-3 align-top text-text-muted">
                {text(t(`section.recipients.${recipient}.where`))}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      <ul className="flex flex-col gap-3 min-[56em]:hidden">
        {RECIPIENTS.map((recipient) => (
          <li key={recipient} className="rounded-card border border-border bg-surface px-4.5 py-4">
            <dl className="flex flex-col gap-1.5">
              <dt className="font-semibold">{text(t(`section.recipients.${recipient}.name`))}</dt>
              <dd>{text(dataOf(recipient))}</dd>
              <dd className="text-[0.9375rem] text-text-muted">
                {text(t(`section.recipients.${recipient}.where`))}
              </dd>
            </dl>
          </li>
        ))}
      </ul>
    </>
  );
}

function Section({ id, title, children }: { id: string; title: string; children: ReactNode }) {
  return (
    <section aria-labelledby={id} className="flex flex-col gap-4">
      <h2
        id={id}
        tabIndex={-1}
        className="scroll-mt-4 font-heading text-[1.375rem] leading-[1.3] font-semibold hyphens-auto focus:outline-none focus-visible:outline-2 md:text-[1.625rem] [html[lang=ar]_&]:leading-[1.6]"
      >
        {title}
      </h2>
      {children}
    </section>
  );
}

function SubPart({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-2">
      <h3 className="text-[1.0625rem] font-semibold">{title}</h3>
      {children}
    </div>
  );
}

function Bullets({ items, isHollow = false }: { items: ReactNode[]; isHollow?: boolean }) {
  return (
    <ul
      className={`flex flex-col gap-2 ps-6 marker:text-primary-text ${isHollow ? "list-[circle]" : "list-disc"}`}
    >
      {items.map((item, index) => (
        <li key={index}>{item}</li>
      ))}
    </ul>
  );
}

/** Remplace le repère d'une phrase par un élément (lien, nom isolé). */
function withValue(sentence: string, element: ReactNode, isArabic: boolean): ReactNode {
  const [before = "", after = ""] = sentence.split(MARKER);
  return (
    <>
      {isolateLatin(before, isArabic)}
      {element}
      {isolateLatin(after, isArabic)}
    </>
  );
}
