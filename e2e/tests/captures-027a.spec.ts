import { expect, type Page, test } from "@playwright/test";
import { CLIENT_LOGIN_PATH, requestWhatsAppCode } from "./helpers/client-login";
import { uniqueMobile } from "./helpers/database";
import { useOwnClientIp } from "./helpers/pro-login";

// Ticket 027-a : captures de l'écran C6 pour la validation du porteur (premier et second temps, code faux, en
// français et en arabe, sur téléphone et sur ordinateur, puis 320 px avec la police à 200 %).
// Ne tournent que si `CAPTURES_DIR` est donné (dossier hors du dépôt Git) : `CAPTURES_DIR=… pnpm --filter @rdv/e2e
// exec playwright test captures-027a --project=chromium-phone-views-off --project=chromium-desktop-views-off`.
const capturesDir = process.env.CAPTURES_DIR;

async function shoot(page: Page, name: string) {
  await page.evaluate(() => document.fonts.ready);
  await page.screenshot({ path: `${capturesDir}/${name}.png`, fullPage: true });
}

const SEND = { fr: "Recevoir un code sur WhatsApp", ar: "تلقي رمز على واتساب" };
const CONTINUE = { fr: "Continuer", ar: "متابعة" };

test.describe("captures du ticket 027-a @client-account-on", () => {
  test.skip(!capturesDir, "captures seulement sur demande (CAPTURES_DIR)");

  for (const locale of ["fr", "ar"] as const) {
    for (const large of [false, true]) {
      test(`${locale}${large ? ", 320 px à 200 %" : ""}`, async ({ page, baseURL }, testInfo) => {
        const device = testInfo.project.name.includes("phone") ? "telephone" : "ordinateur";
        test.skip(large && device === "ordinateur", "320 px : une seule série suffit");
        const prefix = `c6-${locale}-${large ? "320px-200pc" : device}`;
        await useOwnClientIp(page);
        await page.context().addCookies([{ name: "NEXT_LOCALE", value: locale, url: baseURL ?? "" }]);
        if (large) await page.setViewportSize({ width: 320, height: 640 });
        const enlarge = () =>
          large ? page.addStyleTag({ content: "html { font-size: 200% !important; }" }) : Promise.resolve();

        await page.goto(CLIENT_LOGIN_PATH);
        await enlarge();
        await shoot(page, `${prefix}-1-numero`);

        await page.getByRole("button", { name: SEND[locale] }).click();
        await expect(page.locator("[aria-invalid=true]")).toHaveCount(1);
        await shoot(page, `${prefix}-2-numero-vide`);

        await requestWhatsAppCode(page, uniqueMobile(), SEND[locale]);
        await expect(page.locator("#c6-code")).toBeVisible();
        await enlarge();
        await shoot(page, `${prefix}-3-code`);

        await page.locator("#c6-code").fill("000000");
        await page.getByRole("button", { name: CONTINUE[locale] }).click();
        await expect(page.locator("#c6-code[aria-invalid=true]")).toBeVisible();
        await enlarge();
        await shoot(page, `${prefix}-4-code-faux`);
      });
    }
  }
});
