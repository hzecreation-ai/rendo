import { SUBSCRIPTION_TERMS_PATHS } from "@rdv/domain";
import { buildSitemapXml } from "../../seo/site";
import { areTermsPublished } from "../../terms/terms-links";

// Lu à chaque requête, comme `/robots.txt` (ticket 033, CA6).
export const dynamic = "force-dynamic";

/** `/sitemap.xml` : servi en production seulement ; ailleurs, « introuvable ». */
export function GET() {
  const sitemap = buildSitemapXml(process.env, areTermsPublished() ? [SUBSCRIPTION_TERMS_PATHS] : []);
  if (!sitemap) return new Response("Not found", { status: 404, headers: { "Content-Type": "text/plain" } });
  return new Response(sitemap, {
    headers: { "Content-Type": "application/xml; charset=utf-8", "Cache-Control": "public, max-age=3600" },
  });
}
