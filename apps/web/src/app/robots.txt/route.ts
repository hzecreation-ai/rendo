import { buildRobotsTxt } from "../../seo/site";

// Lu à chaque requête : le même site construit sert la recette (tout interdit) et la production (ticket 033, CA6).
export const dynamic = "force-dynamic";

/** `/robots.txt` : en production, les pages privées sont interdites ; ailleurs, tout l'est. */
export function GET() {
  return new Response(buildRobotsTxt(process.env), {
    headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "public, max-age=3600" },
  });
}
