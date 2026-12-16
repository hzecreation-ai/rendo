import { randomInt, randomUUID } from "node:crypto";
import { expect, type Page, test } from "@playwright/test";
import {
  createBookableProfessional,
  createProfessionalProfile,
  type ProfessionalTheme,
  type TestRange,
} from "./helpers/database";
import { signIn, useOwnClientIp } from "./helpers/pro-login";

// Ticket 041, CA7 : captures de C2 (« Numéro étranger : remplacez… ») et de P3 (« Le {day} : … ») à 320 px,
// police à 200 %, thèmes « Argile » et « Nuit et safran », pour vérifier qu'aucune ligne ne commence par un signe.
// Ne tournent que si `CAPTURES_DIR` est donné (dossier hors du dépôt Git, par ex. `docs/captures/041`, ignoré) :
// `CAPTURES_DIR=… pnpm exec playwright test captures-041 --project=chromium-phone` depuis `e2e/`,
// le site construit et la base prête comme pour `pnpm test:e2e`.
const capturesDir = process.env.CAPTURES_DIR;

const DAY_MS = 24 * 60 * 60 * 1000;

const EVERY_DAY: TestRange[] = [0, 1, 2, 3, 4, 5, 6].map((weekday) => ({
  weekday,
  start: "09:00",
  end: "12:00",
  mode: "VIDEO" as const,
}));

const THEMES: Array<{ theme: ProfessionalTheme; set: string }> = [
  { theme: "CLAY", set: "A-argile" },
  { theme: "NIGHT_SAFFRON", set: "B-nuit-et-safran" },
];

const BIG_TEXT = "html { font-size: 200% !important; }";

async function shoot(page: Page, name: string) {
  await page.evaluate(() => document.fonts.ready);
  await page.screenshot({ path: `${capturesDir}/${name}.png`, fullPage: true });
}

test.describe("captures du ticket 041", () => {
  test.skip(!capturesDir, "captures seulement sur demande (CAPTURES_DIR)");
  test.skip(({ browserName }) => browserName !== "chromium", "captures dans Chromium");

  test.beforeEach(async ({ page }) => {
    await useOwnClientIp(page);
  });

  for (const { theme, set } of THEMES) {
    test(`C2, ${set}, 320 px, police à 200 %`, async ({ page, isMobile }) => {
      test.skip(!isMobile, "téléphone");
      const slug = `capture-${randomUUID()}`;
      createBookableProfessional({
        slug,
        theme,
        displayName: "Nadia Tazi",
        profession: "Professeure de mathématiques",
        ranges: EVERY_DAY,
      });
      const iso = new Date(Date.now() + 3 * DAY_MS).toISOString().slice(0, 10);
      await page.setViewportSize({ width: 320, height: 640 });
      await page.goto(`/${slug}/reserver?creneau=${iso}T09:00Z`);
      await page.addStyleTag({ content: BIG_TEXT });
      await expect(page.getByText("Numéro étranger : remplacez", { exact: false })).toBeVisible();
      await shoot(page, `c2-${set}-fr-320px-200pc`);
      // Numéro invalide : « Vérifiez ce numéro : … » sous le champ.
      await page.getByLabel("Votre nom", { exact: true }).fill("Salma Bennani");
      await page.getByLabel("Votre numéro WhatsApp", { exact: true }).fill(`+212 6 ${randomInt(10, 99)}`);
      await page.getByRole("button", { name: "Réserver" }).click();
      await expect(page.getByText("Vérifiez ce numéro :", { exact: false })).toBeVisible();
      await shoot(page, `c2-${set}-fr-320px-200pc-erreur`);
    });

    test(`P3, ${set}, 320 px, police à 200 %, erreurs « Le {day} : … »`, async ({ page, isMobile }) => {
      test.skip(!isMobile, "téléphone");
      const email = await signIn(page);
      createProfessionalProfile(email, theme, `e2e-${randomUUID()}`);
      await page.setViewportSize({ width: 320, height: 640 });
      await page.goto("/pro/creneaux");
      await expect(page.locator("h1")).toBeFocused();
      const day = (name: string) =>
        page
          .getByRole("listitem")
          .filter({ has: page.getByRole("heading", { level: 3, name }) })
          .getByRole("button", { name: "Ajouter une plage" });
      // Mercredi : deux plages qui se chevauchent ; mardi : fin avant début.
      await day("mercredi").click();
      await day("mercredi").click();
      await page.getByLabel("Début, mercredi, plage 2", { exact: true }).selectOption("10:00");
      await day("mardi").click();
      await page.getByLabel("Début, mardi, plage 1", { exact: true }).selectOption("14:00");
      await page.getByLabel("Fin, mardi, plage 1", { exact: true }).selectOption("12:00");
      await page.addStyleTag({ content: BIG_TEXT });
      await page.getByRole("button", { name: "Enregistrer" }).click();
      const summary = page.locator("main [role=alert]").filter({ hasText: "Vérifiez vos créneaux :" });
      await expect(summary).toBeFocused();
      await expect(summary.getByRole("link")).toHaveText([
        "Le mardi : une heure de fin est à corriger.",
        "Le mercredi : deux plages se chevauchent.",
      ]);
      await summary.scrollIntoViewIfNeeded();
      await shoot(page, `p3-${set}-fr-320px-200pc-erreurs`);
      // Gros plan sur l'encadré des erreurs (la page entière est très haute à 200 %).
      await summary.screenshot({ path: `${capturesDir}/p3-${set}-fr-320px-200pc-encadre.png` });
    });
  }
});
