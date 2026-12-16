import { randomUUID } from "node:crypto";
import { expect, type Page, test } from "@playwright/test";
import { createProfessionalProfile, type ProfessionalTheme } from "./helpers/database";
import { LOGIN_PATH, signIn, useOwnClientIp } from "./helpers/pro-login";

// Ticket 032-b, CA8 et CA10 : captures pour la validation du porteur. Ne tournent que si `CAPTURES_DIR` est donné
// (dossier de destination, hors du dépôt Git) : `CAPTURES_DIR=… pnpm exec playwright test captures-032b
// --project=chromium-phone --project=chromium-desktop` depuis `e2e/`.
const capturesDir = process.env.CAPTURES_DIR;

test.describe("captures du ticket 032-b", () => {
  test.skip(!capturesDir, "captures seulement sur demande (CAPTURES_DIR)");
  test.skip(({ browserName }) => browserName !== "chromium", "captures dans Chromium");

  const device = (isMobile: boolean) => (isMobile ? "telephone" : "ordinateur");

  async function shoot(page: Page, name: string) {
    await page.evaluate(() => document.fonts.ready);
    await page.waitForLoadState("networkidle");
    await page.screenshot({ path: `${capturesDir}/${name}.png`, fullPage: true });
  }

  test("P1, identité du produit", async ({ page, isMobile }) => {
    await page.goto(LOGIN_PATH);
    await shoot(page, `p1-brand-fr-${device(isMobile)}`);
  });

  for (const [theme, set] of [
    ["CLAY", "A-argile"],
    ["NIGHT_SAFFRON", "B-nuit-et-safran"],
    ["INK", "C-encre"],
  ] as Array<[ProfessionalTheme, string]>) {
    test(`espace provisoire en ${set}`, async ({ page, isMobile }) => {
      await useOwnClientIp(page);
      const email = await signIn(page);
      createProfessionalProfile(email, theme, `e2e-${randomUUID()}`);
      await page.goto("/pro");
      await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
      await shoot(page, `espace-${set}-fr-${device(isMobile)}`);
    });
  }

  for (const slug of ["demo-salma", "demo-karim", "demo-yasmine"]) {
    test(`page du lien (écran C1 depuis le ticket 014) ${slug}`, async ({ page, isMobile }) => {
      await page.goto(`/${slug}`);
      await shoot(page, `lien-${slug}-fr-${device(isMobile)}`);
    });
  }

  test("page « introuvable », cas 1 bilingue", async ({ page, isMobile }) => {
    await page.goto("/une/adresse/inconnue");
    await shoot(page, `introuvable-bilingue-${device(isMobile)}`);
    if (!isMobile) return;
    await page.setViewportSize({ width: 320, height: 640 });
    await page.addStyleTag({ content: "html { font-size: 200% !important; }" });
    await shoot(page, "introuvable-bilingue-320px-200pc");
  });

  for (const locale of ["fr", "ar"] as const) {
    test(`page « introuvable », cas 2 en ${locale}`, async ({ page, context, baseURL, isMobile }) => {
      await context.addCookies([{ name: "NEXT_LOCALE", value: locale, url: baseURL! }]);
      await page.goto(`/lien-inconnu-${randomUUID()}`);
      await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
      await shoot(page, `introuvable-${locale}-${device(isMobile)}`);
    });
  }

  for (const theme of ["clay", "night-saffron"] as const) {
    test(`lien de langue en ${theme}, après`, async ({ page, context, baseURL, isMobile }) => {
      test.skip(!isMobile, "même cadrage que la capture « avant » (téléphone)");
      await context.addCookies([{ name: "NEXT_LOCALE", value: "fr", url: baseURL! }]);
      await page.goto(`/exemples/elements-de-base?theme=${theme}`);
      await page.evaluate(() => document.fonts.ready);
      await page.waitForLoadState("networkidle");
      const link = page.getByRole("link", { name: "العربية" });
      await link.scrollIntoViewIfNeeded();
      const box = (await link.boundingBox())!;
      await page.screenshot({
        path: `${capturesDir}/lien-langue-${theme}-fr-apres.png`,
        clip: {
          x: 0,
          y: Math.max(0, box.y - 60),
          width: page.viewportSize()!.width,
          height: box.height + 100,
        },
      });
    });
  }
});
