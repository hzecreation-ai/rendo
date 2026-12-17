import { randomInt, randomUUID } from "node:crypto";
import { expect, test } from "@playwright/test";
import { createBookableProfessional, type TestRange } from "./helpers/database";
import { useOwnClientIp } from "./helpers/pro-login";

// Ticket 044 : captures de C3 avec le lien « Ouvrir la page de votre rendez-vous » (interrupteur de recette
// allumé), fr et ar, téléphone et ordinateur, thème A. Deuxième serveur (`@video-on`). Ne tournent que si
// `CAPTURES_DIR` est donné (dossier ignoré par Git, par ex. `docs/captures/044`) :
// `CAPTURES_DIR=… pnpm exec playwright test captures-044 --project=chromium-phone-views-off
// --project=chromium-desktop-views-off` depuis `e2e/`, le site construit et la base prête comme pour `pnpm test:e2e`.
const capturesDir = process.env.CAPTURES_DIR;

const DAY_MS = 24 * 60 * 60 * 1000;

const TEXT = {
  fr: {
    name: "Votre nom",
    phone: "Votre numéro WhatsApp",
    submit: "Réserver",
    link: "Ouvrir la page de votre rendez-vous",
  },
  ar: { name: "اسمكم", phone: "رقم واتساب الخاص بكم", submit: "حجز", link: "افتحوا صفحة موعدكم" },
} as const;

const PRO = {
  fr: { name: "Nadia Tazi", profession: "Professeure de mathématiques" },
  ar: { name: "نادية التازي", profession: "أستاذة الرياضيات" },
} as const;

const EVERY_DAY: TestRange[] = [0, 1, 2, 3, 4, 5, 6].map((weekday) => ({
  weekday,
  start: "09:00",
  end: "12:00",
  mode: "VIDEO" as const,
}));

test.describe("captures du ticket 044 @video-on", () => {
  test.skip(!capturesDir, "captures seulement sur demande (CAPTURES_DIR)");
  test.skip(({ browserName }) => browserName !== "chromium", "captures dans Chromium");

  for (const locale of ["fr", "ar"] as const) {
    test(`C3 avec le lien de recette, ${locale}`, async ({ page, context, baseURL, isMobile }) => {
      await useOwnClientIp(page);
      await context.addCookies([{ name: "NEXT_LOCALE", value: locale, url: baseURL! }]);
      if (isMobile) await page.setViewportSize({ width: 375, height: 812 });
      const slug = `cap-044-${randomUUID().slice(0, 8)}`;
      const { name, profession } = PRO[locale];
      createBookableProfessional({ slug, displayName: name, profession, ranges: EVERY_DAY });
      const day = new Date(Date.now() + 3 * DAY_MS).toISOString().slice(0, 10);
      await page.goto(`/${slug}/reserver?creneau=${day}T09:00Z`);
      await page.getByLabel(TEXT[locale].name, { exact: true }).fill(locale === "fr" ? "Salma" : "سلمى");
      await page
        .getByLabel(TEXT[locale].phone, { exact: true })
        .fill(`+212 6${String(randomInt(10_000_000, 99_999_999))}`);
      await page.getByRole("button", { name: TEXT[locale].submit }).click();
      await expect(page).toHaveURL(`/${slug}/merci`, { timeout: 15_000 });
      await expect(page.getByRole("button", { name: TEXT[locale].link })).toBeVisible();
      await page.evaluate(() => document.fonts.ready);
      await page.screenshot({
        path: `${capturesDir}/C3-A-${locale}-${isMobile ? "telephone" : "ordinateur"}.png`,
        fullPage: true,
      });
    });
  }
});
