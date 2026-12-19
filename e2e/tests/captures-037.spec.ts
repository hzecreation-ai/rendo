import { randomUUID } from "node:crypto";
import { type Page, test } from "@playwright/test";
import {
  addWeeklyAvailability,
  createBookableProfessional,
  createProfessionalProfile,
} from "./helpers/database";
import { signIn, useOwnClientIp } from "./helpers/pro-login";

// Ticket 037 : captures pour la validation du porteur (page « Confidentialité » en français et en arabe, sur
// téléphone et sur ordinateur, ouverte depuis les Réglages, à 320 px avec la police à 200 % ; liens de C2 et de P9).
// Ne tournent que si `CAPTURES_DIR` est donné (dossier hors du dépôt Git) : `CAPTURES_DIR=… pnpm --filter @rdv/e2e
// exec playwright test captures-037 --project=chromium-phone --project=chromium-desktop`.
const capturesDir = process.env.CAPTURES_DIR;

test.describe.configure({ timeout: 120_000 });

async function shoot(page: Page, name: string, fullPage = true) {
  await page.evaluate(() => document.fonts.ready);
  await page.screenshot({ path: `${capturesDir}/${name}.png`, fullPage });
}

test.describe("captures du ticket 037", () => {
  test.skip(!capturesDir, "captures seulement sur demande (CAPTURES_DIR)");
  test.skip(({ browserName }) => browserName !== "chromium", "captures dans Chromium");

  for (const locale of ["fr", "ar"] as const) {
    const path = locale === "fr" ? "/confidentialite" : "/ar/confidentialite";

    test(`page, ${locale}`, async ({ page, isMobile }) => {
      const device = isMobile ? "telephone" : "ordinateur";
      await page.goto(path);
      await shoot(page, `confidentialite-${locale}-${device}`);
      await shoot(page, `confidentialite-${locale}-${device}-haut`, false);
      await page.goto(`${path}?depuis=reglages`);
      await shoot(page, `confidentialite-depuis-reglages-${locale}-${device}-haut`, false);
      if (isMobile) {
        await page.goto(path);
        await page.setViewportSize({ width: 320, height: 640 });
        await page.addStyleTag({ content: "html { font-size: 200% !important; }" });
        await shoot(page, `confidentialite-${locale}-320px-200pc-haut`, false);
      }
    });

    test(`liens de C2 et de P9, ${locale}`, async ({ page, baseURL, isMobile }) => {
      await useOwnClientIp(page);
      const device = isMobile ? "telephone" : "ordinateur";
      await page.context().addCookies([{ name: "NEXT_LOCALE", value: locale, url: baseURL! }]);
      const slug = `e2e-037-${randomUUID()}`;
      createBookableProfessional({
        slug,
        ranges: [0, 1, 2, 3, 4, 5, 6].map((weekday) => ({
          weekday,
          start: "09:00",
          end: "12:00",
          mode: "VIDEO" as const,
        })),
      });
      const day = new Date(Date.now() + 3 * 86_400_000).toISOString().slice(0, 10);
      await page.goto(`/${slug}/reserver?creneau=${day}T09:00Z`);
      await shoot(page, `c2-${locale}-${device}`);

      // Connexion en français (textes des aides de test), puis langue de la capture.
      await page.context().addCookies([{ name: "NEXT_LOCALE", value: "fr", url: baseURL! }]);
      const email = await signIn(page);
      createProfessionalProfile(email, "CLAY", `e2e-${randomUUID()}`);
      addWeeklyAvailability(email);
      await page.context().addCookies([{ name: "NEXT_LOCALE", value: locale, url: baseURL! }]);
      await page.goto("/pro/reglages");
      await shoot(page, `p9-${locale}-${device}`);
    });
  }
});
