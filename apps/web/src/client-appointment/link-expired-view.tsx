import { type AppLocale, textDirection } from "@rdv/i18n";
import { getTranslations } from "next-intl/server";
import { EmptyDaySymbol } from "../components/not-found-view";
import { ProductLogo } from "../components/product-logo";
import { LANDING_PATHS } from "../seo/site";

/**
 * Page « Ce lien n'est plus valable » de C4 (ticket 021-e, CA2 ; maquette, planche 3a) : lien expiré, inconnu,
 * mal formé, d'un autre usage, ou professionnel en cours de suppression, sans dire lequel (ticket 021-b, CA3).
 * Identité du produit (posée par la mise en page `rdv/[token]`, qui ne trouve pas non plus de professionnel) ;
 * même mise en page que la page « introuvable », **sans bouton vers l'accueil** : la page de présentation parle
 * aux professionnels, elle perdrait le client. Le logo reste un lien vers elle.
 *
 * Langues (maquette, partie 5) : celle du cookie, sinon celle du navigateur, sinon le français puis l'arabe.
 */
export async function LinkExpiredView({ locales }: { locales: readonly [AppLocale, ...AppLocale[]] }) {
  const [pageLocale] = locales;
  const tLogo = await getTranslations({ locale: pageLocale, namespace: "landing.logo" });
  const tProduct = await getTranslations({ locale: pageLocale, namespace: "product" });
  const blocks = await Promise.all(
    locales.map(async (locale) => {
      const t = await getTranslations({ locale, namespace: "clientAppointment.linkExpired" });
      return { locale, title: t("title"), text: t("text") };
    }),
  );

  return (
    <div className="flex flex-1 flex-col [overflow-wrap:anywhere]">
      <header className="flex items-center border-b border-border px-4 py-2 min-[56em]:px-10">
        <a
          href={LANDING_PATHS[pageLocale]}
          aria-label={tLogo("homeLabel")}
          className="inline-flex min-h-12 items-center px-1 text-[1.25rem] no-underline"
        >
          <ProductLogo name={tProduct("name")} locale={pageLocale} />
        </a>
      </header>
      <main className="flex flex-1 flex-col items-center gap-6 px-5 py-10 text-center min-[56em]:justify-center min-[56em]:px-10 min-[56em]:pt-18 min-[56em]:pb-26">
        <EmptyDaySymbol className="size-[88px] flex-none text-primary min-[56em]:size-[112px]" />
        <div className="flex w-full max-w-[34em] flex-col gap-8 min-[56em]:max-w-[60em] min-[56em]:flex-row min-[56em]:gap-0">
          {blocks.map((block, index) => {
            const headingId = `link-expired-title-${block.locale}`;
            const Heading = index === 0 ? "h1" : "h2";
            const isArabic = block.locale === "ar";
            // Trait vertical porté par le bloc précédent, à sa fin (même raison que la page « introuvable »).
            return (
              <section
                key={block.locale}
                lang={block.locale}
                dir={textDirection(block.locale)}
                aria-labelledby={headingId}
                className={`flex flex-1 flex-col items-center gap-4 not-first:border-t not-first:border-border not-first:pt-8 min-[56em]:px-12 min-[56em]:not-first:border-t-0 min-[56em]:not-first:pt-0 min-[56em]:not-last:border-e min-[56em]:not-last:border-border ${isArabic ? "leading-[1.7]" : ""}`}
              >
                <Heading
                  id={headingId}
                  className={`font-heading text-[1.625rem] font-semibold hyphens-auto min-[56em]:text-[2.125rem] ${isArabic ? "leading-[1.6]" : "leading-tight"}`}
                >
                  {block.title}
                </Heading>
                <p className="max-w-[36ch] text-text-muted">{block.text}</p>
              </section>
            );
          })}
        </div>
      </main>
    </div>
  );
}
