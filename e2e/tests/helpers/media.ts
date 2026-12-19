import type { BrowserContext, Page } from "@playwright/test";

// Caméra et micro dans les tests de la visio (ticket 022-c) : Chromium fournit une caméra et un micro simulés et
// accepte d'office la demande d'accès (`playwright.config.ts`) ; les refus sont simulés ici, dans la page.

/**
 * Réponse simulée du navigateur à la demande d'accès : `granted` (caméra et micro simulés de Chromium, fenêtre
 * acceptée d'office), `cameraDenied` (caméra bloquée dans les réglages du site, micro déjà accordé) ou `allDenied`
 * (la personne a refusé ou fermé la fenêtre : le micro reste « à demander »). Compte aussi les demandes faites
 * (`window.__mediaRequests`) : il ne doit y en avoir qu'une (CA1).
 */
export type MediaAnswer = "granted" | "cameraDenied" | "allDenied";

export async function simulateMediaAnswer(context: BrowserContext, answer: MediaAnswer): Promise<void> {
  await context.addInitScript((mode: MediaAnswer) => {
    const media = navigator.mediaDevices;
    const original = media.getUserMedia.bind(media);
    const counter = window as unknown as { __mediaRequests: number };
    counter.__mediaRequests = 0;
    media.getUserMedia = async (constraints?: MediaStreamConstraints) => {
      counter.__mediaRequests += 1;
      if (mode === "allDenied" || (mode === "cameraDenied" && constraints?.video)) {
        throw new DOMException("Permission denied", "NotAllowedError");
      }
      return original(constraints);
    };
    if (mode === "granted") return;
    const query = navigator.permissions.query.bind(navigator.permissions);
    navigator.permissions.query = async (descriptor: PermissionDescriptor) =>
      (descriptor.name as string) === "microphone"
        ? ({ state: mode === "cameraDenied" ? "granted" : "prompt" } as PermissionStatus)
        : query(descriptor);
  }, answer);
}

/** Nombre de demandes d'accès à la caméra ou au micro faites par la page. */
export async function mediaRequests(page: Page): Promise<number> {
  return page.evaluate(() => (window as unknown as { __mediaRequests: number }).__mediaRequests);
}

/**
 * Le navigateur du test a-t-il ce que demande l'écran C5 (connexion directe WebRTC et accès à la caméra) ? Même
 * contrôle que la page (`video-support.ts`). BUG-016 : le WebKit de Playwright pour Windows n'a pas WebRTC ; C5 y
 * montre, à juste titre, « Ouvrez ce lien dans Chrome ou Safari » après la prise en main de la page.
 */
export async function canRunVideo(page: Page): Promise<boolean> {
  return page.evaluate(
    () =>
      typeof window.RTCPeerConnection === "function" &&
      typeof navigator.mediaDevices?.getUserMedia === "function",
  );
}
