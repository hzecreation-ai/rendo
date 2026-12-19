import type { AppLocale } from "@rdv/i18n";
import type { Metadata, Viewport } from "next";
import { getTranslations } from "next-intl/server";
import { INSTALLABLE_APP_METADATA } from "../installable/web-manifest";
import { isSearchIndexingEnabled, LANDING_PATHS, OPEN_GRAPH_LOCALES, siteOrigin } from "../seo/site";

/**
 * Base des adresses absolues (canonique, équivalents, image d'aperçu), posée dans la mise en page : l'image
 * d'aperçu (`opengraph-image.tsx`) est résolue à ce niveau, avant les métadonnées de la page.
 */
export function landingLayoutMetadata(): Metadata {
  return { metadataBase: new URL(siteOrigin(process.env)) };
}

export const landingViewport: Viewport = {
  width: "device-width",
  initialScale: 1,
};

/**
 * Titre, description, adresse canonique, équivalents par langue (`hreflang` fr, ar, x-default) et aperçu du
 * lien de la page de présentation (ticket 033, CA6). Langue imposée (`getTranslations({ locale, … })`) : rien
 * n'est lu dans la requête. Les réglages du site sont lus à la construction (page rendue à l'avance) :
 * la page ne s'ouvre aux moteurs de recherche qu'en production (`SEARCH_INDEXING=1`).
 */
export async function landingMetadata(locale: AppLocale): Promise<Metadata> {
  const t = await getTranslations({ locale, namespace: "landing" });
  const tProduct = await getTranslations({ locale, namespace: "product" });
  const isIndexable = isSearchIndexingEnabled(process.env);
  const otherLocale: AppLocale = locale === "fr" ? "ar" : "fr";
  return {
    metadataBase: new URL(siteOrigin(process.env)),
    title: t("meta.title"),
    description: t("meta.description"),
    alternates: {
      canonical: LANDING_PATHS[locale],
      languages: { fr: LANDING_PATHS.fr, ar: LANDING_PATHS.ar, "x-default": LANDING_PATHS.fr },
    },
    openGraph: {
      type: "website",
      siteName: tProduct("name"),
      title: t("meta.title"),
      description: t("meta.description"),
      url: LANDING_PATHS[locale],
      locale: OPEN_GRAPH_LOCALES[locale],
      alternateLocale: [OPEN_GRAPH_LOCALES[otherLocale]],
    },
    robots: isIndexable ? { index: true, follow: true } : { index: false, follow: false },
    // Site installable (ticket 023) : on peut installer Rendo depuis la page de présentation.
    ...INSTALLABLE_APP_METADATA,
  };
}
