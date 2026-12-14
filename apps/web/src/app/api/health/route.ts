import { getDb, isDatabaseReachable } from "@rdv/db";

// Vérifiée à chaque appel (jamais mise en cache) : l'hébergeur s'en sert pour surveiller le site.
export const dynamic = "force-dynamic";

/** « ok » si la base répond ; erreur 503 sinon, sans détail technique. */
export async function GET(): Promise<Response> {
  let reachable = false;
  try {
    reachable = await isDatabaseReachable(getDb());
  } catch {
    // Configuration absente (DATABASE_URL) : même réponse qu'une base injoignable.
    reachable = false;
  }
  return reachable
    ? Response.json({ status: "ok" }, { status: 200, headers: { "Cache-Control": "no-store" } })
    : Response.json({ status: "error" }, { status: 503, headers: { "Cache-Control": "no-store" } });
}
