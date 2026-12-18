import { randomUUID } from "node:crypto";
import { expect, type Page, test } from "@playwright/test";
import { addWeeklyAvailability, createProfessionalProfile, type ProfessionalTheme } from "./helpers/database";
import { signIn, useOwnClientIp } from "./helpers/pro-login";

// Ticket 034 : captures pour la validation du porteur (CA6 ; matrice réduite de l'ADR 007) : P11 « Votre compte »,
// Argile fr et ar, téléphone et ordinateur ; Nuit et safran et Encre ; nom vide ; retour aux Réglages avec le
// message ; nom en bas du menu ; 320 px et police à 200 %.
// Ne tournent que si `CAPTURES_DIR` est donné (dossier hors du dépôt Git, par ex. `docs/captures/034`, ignoré) :
// `CAPTURES_DIR=… pnpm exec playwright test captures-034 --project=chromium-phone --project=chromium-desktop`
// depuis `e2e/`, le site construit et la base prête comme pour `pnpm test:e2e`.
const capturesDir = process.env.CAPTURES_DIR;

type Locale = "fr" | "ar";

const ACCOUNT_PATH = "/pro/reglages/compte";

test.describe("captures du ticket 034", () => {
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

  /** Nom et métier de l'exemple de la maquette (fr) ou en arabe. */
  async function fillExample(page: Page, locale: Locale) {
    const [name, profession] =
      locale === "fr" ? ["Nadia Tazi", "Coach en prise de parole"] : ["نادية التازي", "مدربة في فن الخطابة"];
    await page.locator("#pro-account-name").fill(name);
    await page.locator("#pro-account-profession").fill(profession);
  }

  for (const locale of ["fr", "ar"] as const) {
    test(`P11, Argile, ${locale}`, async ({ page, isMobile, baseURL }) => {
      await openReady(page, { theme: "CLAY", locale, baseURL, path: ACCOUNT_PATH });
      await shoot(page, `p11-A-argile-${locale}-${device(isMobile)}`);
    });

    test(`P11 enregistré, retour aux Réglages, Argile, ${locale}`, async ({ page, isMobile, baseURL }) => {
      await openReady(page, { theme: "CLAY", locale, baseURL, path: ACCOUNT_PATH });
      await page.waitForLoadState("networkidle");
      await fillExample(page, locale);
      await page.locator("main button[type=submit]").click();
      await expect(page).toHaveURL(/enregistre=compte$/);
      await expect(page.locator("main [role=status]")).toBeFocused();
      await shoot(page, `p9-apres-p11-A-argile-${locale}-${device(isMobile)}`);
    });

    test(`P11, 320 px, police à 200 %, Nuit et safran, ${locale}`, async ({ page, isMobile, baseURL }) => {
      test.skip(!isMobile, "petit écran : sur téléphone");
      await page.setViewportSize({ width: 320, height: 640 });
      await openReady(page, { theme: "NIGHT_SAFFRON", locale, baseURL, path: ACCOUNT_PATH });
      await page.addStyleTag({ content: "html { font-size: 200% !important; }" });
      await shoot(page, `p11-B-nuit-et-safran-${locale}-320px-200pc`);
    });
  }

  test("P11 en Nuit et safran, arabe", async ({ page, isMobile, baseURL }) => {
    await openReady(page, { theme: "NIGHT_SAFFRON", locale: "ar", baseURL, path: ACCOUNT_PATH });
    await page.waitForLoadState("networkidle");
    await fillExample(page, "ar");
    await shoot(page, `p11-B-nuit-et-safran-ar-${device(isMobile)}`);
  });

  test("P11 en Encre, nom vide puis Enregistrer", async ({ page, isMobile, baseURL }) => {
    await openReady(page, { theme: "INK", locale: "fr", baseURL, path: ACCOUNT_PATH });
    await page.waitForLoadState("networkidle");
    await page.locator("#pro-account-name").fill("");
    await page.locator("#pro-account-profession").fill("");
    await page.locator("main button[type=submit]").click();
    await expect(page.locator("#pro-account-name")).toBeFocused();
    await shoot(page, `p11-C-encre-fr-nom-vide-${device(isMobile)}`);
  });

  test("P11 en Encre, nom très long", async ({ page, isMobile, baseURL }) => {
    await openReady(page, { theme: "INK", locale: "fr", baseURL, path: ACCOUNT_PATH });
    await page.waitForLoadState("networkidle");
    await page.locator("#pro-account-name").fill("Cabinet Atlas de traduction juridique et assermentée");
    await shoot(page, `p11-C-encre-fr-nom-long-${device(isMobile)}`);
  });
});
