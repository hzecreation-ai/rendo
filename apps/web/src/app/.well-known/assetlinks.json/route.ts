import { buildAssetLinks, readAndroidFingerprints } from "@/essai-006/trial-config";

// ESSAI JETABLE du ticket 006 : lien site ↔ appli Android d'essai. Lu à chaque appel (variable chez Render).
// Le ticket 025 remplacera ce fichier par celui de la vraie appli.
export const dynamic = "force-dynamic";

export function GET(): Response {
  const fingerprints = readAndroidFingerprints();
  if (fingerprints.length === 0) {
    return new Response("Not found", { status: 404, headers: { "Cache-Control": "no-store" } });
  }
  return Response.json(buildAssetLinks(fingerprints), { headers: { "Cache-Control": "no-store" } });
}
