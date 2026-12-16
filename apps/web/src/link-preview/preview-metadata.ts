import { previewProfession } from "@rdv/domain";
import { type AppLocale, MESSAGES } from "@rdv/i18n";
import type { Metadata } from "next";
import { createTranslator } from "next-intl";
import { OPEN_GRAPH_LOCALES } from "../seo/site";
import {
  type PreviewProfessional,
  professionalLocale,
  professionalPreviewVersion,
} from "./preview-image-store";
import { PREVIEW_IMAGE_SIZE } from "./preview-image";

/** Adresse de l'image générique du produit, dessinée à la construction du site (CA3). */
export const GENERIC_PREVIEW_IMAGE_PATH = "/api/apercu/rendo";

/** Adresse de l'image d'un professionnel, versionnée (CA2 quinquies). */
export function professionalPreviewImagePath(professional: PreviewProfessional): string {
  return `/api/apercu/${professional.slug}/${professionalPreviewVersion(professional)}`;
}

function previewTranslator(locale: AppLocale) {
  return createTranslator({ locale, messages: MESSAGES[locale], namespace: "preview" });
}

/**
 * Balises d'aperçu (Open Graph) de la page `/{slug}` (ticket 017, CA1) : titre, phrase et image du
 * professionnel, **dans sa langue** (`Professional.locale`), quelle que soit celle du visiteur. Adresses absolues,
 * sans paramètre (exigence de WhatsApp). Rien sur ses clients, ses créneaux ni son numéro (CA4).
 */
export function professionalOpenGraph(
  professional: PreviewProfessional & { profession: string },
  origin: string,
): NonNullable<Metadata["openGraph"]> {
  const locale = professionalLocale(professional);
  const t = previewTranslator(locale);
  const name = professional.displayName;
  const profession = previewProfession(professional.profession);
  return {
    type: "website",
    siteName: t("generic.title"),
    title: t("title", { name }),
    description: profession ? t("description", { profession }) : t("descriptionNoJob"),
    url: `${origin}/${professional.slug}`,
    locale: OPEN_GRAPH_LOCALES[locale],
    images: [
      {
        url: `${origin}${professionalPreviewImagePath(professional)}`,
        ...PREVIEW_IMAGE_SIZE,
        type: "image/png",
        alt: t("imageAlt", { name }),
      },
    ],
  };
}

/** Balises d'aperçu génériques du produit (CA3 : lien inconnu), dans la langue donnée. */
export function genericOpenGraph(locale: AppLocale, origin: string): NonNullable<Metadata["openGraph"]> {
  const t = previewTranslator(locale);
  return {
    type: "website",
    siteName: t("generic.title"),
    title: t("generic.title"),
    description: t("generic.description"),
    url: `${origin}/`,
    locale: OPEN_GRAPH_LOCALES[locale],
    images: [
      {
        url: `${origin}${GENERIC_PREVIEW_IMAGE_PATH}`,
        ...PREVIEW_IMAGE_SIZE,
        type: "image/png",
        alt: t("generic.imageAlt"),
      },
    ],
  };
}
