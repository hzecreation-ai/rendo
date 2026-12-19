import { PUSH_BADGE_URL, PUSH_ICON_URL } from "../push/push-icons";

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
 * Notifications au professionnel (ticket 024 ; avis de l'architecte, partie 3.3) :
 * - `push` : **toujours** une notification affichée (titre, texte, étiquette du rendez-vous, icônes du produit) ;
 *   sinon Chrome en affiche une générique et Safari retire l'abonnement. Le texte vient du serveur, déjà écrit ;
 *   une nouvelle notification du même rendez-vous remplace la précédente et sonne de nouveau (`renotify`).
 * - `notificationclick` : ferme la notification, puis ouvre le rendez-vous en passant par P1 avec `?retour=` (P1
 *   renvoie tout de suite au rendez-vous si la session est ouverte, sinon après la connexion) ; dans une fenêtre du
 *   site déjà ouverte si possible, sinon une nouvelle (dans l'appli Android, c'est l'appli qui s'ouvre). Seules
 *   les adresses `/pro/…` sont suivies.
 */
export function buildServiceWorkerSource(offlinePageHtml: string): string {
  return `// Service worker de Rendo (tickets 023 et 024, ADR 009) : page « hors ligne » et notifications, rien n'est gardé.
"use strict";

const OFFLINE_PAGE_HTML = ${JSON.stringify(offlinePageHtml)};
const PUSH_ICON_URL = ${JSON.stringify(PUSH_ICON_URL)};
const PUSH_BADGE_URL = ${JSON.stringify(PUSH_BADGE_URL)};
const PRO_HOME_URL = "/pro";
const PRO_LOGIN_URL = "/pro/connexion";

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

/** Adresse de l'espace du professionnel, sur ce site (« /pro/… »), sinon null. */
function proPathOf(value) {
  if (typeof value !== "string" || value.length > 300 || !value.startsWith("/pro/")) return null;
  if (value.startsWith("//") || value.includes("\\\\") || /\\s/.test(value) || value.includes("/..")) return null;
  return value;
}

function textOf(value, fallback) {
  return typeof value === "string" && value !== "" ? value.slice(0, 500) : fallback;
}

self.addEventListener("push", (event) => {
  let data = {};
  try {
    data = event.data ? event.data.json() : {};
  } catch {
    data = {};
  }
  const tag = textOf(data.tag, "");
  const lang = data.lang === "ar" ? "ar" : "fr";
  const options = {
    body: textOf(data.body, ""),
    icon: PUSH_ICON_URL,
    badge: PUSH_BADGE_URL,
    lang,
    dir: lang === "ar" ? "rtl" : "ltr",
    data: { url: proPathOf(data.url) },
  };
  if (tag !== "") {
    options.tag = tag;
    options.renotify = true;
  }
  event.waitUntil(self.registration.showNotification(textOf(data.title, "Rendo"), options));
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const target = proPathOf(event.notification.data && event.notification.data.url);
  const url = target ? PRO_LOGIN_URL + "?retour=" + encodeURIComponent(target) : PRO_HOME_URL;
  event.waitUntil(
    (async () => {
      const windows = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
      for (const client of windows) {
        try {
          if (new URL(client.url).origin !== self.location.origin) continue;
          await client.focus();
          if (await client.navigate(url)) return;
        } catch {
          // Fenêtre que le service worker ne peut pas déplacer : on essaie la suivante, puis une nouvelle.
        }
      }
      await self.clients.openWindow(url);
    })(),
  );
});
`;
}
