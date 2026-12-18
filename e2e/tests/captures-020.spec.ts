import { randomUUID } from "node:crypto";
import { expect, type Page, test } from "@playwright/test";
import { addWeeklyAvailability, createProfessionalProfile, type ProfessionalTheme } from "./helpers/database";
import { signIn, useOwnClientIp } from "./helpers/pro-login";

// Ticket 020 : captures pour la validation du porteur (CA6 ; matrice réduite de l'ADR 007) : P9 « Réglages » et le
// menu (entrée « Réglages », nom en bas du menu de côté), Argile fr et ar, téléphone et ordinateur ; les deux autres
// thèmes ; P3 et P4 ouverts depuis les Réglages ; le retour après « Enregistrer » ; 320 px et police à 200 %.
// Ne tournent que si `CAPTURES_DIR` est donné (dossier hors du dépôt Git, par ex. `docs/captures/020`, ignoré) :
// `CAPTURES_DIR=… pnpm exec playwright test captures-020 --project=chromium-phone --project=chromium-desktop`
// depuis `e2e/`, le site construit et la base prête comme pour `pnpm test:e2e`.
const capturesDir = process.env.CAPTURES_DIR;

type Locale = "fr" | "ar";

test.describe("captures du ticket 020", () => {
  test.skip(!capturesDir, "captures seulement sur demande (CAPTURES_DIR)");
  test.skip(({ browserName }) => browserName !== "chromium", "captures dans Chromium");

  const device = (isMobile: boolean) => (isMobile ? "telephone" : "ordinateur");

  /** Capture de la fenêtre (la barre du bas, fixée, reste à sa place), agrandie à la hauteur de la page. */
  async function shoot(page: Page, name: string) {
    await page.evaluate(() => document.fonts.ready);
    await page.waitForLoadState("networkidle");
    const width = page.viewportSize()?.width ?? 400;
    const viewportHeight = page.viewportSize()?.height ?? 800;
    const height = await page.evaluate(() => document.documentElement.scrollHeight);
    if (height > viewportHeight) await page.setViewportSize({ width, height });
    await page.screenshot({ path: `${capturesDir}/${name}.png` });
  }

  /** Nouveau compte, profil complet et une plage, dans cette langue, puis l'adresse `path`. */
  async function openReady(
    page: Page,
    options: { theme: ProfessionalTheme; locale: Locale; baseURL?: string; path: string },
  ) {
    await useOwnClientIp(page);
    const email = await signIn(page);
    createProfessionalProfile(email, options.theme, `nadia-tazi-${randomUUID().slice(0, 4)}`);
    addWeeklyAvailability(email);
    if (options.locale === "ar") {
      await page.context().addCookies([{ name: "NEXT_LOCALE", value: "ar", url: options.baseURL! }]);
    }
    await page.goto(options.path);
    await expect(page.locator("h1").first()).toBeVisible();
  }

  for (const locale of ["fr", "ar"] as const) {
    test(`P9, Argile, ${locale}`, async ({ page, isMobile, baseURL }) => {
      await openReady(page, { theme: "CLAY", locale, baseURL, path: "/pro/reglages" });
      await shoot(page, `p9-A-argile-${locale}-${device(isMobile)}`);
    });

    test(`menu sur l'agenda, Argile, ${locale}`, async ({ page, isMobile, baseURL }) => {
      await openReady(page, { theme: "CLAY", locale, baseURL, path: "/pro" });
      await shoot(page, `menu-agenda-A-argile-${locale}-${device(isMobile)}`);
    });

    test(`P9, 320 px, police à 200 %, Nuit et safran, ${locale}`, async ({ page, isMobile, baseURL }) => {
      test.skip(!isMobile, "petit écran : sur téléphone");
      await page.setViewportSize({ width: 320, height: 640 });
      await openReady(page, { theme: "NIGHT_SAFFRON", locale, baseURL, path: "/pro/reglages" });
      await page.addStyleTag({ content: "html { font-size: 200% !important; }" });
      await shoot(page, `p9-B-nuit-et-safran-${locale}-320px-200pc`);
    });
  }

  for (const [theme, set] of [
    ["NIGHT_SAFFRON", "B-nuit-et-safran"],
    ["INK", "C-encre"],
  ] as Array<[ProfessionalTheme, string]>) {
    test(`P9 en ${set}`, async ({ page, isMobile, baseURL }) => {
      await openReady(page, { theme, locale: theme === "INK" ? "fr" : "ar", baseURL, path: "/pro/reglages" });
      await shoot(page, `p9-${set}-${theme === "INK" ? "fr" : "ar"}-${device(isMobile)}`);
    });
  }

  test("P3 ouvert depuis les Réglages, puis retour avec le message", async ({ page, isMobile, baseURL }) => {
    await openReady(page, { theme: "INK", locale: "fr", baseURL, path: "/pro/reglages/creneaux" });
    await page.evaluate(() => document.fonts.ready);
    await page.screenshot({ path: `${capturesDir}/p3-depuis-reglages-C-encre-fr-${device(isMobile)}.png` });
    await page.getByRole("button", { name: "Enregistrer", exact: true }).click();
    await expect(page).toHaveURL(/enregistre=creneaux/);
    await shoot(page, `p9-retour-enregistre-C-encre-fr-${device(isMobile)}`);
  });

  test("P4 ouvert depuis les Réglages", async ({ page, isMobile, baseURL }) => {
    await openReady(page, { theme: "CLAY", locale: "fr", baseURL, path: "/pro/lien?depuis=reglages" });
    await shoot(page, `p4-depuis-reglages-A-argile-fr-${device(isMobile)}`);
  });
});
