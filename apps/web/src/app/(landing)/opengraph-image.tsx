import { MESSAGES } from "@rdv/i18n";
import { PREVIEW_IMAGE_SIZE, renderPreviewImage } from "../../landing/preview-image";

/** Image d'aperçu du lien de la page de présentation, `/`, en français (ticket 033, CA6), dessinée à la construction. */
export const alt = MESSAGES.fr.landing.meta.imageAlt;
export const size = PREVIEW_IMAGE_SIZE;
export const contentType = "image/png";

export default function PreviewImage() {
  return renderPreviewImage();
}
