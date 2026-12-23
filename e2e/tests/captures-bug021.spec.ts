import { expect, type Page, test } from "@playwright/test";
import {
  CLIENT_LOGIN_PATH,
  readWhatsAppCode,
  requestWhatsAppCode,
  sendWhatsAppStatus,
} from "./helpers/client-login";
import { fillCodesCap } from "./helpers/codes-cap";
import { uniqueMobile } from "./helpers/database";
import { signIn, useOwnClientIp } from "./helpers/pro-login";

// BUG-021 : captures avant/après pour la validation du porteur, encadré 4g de C6 et encadré « codes suspendus » de P2,
// en français et en arabe, à 320 px avec la police à 200 % et à 360 px avec la police normale.
// Ne tournent que si `CAPTURES_DIR` est donné (dossier non versionné) : `CAPTURES_DIR=… pnpm --filter @rdv/e2e exec
// playwright test captures-bug021 --project=chromium-phone-views-off --project=chromium-phone-codes-paused`.
const capturesDir = process.env.CAPTURES_DIR;

const SIZES = [
  { name: "320px-200pc", width: 320, isLarge: true },
  { name: "360px", width: 360, isLarge: false },
] as const;

const TEXTS = {
  fr: {
    send: "Recevoir un code sur WhatsApp",
    name: "Votre nom",
    phone: "Votre numéro WhatsApp",
    continue: "Continuer",
  },
  ar: { send: "تلقي رمز على واتساب", name: "اسمكم", phone: "رقمكم على واتساب", continue: "متابعة" },
} as const;

async function prepare(page: Page, locale: "fr" | "ar", width: number, baseURL: string | undefined) {
  await useOwnClientIp(page);
  await page.context().addCookies([{ name: "NEXT_LOCALE", value: locale, url: baseURL ?? "" }]);
  await page.setViewportSize({ width, height: 740 });
}

async function shoot(page: Page, name: string) {
  await page.evaluate(() => document.fonts.ready);
  await page.screenshot({ path: `${capturesDir}/${name}.png`, fullPage: true });
}

const enlarge = (page: Page) => page.addStyleTag({ content: "html { font-size: 200% !important; }" });

test.describe("captures du BUG-021, C6 @client-account-on", () => {
  test.skip(!capturesDir, "captures seulement sur demande (CAPTURES_DIR)");

  for (const locale of ["fr", "ar"] as const) {
    for (const size of SIZES) {
      test(`C6 4g, ${locale}, ${size.name}`, async ({ page, baseURL }) => {
        await prepare(page, locale, size.width, baseURL);
        const phone = uniqueMobile();
        await page.goto(CLIENT_LOGIN_PATH);
        await requestWhatsAppCode(page, phone, TEXTS[locale].send);
        await expect(page.locator("#c6-code")).toBeVisible();
        await readWhatsAppCode(phone);
        if (size.isLarge) await enlarge(page);
        await sendWhatsAppStatus(page.request, phone, "failed", 131026);
        await expect(page.locator("main").getByRole("alert")).toBeVisible({ timeout: 8_000 });
        await shoot(page, `c6-4g-${locale}-${size.name}`);
      });
    }
  }
});

test.describe("captures du BUG-021, P2 @pro-codes-paused", () => {
  test.skip(!capturesDir, "captures seulement sur demande (CAPTURES_DIR)");

  for (const locale of ["fr", "ar"] as const) {
    for (const size of SIZES) {
      test(`P2 codes suspendus, ${locale}, ${size.name}`, async ({ page, baseURL }) => {
        fillCodesCap();
        await useOwnClientIp(page);
        await page.setViewportSize({ width: size.width, height: 740 });
        // Connexion en français (textes de P1), puis la langue de la capture.
        await signIn(page);
        await page.context().addCookies([{ name: "NEXT_LOCALE", value: locale, url: baseURL ?? "" }]);
        await page.reload();
        if (size.isLarge) await enlarge(page);
        const texts = TEXTS[locale];
        await page.getByLabel(texts.name, { exact: true }).fill("Nadia Tazi");
        await page.getByLabel(texts.phone).fill(`0${uniqueMobile().slice(4)}`);
        await page.getByRole("button", { name: texts.continue }).click();
        await expect(page.locator("main [role=status]:focus")).toBeVisible();
        await shoot(page, `p2-codes-suspendus-${locale}-${size.name}`);
      });
    }
  }
});
