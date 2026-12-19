import { randomUUID } from "node:crypto";
import { expect, type Page, test } from "@playwright/test";
import { addWeeklyAvailability, createProfessionalProfile } from "./helpers/database";
import { signIn, useOwnClientIp } from "./helpers/pro-login";
import { type FakePushOptions, installFakePush } from "./helpers/push";

// Ticket 024 : captures pour la validation du porteur (ligne « Notifications » des Réglages, écran en français et
// en arabe, sur téléphone et sur ordinateur : désactivées, en attente de la réponse, activées, bloquées, iPhone ;
// 320 px avec la police à 200 %). La question du navigateur et la notification elle-même sont dessinées par le
// système : elles ne se capturent pas ici (l'exemple de l'écran les représente).
// Ne tournent que si `CAPTURES_DIR` est donné (dossier hors du dépôt Git) : `CAPTURES_DIR=… pnpm --filter @rdv/e2e
// exec playwright test captures-024 --project=chromium-phone --project=chromium-desktop --project=webkit-phone`.
const capturesDir = process.env.CAPTURES_DIR;
const NOTIFICATIONS_PATH = "/pro/reglages/notifications";

test.describe.configure({ timeout: 120_000 });

async function shoot(page: Page, name: string, fullPage = true) {
  await page.evaluate(() => document.fonts.ready);
  await page.screenshot({ path: `${capturesDir}/${name}.png`, fullPage });
}

/** Professionnel prêt, connecté, dans cette langue, avec l'appareil simulé. */
async function prepare(page: Page, locale: "fr" | "ar", baseURL: string, options: FakePushOptions = {}) {
  await useOwnClientIp(page);
  await installFakePush(page, options);
  const email = await signIn(page);
  createProfessionalProfile(email, "CLAY", `e2e-024-${randomUUID()}`);
  addWeeklyAvailability(email);
  await page.context().addCookies([{ name: "NEXT_LOCALE", value: locale, url: baseURL }]);
}

async function openScreen(page: Page) {
  await page.goto(NOTIFICATIONS_PATH);
  await expect(page.locator('main [aria-busy="true"]')).toHaveCount(0);
  await expect(page.locator("main button, main [role=img], main ol").first()).toBeVisible();
}

test.describe("captures du ticket 024", () => {
  test.skip(!capturesDir, "captures seulement sur demande (CAPTURES_DIR)");

  for (const locale of ["fr", "ar"] as const) {
    test(`activer, ${locale}`, async ({ page, baseURL, isMobile, browserName }) => {
      test.skip(browserName !== "chromium", "téléphone Android et ordinateur dans Chromium");
      const device = isMobile ? "telephone" : "ordinateur";
      await prepare(page, locale, baseURL!);
      await page.goto("/pro/reglages");
      await expect(page.locator("main").getByRole("link", { name: /Notifications|الإشعارات/ })).toContainText(
        /Désactivées|غير مفعّلة/,
      );
      await shoot(page, `reglages-ligne-${locale}-${device}`);
      await openScreen(page);
      await shoot(page, `desactivees-${locale}-${device}`);
      await page.locator("main button").click();
      await expect(page.getByRole("button", { name: /Désactiver|إيقاف/ })).toBeVisible();
      await shoot(page, `activees-${locale}-${device}`);
      await page.reload();
      await openScreen(page);
      await shoot(page, `activees-visite-suivante-${locale}-${device}`);
      await page.goto("/pro/reglages");
      await expect(page.locator("main").getByRole("link", { name: /Notifications|الإشعارات/ })).toContainText(
        /Activées|مفعّلة/,
      );
      await shoot(page, `reglages-ligne-activees-${locale}-${device}`, false);
    });

    test(`en attente de la réponse, ${locale}`, async ({ page, baseURL, isMobile, browserName }) => {
      test.skip(browserName !== "chromium", "dans Chromium");
      const device = isMobile ? "telephone" : "ordinateur";
      await prepare(page, locale, baseURL!, { isAnswerHeld: true });
      await openScreen(page);
      await page.locator("main button").click();
      await expect(page.locator("main button[aria-disabled=true]")).toBeVisible();
      await shoot(page, `en-attente-${locale}-${device}`);
    });

    test(`bloquées, ${locale}`, async ({ page, baseURL, isMobile, browserName }) => {
      const device = browserName === "webkit" ? "iphone" : isMobile ? "telephone" : "ordinateur";
      test.skip(browserName === "webkit" && !isMobile, "Safari sur ordinateur : pas de capture");
      await prepare(page, locale, baseURL!, { initialPermission: "denied" });
      await openScreen(page);
      await shoot(page, `bloquees-${locale}-${device}`);
      if (isMobile && browserName === "chromium") {
        await page.setViewportSize({ width: 320, height: 640 });
        await page.addStyleTag({ content: "html { font-size: 200% !important; }" });
        await shoot(page, `bloquees-${locale}-320px-200pc`);
      }
    });

    test(`iPhone hors écran d'accueil, ${locale}`, async ({ page, baseURL, isMobile, browserName }) => {
      test.skip(browserName !== "webkit" || !isMobile, "iPhone seulement");
      await prepare(page, locale, baseURL!, { hasPushManager: false });
      await openScreen(page);
      await shoot(page, `iphone-ecran-accueil-${locale}`);
    });

    test(`320 px et police à 200 %, ${locale}`, async ({ page, baseURL, isMobile, browserName }) => {
      test.skip(browserName !== "chromium" || !isMobile, "téléphone");
      await prepare(page, locale, baseURL!);
      await page.setViewportSize({ width: 320, height: 640 });
      await openScreen(page);
      await page.addStyleTag({ content: "html { font-size: 200% !important; }" });
      await shoot(page, `desactivees-${locale}-320px-200pc`);
    });
  }
});
