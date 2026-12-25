import { describe, expect, it, vi } from "vitest";
import { buildOfflinePageHtml, loadOfflinePageTexts } from "./offline-page";
import { buildServiceWorkerSource } from "./service-worker";

// Ticket 023, CA2 (ADR 009) : service worker sans aucun cache, page « hors ligne » seulement en cas d'échec réseau.
const OFFLINE_HTML = buildOfflinePageHtml(loadOfflinePageTexts());
const source = buildServiceWorkerSource(OFFLINE_HTML);

type Listener = (event: unknown) => void;

interface FakeWindow {
  url: string;
  focus: ReturnType<typeof vi.fn>;
  navigate: ReturnType<typeof vi.fn>;
}

function fakeWindow(url: string, canNavigate = true): FakeWindow {
  return {
    url,
    focus: vi.fn(async () => undefined),
    navigate: vi.fn(async () => (canNavigate ? {} : null)),
  };
}

/** Envoie un événement qui attend une promesse (`waitUntil`) et attend sa fin. */
async function dispatchWaiting(listeners: Map<string, Listener>, type: string, event: object): Promise<void> {
  let pending: Promise<unknown> = Promise.resolve();
  listeners.get(type)!({ ...event, waitUntil: (promise: Promise<unknown>) => (pending = promise) });
  await pending;
}

function pushEvent(payload: unknown) {
  return {
    data: {
      json: () => (typeof payload === "string" ? JSON.parse(payload) : payload),
    },
  };
}

/** Fait tourner le code du service worker dans un faux environnement de navigateur. */
function runServiceWorker(
  fetchImplementation: (request: unknown) => Promise<Response>,
  windows: FakeWindow[] = [],
) {
  const listeners = new Map<string, Listener>();
  const self = {
    addEventListener: (type: string, listener: Listener) => listeners.set(type, listener),
    skipWaiting: vi.fn(),
    location: new URL("https://rendo.test/sw.js"),
    clients: {
      claim: vi.fn(async () => undefined),
      matchAll: vi.fn<(options: unknown) => Promise<FakeWindow[]>>(async () => windows),
      openWindow: vi.fn<(url: string) => Promise<null>>(async () => null),
    },
    registration: {
      navigationPreload: { enable: vi.fn(async () => undefined) },
      showNotification: vi.fn<(title: string, options: Record<string, unknown>) => Promise<void>>(
        async () => undefined,
      ),
    },
  };
  new Function("self", "fetch", "Response", source)(self, fetchImplementation, Response);
  return { self, listeners };
}

/** Envoie une requête au gestionnaire `fetch` ; `null` si le service worker la laisse passer. */
async function dispatchFetch(
  listeners: Map<string, Listener>,
  request: { mode: string; method: string },
  preloadResponse: Promise<Response | undefined> = Promise.resolve(undefined),
): Promise<Response | null> {
  let responded: Promise<Response> | null = null;
  listeners.get("fetch")!({
    request,
    preloadResponse,
    respondWith: (promise: Promise<Response>) => {
      responded = promise;
    },
  });
  return responded === null ? null : await responded;
}

const NAVIGATION = { mode: "navigate", method: "GET" };

describe("service worker /sw.js (ticket 023)", () => {
  it("n'appelle jamais le stockage de cache du navigateur et ne garde rien", () => {
    expect(source).not.toMatch(/\bcaches\b/);
    expect(source).not.toMatch(/\bcache\.(put|add|match)|indexedDB|localStorage/);
  });

  it("contient la page « hors ligne » écrite à la fabrication", () => {
    expect(source).toContain(JSON.stringify(OFFLINE_HTML));
  });

  it("navigation sans réseau : page « hors ligne », 503, jamais gardée", async () => {
    const { listeners } = runServiceWorker(() => Promise.reject(new TypeError("Failed to fetch")));
    const response = await dispatchFetch(listeners, NAVIGATION);
    expect(response?.status).toBe(503);
    expect(response?.headers.get("Content-Type")).toBe("text/html; charset=utf-8");
    expect(response?.headers.get("Cache-Control")).toBe("no-store");
    expect(await response?.text()).toBe(OFFLINE_HTML);
  });

  it("préchargement qui échoue faute de réseau : page « hors ligne »", async () => {
    const network = vi.fn(() => Promise.reject(new TypeError("Failed to fetch")));
    const { listeners } = runServiceWorker(network);
    const response = await dispatchFetch(listeners, NAVIGATION, Promise.reject(new TypeError("offline")));
    expect(response?.status).toBe(503);
  });

  it("erreur du serveur ou de l'hébergeur (404, 500, 502, 503) : la réponse passe telle quelle", async () => {
    for (const status of [404, 500, 502, 503]) {
      const { listeners } = runServiceWorker(() => Promise.resolve(new Response("erreur", { status })));
      const response = await dispatchFetch(listeners, NAVIGATION);
      expect(response?.status).toBe(status);
      expect(await response?.text()).toBe("erreur");
    }
  });

  it("réponse préchargée : utilisée sans seconde requête", async () => {
    const network = vi.fn(() => Promise.resolve(new Response("réseau")));
    const { listeners } = runServiceWorker(network);
    const response = await dispatchFetch(listeners, NAVIGATION, Promise.resolve(new Response("préchargée")));
    expect(await response?.text()).toBe("préchargée");
    expect(network).not.toHaveBeenCalled();
  });

  it("ne touche ni aux autres requêtes ni aux envois de formulaires", async () => {
    const network = vi.fn(() => Promise.reject(new TypeError("Failed to fetch")));
    const { listeners } = runServiceWorker(network);
    expect(await dispatchFetch(listeners, { mode: "cors", method: "GET" })).toBeNull();
    expect(await dispatchFetch(listeners, { mode: "no-cors", method: "GET" })).toBeNull();
    expect(await dispatchFetch(listeners, { mode: "navigate", method: "POST" })).toBeNull();
    expect(network).not.toHaveBeenCalled();
  });

  it("mise à jour sans attente : skipWaiting, préchargement et clients.claim, sans recharger les pages", async () => {
    const { self, listeners } = runServiceWorker(() => Promise.reject(new Error("inutile")));
    listeners.get("install")!({});
    expect(self.skipWaiting).toHaveBeenCalledOnce();
    let activation: Promise<unknown> = Promise.resolve();
    listeners.get("activate")!({ waitUntil: (promise: Promise<unknown>) => (activation = promise) });
    await activation;
    expect(self.registration.navigationPreload.enable).toHaveBeenCalledOnce();
    expect(self.clients.claim).toHaveBeenCalledOnce();
    // Aucune page ouverte n'est rechargée ni déplacée par le service worker, sauf à l'appui sur une notification.
    const beforeNotificationClick = source.split('self.addEventListener("notificationclick"')[0]!;
    expect(beforeNotificationClick).not.toMatch(/clients\.matchAll|\.navigate\(/);
  });
});

describe("service worker /sw.js : notifications (ticket 024)", () => {
  const MESSAGE = {
    title: "Nouveau rendez-vous",
    body: "Karim Benali · mardi 22 décembre à 14 h 30",
    url: "/pro/rdv/0b6f3a52-6a3b-4c1e-9d1e-2f6a4d7e8c90",
    tag: "0b6f3a52-6a3b-4c1e-9d1e-2f6a4d7e8c90",
    lang: "fr",
  };

  it("push : affiche toujours une notification, avec les icônes du produit, l'étiquette du rendez-vous et son adresse", async () => {
    const { self, listeners } = runServiceWorker(() => Promise.reject(new Error("inutile")));
    await dispatchWaiting(listeners, "push", pushEvent(MESSAGE));
    expect(self.registration.showNotification).toHaveBeenCalledWith(MESSAGE.title, {
      body: MESSAGE.body,
      icon: "/icons/rendo-192.png",
      badge: "/icons/rendo-monochrome-512.png",
      lang: "fr",
      dir: "ltr",
      tag: MESSAGE.tag,
      renotify: true,
      data: { url: MESSAGE.url },
    });
  });

  it("push en arabe : de droite à gauche", async () => {
    const { self, listeners } = runServiceWorker(() => Promise.reject(new Error("inutile")));
    await dispatchWaiting(listeners, "push", pushEvent({ ...MESSAGE, lang: "ar" }));
    expect(self.registration.showNotification.mock.calls[0]![1]).toMatchObject({ lang: "ar", dir: "rtl" });
  });

  it("push illisible ou adresse étrangère : une notification quand même, sans adresse", async () => {
    const { self, listeners } = runServiceWorker(() => Promise.reject(new Error("inutile")));
    await dispatchWaiting(listeners, "push", { data: { json: () => JSON.parse("pas du JSON") } });
    await dispatchWaiting(listeners, "push", pushEvent({ ...MESSAGE, url: "https://ailleurs.test/pro/x" }));
    await dispatchWaiting(listeners, "push", { data: null });
    expect(self.registration.showNotification).toHaveBeenCalledTimes(3);
    expect(self.registration.showNotification.mock.calls[0]![0]).toBe("Rendo");
    expect(self.registration.showNotification.mock.calls[1]![1]).toMatchObject({ data: { url: null } });
  });

  function notificationClick(url: unknown) {
    return { notification: { close: vi.fn(), data: { url } } };
  }

  it("appui : ferme la notification et ouvre le rendez-vous par P1 (?retour=) dans la fenêtre du site déjà ouverte", async () => {
    const open = fakeWindow("https://rendo.test/pro");
    const { self, listeners } = runServiceWorker(
      () => Promise.reject(new Error("inutile")),
      [fakeWindow("https://ailleurs.test/"), open],
    );
    const event = notificationClick(MESSAGE.url);
    await dispatchWaiting(listeners, "notificationclick", event);
    expect(event.notification.close).toHaveBeenCalledOnce();
    expect(self.clients.matchAll).toHaveBeenCalledWith({ type: "window", includeUncontrolled: true });
    expect(open.focus).toHaveBeenCalledOnce();
    expect(open.navigate).toHaveBeenCalledWith("/pro/connexion?retour=" + encodeURIComponent(MESSAGE.url));
    expect(self.clients.openWindow).not.toHaveBeenCalled();
  });

  it("appui sans fenêtre du site ouverte : nouvelle fenêtre ; adresse étrangère : l'agenda", async () => {
    const { self, listeners } = runServiceWorker(
      () => Promise.reject(new Error("inutile")),
      [fakeWindow("https://rendo.test/pro", false)],
    );
    await dispatchWaiting(listeners, "notificationclick", notificationClick(MESSAGE.url));
    expect(self.clients.openWindow).toHaveBeenLastCalledWith(
      "/pro/connexion?retour=" + encodeURIComponent(MESSAGE.url),
    );
    for (const url of [
      "https://ailleurs.test/pro/x",
      "//ailleurs.test/pro",
      "/rdv/abc",
      "/pro/../admin",
      null,
    ]) {
      await dispatchWaiting(listeners, "notificationclick", notificationClick(url));
      expect(self.clients.openWindow).toHaveBeenLastCalledWith("/pro");
    }
  });
});
