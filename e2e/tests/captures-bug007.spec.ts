import { randomUUID } from "node:crypto";
import { expect, type Page, test } from "@playwright/test";
import { createProfessionalProfile, type ProfessionalTheme } from "./helpers/database";
import { signIn, useOwnClientIp } from "./helpers/pro-login";

// BUG-007 : captures de l'encadré des erreurs de P3 pour la recette (avant et après la correction). Ne tournent
// que si `CAPTURES_DIR` est donné (dossier hors du dépôt Git, par ex. `docs/captures/BUG-007/apres`, ignoré par
// Git) : `CAPTURES_DIR=… pnpm exec playwright test captures-bug007 --project=chromium-phone
// --project=chromium-desktop` depuis `e2e/`, le site construit et la base prête comme pour `pnpm test:e2e`.
const capturesDir = process.env.CAPTURES_DIR;

const THEMES: Array<[ProfessionalTheme, string]> = [
  ["CLAY", "argile"],
  ["NIGHT_SAFFRON", "nuit-et-safran"],
  ["INK", "encre"],
];

/** Mercredi : deux plages qui se chevauchent ; dimanche : une fin avant le début ; puis « Enregistrer ». */
async function showErrors(page: Page, locale: "fr" | "ar") {
  const fr = locale === "fr";
  const day = fr ? "mercredi" : "الأربعاء";
  const add = (weekday: string) =>
    page
      .getByRole("listitem")
      .filter({ has: page.getByRole("heading", { level: 3, name: weekday }) })
      .getByRole("button", { name: fr ? "Ajouter une plage" : "إضافة فترة" });
  await add(day).click();
  await add(day).click();
  await page
    .getByLabel(fr ? `Début, ${day}, plage 2` : `البداية، ${day}، الفترة 2`, { exact: true })
    .selectOption("10:00");
  await add(fr ? "dimanche" : "الأحد").click();
  await page
    .getByLabel(fr ? "Fin, dimanche, plage 1" : "النهاية، الأحد، الفترة 1", { exact: true })
    .selectOption("08:00");
  await page.getByRole("button", { name: fr ? "Enregistrer" : "حفظ" }).click();
  await expect(page.locator("main [role=alert]")).toBeFocused();
}

test.describe("captures du BUG-007", () => {
  test.skip(!capturesDir, "captures seulement sur demande (CAPTURES_DIR)");
  test.skip(({ browserName }) => browserName !== "chromium", "captures dans Chromium");
  test.describe.configure({ timeout: 120_000 });

  for (const [stored, label] of THEMES) {
    for (const locale of ["fr", "ar"] as const) {
      test(`P3, encadré des erreurs, ${label}, ${locale}`, async ({ page, isMobile, baseURL }) => {
        await useOwnClientIp(page);
        const email = await signIn(page);
        createProfessionalProfile(email, stored, `e2e-${randomUUID()}`);
        if (locale === "ar") {
          await page.context().addCookies([{ name: "NEXT_LOCALE", value: "ar", url: baseURL! }]);
        }
        // Téléphone : 375 px à 100 %, puis 320 px à 200 % ; ordinateur : sa taille d'origine.
        const sizes = isMobile
          ? [
              { width: 375, fontSize: "100%", name: "telephone-375px" },
              { width: 320, fontSize: "200%", name: "telephone-320px-200pc" },
            ]
          : [{ width: page.viewportSize()!.width, fontSize: "100%", name: "ordinateur" }];
        for (const { width, fontSize, name } of sizes) {
          await page.setViewportSize({ width, height: isMobile ? 800 : page.viewportSize()!.height });
          await page.goto("/pro/creneaux");
          await expect(page.locator("h1")).toBeFocused();
          await page.addStyleTag({ content: `html { font-size: ${fontSize} !important; }` });
          await showErrors(page, locale);
          await page.evaluate(() => document.fonts.ready);
          await page.locator("main [role=alert]").evaluate((box) => box.scrollIntoView({ block: "start" }));
          await page.screenshot({ path: `${capturesDir}/p3-encadre-${name}-${label}-${locale}.png` });
        }
      });
    }
  }
});
