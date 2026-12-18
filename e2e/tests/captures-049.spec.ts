import { randomUUID } from "node:crypto";
import { expect, type Page, test } from "@playwright/test";
import { addWeeklyAvailability, createProfessionalProfile } from "./helpers/database";
import { signIn, useOwnClientIp } from "./helpers/pro-login";
import { LONGEST_PROFILE_TEXTS } from "./helpers/wrapping-field";

// Ticket 049 : captures pour la recette (CA4) : nom de 60 caractères et métier de 80 caractères dans P2 « Votre
// profil » et P11 « Votre compte », fr et ar, téléphone et ordinateur, puis 320 px et police à 200 %.
// Ne tournent que si `CAPTURES_DIR` est donné (dossier hors du dépôt Git, par ex. `docs/captures/049/apres`,
// ignoré) : `CAPTURES_DIR=… pnpm exec playwright test captures-049 --project=chromium-phone
// --project=chromium-desktop` depuis `e2e/`, le site construit et la base prête comme pour `pnpm test:e2e`.
const capturesDir = process.env.CAPTURES_DIR;

type Locale = "fr" | "ar";

const SCREENS = [
  { screen: "p2", path: "/pro/profil", prefix: "pro-profile" },
  { screen: "p11", path: "/pro/reglages/compte", prefix: "pro-account" },
] as const;

test.describe("captures du ticket 049", () => {
  test.skip(!capturesDir, "captures seulement sur demande (CAPTURES_DIR)");
  test.skip(({ browserName }) => browserName !== "chromium", "captures dans Chromium");

  const device = (isMobile: boolean) => (isMobile ? "telephone" : "ordinateur");

  /** Capture de la fenêtre agrandie à la hauteur de la page (la barre du bas, fixée, reste à sa place). */
  async function shoot(page: Page, name: string) {
    await page.evaluate(() => document.fonts.ready);
    await page.waitForLoadState("networkidle");
    const width = page.viewportSize()?.width ?? 400;
    const viewportHeight = page.viewportSize()?.height ?? 800;
    const height = await page.evaluate(() => document.documentElement.scrollHeight);
    if (height > viewportHeight) await page.setViewportSize({ width, height });
    await page.screenshot({ path: `${capturesDir}/${name}.png` });
  }

  /** P2 : compte neuf sans profil ; P11 : profil complet et une plage. */
  async function open(page: Page, screen: (typeof SCREENS)[number], locale: Locale, baseURL?: string) {
    await useOwnClientIp(page);
    const email = await signIn(page);
    if (screen.screen === "p11") {
      createProfessionalProfile(email, "CLAY", `e2e-049-${randomUUID().slice(0, 8)}`);
      addWeeklyAvailability(email);
    }
    if (locale === "ar") {
      await page.context().addCookies([{ name: "NEXT_LOCALE", value: "ar", url: baseURL! }]);
    }
    await page.goto(screen.path);
    await expect(page.locator("h1").first()).toBeVisible();
    await page.waitForLoadState("networkidle");
  }

  async function fillLong(page: Page, prefix: string, locale: Locale) {
    await page.locator(`#${prefix}-name`).fill(LONGEST_PROFILE_TEXTS[locale].name);
    await page.locator(`#${prefix}-profession`).fill(LONGEST_PROFILE_TEXTS[locale].profession);
    // Focus hors des champs : le texte se lit depuis son début.
    await page.locator("h1").first().click();
  }

  for (const screen of SCREENS) {
    for (const locale of ["fr", "ar"] as const) {
      test(`${screen.screen}, nom et métier longs, ${locale}`, async ({ page, isMobile, baseURL }) => {
        await open(page, screen, locale, baseURL);
        await fillLong(page, screen.prefix, locale);
        await shoot(page, `${screen.screen}-long-${locale}-${device(isMobile)}`);
      });

      test(`${screen.screen}, 320 px, police à 200 %, ${locale}`, async ({ page, isMobile, baseURL }) => {
        test.skip(!isMobile, "petit écran : sur téléphone");
        await page.setViewportSize({ width: 320, height: 640 });
        await open(page, screen, locale, baseURL);
        await page.addStyleTag({ content: "html { font-size: 200% !important; }" });
        await fillLong(page, screen.prefix, locale);
        await shoot(page, `${screen.screen}-long-${locale}-320px-200pc`);
      });
    }
  }
});
