import { type AppLocale, DEFAULT_LOCALE, isLocale } from "@rdv/i18n";
import type { Metadata } from "next";
import { getLocale, getTranslations } from "next-intl/server";
import { NotFoundView } from "../../components/not-found-view";

/**
 * Page « introuvable » des pages du site appelant `notFound()` (ticket 032-b, CA9, cas 2) : lien de professionnel
 * inconnu ou en cours de suppression, page masquée. Une seule langue, celle du visiteur (cookie), comme le reste
 * du groupe. Identité du produit, quel que soit l'endroit d'où vient l'appel. Réponse 404 et `noindex`.
 * Les adresses qui ne correspondent à aucune page : `app/global-not-found.tsx`.
 */
async function visitorLocale(): Promise<AppLocale> {
  const locale = await getLocale();
  return isLocale(locale) ? locale : DEFAULT_LOCALE;
}

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations({ locale: await visitorLocale(), namespace: "notFound" });
  return { title: t("metaTitle"), robots: { index: false, follow: false } };
}

export default async function NotFound() {
  return <NotFoundView locales={[await visitorLocale()]} />;
}
