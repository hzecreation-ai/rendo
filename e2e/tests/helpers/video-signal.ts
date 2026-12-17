import type { Page, WebSocketRoute } from "@playwright/test";

// Ticket 022-e : coupure du réseau simulée pendant la visio. La connexion de signalisation avec le serveur LiveKit
// (WebSocket `/rtc`) passe par Playwright ; la couper déclenche la reconnexion automatique de LiveKit (voile
// « Reconnexion… », puis « La connexion a été coupée » au bout d'environ 30 secondes). L'image (UDP) n'est pas
// coupée : une vraie coupure (Wi-Fi) reste à essayer sur appareil (022-z).

/** Code de fermeture d'une coupure simulée (plage réservée aux applications : envoyable tel quel). */
const CUT_CODE = 4000;

export interface SignalControl {
  /** Ferme les connexions ouvertes, des deux côtés, et refuse les nouvelles. */
  cut(): void;
  /** Laisse de nouveau passer les connexions. */
  restore(): void;
}

/** À appeler avant d'ouvrir la page de la visio. */
export async function controlVideoSignal(page: Page): Promise<SignalControl> {
  let isCut = false;
  const open: Array<{ page: WebSocketRoute; server: WebSocketRoute }> = [];
  const close = (socket: WebSocketRoute) =>
    void socket.close({ code: CUT_CODE, reason: "coupure simulée" }).catch(() => undefined);
  await page.routeWebSocket(
    (url) => url.pathname.startsWith("/rtc"),
    (socket) => {
      if (isCut) {
        close(socket);
        return;
      }
      open.push({ page: socket, server: socket.connectToServer() });
    },
  );
  return {
    cut: () => {
      isCut = true;
      for (const pair of open.splice(0)) {
        close(pair.page);
        close(pair.server);
      }
    },
    restore: () => {
      isCut = false;
    },
  };
}
