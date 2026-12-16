import { MESSAGES } from "@rdv/i18n";
import { createFilePreviewFontSource } from "../../link-preview/preview-fonts";
import { PREVIEW_IMAGE_SIZE, renderGenericPreviewImage } from "../../link-preview/preview-image";
import { previewSiteHost } from "../../link-preview/preview-image-store";

/**
 * Image d'aperçu du lien de la page de présentation, `/`, en français (ticket 033, CA6), dessinée à la construction :
 * l'image générique du produit (ticket 017, CA3).
 */
export const alt = MESSAGES.fr.landing.meta.imageAlt;
export const size = PREVIEW_IMAGE_SIZE;
export const contentType = "image/png";

export default function PreviewImage() {
  return renderGenericPreviewImage(previewSiteHost(process.env), createFilePreviewFontSource());
}
