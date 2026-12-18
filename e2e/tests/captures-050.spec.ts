import { randomUUID } from "node:crypto";
import { expect, test } from "@playwright/test";
import { addWeeklyAvailability, createProfessionalProfile } from "./helpers/database";
import { signIn, useOwnClientIp } from "./helpers/pro-login";

// Ticket 050 : captures avant/après de P10 « Thème » : après « Appliquer » (Encre), une autre carte cochée (Argile).
// Avant la correction, « Thème … appliqué » restait affiché au-dessus du bouton « Appliquer ce thème ». Français et
// arabe, téléphone et ordinateur. Ne tournent que si `CAPTURES_DIR` est donné (dossier hors du dépôt Git, par ex.
// `docs/captures/050/apres`) : `CAPTURES_DIR=… pnpm exec playwright test captures-050 --project=chromium-phone
// --project=chromium-desktop` depuis `e2e/`, le site construit.
const capturesDir = process.env.CAPTURES_DIR;

const NAMES = {
  fr: { CLAY: "Argile", INK: "Encre", apply: "Appliquer ce thème" },
  ar: { CLAY: "صلصال", INK: "حبر", apply: "تطبيق هذا المظهر" },
} as const;

test.describe("captures du ticket 050", () => {
  test.skip(!capturesDir, "captures seulement sur demande (CAPTURES_DIR)");
  test.skip(({ browserName }) => browserName !== "chromium", "captures dans Chromium");
  test.describe.configure({ timeout: 120_000 });

  for (const locale of ["fr", "ar"] as const) {
    test(`P10 ${locale} : autre carte cochée après « Appliquer »`, async ({ page, baseURL, isMobile }) => {
      const t = NAMES[locale];
      await useOwnClientIp(page);
      const email = await signIn(page);
      createProfessionalProfile(email, "CLAY", `e2e-${randomUUID()}`);
      addWeeklyAvailability(email);
      if (locale === "ar") {
        await page.context().addCookies([{ name: "NEXT_LOCALE", value: "ar", url: baseURL! }]);
      }
      await page.goto("/pro/reglages/theme");
      await page.waitForLoadState("networkidle");
      const card = (name: string) =>
        page.locator("label").filter({ has: page.getByRole("radio", { name: new RegExp(`^${name}`) }) });
      await card(t.INK).click();
      await page.getByRole("button", { name: t.apply, exact: true }).click();
      await expect(page.locator("main [role=status]")).toBeFocused();
      await card(t.CLAY).click();
      await expect(page.getByRole("button", { name: t.apply, exact: true })).toBeVisible();
      await page.evaluate(() => document.fonts.ready);
      const device = isMobile ? "telephone" : "ordinateur";
      await page.screenshot({ path: `${capturesDir}/p10-${locale}-${device}.png`, fullPage: true });
    });
  }
});
