import path from "node:path";
import { expect, type Page, test } from "@playwright/test";
import { interceptGoogle, landOnGoogle } from "./helpers/google";
import { LOGIN_PATH, useOwnClientIp } from "./helpers/pro-login";

// Captures de BUG-026 et BUG-029 pour le porteur : seulement si `CAPTURES_DIR` est posée (dossier hors du dépôt), avec
// Chromium, en français et en arabe, téléphone à 360 px et ordinateur. Clés Google factices, page de Google interceptée.
// `CAPTURES_DIR=… pnpm --filter @rdv/e2e exec playwright test captures-bug026 --project=chromium-phone
// --project=chromium-desktop --project=chromium-phone-views-off --project=chromium-desktop-views-off
// --project=chromium-phone-pro-whatsapp --project=chromium-desktop-pro-whatsapp`
// - BUG-026 : retour de Google sans état (ligne d'état absente) après un départ depuis C6 ;
// - BUG-029 : P1 après un retour de Google en erreur, puis bascule vers le formulaire WhatsApp ;
// - partie « Cookies » de la page « Confidentialité » (ligne `privacy.section.cookies.6`).
const capturesDirectory = process.env.CAPTURES_DIR;

const TEXT = {
  fr: { google: "Continuer avec Google", useWhatsApp: "Recevoir plutôt un code sur WhatsApp" },
  ar: { google: "المتابعة باستخدام Google", useWhatsApp: "تلقي رمز على واتساب بدلًا من ذلك" },
} as const;

async function prepare(page: Page, locale: "fr" | "ar", baseURL: string | undefined, isPhone: boolean) {
  if (isPhone) await page.setViewportSize({ width: 360, height: 780 });
  await page.context().addCookies([{ name: "NEXT_LOCALE", value: locale, url: baseURL ?? "" }]);
  await useOwnClientIp(page);
}

function shooter(page: Page, prefix: string) {
  return async (name: string) => {
    await page.evaluate(() => document.fonts.ready);
    await page.screenshot({
      path: path.join(capturesDirectory ?? "", `${prefix}-${name}.png`),
      fullPage: true,
    });
  };
}

for (const locale of ["fr", "ar"] as const) {
  test.describe(`captures de BUG-026, retour depuis C6 (${locale}) @client-account-on`, () => {
    test("retour de Google sans état", async ({ page, baseURL, browserName }, testInfo) => {
      test.skip(!capturesDirectory || browserName !== "chromium", "captures seulement sur demande");
      const isPhone = testInfo.project.name.includes("phone");
      await prepare(page, locale, baseURL, isPhone);
      const shot = shooter(page, `bug026-${locale}-${isPhone ? "360px" : "ordinateur"}`);
      const requestedGoogle = await interceptGoogle(page);
      await page.goto("/connexion");
      await page.getByRole("button", { name: TEXT[locale].google, exact: true }).click();
      await landOnGoogle(page, requestedGoogle);
      await page.goto("/api/auth/callback/google?code=x&state=etat-inconnu");
      await expect(page.locator("main").getByRole("alert")).toBeVisible();
      await shot("retour-sans-etat-depuis-c6");
    });
  });

  test.describe(`captures de BUG-029, P1 avec WhatsApp (${locale}) @pro-whatsapp-on`, () => {
    test("retour de Google en erreur, puis bascule", async ({ page, baseURL, browserName }, testInfo) => {
      test.skip(!capturesDirectory || browserName !== "chromium", "captures seulement sur demande");
      const isPhone = testInfo.project.name.includes("phone");
      await prepare(page, locale, baseURL, isPhone);
      const shot = shooter(page, `bug029-${locale}-${isPhone ? "360px" : "ordinateur"}`);
      await page.goto(`${LOGIN_PATH}?error=access_denied`);
      await expect(page.locator("main").getByRole("alert")).toBeVisible();
      await shot("1-p1-erreur-google-email");
      await page.getByRole("button", { name: TEXT[locale].useWhatsApp }).click();
      await expect(page.getByRole("button", { name: TEXT[locale].google, exact: true })).toBeVisible();
      await shot("2-apres-bascule-whatsapp");
    });
  });

  test.describe(`captures de BUG-026, page « Confidentialité » (${locale})`, () => {
    test("partie « Cookies »", async ({ page, baseURL, browserName }, testInfo) => {
      test.skip(!capturesDirectory || browserName !== "chromium", "captures seulement sur demande");
      const isPhone = testInfo.project.name.includes("phone");
      await prepare(page, locale, baseURL, isPhone);
      await page.goto(locale === "fr" ? "/confidentialite" : "/ar/confidentialite");
      const cookies = page.locator('section[aria-labelledby="cookies"]');
      await cookies.scrollIntoViewIfNeeded();
      await page.evaluate(() => document.fonts.ready);
      await cookies.screenshot({
        path: path.join(
          capturesDirectory ?? "",
          `bug026-${locale}-${isPhone ? "360px" : "ordinateur"}-confidentialite-cookies.png`,
        ),
      });
    });
  });
}
