import { describe, expect, it, vi } from "vitest";
import { buildOfflinePageHtml, loadOfflinePageTexts } from "./offline-page";
import { buildServiceWorkerSource } from "./service-worker";

// Ticket 023, CA2 (ADR 009) : service worker sans aucun cache, page « hors ligne » seulement en cas d'échec réseau.
const OFFLINE_HTML = buildOfflinePageHtml(loadOfflinePageTexts());
const source = buildServiceWorkerSource(OFFLINE_HTML);

type Listener = (event: unknown) => void;

/** Fait tourner le code du service worker dans un faux environnement de navigateur. */
function runServiceWorker(fetchImplementation: (request: unknown) => Promise<Response>) {
  const listeners = new Map<string, Listener>();
  const self = {
    addEventListener: (type: string, listener: Listener) => listeners.set(type, listener),
    skipWaiting: vi.fn(),
    clients: { claim: vi.fn(async () => undefined) },
    registration: { navigationPreload: { enable: vi.fn(async () => undefined) } },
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

  it("erreur du serveur (404, 500) : la réponse passe telle quelle", async () => {
    for (const status of [404, 500]) {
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
    // Aucune page ouverte n'est rechargée ni déplacée par le service worker.
    expect(source).not.toMatch(/clients\.matchAll|\.navigate\(/);
  });
});
