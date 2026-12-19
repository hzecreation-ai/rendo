import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { SERVICE_WORKER_REGISTRATION_SCRIPT, ServiceWorkerRegistration } from "./service-worker-registration";

// Ticket 023 (ADR 009) : inscription du service worker après le chargement, dans le site fabriqué seulement.
describe("inscription du service worker (ticket 023)", () => {
  it("site fabriqué : petit script en ligne, après l'événement load, portée /", () => {
    const html = renderToStaticMarkup(<ServiceWorkerRegistration isProductionBuild />);
    expect(html).toBe(`<script>${SERVICE_WORKER_REGISTRATION_SCRIPT}</script>`);
    expect(SERVICE_WORKER_REGISTRATION_SCRIPT).toContain('addEventListener("load"');
    expect(SERVICE_WORKER_REGISTRATION_SCRIPT).toContain(
      'navigator.serviceWorker.register("/sw.js",{scope:"/",updateViaCache:"none"})',
    );
    // Quelques centaines d'octets : n'alourdit pas le premier chargement de C1 (CA3).
    expect(SERVICE_WORKER_REGISTRATION_SCRIPT.length).toBeLessThan(300);
  });

  it("pnpm dev : rien", () => {
    expect(renderToStaticMarkup(<ServiceWorkerRegistration isProductionBuild={false} />)).toBe("");
  });
});
