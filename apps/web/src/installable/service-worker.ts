/**
 * Code du service worker de Rendo, `/sw.js` (ticket 023 ; ADR 009 ; avis de l'architecte du 2026-12-19, partie 2.2).
 *
 * Un service worker est un petit programme du site que le navigateur garde et fait tourner à côté des pages. Le
 * nôtre ne fait qu'une chose : quand une **page entière** ne peut pas s'ouvrir faute de réseau, il montre la page
 * « hors ligne », dont le HTML est écrit dans son propre code à la fabrication du site.
 *
 * Règles (ADR 009) :
 * - il n'utilise **jamais** le stockage de cache du navigateur : rien n'est gardé sur le téléphone (architecture,
 *   partie 5.3) ; un test vérifie que le mot n'apparaît pas dans le code produit ;
 * - il ne traite que les navigations `GET` ; toutes les autres requêtes (API, images, scripts, envois de formulaires)
 *   passent sans lui ;
 * - la page « hors ligne » n'est rendue qu'en cas d'**échec réseau** ; une réponse du serveur, même une erreur (404,
 *   500), passe telle quelle ;
 * - préchargement des navigations activé (la page demandée part en même temps que le démarrage du service worker :
 *   rien n'est ralenti) ;
 * - mise à jour : `skipWaiting()` puis `clients.claim()` ; aucune page n'est rechargée de force.
 *
 * Les gestionnaires `push` et `notificationclick` des notifications seront ajoutés ici au ticket 024 (un seul service
 * worker sur `/`).
 */
export function buildServiceWorkerSource(offlinePageHtml: string): string {
  return `// Service worker de Rendo (ticket 023, ADR 009) : page « hors ligne » seulement, rien n'est gardé.
"use strict";

const OFFLINE_PAGE_HTML = ${JSON.stringify(offlinePageHtml)};

function offlineResponse() {
  return new Response(OFFLINE_PAGE_HTML, {
    status: 503,
    headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store" },
  });
}

self.addEventListener("install", () => {
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      if (self.registration.navigationPreload) await self.registration.navigationPreload.enable();
      await self.clients.claim();
    })(),
  );
});

self.addEventListener("fetch", (event) => {
  const request = event.request;
  if (request.mode !== "navigate" || request.method !== "GET") return;
  event.respondWith(
    (async () => {
      try {
        const preloaded = await event.preloadResponse;
        if (preloaded) return preloaded;
        return await fetch(request);
      } catch {
        return offlineResponse();
      }
    })(),
  );
});
`;
}
