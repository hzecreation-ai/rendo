import { type AppLocale, DEFAULT_LOCALE, isLocale } from "@rdv/i18n";
import type { Metadata } from "next";
import { getLocale, getTranslations } from "next-intl/server";
import { NotFoundView } from "../../components/not-found-view";
import { genericOpenGraph } from "../../link-preview/preview-metadata";
import { siteOrigin } from "../../seo/site";

/**
 * Page « introuvable » des pages du site appelant `notFound()` (ticket 032-b, CA9, cas 2) : lien de professionnel
 * inconnu ou en cours de suppression, page masquée. Une seule langue, celle du visiteur (cookie), comme le reste
 * du groupe. Identité du produit, quel que soit l'endroit d'où vient l'appel. Réponse 404 et `noindex`.
 * Un lien inconnu collé dans une messagerie montre l'aperçu générique du produit (ticket 017, CA3).
 * Les adresses qui ne correspondent à aucune page : `app/global-not-found.tsx`.
 */
async function visitorLocale(): Promise<AppLocale> {
  const locale = await getLocale();
  return isLocale(locale) ? locale : DEFAULT_LOCALE;
}

export async function generateMetadata(): Promise<Metadata> {
  const locale = await visitorLocale();
  const t = await getTranslations({ locale, namespace: "notFound" });
  return {
    title: t("metaTitle"),
    robots: { index: false, follow: false },
    openGraph: genericOpenGraph(locale, siteOrigin(process.env)),
  };
}

export default async function NotFound() {
  return <NotFoundView locales={[await visitorLocale()]} />;
}
