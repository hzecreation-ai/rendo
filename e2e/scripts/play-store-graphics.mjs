// Image de présentation et icône de la fiche Play Store (ticket 026-b) : `pnpm --filter @rdv/e2e play-store:graphics`.
// L'image est rendue par le Chromium de Playwright, déjà installé pour les tests ; l'icône est la copie, à l'octet
// près, de l'icône de l'appli installée (ticket 023). Dimensions et format : `tests/play-store-visuals.test.ts`.
import { copyFileSync, readFileSync } from "node:fs";
import path from "node:path";
import { chromium } from "@playwright/test";

const root = path.resolve(import.meta.dirname, "../..");
const visuals = path.join(root, "docs/play-store/visuels");

const svg = readFileSync(path.join(visuals, "image-de-presentation.svg"), "utf8");
const browser = await chromium.launch();
try {
  const page = await browser.newPage({ viewport: { width: 1024, height: 500 }, deviceScaleFactor: 1 });
  await page.setContent(`<style>body { margin: 0 } svg { display: block }</style>${svg}`);
  // Page opaque : Chromium écrit un PNG 24 bits, sans canal alpha.
  await page.screenshot({ path: path.join(visuals, "image-de-presentation.png") });
} finally {
  await browser.close();
}
copyFileSync(
  path.join(root, "apps/web/public/icons/rendo-maskable-512.png"),
  path.join(visuals, "icone-512.png"),
);
console.log("Écrits dans docs/play-store/visuels : image-de-presentation.png, icone-512.png.");
