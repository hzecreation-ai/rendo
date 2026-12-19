import { isLocale } from "@rdv/i18n";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getLocale, getTranslations } from "next-intl/server";
import { FocusedTitle } from "../../../../components/focused-title";
import { ProductLogo } from "../../../../components/product-logo";
import { LANDING_PATHS } from "../../../../seo/site";
import { isClientAccountVisible } from "../../../../server/feature-flags";

export async function generateMetadata(): Promise<Metadata> {
  if (!isClientAccountVisible()) return {};
  const t = await getTranslations("clientAccount.deleted");
  return { title: t("pageTitle"), robots: { index: false, follow: false } };
}

/**
 * Page « Votre compte est supprimé » (ticket 027-c, CA3 ; maquette C7, planche 4c), ouverte après « Oui, supprimer mon
 * compte » sur C7. Identité du produit (groupe `(produit)`) : la session est fermée. Pas de bouton (maquette, 2.5) ;
 * le logo ramène à la page de présentation, dans la langue de la page. Le titre reçoit le focus à l'arrivée.
 *
 * La page ne lit rien : ni session, ni base. Cachée tant que `CLIENT_ACCOUNT_VISIBLE` est éteint (« introuvable »).
 */
export default async function ClientAccountDeletedPage() {
  if (!isClientAccountVisible()) notFound();
  const [t, tProduct] = await Promise.all([
    getTranslations("clientAccount.deleted"),
    getTranslations("product"),
  ]);
  const requestLocale = await getLocale();
  const locale = isLocale(requestLocale) ? requestLocale : "fr";

  return (
    <div className="flex flex-1 flex-col">
      <header className="border-b border-border px-4 py-1.5 min-[56em]:px-10 min-[56em]:py-2.5">
        <a
          href={LANDING_PATHS[locale]}
          className="inline-flex min-h-12 items-center text-[1.125rem] no-underline"
        >
          <ProductLogo name={tProduct("name")} locale={locale} />
        </a>
      </header>
      <main
        data-client-account-deleted=""
        className="mx-auto flex w-full max-w-[40rem] flex-1 flex-col gap-5 px-5 pt-8 pb-10 [overflow-wrap:anywhere]"
      >
        <FocusedTitle className="font-heading text-title leading-tight font-semibold hyphens-auto min-[56em]:text-title-lg">
          {t("title")}
        </FocusedTitle>
        <p>{t("text")}</p>
      </main>
    </div>
  );
}
