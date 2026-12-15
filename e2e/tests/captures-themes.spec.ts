import { expect, test } from "@playwright/test";

// Ticket 032-a, CA10 : captures des quatre jeux (trois thèmes et identité du produit), en français et en arabe,
// sur téléphone et sur ordinateur, pour la validation du porteur. Ne tournent que si `CAPTURES_DIR` est donné
// (dossier de destination, hors du dépôt Git) : `CAPTURES_DIR=… pnpm --filter @rdv/e2e exec playwright test
// captures-themes --project=chromium-phone --project=chromium-desktop`.
const PAGE_PATH = "/exemples/elements-de-base";
const THEME_SETS = ["clay", "night-saffron", "ink", "brand"] as const;
const capturesDir = process.env.CAPTURES_DIR;

test.describe("captures des thèmes", () => {
  test.skip(!capturesDir, "captures seulement sur demande (CAPTURES_DIR)");
  test.skip(({ browserName }) => browserName !== "chromium", "captures dans Chromium");

  for (const locale of ["fr", "ar"] as const) {
    for (const theme of THEME_SETS) {
      test(`${theme} ${locale}`, async ({ page, context, baseURL, isMobile }) => {
        await context.addCookies([{ name: "NEXT_LOCALE", value: locale, url: baseURL! }]);
        await page.goto(`${PAGE_PATH}?theme=${theme}`);
        await expect(page.locator("html")).toHaveAttribute("lang", locale);
        await page.evaluate(() => document.fonts.ready);
        const device = isMobile ? "telephone" : "ordinateur";
        await page.screenshot({ path: `${capturesDir}/${theme}-${locale}-${device}.png`, fullPage: true });

        // Police agrandie à 200 % sur le plus petit téléphone visé (320 px) : capture sur téléphone seulement.
        if (!isMobile) return;
        await page.setViewportSize({ width: 320, height: 640 });
        await page.addStyleTag({ content: "html { font-size: 200% !important; }" });
        await page.evaluate(() => document.fonts.ready);
        await page.screenshot({ path: `${capturesDir}/${theme}-${locale}-320px-200pc.png`, fullPage: true });
      });
    }
  }
});
