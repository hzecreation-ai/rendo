import { mkdirSync } from "node:fs";
import path from "node:path";
import { expect, type Page, test } from "@playwright/test";
import { fakeOnLine } from "./support/offline-page";
import { LARGE_TEXT_CSS } from "./support/page-checks";

// BUG-052 : captures des deux cas de la page « hors ligne » pour la validation du porteur : téléphone hors connexion, et
// Rendo injoignable alors que le téléphone se dit connecté ; à l'ouverture, après un « Réessayer » raté dans chaque
// langue, sur ordinateur, et à 320 px avec la police à 200 %. Ne tournent que si `CAPTURES_DIR` est donné (dossier hors
// du dépôt Git) : `CAPTURES_DIR=… pnpm --filter @rdv/e2e exec playwright test captures-bug052
// --project=chromium-phone --project=chromium-desktop`.
const capturesDir = process.env.CAPTURES_DIR;

async function failRetry(page: Page, locale: "fr" | "ar") {
  await page.locator(`section[lang="${locale}"] button`).click();
  await expect(page.locator(`#offline-status-${locale}`)).not.toBeEmpty();
}

test.describe("captures du BUG-052", () => {
  test.skip(!capturesDir, "captures seulement sur demande (CAPTURES_DIR)");
  test.skip(({ browserName }) => browserName !== "chromium", "captures dans Chromium");
  test.beforeAll(() => mkdirSync(capturesDir!, { recursive: true }));

  for (const [state, isOnline] of [
    ["injoignable", true],
    ["hors-connexion", false],
  ] as const) {
    test(state, async ({ page, isMobile }) => {
      const device = isMobile ? "telephone" : "ordinateur";
      const shoot = (name: string) =>
        page.screenshot({ path: path.join(capturesDir!, `${state}-${name}.png`), fullPage: true });
      await fakeOnLine(page, isOnline);
      await page.route("**/hors-ligne", (route) =>
        route.request().method() === "HEAD" ? route.abort() : route.continue(),
      );
      await page.goto("/hors-ligne");
      await shoot(`${device}-ouverture`);
      await failRetry(page, "fr");
      await shoot(`${device}-essai-rate-fr`);
      await failRetry(page, "ar");
      await shoot(`${device}-essai-rate-ar`);
      if (!isMobile) return;
      await page.setViewportSize({ width: 320, height: 640 });
      await page.reload();
      await page.addStyleTag({ content: LARGE_TEXT_CSS });
      await shoot("320px-200pc-ouverture");
      await failRetry(page, "fr");
      await shoot("320px-200pc-essai-rate-fr");
      await failRetry(page, "ar");
      await shoot("320px-200pc-essai-rate-ar");
    });
  }
});
