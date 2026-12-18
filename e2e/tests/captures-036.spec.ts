import { randomUUID } from "node:crypto";
import { expect, type Page, test } from "@playwright/test";
import { addAppointments, addWeeklyAvailability, createProfessionalProfile } from "./helpers/database";
import { signIn, useOwnClientIp } from "./helpers/pro-login";

// Ticket 036 : captures pour la validation du porteur (encadré « Supprimer votre compte ? » de P11, page
// « en cours de suppression », page publique /suppression-compte), en français et en arabe, sur téléphone et sur
// ordinateur, plus 320 px avec la police à 200 %. Ne tournent que si `CAPTURES_DIR` est donné (dossier hors du
// dépôt Git) : `CAPTURES_DIR=… pnpm --filter @rdv/e2e exec playwright test captures-036 --project=chromium-phone
// --project=chromium-desktop`.
const capturesDir = process.env.CAPTURES_DIR;
const MINUTE_MS = 60_000;

test.describe.configure({ timeout: 120_000 });

async function shoot(page: Page, name: string) {
  await page.evaluate(() => document.fonts.ready);
  await page.screenshot({ path: `${capturesDir}/${name}.png`, fullPage: true });
}

async function shootSmall(page: Page, name: string) {
  await page.setViewportSize({ width: 320, height: 640 });
  await page.addStyleTag({ content: "html { font-size: 200% !important; }" });
  await shoot(page, name);
}

test.describe("captures du ticket 036", () => {
  test.skip(!capturesDir, "captures seulement sur demande (CAPTURES_DIR)");
  test.skip(({ browserName }) => browserName !== "chromium", "captures dans Chromium");

  for (const locale of ["fr", "ar"] as const) {
    test(`P11 et page d'après, ${locale}`, async ({ page, baseURL, isMobile }) => {
      await useOwnClientIp(page);
      const device = isMobile ? "telephone" : "ordinateur";
      const email = await signIn(page);
      createProfessionalProfile(email, "CLAY", `e2e-${randomUUID()}`);
      addWeeklyAvailability(email);
      addAppointments(email, [
        { name: "Salma Bennani", startsAt: new Date(Date.now() + 30 * MINUTE_MS), durationMin: 30 },
        { name: "Karim Alaoui", startsAt: new Date(Date.now() + 26 * 60 * MINUTE_MS) },
      ]);
      await page.context().addCookies([{ name: "NEXT_LOCALE", value: locale, url: baseURL! }]);
      await page.goto("/pro/reglages/compte");
      await shoot(page, `p11-${locale}-${device}`);
      await page.goto("/pro/reglages/compte?supprimer");
      await expect(page.locator("[data-delete-confirm]")).toBeVisible();
      await page.locator("[data-delete-confirm]").scrollIntoViewIfNeeded();
      await shoot(page, `p11-confirmation-${locale}-${device}`);
      if (isMobile) await shootSmall(page, `p11-confirmation-${locale}-320px-200pc`);

      if (isMobile) await page.setViewportSize({ width: 412, height: 915 });
      await page.locator("[data-delete-confirm] button").click();
      await expect(page).toHaveURL(/\/pro\/compte-supprime/);
      await shoot(page, `compte-supprime-${locale}-${device}`);
      if (isMobile) await shootSmall(page, `compte-supprime-${locale}-320px-200pc`);
    });

    test(`page publique, ${locale}`, async ({ page, isMobile }) => {
      const device = isMobile ? "telephone" : "ordinateur";
      await page.goto(locale === "fr" ? "/suppression-compte" : "/ar/suppression-compte");
      await shoot(page, `suppression-compte-${locale}-${device}`);
      if (isMobile) await shootSmall(page, `suppression-compte-${locale}-320px-200pc`);
    });
  }
});
