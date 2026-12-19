import { buildWebManifest } from "../../installable/web-manifest";

// Rendu à la fabrication : le manifeste ne dépend d'aucune requête (ticket 023 ; ADR 009).
export const dynamic = "force-static";

/** `/manifest.webmanifest` : relié seulement aux pages d'où l'on peut installer le site (`INSTALLABLE_APP_METADATA`). */
export function GET() {
  return new Response(JSON.stringify(buildWebManifest(), null, 2), {
    headers: { "Content-Type": "application/manifest+json; charset=utf-8", "Cache-Control": "no-cache" },
  });
}
