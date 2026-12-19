import { buildOfflinePageHtml, loadOfflinePageTexts } from "../../installable/offline-page";

// Rendu à la fabrication, comme la copie écrite dans `/sw.js` (ticket 023 ; ADR 009).
export const dynamic = "force-static";

/**
 * `/hors-ligne` : la page « hors ligne » visible, pour les tests, les captures et le bouton « Réessayer » (qui
 * l'interroge en `HEAD` pour savoir si le réseau est revenu). Jamais indexée.
 */
export function GET() {
  return new Response(buildOfflinePageHtml(loadOfflinePageTexts()), {
    headers: {
      "Content-Type": "text/html; charset=utf-8",
      "Cache-Control": "no-cache",
      "X-Robots-Tag": "noindex, nofollow",
    },
  });
}
