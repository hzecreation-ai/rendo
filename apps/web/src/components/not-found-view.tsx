import { type AppLocale, textDirection } from "@rdv/i18n";
import { getTranslations } from "next-intl/server";
import type { SVGProps } from "react";
import { LANDING_PATHS } from "../seo/site";
import { ProductLogo } from "./product-logo";
import { ThemeScope } from "./theme-scope";

interface NotFoundProps {
  locales: readonly [AppLocale, ...AppLocale[]];
}

/**
 * Page « introuvable » (ticket 032-b, CA9 ; maquette validée `docs/design/maquettes/page-introuvable.md`,
 * décision 36). Un seul composant pour deux cas :
 * - une langue (`app/(app)/not-found.tsx`) : lien de professionnel inconnu ou en cours de suppression, page
 *   masquée ; la langue du visiteur est connue ;
 * - deux langues, français puis arabe (`app/global-not-found.tsx`) : adresse qui ne correspond à rien ; la page
 *   est préparée à l'avance et ne connaît pas la langue du visiteur.
 *
 * Toujours l'identité du produit (CA3) : la page ne sait pas chez quel professionnel on voulait aller et n'en
 * révèle rien (ni thème, ni nom, ni l'adresse tapée). Aucun « 404 » à l'écran. Langues imposées par l'appel
 * (`getTranslations({ locale, … })`) : rien n'est lu dans la requête.
 */
export function NotFoundView({ locales }: NotFoundProps) {
  return (
    <ThemeScope theme="brand" className="flex min-h-dvh flex-col [overflow-wrap:anywhere]">
      <NotFoundContent locales={locales} />
    </ThemeScope>
  );
}

/** La même page sans son jeu de couleurs, là où la mise en page le pose déjà (`LandingRoot`, ticket 059-p). */
export async function NotFoundContent({ locales }: NotFoundProps) {
  const [pageLocale] = locales;
  const tLogo = await getTranslations({ locale: pageLocale, namespace: "landing.logo" });
  const tProduct = await getTranslations({ locale: pageLocale, namespace: "product" });
  const blocks = await Promise.all(
    locales.map(async (locale) => {
      const t = await getTranslations({ locale, namespace: "notFound" });
      return { locale, title: t("title"), text: t("text"), home: t("home") };
    }),
  );

  return (
    <>
      <header className="flex items-center border-b border-border px-4 py-2 min-[56em]:px-10">
        <a
          href={LANDING_PATHS[pageLocale]}
          aria-label={tLogo("homeLabel")}
          className="inline-flex min-h-12 items-center px-1 text-[1.25rem] no-underline"
        >
          <ProductLogo name={tProduct("name")} locale={pageLocale} />
        </a>
      </header>
      <main className="flex flex-1 flex-col items-center gap-6 px-5 py-10 min-[56em]:justify-center text-center min-[56em]:px-10 min-[56em]:pt-18 min-[56em]:pb-26">
        <EmptyDaySymbol className="size-[88px] flex-none text-primary min-[56em]:size-[112px]" />
        <div className="@container flex w-full max-w-[34em] flex-col gap-8 min-[56em]:max-w-[60em] min-[56em]:flex-row min-[56em]:gap-0">
          {blocks.map((block, index) => {
            const headingId = `not-found-title-${block.locale}`;
            const Heading = index === 0 ? "h1" : "h2";
            const isArabic = block.locale === "ar";
            // Sur ordinateur, le trait vertical est porté par le bloc PRÉCÉDENT, à sa fin (`border-e`) : ce bloc est
            // dans la langue et le sens de la page, donc sa fin est du côté du bloc suivant. Porté par le bloc arabe
            // (`dir="rtl"`), un `border-s` passerait au bord de la page (revue du 15/12/2026).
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
                <p className="max-w-[32ch] text-text-muted">{block.text}</p>
                {/* Pleine largeur quand la colonne est très étroite pour sa police (320 px, police à 200 %), seulement. */}
                <a
                  href={LANDING_PATHS[block.locale]}
                  className="inline-flex min-h-13 max-w-full items-center @max-[16em]:w-full justify-center rounded-button bg-primary px-[clamp(0.75rem,5vw,1.75rem)] py-2 text-center leading-tight font-semibold text-on-primary hover:bg-primary-hover"
                >
                  {block.home}
                </a>
              </section>
            );
          })}
        </div>
      </main>
    </>
  );
}

/**
 * Dessin de la page : le trait de stylo du logo qui entoure un jour vide (point remplacé par un petit cercle en
 * pointillé). Décoratif, jamais retourné en arabe. Taille fixe : il ne grandit pas avec la police. Repris par la
 * page « lien plus valable » de C4 (ticket 021-e).
 */
export function EmptyDaySymbol(props: SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 64 64" aria-hidden="true" focusable="false" {...props}>
      <path
        d="M57 13C48 9.5 25 10.5 14.5 22.5C7 31.5 11 48 29 51C46 53.5 57.5 45 56 32C55 22 47.5 12.5 35 8"
        fill="none"
        stroke="currentColor"
        strokeWidth={3}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle
        cx="33"
        cy="31.5"
        r="5.5"
        fill="none"
        strokeWidth={1.5}
        strokeDasharray="2.5 3"
        className="stroke-border-input"
      />
    </svg>
  );
}
