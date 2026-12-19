import { expect, type Page, test } from "@playwright/test";
import {
  CLIENT_LOGIN_PATH,
  readWhatsAppCode,
  requestWhatsAppCode,
  sendWhatsAppStatus,
} from "./helpers/client-login";
import { uniqueMobile } from "./helpers/database";
import { useOwnClientIp } from "./helpers/pro-login";

// Ticket 027-f : captures de l'encadré 4g (numéro sans WhatsApp signalé après l'envoi) pour la validation du porteur,
// en français et en arabe, sur téléphone et sur ordinateur, puis 320 px avec la police à 200 %.
// Ne tournent que si `CAPTURES_DIR` est donné (dossier hors du dépôt Git) : `CAPTURES_DIR=… pnpm --filter @rdv/e2e
// exec playwright test captures-027f --project=chromium-phone-views-off --project=chromium-desktop-views-off`.
const capturesDir = process.env.CAPTURES_DIR;

async function shoot(page: Page, name: string) {
  await page.evaluate(() => document.fonts.ready);
  await page.screenshot({ path: `${capturesDir}/${name}.png`, fullPage: true });
}

const SEND = { fr: "Recevoir un code sur WhatsApp", ar: "تلقي رمز على واتساب" };

test.describe("captures du ticket 027-f @client-account-on", () => {
  test.skip(!capturesDir, "captures seulement sur demande (CAPTURES_DIR)");

  for (const locale of ["fr", "ar"] as const) {
    for (const large of [false, true]) {
      test(`${locale}${large ? ", 320 px à 200 %" : ""}`, async ({ page, baseURL }, testInfo) => {
        const device = testInfo.project.name.includes("phone") ? "telephone" : "ordinateur";
        test.skip(large && device === "ordinateur", "320 px : une seule série suffit");
        await useOwnClientIp(page);
        await page.context().addCookies([{ name: "NEXT_LOCALE", value: locale, url: baseURL ?? "" }]);
        if (large) await page.setViewportSize({ width: 320, height: 640 });

        const phone = uniqueMobile();
        await page.goto(CLIENT_LOGIN_PATH);
        await requestWhatsAppCode(page, phone, SEND[locale]);
        await expect(page.locator("#c6-code")).toBeVisible();
        await readWhatsAppCode(phone);
        if (large) await page.addStyleTag({ content: "html { font-size: 200% !important; }" });
        await sendWhatsAppStatus(page.request, phone, "failed", 131026);
        await expect(page.locator("main").getByRole("alert")).toBeVisible({ timeout: 8_000 });
        await shoot(page, `c6-${locale}-${large ? "320px-200pc" : device}-4g-sans-whatsapp`);
      });
    }
  }
});
