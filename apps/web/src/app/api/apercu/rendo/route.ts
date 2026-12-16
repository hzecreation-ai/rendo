import { createFilePreviewFontSource } from "../../../../link-preview/preview-fonts";
import { renderGenericPreviewImage } from "../../../../link-preview/preview-image";
import { previewSiteHost } from "../../../../link-preview/preview-image-store";

// Une seule image, fixe, dessinée à la construction du site.
export const dynamic = "force-static";

/** Durée de mémoire de l'image générique chez les messageries : un jour (elle peut changer à une livraison). */
const GENERIC_PREVIEW_CACHE_CONTROL = "public, max-age=86400";

/** Image d'aperçu générique du produit (ticket 017, CA3) : lien inconnu. Aucune donnée. */
export async function GET(): Promise<Response> {
  const image = await renderGenericPreviewImage(previewSiteHost(process.env), createFilePreviewFontSource());
  return new Response(await image.arrayBuffer(), {
    headers: { "Content-Type": "image/png", "Cache-Control": GENERIC_PREVIEW_CACHE_CONTROL },
  });
}
