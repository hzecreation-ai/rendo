import { randomUUID } from "node:crypto";
import { expect, type Page, test } from "@playwright/test";
import { addWeeklyAvailability, createProfessionalProfile } from "./helpers/database";
import { signIn, useOwnClientIp } from "./helpers/pro-login";

// Ticket 045 : captures pour la validation du porteur : P4 « Votre lien » quand la langue de l'interface (cookie)
// et celle du compte (`Professional.locale`) diffèrent ; téléphone et ordinateur.
// Ne tournent que si `CAPTURES_DIR` est donné (dossier hors du dépôt Git, par ex. `docs/captures/045/apres`, ignoré) :
// `CAPTURES_DIR=… pnpm exec playwright test captures-045 --project=chromium-phone --project=chromium-desktop`
// depuis `e2e/`, le site construit et la base prête comme pour `pnpm test:e2e`.
const capturesDir = process.env.CAPTURES_DIR;

type Locale = "fr" | "ar";

test.describe("captures du ticket 045", () => {
  test.skip(!capturesDir, "captures seulement sur demande (CAPTURES_DIR)");
  test.skip(({ browserName }) => browserName !== "chromium", "captures dans Chromium");

  const device = (isMobile: boolean) => (isMobile ? "telephone" : "ordinateur");

  /** Capture de la page entière (fenêtre agrandie à la hauteur de la page). */
  async function shoot(page: Page, name: string) {
    await page.evaluate(() => document.fonts.ready);
    await page.waitForLoadState("networkidle");
    const width = page.viewportSize()?.width ?? 400;
    const viewportHeight = page.viewportSize()?.height ?? 800;
    const height = await page.evaluate(() => document.documentElement.scrollHeight);
    if (height > viewportHeight) await page.setViewportSize({ width, height });
    await page.screenshot({ path: `${capturesDir}/${name}.png` });
  }

  const cases: { ui: Locale; account: Locale }[] = [
    { ui: "ar", account: "fr" },
    { ui: "fr", account: "ar" },
  ];

  for (const { ui, account } of cases) {
    test(`P4, interface ${ui}, compte ${account}`, async ({ page, isMobile, baseURL }) => {
      await useOwnClientIp(page);
      const email = await signIn(page);
      createProfessionalProfile(email, "CLAY", `nadia-tazi-${randomUUID().slice(0, 4)}`, undefined, account);
      addWeeklyAvailability(email);
      await page.context().addCookies([{ name: "NEXT_LOCALE", value: ui, url: baseURL! }]);
      await page.goto("/pro/lien");
      await expect(page.locator("h1").first()).toBeVisible();
      await shoot(page, `p4-interface-${ui}-compte-${account}-${device(isMobile)}`);
    });
  }
});
