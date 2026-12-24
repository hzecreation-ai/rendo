import { randomUUID } from "node:crypto";
import { expect, type Page, test } from "@playwright/test";
import { addWeeklyAvailability, createProfessionalProfile } from "./helpers/database";
import { signIn, useOwnClientIp } from "./helpers/pro-login";
import { installFakePush } from "./helpers/push";
import { enlargeText } from "./support/page-checks";

// BUG-034 : captures avant/après pour la validation du porteur, en cadrage serré sur les phrases qui finissent par un
// mot latin, en arabe (et une en français, témoin). Ne tournent que si `CAPTURES_DIR` est donné (dossier hors du
// dépôt) : `CAPTURES_DIR=… pnpm --filter @rdv/e2e exec playwright test captures-bug034 --project=chromium-phone
// --project=webkit-phone --project=chromium-desktop`.
const capturesDir = process.env.CAPTURES_DIR;

/** Photographie ce texte, avec 12 px autour. */
async function shoot(page: Page, texts: string[], name: string) {
  await page.evaluate(() => document.fonts.ready);
  const first = page.getByText(texts[0]!, { exact: true });
  await first.scrollIntoViewIfNeeded();
  const boxes = await Promise.all(
    texts.map(async (text) => (await page.getByText(text, { exact: true }).boundingBox())!),
  );
  const top = Math.min(...boxes.map(({ y }) => y)) - 12;
  const bottom = Math.max(...boxes.map(({ y, height }) => y + height)) + 12;
  const left = Math.max(0, Math.min(...boxes.map(({ x }) => x)) - 12);
  const right = Math.min(
    page.viewportSize()!.width,
    Math.max(...boxes.map(({ x, width }) => x + width)) + 32,
  );
  await page.screenshot({
    path: `${capturesDir}/${name}.png`,
    clip: { x: left, y: top, width: right - left, height: bottom - top },
  });
}

const NEVER = {
  ar: ["سبب الموعد أو ملاحظات الحصص: لا يطلبها Rendo.", "كلمة مرور أو عنوان بريدي: لا يطلبهما Rendo."],
  fr: [
    "Le motif du rendez-vous ou des notes de séance\u00A0: Rendo ne les demande pas.",
    "Un mot de passe ou une adresse postale\u00A0: Rendo ne les demande pas.",
  ],
} as const;

test.describe("captures du BUG-034", () => {
  test.skip(!capturesDir, "captures seulement sur demande (CAPTURES_DIR)");
  test.describe.configure({ timeout: 120_000 });

  test("ar et fr", async ({ page, baseURL, isMobile, browserName }) => {
    const device = `${browserName}-${isMobile ? "320" : "ordinateur"}`;
    await useOwnClientIp(page);
    if (isMobile) await page.setViewportSize({ width: 320, height: 900 });

    for (const locale of ["ar", "fr"] as const) {
      await page.goto(locale === "ar" ? "/ar/confidentialite" : "/confidentialite");
      await shoot(page, [...NEVER[locale]], `confidentialite-${locale}-${device}`);
    }
    if (isMobile) {
      await page.goto("/ar/confidentialite");
      await enlargeText(page);
      await shoot(page, [...NEVER.ar], `confidentialite-ar-${device}-200pc`);
    }

    const isIphone = isMobile && browserName === "webkit";
    await installFakePush(page, isIphone ? { initialPermission: "denied" } : { hasPushManager: false });
    const email = await signIn(page);
    createProfessionalProfile(email, "CLAY", `e2e-${randomUUID()}`);
    addWeeklyAvailability(email);
    await page.context().addCookies([{ name: "NEXT_LOCALE", value: "ar", url: baseURL! }]);
    await page.goto("/pro/reglages/notifications");
    const texts = isIphone
      ? ["افتحوا إعدادات iPhone."]
      : ["لا يستطيع هذا المتصفح عرض إشعارات Rendo.", "افتحوا Rendo في Chrome أو Edge أو Firefox أو Safari."];
    await expect(page.getByText(texts[0]!, { exact: true })).toBeVisible();
    await shoot(page, texts, `notifications-ar-${device}`);
    if (isMobile) {
      await enlargeText(page);
      await shoot(page, texts, `notifications-ar-${device}-200pc`);
    }
  });
});
