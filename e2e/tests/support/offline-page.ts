import { createServer, request as httpRequest, type Server } from "node:http";
import type { AddressInfo } from "node:net";
import type { Page } from "@playwright/test";

// Page « hors ligne » (ticket 023, BUG-052) : elle choisit ses textes selon `navigator.onLine`, et le service worker ne
// l'affiche que si le site n'a pas répondu. Ces deux outils simulent l'un et l'autre.

type WindowWithFakeState = typeof window & { fakeIsOnline: boolean };

/** Fixe `navigator.onLine` dès l'ouverture des pages suivantes, sans toucher au réseau. */
export async function fakeOnLine(page: Page, isOnline: boolean): Promise<void> {
  await page.addInitScript((value) => {
    (window as WindowWithFakeState).fakeIsOnline = value;
    Object.defineProperty(Navigator.prototype, "onLine", {
      configurable: true,
      get: () => (window as WindowWithFakeState).fakeIsOnline,
    });
  }, isOnline);
}

/** Change `navigator.onLine` dans la page ouverte (après `fakeOnLine`), sans événement `online` ni `offline`. */
export async function changeOnLine(page: Page, isOnline: boolean): Promise<void> {
  await page.evaluate((value) => {
    (window as WindowWithFakeState).fakeIsOnline = value;
  }, isOnline);
}

export interface StoppableSite {
  baseURL: string;
  /** Pages entières demandées au site (chemins), dans l'ordre. */
  navigations: string[];
  /** Le site ne répond plus : connexion refusée, alors que le navigateur se dit toujours connecté. */
  stop(): Promise<void>;
  /** Le site répond de nouveau, à la même adresse. */
  restart(): Promise<void>;
}

/**
 * Copie du site à une autre adresse locale, qu'un test peut arrêter sans gêner les autres : un relais qui transmet
 * tout au vrai site (`targetURL`). Arrêté, son port est fermé, comme celui d'un serveur injoignable.
 */
export async function startStoppableSite(targetURL: string): Promise<StoppableSite> {
  const target = new URL(targetURL);
  const navigations: string[] = [];
  let server: Server;
  const listen = (port: number) =>
    new Promise<number>((resolve, reject) => {
      server = createServer((incoming, outgoing) => {
        if (incoming.headers["sec-fetch-mode"] === "navigate") navigations.push(incoming.url ?? "");
        const relayed = httpRequest(
          {
            hostname: target.hostname,
            port: target.port,
            path: incoming.url,
            method: incoming.method,
            headers: incoming.headers,
          },
          (response) => {
            outgoing.writeHead(response.statusCode ?? 502, response.headers);
            response.pipe(outgoing);
          },
        );
        relayed.on("error", () => outgoing.destroy());
        incoming.pipe(relayed);
      });
      server.once("error", reject);
      server.listen(port, "localhost", () => resolve((server.address() as AddressInfo).port));
    });
  const port = await listen(0);
  return {
    baseURL: `http://localhost:${port}`,
    navigations,
    stop: () =>
      new Promise((resolve) => {
        server.close(() => resolve());
        server.closeAllConnections();
      }),
    restart: async () => void (await listen(port)),
  };
}
