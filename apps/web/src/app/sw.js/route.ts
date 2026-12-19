import { buildOfflinePageHtml, loadOfflinePageTexts } from "../../installable/offline-page";
import { buildServiceWorkerSource } from "../../installable/service-worker";

// Rendu à la fabrication : la page « hors ligne » est écrite dans le code du service worker (ticket 023 ; ADR 009).
export const dynamic = "force-static";

/**
 * `/sw.js` : service worker de tout le site (portée `/`). `no-cache` : le navigateur vérifie à chaque visite s'il a
 * changé ; une nouvelle version s'installe sans bloquer ni recharger la page en cours.
 */
export function GET() {
  return new Response(buildServiceWorkerSource(buildOfflinePageHtml(loadOfflinePageTexts())), {
    headers: { "Content-Type": "text/javascript; charset=utf-8", "Cache-Control": "no-cache" },
  });
}
