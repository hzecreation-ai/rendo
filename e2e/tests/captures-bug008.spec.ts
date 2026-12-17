import { randomUUID } from "node:crypto";
import { expect, test } from "@playwright/test";
import { createBookableProfessional, type TestRange } from "./helpers/database";
import { useOwnClientIp } from "./helpers/pro-login";

// BUG-008 : captures de l'en-tête de C1 et C2 pour la recette (avant et après la correction), thème Argile. Ne
// tournent que si `CAPTURES_DIR` est donné (dossier hors du dépôt Git, par ex. `docs/captures/BUG-008/apres`,
// ignoré par Git) : `CAPTURES_DIR=… pnpm exec playwright test captures-bug008 --project=chromium-phone
// --project=chromium-desktop` depuis `e2e/`, le site construit et la base prête comme pour `pnpm test:e2e`.
const capturesDir = process.env.CAPTURES_DIR;

/** Nom écrit dans l'autre sens que la page (le cas du défaut), puis dans le même sens (témoin). */
const CASES: Array<[locale: "fr" | "ar", displayName: string, profession: string, label: string]> = [
  ["fr", "نادية التازي", "Coach", "fr-nom-arabe"],
  ["ar", "Coach كريم", "مدرب", "ar-nom-mele"],
  ["ar", "Nadia Tazi", "مدرسة", "ar-nom-latin"],
  ["fr", "Nadia Tazi", "Coach", "fr-nom-latin"],
];

const EVERY_DAY: TestRange[] = [0, 1, 2, 3, 4, 5, 6].map((weekday) => ({
  weekday,
  start: "09:00",
  end: "12:00",
  mode: "VIDEO" as const,
}));

test.describe("captures du BUG-008", () => {
  test.skip(!capturesDir, "captures seulement sur demande (CAPTURES_DIR)");
  test.skip(({ browserName }) => browserName !== "chromium", "captures dans Chromium");
  test.describe.configure({ timeout: 120_000 });

  for (const [locale, displayName, profession, label] of CASES) {
    test(`C1 et C2, ${label}`, async ({ page, isMobile, baseURL }) => {
      await useOwnClientIp(page);
      await page.context().addCookies([{ name: "NEXT_LOCALE", value: locale, url: baseURL! }]);
      const slug = `capture-${randomUUID().slice(0, 8)}`;
      createBookableProfessional({ slug, displayName, profession, ranges: EVERY_DAY });
      const day = new Date(Date.now() + 3 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
      // Téléphone : 375 px à 100 %, puis 320 px à 200 % ; ordinateur : sa taille d'origine.
      const sizes = isMobile
        ? [
            { width: 375, fontSize: "100%", name: "telephone-375px" },
            { width: 320, fontSize: "200%", name: "telephone-320px-200pc" },
          ]
        : [{ width: page.viewportSize()!.width, fontSize: "100%", name: "ordinateur" }];
      for (const { width, fontSize, name } of sizes) {
        await page.setViewportSize({ width, height: isMobile ? 700 : page.viewportSize()!.height });
        for (const [screen, path] of [
          ["c1", `/${slug}`],
          ["c2", `/${slug}/reserver?creneau=${day}T09:00Z`],
        ] as const) {
          await page.goto(path);
          await expect(page.locator("header p").first()).toHaveText(displayName);
          await page.addStyleTag({ content: `html { font-size: ${fontSize} !important; }` });
          await page.evaluate(() => document.fonts.ready);
          await page.screenshot({ path: `${capturesDir}/${screen}-${name}-argile-${label}.png` });
        }
      }
    });
  }
});
