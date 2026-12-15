import { randomUUID } from "node:crypto";
import { expect, type Page, test } from "@playwright/test";
import { addWeeklyAvailability, createProfessionalProfile, type ProfessionalTheme } from "./helpers/database";
import { signIn, useOwnClientIp } from "./helpers/pro-login";

// Ticket 011-b : captures pour la validation du porteur (CA9 ; matrice réduite de l'ADR 007) : l'agenda et son
// bouton « Votre lien de réservation », les bandeaux « Étape 1 sur 2 » et « Étape 2 sur 2 », P4 ouvert par
// l'ancienne adresse `?depuis=creneaux`. Ne tournent que si `CAPTURES_DIR` est donné (dossier hors du dépôt Git,
// par ex. `docs/captures/011-b`, ignoré par Git) :
// `CAPTURES_DIR=… pnpm exec playwright test captures-011b --project=chromium-phone --project=chromium-desktop`
// depuis `e2e/`, le site construit et la base prête comme pour `pnpm test:e2e`.
const capturesDir = process.env.CAPTURES_DIR;

type Locale = "fr" | "ar";

test.describe("captures du ticket 011-b", () => {
  test.skip(!capturesDir, "captures seulement sur demande (CAPTURES_DIR)");
  test.skip(({ browserName }) => browserName !== "chromium", "captures dans Chromium");

  const device = (isMobile: boolean) => (isMobile ? "telephone" : "ordinateur");

  async function shoot(page: Page, name: string) {
    await page.evaluate(() => document.fonts.ready);
    await page.waitForLoadState("networkidle");
    // Fenêtre au moins aussi haute que la page : la barre du bas de P4, fixée, apparaît à la fin.
    const width = page.viewportSize()?.width ?? 400;
    const viewportHeight = page.viewportSize()?.height ?? 800;
    const height = await page.evaluate(() => document.documentElement.scrollHeight);
    if (height > viewportHeight) await page.setViewportSize({ width, height });
    await page.screenshot({ path: `${capturesDir}/${name}.png`, fullPage: true });
  }

  async function useLocale(page: Page, locale: Locale, baseURL?: string) {
    if (locale === "ar") {
      await page.context().addCookies([{ name: "NEXT_LOCALE", value: "ar", url: baseURL! }]);
    }
  }

  /** Nouveau compte, profil complet et une plage, puis l'adresse `path`. */
  async function openReady(
    page: Page,
    options: { theme: ProfessionalTheme; locale: Locale; baseURL?: string; path: string },
  ) {
    await useOwnClientIp(page);
    const email = await signIn(page);
    createProfessionalProfile(email, options.theme, `nadia-tazi-${randomUUID().slice(0, 4)}`);
    addWeeklyAvailability(email);
    await useLocale(page, options.locale, options.baseURL);
    await page.goto(options.path);
    await expect(page.locator("h1")).toBeVisible();
  }

  for (const [theme, set] of [
    ["CLAY", "A-argile"],
    ["NIGHT_SAFFRON", "B-nuit-et-safran"],
    ["INK", "C-encre"],
  ] as Array<[ProfessionalTheme, string]>) {
    test(`agenda en ${set}`, async ({ page, isMobile, baseURL }) => {
      await openReady(page, { theme, locale: "fr", baseURL, path: "/pro" });
      await shoot(page, `agenda-${set}-fr-${device(isMobile)}`);
    });
  }

  test("agenda en arabe, Argile", async ({ page, isMobile, baseURL }) => {
    await openReady(page, { theme: "CLAY", locale: "ar", baseURL, path: "/pro" });
    await shoot(page, `agenda-A-argile-ar-${device(isMobile)}`);
  });

  for (const locale of ["fr", "ar"] as const) {
    test(`agenda, 320 px, police à 200 %, Nuit et safran, ${locale}`, async ({ page, isMobile, baseURL }) => {
      test.skip(!isMobile, "petit écran : sur téléphone");
      await page.setViewportSize({ width: 320, height: 640 });
      await openReady(page, { theme: "NIGHT_SAFFRON", locale, baseURL, path: "/pro" });
      await page.addStyleTag({ content: "html { font-size: 200% !important; }" });
      await shoot(page, `agenda-B-nuit-et-safran-${locale}-320px-200pc`);
    });

    test(`P2, bandeau « Étape 1 sur 2 », ${locale}`, async ({ page, isMobile, baseURL }) => {
      test.skip(!isMobile, "bandeau : sur téléphone");
      await useOwnClientIp(page);
      await signIn(page);
      await useLocale(page, locale, baseURL);
      await page.goto("/pro/profil");
      await expect(page.locator("h1")).toBeVisible();
      await shoot(page, `p2-etape-1-sur-2-${locale}-telephone`);
    });

    test(`P3, bandeau « Étape 2 sur 2 », ${locale}`, async ({ page, isMobile, baseURL }) => {
      test.skip(!isMobile, "bandeau : sur téléphone");
      await useOwnClientIp(page);
      const email = await signIn(page);
      createProfessionalProfile(email, "CLAY", `nadia-tazi-${randomUUID().slice(0, 4)}`);
      await useLocale(page, locale, baseURL);
      await page.goto("/pro/creneaux");
      await expect(page.locator("h1")).toBeVisible();
      // Le haut de l'écran suffit : c'est le bandeau qui change.
      await page.evaluate(() => document.fonts.ready);
      await page.screenshot({ path: `${capturesDir}/p3-etape-2-sur-2-${locale}-telephone.png` });
    });
  }

  test("P4 ouvert par l'ancienne adresse ?depuis=creneaux (version unique)", async ({
    page,
    isMobile,
    baseURL,
  }) => {
    test.skip(!isMobile, "P4 : sur téléphone");
    await openReady(page, { theme: "CLAY", locale: "fr", baseURL, path: "/pro/lien?depuis=creneaux" });
    await shoot(page, "p4-depuis-creneaux-version-unique-telephone");
  });
});
