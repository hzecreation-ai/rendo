import { isLocale } from "@rdv/i18n";
import type { Metadata } from "next";
import { getLocale, getTranslations } from "next-intl/server";
import { FocusedTitle } from "../../../../../components/focused-title";
import { ProductLogo } from "../../../../../components/product-logo";
import { buttonClassName } from "../../../../../components/ui/button";
import { Message } from "../../../../../components/ui/message";
import { areClientsNotified } from "../../../../../pro-account/delete-account-flow";
import { LANDING_PATHS } from "../../../../../seo/site";

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("accountDeleted");
  return { title: t("pageTitle"), robots: { index: false, follow: false } };
}

/**
 * Page « Votre compte est en cours de suppression » (ticket 036 ; maquette `suppression-compte.md`, partie 2.2),
 * ouverte après « Oui, supprimer mon compte » sur P11. Identité du produit (groupe `(produit)`) : la session est
 * fermée. Une seule action, « Aller à l'accueil » (page de présentation, dans la langue de la page).
 *
 * `accountDeleted.clients` seulement s'il y avait des rendez-vous à venir **et** que WhatsApp est branché
 * (`?messages=1`, posé par l'action ; S-046). La page ne lit rien d'autre : ni session, ni base.
 */
export default async function AccountDeletedPage({ searchParams }: { searchParams: SearchParams }) {
  const query = await searchParams;
  const [t, tProduct] = await Promise.all([getTranslations("accountDeleted"), getTranslations("product")]);
  const requestLocale = await getLocale();
  const locale = isLocale(requestLocale) ? requestLocale : "fr";
  const homeHref = LANDING_PATHS[locale];

  return (
    <div className="flex flex-1 flex-col">
      <header className="border-b border-border px-4 py-1.5 min-[56em]:px-10 min-[56em]:py-2.5">
        <a href={homeHref} className="inline-flex min-h-12 items-center text-[1.125rem] no-underline">
          <ProductLogo name={tProduct("name")} locale={locale} />
        </a>
      </header>
      <main className="mx-auto flex w-full max-w-[40rem] flex-1 flex-col gap-5 px-5 pt-8 pb-10 [overflow-wrap:anywhere]">
        <Message variant="success">{t("done")}</Message>
        <FocusedTitle className="font-heading text-title leading-tight font-semibold hyphens-auto min-[56em]:text-title-lg">
          {t("title")}
        </FocusedTitle>
        {areClientsNotified(query) ? <p data-clients-notified="">{t("clients")}</p> : null}
        <p>{t("erase")}</p>
        <a
          href={homeHref}
          className={`${buttonClassName({ isBlock: true })} min-[56em]:inline-flex min-[56em]:w-auto min-[56em]:self-start`}
        >
          {t("action")}
        </a>
      </main>
    </div>
  );
}
