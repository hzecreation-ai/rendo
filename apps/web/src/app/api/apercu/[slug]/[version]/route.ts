import {
  genericPreviewImageResponse,
  getPreviewImageStore,
  previewImageResponse,
} from "../../../../../link-preview/preview-image-store";
import { getVisibleProfessionalOfSlug } from "../../../../../server/request-professional";

// Image fabriquée à la demande, gardée en mémoire par le serveur et, à jour, un an par les messageries.
export const dynamic = "force-dynamic";

/**
 * Image d'aperçu du lien d'un professionnel (ticket 017 ; question 3 à l'architecte) : PNG de 1200 × 630 aux
 * couleurs de son thème, avec ses initiales. Lien inconnu ou compte en suppression : 404, sans rien révéler.
 * Base illisible : image générique, cinq minutes.
 */
export async function GET(
  _request: Request,
  { params }: { params: Promise<{ slug: string; version: string }> },
): Promise<Response> {
  const { slug, version } = await params;
  const store = getPreviewImageStore();
  let professional: Awaited<ReturnType<typeof getVisibleProfessionalOfSlug>>;
  try {
    professional = await getVisibleProfessionalOfSlug(slug);
  } catch (error) {
    console.error("Aperçu du lien : professionnel illisible", { error: (error as Error | null)?.name });
    return genericPreviewImageResponse(store);
  }
  return previewImageResponse(professional, version, store);
}
