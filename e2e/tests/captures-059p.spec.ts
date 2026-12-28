import { expect, type Page } from "@playwright/test";
import { allOn, type Locale, signInReadyProfessional, test, useLocale } from "./helpers/all-on";
import { enlargeText } from "./support/page-checks";

// Ticket 059-p (CA5) : captures pour la validation du porteur, abonnement réglé, données fictives, aucun prix.
// Ne tournent que si `CAPTURES_DIR` est donné (dossier hors du dépôt Git), le site construit, depuis `e2e/` :
// `CAPTURES_DIR=… pnpm exec playwright test captures-059p`.
const capturesDir = process.env.CAPTURES_DIR;

type Device = "telephone" | "ordinateur";

async function shoot(page: Page, file: string, fullPage = true) {
  await page.evaluate(() => document.fonts.ready);
  await page.screenshot({ path: `${capturesDir}/${file}.png`, fullPage });
}

async function capture(page: Page, baseURL: string | undefined, locale: Locale, device: Device) {
  const prefix = locale === "ar" ? "/ar" : "";
  await signInReadyProfessional(page, {
    baseURL,
    locale,
    name: locale === "ar" ? "كريم العلوي" : "Nadia Tazi",
    theme: locale === "ar" ? "NIGHT_SAFFRON" : "CLAY",
  });
  await useLocale(page.context(), baseURL, locale);
  await page.goto(`${prefix}/conditions`);
  await shoot(page, `1-conditions-${locale}-${device}`);
  await page.goto("/pro/reglages/abonnement");
  await expect(page.locator('main a[href*="conditions"]')).toBeVisible();
  await shoot(page, `2-votre-abonnement-${locale}-${device}`);
  await page.goto(`${prefix}/conditions?depuis=abonnement`);
  await shoot(page, `3-conditions-retour-${locale}-${device}`, false);
  await page.goto(prefix || "/");
  await page.locator("footer").scrollIntoViewIfNeeded();
  await shoot(page, `4-presentation-pied-${locale}-${device}`, false);
  await page.goto(`${prefix}/suppression-compte`);
  await shoot(page, `5-suppression-compte-${locale}-${device}`);
  if (device === "telephone") {
    await page.goto(`${prefix}/conditions`);
    await page.setViewportSize({ width: 320, height: 640 });
    await enlargeText(page);
    await shoot(page, `6-conditions-${locale}-320px-200pc`);
  }
}

test.describe("captures du ticket 059-p", () => {
  test.skip(!capturesDir, "captures seulement sur demande (CAPTURES_DIR)");
  test.describe.configure({ timeout: 120_000 });
  test.use({ deviceScaleFactor: 2, locale: "fr-FR" });

  for (const locale of ["fr", "ar"] as const) {
    test(`${locale}, téléphone`, allOn("chromium-phone"), ({ page, baseURL }) =>
      capture(page, baseURL, locale, "telephone"),
    );
    test(`${locale}, ordinateur`, allOn("chromium-desktop"), ({ page, baseURL }) =>
      capture(page, baseURL, locale, "ordinateur"),
    );
  }
});
