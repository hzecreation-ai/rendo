import { createFilePreviewFontSource } from "../../../../link-preview/preview-fonts";
import { renderGenericPreviewImage } from "../../../../link-preview/preview-image";
import { previewSiteHost } from "../../../../link-preview/preview-image-store";

// Une seule image, fixe, dessinée à la construction du site.
export const dynamic = "force-static";

/** Image d'aperçu générique du produit (ticket 017, CA3) : lien inconnu. Aucune donnée. */
export function GET(): Promise<Response> {
  return renderGenericPreviewImage(previewSiteHost(process.env), createFilePreviewFontSource());
}
