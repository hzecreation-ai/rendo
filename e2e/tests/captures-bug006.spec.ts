import { randomUUID } from "node:crypto";
import { writeFileSync } from "node:fs";
import { expect, type Page, test } from "@playwright/test";
import { createBookableProfessional } from "./helpers/database";
import { signIn, useOwnClientIp } from "./helpers/pro-login";

// BUG-006 : captures des initiales de la pastille pour la recette (P2, C1, image de l'aperçu du lien), thème
// Argile, un nom arabe à article et un nom latin. Ne tournent que si `CAPTURES_DIR` est donné (dossier hors du
// dépôt Git, par ex. `docs/captures/BUG-006`, ignoré par Git) :
// `CAPTURES_DIR=… pnpm exec playwright test captures-bug006 --project=chromium-phone --project=chromium-desktop`
// depuis `e2e/`, le site construit et la base prête comme pour `pnpm test:e2e`.
const capturesDir = process.env.CAPTURES_DIR;

const NAMES: Array<[displayName: string, label: string]> = [
  ["نادية التازي", "nom-arabe"],
  ["Nadia Tazi", "nom-latin"],
  ["Coach كريم", "nom-mele"],
];

test.describe("captures du BUG-006", () => {
  test.skip(!capturesDir, "captures seulement sur demande (CAPTURES_DIR)");
  test.skip(({ browserName }) => browserName !== "chromium", "captures dans Chromium");
  test.describe.configure({ timeout: 120_000 });

  async function shoot(page: Page, name: string) {
    await page.evaluate(() => document.fonts.ready);
    await page.screenshot({ path: `${capturesDir}/${name}.png`, fullPage: true });
  }

  for (const [displayName, label] of NAMES) {
    test(`P2 (aperçu, ordinateur), ${label}`, async ({ page, isMobile }) => {
      test.skip(isMobile, "l'aperçu de P2 n'existe que sur ordinateur");
      await useOwnClientIp(page);
      await signIn(page);
      await page.locator("#pro-profile-name").fill(displayName);
      await page.locator("#pro-profile-profession").fill("Coach");
      await expect(page.getByRole("complementary", { name: "Ce que verront vos clients" })).toContainText(
        displayName,
      );
      await shoot(page, `p2-ordinateur-argile-${label}`);
    });

    test(`C1 et image de l'aperçu, ${label}`, async ({ page, isMobile, request }) => {
      const device = isMobile ? "telephone" : "ordinateur";
      const slug = `capture-${randomUUID().slice(0, 8)}`;
      createBookableProfessional({ slug, displayName, profession: "Coach", theme: "CLAY", ranges: [] });
      await page.goto(`/${slug}`);
      await expect(page.locator("h1, p").filter({ hasText: displayName }).first()).toBeVisible();
      await shoot(page, `c1-${device}-argile-${label}`);
      if (isMobile) return;
      // Image de l'aperçu : adresse lue dans la balise `og:image`, comme le robot de WhatsApp.
      const html = await (
        await request.get(`/${slug}`, { headers: { "User-Agent": "WhatsApp/2.23.20.0 A" } })
      ).text();
      const imageUrl = /<meta property="og:image" content="([^"]+)"/.exec(html)?.[1];
      expect(imageUrl).toBeTruthy();
      const image = await request.get(new URL(imageUrl!.replace(/&amp;/g, "&")).pathname);
      expect(image.headers()["content-type"]).toBe("image/png");
      writeFileSync(`${capturesDir}/apercu-argile-${label}.png`, await image.body());
    });
  }
});
