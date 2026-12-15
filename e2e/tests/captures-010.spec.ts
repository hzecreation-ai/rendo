import { randomUUID } from "node:crypto";
import { expect, type Page, test } from "@playwright/test";
import { createProfessionalProfile, type ProfessionalTheme } from "./helpers/database";
import { signIn, useOwnClientIp } from "./helpers/pro-login";

// Ticket 010 : captures de P3 pour la validation du porteur (matrice réduite de l'ADR 007). Ne tournent que si
// `CAPTURES_DIR` est donné (dossier hors du dépôt Git, par ex. `docs/captures/010`, ignoré par Git) :
// `CAPTURES_DIR=… pnpm exec playwright test captures-010 --project=chromium-phone --project=chromium-desktop`
// depuis `e2e/`, le site construit et la base prête comme pour `pnpm test:e2e`.
const capturesDir = process.env.CAPTURES_DIR;

test.describe("captures du ticket 010", () => {
  test.skip(!capturesDir, "captures seulement sur demande (CAPTURES_DIR)");
  test.skip(({ browserName }) => browserName !== "chromium", "captures dans Chromium");
  // Téléphone réglé en français (24 heures) ; réglé en anglais des États-Unis, le champ d'heure montre « AM/PM ».
  test.use({ locale: "fr-FR" });

  const device = (isMobile: boolean) => (isMobile ? "telephone" : "ordinateur");

  async function shoot(page: Page, name: string) {
    await page.evaluate(() => document.fonts.ready);
    await page.waitForLoadState("networkidle");
    // Fenêtre aussi haute que la page : la barre du bas, fixée, apparaît à la fin et non au milieu de l'image.
    const width = page.viewportSize()?.width ?? 400;
    const height = await page.evaluate(() => document.documentElement.scrollHeight);
    await page.setViewportSize({ width, height });
    await page.screenshot({ path: `${capturesDir}/${name}.png`, fullPage: true });
  }

  async function openP3(page: Page, theme: ProfessionalTheme, locale: "fr" | "ar", baseURL?: string) {
    await useOwnClientIp(page);
    const email = await signIn(page);
    createProfessionalProfile(email, theme, `e2e-${randomUUID()}`);
    if (locale === "ar") {
      await page.context().addCookies([{ name: "NEXT_LOCALE", value: "ar", url: baseURL! }]);
    }
    await page.goto("/pro/creneaux");
    await expect(page.locator("h1")).toBeFocused();
  }

  /** Exemple de la maquette (1a) : deux propositions cochées, mercredi après-midi et samedi sur place. */
  async function fillExample(page: Page) {
    const checkboxes = page.getByRole("checkbox");
    await checkboxes.nth(0).check();
    await checkboxes.nth(2).check();
    const inPerson = page.locator("main input[type=radio][value=IN_PERSON]");
    // Mercredi, deuxième plage (5e plage de la semaine) ; samedi (11e).
    await inPerson.nth(5).check();
    await inPerson.nth(10).check();
    await page.locator("h1").focus();
  }

  for (const [theme, set] of [
    ["CLAY", "A-argile"],
    ["NIGHT_SAFFRON", "B-nuit-et-safran"],
    ["INK", "C-encre"],
  ] as Array<[ProfessionalTheme, string]>) {
    test(`P3 en ${set}`, async ({ page, isMobile, baseURL }) => {
      await openP3(page, theme, "fr", baseURL);
      await fillExample(page);
      await shoot(page, `p3-${set}-fr-${device(isMobile)}`);
    });
  }

  test("P3 en arabe, Argile", async ({ page, isMobile, baseURL }) => {
    await openP3(page, "CLAY", "ar", baseURL);
    await fillExample(page);
    await shoot(page, `p3-A-argile-ar-${device(isMobile)}`);
  });

  test("P3 à l'arrivée, rien de coché", async ({ page, isMobile, baseURL }) => {
    test.skip(!isMobile, "arrivée : sur téléphone");
    await openP3(page, "CLAY", "fr", baseURL);
    await shoot(page, "p3-A-argile-fr-arrivee-telephone");
  });

  test("P3, erreurs", async ({ page, isMobile, baseURL }) => {
    test.skip(!isMobile, "erreurs : sur téléphone");
    await openP3(page, "CLAY", "fr", baseURL);
    await page.getByRole("button", { name: "Enregistrer" }).click();
    await expect(page.locator("main [role=alert]")).toBeFocused();
    await shoot(page, "p3-erreur-aucune-plage-telephone");

    const add = (index: number) => page.getByRole("button", { name: "Ajouter une plage" }).nth(index);
    await add(0).click();
    await add(0).click();
    await page.getByLabel("Début, lundi, plage 2").fill("11:00");
    await add(1).click();
    await page.getByLabel("Fin, mardi, plage 1").fill("08:00");
    await add(2).click();
    await page.getByLabel("Début, mercredi, plage 1").fill("09:07");
    await add(4).click();
    await page.getByLabel("Fin, vendredi, plage 1").fill("09:30");
    await add(6).click();
    await page.getByLabel("Début, dimanche, plage 1").fill("22:00");
    await page.getByLabel("Fin, dimanche, plage 1").fill("00:00");
    await page.getByRole("button", { name: "Enregistrer" }).click();
    await expect(page.locator("main [role=alert]")).toBeFocused();
    await shoot(page, "p3-erreurs-chevauchement-fin-quart-court-minuit-telephone");
  });

  test("P3, hors ligne", async ({ page, isMobile, baseURL, context }) => {
    test.skip(!isMobile, "hors ligne : sur téléphone");
    await openP3(page, "CLAY", "fr", baseURL);
    await page.getByRole("checkbox").nth(2).check();
    await context.setOffline(true);
    await page.getByRole("button", { name: "Enregistrer" }).click();
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.screenshot({ path: `${capturesDir}/p3-hors-ligne-telephone.png`, fullPage: true });
    await context.setOffline(false);
  });

  for (const locale of ["fr", "ar"] as const) {
    test(`P3, 320 px, police à 200 %, Nuit et safran, ${locale}`, async ({ page, isMobile, baseURL }) => {
      test.skip(!isMobile, "petit écran : sur téléphone");
      await openP3(page, "NIGHT_SAFFRON", locale, baseURL);
      await page.setViewportSize({ width: 320, height: 640 });
      await page.addStyleTag({ content: "html { font-size: 200% !important; }" });
      await page.getByRole("checkbox").nth(2).check();
      await page.locator("main input[type=radio][value=IN_PERSON]").first().check();
      await shoot(page, `p3-B-nuit-et-safran-${locale}-320px-200pc`);
    });
  }
});
