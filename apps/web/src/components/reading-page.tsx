import type { AppLocale } from "@rdv/i18n";
import { getTranslations } from "next-intl/server";
import type { ReactNode } from "react";
import { LANDING_PATHS } from "../seo/site";
import { ProductLogo } from "./product-logo";
import { BackIcon, CheckIcon } from "./ui/icons";
import { isolateLatin } from "./ui/isolated-latin";

/**
 * Éléments communs aux pages publiques à lire, à l'identité du produit : « Confidentialité » (ticket 037) et
 * « Conditions de l'abonnement » (ticket 059-p).
 */

/** Repère remplacé par un élément (nom, adresse, numéro) dans une phrase traduite ; jamais affiché. */
export const MARKER = "\u0000value\u0000";

export const READING_LINK_CLASSES =
  "font-semibold text-primary-text underline underline-offset-[3px] [overflow-wrap:anywhere]";

/**
 * « Aller au contenu » (vers `#contenu`), puis logo et langue. `back` remplace le logo quand la page est ouverte depuis
 * l'espace du professionnel : dans l'appli, il n'y a pas de bouton « précédent ».
 */
export async function ReadingPageHeader({
  locale,
  otherLanguageHref,
  back,
}: {
  locale: AppLocale;
  /** La même page dans l'autre langue. */
  otherLanguageHref: string;
  back: { href: string; label: string } | null;
}) {
  const [tCommon, tLanding, tProduct] = await Promise.all([
    getTranslations({ locale, namespace: "common" }),
    getTranslations({ locale, namespace: "landing" }),
    getTranslations({ locale, namespace: "product" }),
  ]);
  const otherLocale: AppLocale = locale === "ar" ? "fr" : "ar";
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
          {back ? (
            <a
              href={back.href}
              className="me-auto inline-flex min-h-12 items-center gap-1.5 px-1 font-semibold text-primary-text underline underline-offset-[3px]"
            >
              <BackIcon className="rtl:-scale-x-100" />
              {back.label}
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
            href={otherLanguageHref}
            lang={otherLocale}
            hrefLang={otherLocale}
            className="inline-flex min-h-12 items-center px-3 text-[0.9375rem] font-semibold text-text underline underline-offset-[3px]"
          >
            {tCommon(`language.${otherLocale}`)}
          </a>
        </div>
      </header>
    </>
  );
}

export function ReadingPageTitle({ locale, children }: { locale: AppLocale; children: ReactNode }) {
  return (
    <h1
      className={`font-heading font-semibold hyphens-auto ${
        locale === "ar"
          ? "text-[1.75rem] leading-[1.55] md:text-[2.25rem]"
          : "text-[1.875rem] leading-[1.18] md:text-[2.375rem]"
      }`}
    >
      {children}
    </h1>
  );
}

/**
 * Encadré « En bref » : une coche décorative par phrase. Césure des titres quand l'encadré est très étroit pour sa police
 * (320 px, texte à 200 %) seulement : à la taille normale, aucun mot n'est coupé.
 */
export function Summary({ title, items }: { title: string; items: readonly string[] }) {
  return (
    <section
      aria-labelledby="en-bref"
      className="@container flex flex-col gap-3 rounded-card bg-primary-soft px-[min(1.25rem,20px)] py-4.5"
    >
      <h2 id="en-bref" className="text-[1.0625rem] font-semibold">
        {title}
      </h2>
      <ul className="flex flex-col gap-2.5">
        {items.map((item) => (
          <li key={item} className="flex items-start gap-2.5">
            <CheckIcon className="mt-[0.2em] text-primary-text" />
            <span className="@max-[12em]:hyphens-auto">{item}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}

export function Section({ id, title, children }: { id: string; title: string; children: ReactNode }) {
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

export function Bullets({ items, isHollow = false }: { items: ReactNode[]; isHollow?: boolean }) {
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
export function withValue(sentence: string, element: ReactNode, isArabic: boolean): ReactNode {
  const [before = "", after = ""] = sentence.split(MARKER);
  return (
    <>
      {isolateLatin(before, isArabic)}
      {element}
      {isolateLatin(after, isArabic)}
    </>
  );
}
