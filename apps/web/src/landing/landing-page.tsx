import type { AppLocale } from "@rdv/i18n";
import { getTranslations } from "next-intl/server";
import type { ReactNode } from "react";
import { PRO_LOGIN_PATH } from "../auth/paths";
import {
  CalendarIcon,
  GlobeIcon,
  LinkIcon,
  ListIcon,
  MessageCheckIcon,
  PersonIcon,
  PinIcon,
  VideoIcon,
} from "../components/ui/icons";
import { ProductLogo } from "../components/product-logo";
import { LANDING_PATHS, PRIVACY_PATHS } from "../seo/site";
import { termsPathOf } from "../terms/terms-links";
import { linkInLocale } from "./site-links";

type LandingTranslator = Awaited<ReturnType<typeof getTranslations<"landing">>>;

/** Bouton principal « Créer votre compte » : un lien qui a l'allure du bouton principal (pilule prune). */
const PRIMARY_LINK_CLASSES =
  "inline-flex min-h-14 max-w-full items-center justify-center rounded-button bg-primary px-8 py-2 " +
  "text-center text-[1.0625rem] leading-tight font-semibold text-on-primary [overflow-wrap:anywhere] " +
  "hover:bg-primary-hover";

/** Lien d'appoint, souligné, de 48 px de haut au moins. */
const TEXT_LINK_CLASSES =
  "inline-flex min-h-12 items-center px-1 font-semibold text-primary-text underline underline-offset-[3px]";

/**
 * Page de présentation du produit (ticket 033 ; maquette `docs/design/maquettes/page-de-presentation.md`),
 * partagée par `/` (français) et `/ar` (arabe). Composant serveur, sans aucun script ni donnée : la page est
 * rendue à l'avance et identique pour tous (ADR 007). Elle présente l'outil lui-même : ni thèmes, ni prix,
 * ni témoignage, ni chiffre.
 *
 * Une seule action principale, « Créer votre compte » (en haut et en bas : la même action) → P1, qui envoie un
 * professionnel déjà connecté dans son espace. Les liens vers le reste du site passent par `/langue` avec la
 * langue de la page ; le lien de langue mène directement à l'autre adresse (`/` ↔ `/ar`).
 *
 * `hasTermsLink` : variante avec le lien « Conditions de l'abonnement » au pied (ticket 059-p, `landing-variant.ts`).
 */
export async function LandingPage({
  locale,
  hasTermsLink = false,
}: {
  locale: AppLocale;
  hasTermsLink?: boolean;
}) {
  const t = await getTranslations({ locale, namespace: "landing" });
  const tCommon = await getTranslations({ locale, namespace: "common" });
  const productName = (await getTranslations({ locale, namespace: "product" }))("name");
  const otherLocale: AppLocale = locale === "fr" ? "ar" : "fr";
  const loginHref = linkInLocale(locale, PRO_LOGIN_PATH);
  const isArabic = locale === "ar";

  const languageLink = (className: string) => (
    <a
      href={LANDING_PATHS[otherLocale]}
      lang={otherLocale}
      hrefLang={otherLocale}
      className={`inline-flex min-h-12 items-center px-3 underline underline-offset-[3px] ${className}`}
    >
      {tCommon(`language.${otherLocale}`)}
    </a>
  );

  return (
    <>
      <a
        href="#contenu"
        className="sr-only z-10 rounded-control bg-surface px-4 py-3 font-semibold text-primary-text focus:not-sr-only focus:absolute focus:start-2 focus:top-2"
      >
        {t("skipLink")}
      </a>

      <header className="border-b border-border">
        <div className="mx-auto flex max-w-[75rem] flex-wrap items-center gap-x-2 px-4 py-1.5 md:px-10 md:py-2.5">
          <Logo
            t={t}
            name={productName}
            locale={locale}
            href={LANDING_PATHS[locale]}
            className="me-auto text-[1.125rem] md:text-[1.25rem]"
          />
          <nav aria-label={t("nav.label")} className="flex flex-wrap items-center gap-1">
            {languageLink("text-[0.9375rem] font-semibold text-text")}
            <a
              href={loginHref}
              className="inline-flex min-h-12 items-center rounded-button border-[1.5px] border-text px-4 text-[0.9375rem] font-semibold text-text hover:bg-primary-soft"
            >
              {t("nav.login")}
            </a>
          </nav>
        </div>
      </header>

      <main id="contenu" tabIndex={-1} className="flex-1 outline-none">
        <div className="mx-auto max-w-[75rem]">
          <section className="grid grid-cols-[minmax(0,1fr)] items-center gap-8 px-5 pt-7 pb-2 md:px-10 md:pt-16 md:pb-12 lg:grid-cols-[minmax(0,1fr)_29rem] lg:gap-12">
            <div>
              <p className="mb-[18px] flex items-center gap-2.5 text-[0.9375rem] font-semibold text-text-muted before:h-0.5 before:w-7 before:flex-none before:bg-primary">
                {/* Le texte peut passer à la ligne, et couper un mot trop long pour 320 px à 200 %. */}
                <span className="min-w-0 hyphens-auto [overflow-wrap:anywhere]">{t("hero.kicker")}</span>
              </p>
              <h1
                className={`mb-5 font-heading font-semibold hyphens-auto [overflow-wrap:anywhere] ${
                  isArabic
                    ? "text-[1.75rem] leading-[1.55] md:text-[2.75rem] md:leading-[1.5]"
                    : "text-[1.875rem] leading-[1.18] tracking-[-0.01em] md:text-[2.875rem] md:leading-[1.12]"
                }`}
              >
                {t("hero.title")}
              </h1>
              <p className="mb-5 max-w-[46ch] text-text-muted md:mb-7 md:text-[1.1875rem]">
                {t("hero.subtitle")}
              </p>
              <div className="flex flex-col gap-x-6 gap-y-1 md:flex-row md:flex-wrap md:items-center">
                <a href={loginHref} className={`${PRIMARY_LINK_CLASSES} w-full md:w-auto`}>
                  {t("cta.createAccount")}
                </a>
                <p className="text-center text-[0.9375rem] text-text-muted md:text-start">
                  {t("cta.alreadyAccount")}{" "}
                  <a href={loginHref} className={TEXT_LINK_CLASSES}>
                    {t("nav.login")}
                  </a>
                </p>
              </div>
            </div>
            <BookingExample t={t} />
          </section>

          <ul className="grid gap-3.5 px-5 pt-3 pb-7 md:grid-cols-3 md:gap-6 md:border-t md:border-border md:px-10 md:pt-6 md:pb-10">
            <IconItem icon={<LinkIcon className="mt-0.5 text-primary" />}>
              {t("section.points.link")}
            </IconItem>
            <IconItem icon={<MessageCheckIcon className="mt-0.5 text-primary" />}>
              {t("section.points.reminder")}
            </IconItem>
            <IconItem icon={<VideoIcon className="mt-0.5 text-primary" />}>
              {t("section.points.video")}
            </IconItem>
          </ul>

          <section aria-labelledby="etapes" className="border-t border-border px-5 py-9 md:px-10 md:py-14">
            <SectionTitle id="etapes">{t("section.steps.title")}</SectionTitle>
            <ol className="grid gap-5 md:grid-cols-3 md:gap-8">
              {(["1", "2", "3"] as const).map((step) => (
                <li key={step} className="flex flex-col gap-2 border-s border-primary ps-5">
                  <span
                    aria-hidden="true"
                    className="font-heading text-[2.5rem] leading-none font-semibold text-primary"
                  >
                    {step}
                  </span>
                  <h3 className="text-[1.125rem] font-semibold">{t(`section.steps.${step}.title`)}</h3>
                  <p className="text-text-muted">{t(`section.steps.${step}.text`)}</p>
                </li>
              ))}
            </ol>
          </section>

          <section
            aria-labelledby="clients"
            className="grid grid-cols-[minmax(0,1fr)] items-center gap-6 border-t border-border px-5 py-9 md:px-10 md:py-14 lg:grid-cols-[minmax(0,1fr)_23.75rem] lg:gap-12"
          >
            <div>
              <SectionTitle id="clients">{t("section.clients.title")}</SectionTitle>
              <ul className="flex flex-col gap-[18px]">
                <IconItem icon={<PersonIcon className="mt-0.5 text-primary" />}>
                  {t("section.clients.noAccount")}
                </IconItem>
                <IconItem icon={<MessageCheckIcon className="mt-0.5 text-primary" />}>
                  {t("section.clients.reminders")}
                </IconItem>
                <IconItem icon={<VideoIcon className="mt-0.5 text-primary" />}>
                  {t("section.clients.video")}
                </IconItem>
              </ul>
            </div>
            <div>
              <div role="img" aria-label={t("section.clients.exampleAlt")}>
                <Reminder
                  label={t("section.clients.exampleLabel")}
                  text={t("section.clients.exampleText")}
                  choices={[t("example.confirm"), t("example.cancel")]}
                  wideChoice={t("section.clients.exampleJoin")}
                  className="w-full max-w-[22.5rem]"
                />
              </div>
              <p className="mt-3 text-[0.875rem] text-text-muted">{t("section.clients.exampleNote")}</p>
            </div>
          </section>

          <section aria-labelledby="tout" className="border-t border-border px-5 py-9 md:px-10 md:py-14">
            <SectionTitle id="tout">{t("section.all.title")}</SectionTitle>
            <ul className="grid gap-5 md:grid-cols-3 md:gap-6">
              {[
                { icon: <CalendarIcon className="text-primary" />, text: t("section.all.agenda") },
                { icon: <ListIcon className="text-primary" />, text: t("section.all.history") },
                { icon: <GlobeIcon className="text-primary" />, text: t("section.all.languages") },
              ].map(({ icon, text }) => (
                <li
                  key={text}
                  className="flex flex-col gap-2.5 rounded-card border border-border bg-surface p-5"
                >
                  {icon}
                  <span>{text}</span>
                </li>
              ))}
            </ul>
          </section>
        </div>

        <section aria-labelledby="final" className="bg-primary-soft">
          <div className="mx-auto flex max-w-[75rem] flex-col items-start gap-5 px-5 py-9 md:px-10 md:py-14">
            <SectionTitle id="final" className="mb-0">
              {t("final.title")}
            </SectionTitle>
            <a href={loginHref} className={`${PRIMARY_LINK_CLASSES} w-full md:w-auto`}>
              {t("cta.createAccount")}
            </a>
          </div>
        </section>
      </main>

      <footer className="border-t border-border">
        <div className="mx-auto flex max-w-[75rem] flex-wrap items-center gap-x-5 gap-y-2 px-5 pt-4 pb-6 text-[0.9375rem] md:px-10 md:pt-5 md:pb-7">
          <Logo t={t} name={productName} locale={locale} href={LANDING_PATHS[locale]} className="me-auto" />
          {/* Ticket 037 (CA3) : lien direct vers la page dans la langue de la présentation. */}
          <a
            href={PRIVACY_PATHS[locale]}
            className="inline-flex min-h-12 items-center px-1 text-text-muted underline underline-offset-[3px]"
          >
            {tCommon("privacy")}
          </a>
          {hasTermsLink ? (
            <a
              href={termsPathOf(locale)}
              className="inline-flex min-h-12 items-center px-1 text-text-muted underline underline-offset-[3px]"
            >
              {tCommon("terms")}
            </a>
          ) : null}
          <a
            href={loginHref}
            className="inline-flex min-h-12 items-center px-1 text-text-muted underline underline-offset-[3px]"
          >
            {t("nav.login")}
          </a>
          {languageLink("px-1 text-text-muted")}
        </div>
      </footer>
    </>
  );
}

/**
 * Logo de l'en-tête et du pied de page : lien vers l'accueil, annoncé « Rendo, accueil » (logo.md, CA1). Même
 * composant que l'espace du professionnel (`ProductLogo`, BUG-005).
 */
function Logo({
  t,
  name,
  locale,
  href,
  className,
}: {
  t: LandingTranslator;
  name: string;
  locale: AppLocale;
  href: string;
  className?: string;
}) {
  return (
    <a
      href={href}
      aria-label={t("logo.homeLabel")}
      className={`inline-flex min-h-12 items-center no-underline ${className ?? ""}`}
    >
      <ProductLogo name={name} locale={locale} />
    </a>
  );
}

function SectionTitle({ id, className, children }: { id: string; className?: string; children: ReactNode }) {
  return (
    <h2
      id={id}
      className={`max-w-[24ch] font-heading hyphens-auto [overflow-wrap:anywhere] text-[1.5rem] leading-[1.25] font-semibold md:text-[2rem] [html[lang=ar]_&]:leading-[1.6] ${
        className ?? "mb-5 md:mb-7"
      }`}
    >
      {children}
    </h2>
  );
}

function IconItem({ icon, children }: { icon: ReactNode; children: ReactNode }) {
  return (
    <li className="flex items-start gap-3">
      {icon}
      <span>{children}</span>
    </li>
  );
}

/**
 * Exemple de rappel sur WhatsApp (dessiné en HTML et CSS, pas en image). Les « boutons » ne sont que du texte :
 * rien n'est cliquable ni focalisable. Il est toujours placé dans un élément `role="img"` qui le décrit.
 * Ticket 043 : `overflow-wrap: break-word` sur les boutons, à la place du `anywhere` hérité, pour qu'un mot
 * (« الموعد ») ne soit jamais coupé au milieu à 320 px avec la police agrandie : le bouton passe à la ligne.
 */
function Reminder({
  label,
  text,
  choices,
  wideChoice,
  className,
}: {
  label: string;
  text: string;
  choices: string[];
  wideChoice?: string;
  className?: string;
}) {
  return (
    <div
      className={`rounded-[1em] border border-border bg-surface px-[1em] py-[0.875em] text-[0.9375em] leading-[1.45] text-text shadow-card ${className ?? ""}`}
    >
      <div className="mb-[0.25em] text-[0.8125em] font-semibold text-text-muted">{label}</div>
      <div>{text}</div>
      <div className="mt-[0.6em] flex flex-wrap gap-x-[0.5em]">
        {choices.map((choice) => (
          <span
            key={choice}
            className="flex-[1_1_30%] border-t border-border pt-[0.5em] text-center font-semibold [overflow-wrap:break-word]"
          >
            {choice}
          </span>
        ))}
        {wideChoice ? (
          <span className="mt-[0.4em] flex-[1_1_100%] border-t border-border pt-[0.5em] text-center font-semibold [overflow-wrap:break-word]">
            {wideChoice}
          </span>
        ) : null}
      </div>
    </div>
  );
}

/**
 * Exemple de l'outil au travail (maquette, planche 1a) : la page de réservation d'une professionnelle inventée,
 * avec la visio ou le lieu à côté de chaque heure, et le rappel reçu par son client. Pour le lecteur d'écran,
 * une seule image décrite (`role="img"`).
 *
 * La page d'exemple porte les couleurs que verront les clients d'un nouveau compte (Argile), à l'intérieur de
 * l'illustration seulement et sans jamais le dire (maquette, partie 7). Elle garde la police de la page : la
 * page ne télécharge qu'une famille de police (ADR 007).
 *
 * Tailles en pixels, comme une image : l'illustration ne grandit pas avec la police agrandie du système (son
 * contenu est donné au lecteur d'écran par la description) ; à 320 px, elle tient dans la largeur.
 */
function BookingExample({ t }: { t: LandingTranslator }) {
  const days = [
    t("example.page.day1"),
    t("example.page.day2"),
    t("example.page.day3"),
    t("example.page.day4"),
  ];
  const slots = [
    { time: t("example.page.time1"), isVideo: true },
    { time: t("example.page.time2"), isVideo: true },
    { time: t("example.page.time3"), isVideo: true, isSelected: true },
    { time: t("example.page.time4"), isVideo: false },
    { time: t("example.page.time5"), isVideo: false },
    { time: t("example.page.time6"), isVideo: false },
  ];
  return (
    <div className="min-w-0">
      <div role="img" aria-label={t("example.alt")} className="grid grid-cols-[minmax(0,1fr)] text-[16px]">
        <div
          data-theme="clay"
          className="col-start-1 row-start-1 flex w-[88%] max-w-[272px] min-w-0 flex-col gap-[0.85em] justify-self-end [overflow-wrap:anywhere] rounded-[18px] border border-border p-[1.1em] text-[13px] leading-[1.25] shadow-card [font-family:inherit]"
        >
          <div className="flex min-w-0 items-center gap-[0.7em] rounded-card border border-border bg-surface p-[0.7em] shadow-card">
            <span className="grid size-[2.6em] flex-none place-items-center rounded-avatar bg-avatar-bg font-semibold text-avatar-text">
              {t("example.page.initials")}
            </span>
            <span className="min-w-0">
              <span className="block font-semibold">{t("example.page.name")}</span>
              <span className="block text-[0.85em] text-text-muted">{t("example.page.job")}</span>
            </span>
          </div>
          <div className="text-[1.25em] font-semibold">{t("example.page.chooseSlot")}</div>
          <div className="grid grid-cols-4 gap-[0.4em]">
            {days.map((day, index) => (
              <span
                key={day}
                className={`rounded-control border py-[0.4em] text-center text-[0.8em] [overflow-wrap:anywhere] ${
                  index === 1
                    ? "border-primary bg-primary text-on-primary"
                    : "border-border-input bg-surface text-text-muted"
                }`}
              >
                {day}
                <b className={`block text-[1.3em] font-semibold ${index === 1 ? "" : "text-text"}`}>
                  {21 + index}
                </b>
              </span>
            ))}
          </div>
          <div className="grid grid-cols-2 gap-[0.4em]">
            {slots.map(({ time, isVideo, isSelected }) => (
              <span
                key={time}
                className={`flex min-w-0 flex-wrap items-center justify-center gap-[0.35em] rounded-slot border px-[0.25em] py-[0.5em] text-[0.9em] font-semibold tabular-nums ${
                  isSelected ? "border-primary bg-primary text-on-primary" : "border-border-input bg-surface"
                }`}
              >
                {isVideo ? <VideoIcon className="size-[1.1em]" /> : <PinIcon className="size-[1.1em]" />}
                {time}
              </span>
            ))}
          </div>
          <span className="block rounded-button bg-primary p-[0.8em] text-center font-semibold text-on-primary">
            {t("example.page.continue")}
          </span>
        </div>
        {/* Léger chevauchement (12 px, la marge du bas de la page d'exemple) : le rappel ne cache aucun texte. */}
        <Reminder
          label={t("example.reminderLabel")}
          text={t("example.reminderText")}
          choices={[t("example.confirm"), t("example.cancel")]}
          className="relative col-start-1 row-start-2 -mt-[12px] w-[92%] max-w-[304px] justify-self-start"
        />
      </div>
      <p className="mt-3 text-[0.875rem] text-text-muted">{t("example.caption")}</p>
    </div>
  );
}
