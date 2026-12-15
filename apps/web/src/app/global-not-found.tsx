import type { Metadata, Viewport } from "next";
import { getTranslations } from "next-intl/server";
import { NotFoundView } from "../components/not-found-view";
import { fraunces, notoNaskhArabic } from "../fonts";
import "./globals.css";

/**
 * Page « introuvable » des adresses qui ne correspondent à aucune page (ticket 032-b, CA9, cas 1 ; remplace la
 * page provisoire du ticket 039). Option `experimental.globalNotFound` : il n'y a pas de mise en page racine
 * commune (ADR 007), cette page fournit donc tout le document.
 *
 * Elle est préparée à l'avance et ne peut pas lire le cookie de langue : son texte est **en français puis en
 * arabe** (bloc `lang="ar" dir="rtl"`), sans choix à faire par le visiteur. Identité du produit ; ses deux
 * polices de titres (Fraunces et Noto Naskh Arabic) sont déclarées ici. Réponse 404 et `noindex`.
 */
export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations({ locale: "fr", namespace: "notFound" });
  return { title: t("metaTitleBilingual"), robots: { index: false, follow: false } };
}

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
};

export default function GlobalNotFound() {
  return (
    <html lang="fr" dir="ltr" className={`${fraunces.variable} ${notoNaskhArabic.variable}`}>
      <body>
        <NotFoundView locales={["fr", "ar"]} />
      </body>
    </html>
  );
}
