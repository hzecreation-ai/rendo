import { randomUUID } from "node:crypto";
import { expect, type Page, test } from "@playwright/test";
import {
  addWeeklyAvailability,
  createProfessionalProfile,
  type ProfessionalTheme,
  setProfessionalTheme,
} from "./helpers/database";
import { signIn, useOwnClientIp } from "./helpers/pro-login";

// BUG-005 : captures du logo dans l'espace du professionnel, pour la validation du porteur : menu sur le côté
// (ordinateur) et barre du haut (téléphone) dans les trois thèmes, en français et en arabe ; en-tête de la mise en
// route (P2). Ne tournent que si `CAPTURES_DIR` est donné (dossier hors du dépôt Git, par ex. `docs/captures/BUG-005`,
// ignoré par Git) :
// `CAPTURES_DIR=… pnpm exec playwright test captures-bug005 --project=chromium-phone --project=chromium-desktop`
// depuis `e2e/`, le site construit et la base prête comme pour `pnpm test:e2e`.
const capturesDir = process.env.CAPTURES_DIR;

type Locale = "fr" | "ar";
const LOCALES: Locale[] = ["fr", "ar"];
const THEMES: Array<[ProfessionalTheme, string]> = [
  ["CLAY", "argile"],
  ["NIGHT_SAFFRON", "nuit-et-safran"],
  ["INK", "encre"],
];

test.describe("captures du BUG-005", () => {
  test.skip(!capturesDir, "captures seulement sur demande (CAPTURES_DIR)");
  test.skip(({ browserName }) => browserName !== "chromium", "captures dans Chromium");
  test.describe.configure({ timeout: 120_000 });

  async function shoot(page: Page, name: string) {
    await page.evaluate(() => document.fonts.ready);
    await page.screenshot({ path: `${capturesDir}/${name}.png` });
  }

  async function useLocale(page: Page, baseURL: string | undefined, locale: Locale) {
    await page.context().addCookies([{ name: "NEXT_LOCALE", value: locale, url: baseURL! }]);
  }

  test("agenda : menu (ordinateur) ou barre du haut (téléphone), trois thèmes, fr et ar", async ({
    page,
    baseURL,
    isMobile,
  }) => {
    const device = isMobile ? "telephone" : "ordinateur";
    await useOwnClientIp(page);
    const email = await signIn(page);
    createProfessionalProfile(email, "CLAY", `nadia-tazi-${randomUUID().slice(0, 4)}`);
    addWeeklyAvailability(email);
    for (const locale of LOCALES) {
      await useLocale(page, baseURL, locale);
      for (const [theme, label] of THEMES) {
        setProfessionalTheme(email, theme);
        await page.goto("/pro");
        await expect(page.locator("h1")).toBeVisible();
        await shoot(page, `agenda-${device}-${label}-${locale}`);
      }
    }
  });

  test("mise en route : en-tête de P2, trois thèmes, fr et ar", async ({ page, baseURL, isMobile }) => {
    const device = isMobile ? "telephone" : "ordinateur";
    await useOwnClientIp(page);
    const email = await signIn(page);
    createProfessionalProfile(email, "CLAY", `nadia-tazi-${randomUUID().slice(0, 4)}`, null);
    for (const locale of LOCALES) {
      await useLocale(page, baseURL, locale);
      for (const [theme, label] of THEMES) {
        setProfessionalTheme(email, theme);
        await page.goto("/pro/profil");
        await expect(page.locator("h1")).toBeVisible();
        await shoot(page, `mise-en-route-${device}-${label}-${locale}`);
      }
    }
  });

  test("320 px et police à 200 % : barre du haut et en-tête de la mise en route", async ({
    page,
    baseURL,
    isMobile,
  }) => {
    test.skip(!isMobile, "une fois suffit");
    await useOwnClientIp(page);
    const email = await signIn(page);
    createProfessionalProfile(email, "INK", `nadia-tazi-${randomUUID().slice(0, 4)}`);
    addWeeklyAvailability(email);
    await page.setViewportSize({ width: 320, height: 640 });
    for (const locale of LOCALES) {
      await useLocale(page, baseURL, locale);
      await page.goto("/pro");
      await expect(page.locator("h1")).toBeVisible();
      await page.addStyleTag({ content: "html { font-size: 200% !important; }" });
      await shoot(page, `agenda-320px-200pc-encre-${locale}`);
    }
  });
});
