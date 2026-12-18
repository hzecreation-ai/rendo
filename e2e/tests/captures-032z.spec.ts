import { randomUUID } from "node:crypto";
import { expect, type Page, test } from "@playwright/test";
import {
  addWeeklyAvailability,
  createProfessionalProfile,
  type ProfessionalTheme,
  runSql,
} from "./helpers/database";
import { signIn, useOwnClientIp } from "./helpers/pro-login";

// Ticket 032-z : captures pour la validation du porteur (CA7 ; matrice de l'ADR 007) : P10 « Thème » dans les trois
// thèmes, fr et ar, téléphone et ordinateur ; une autre carte cochée ; juste après « Appliquer » ; la ligne
// « Thème » des Réglages ; 320 px et police à 200 %.
// Ne tournent que si `CAPTURES_DIR` est donné (dossier hors du dépôt Git, par ex. `docs/captures/032-z`, ignoré) :
// `CAPTURES_DIR=… pnpm exec playwright test captures-032z --project=chromium-phone --project=chromium-desktop`
// depuis `e2e/`, le site construit et la base prête comme pour `pnpm test:e2e`.
const capturesDir = process.env.CAPTURES_DIR;

type Locale = "fr" | "ar";

const THEME_PATH = "/pro/reglages/theme";
const SETTINGS_PATH = "/pro/reglages";

const THEMES: Array<[ProfessionalTheme, string]> = [
  ["CLAY", "A-argile"],
  ["NIGHT_SAFFRON", "B-nuit-et-safran"],
  ["INK", "C-encre"],
];

/** Nom et métier de l'exemple de la maquette. */
const EXAMPLE: Record<Locale, { name: string; profession: string }> = {
  fr: { name: "Nadia Tazi", profession: "Coach en prise de parole" },
  ar: { name: "نادية التازي", profession: "مدربة في فن الخطابة" },
};

test.describe("captures du ticket 032-z", () => {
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

  /** Nouveau compte au nom de l'exemple, dans ce thème et cette langue, puis l'adresse `path`. */
  async function openReady(
    page: Page,
    options: { theme: ProfessionalTheme; locale: Locale; baseURL?: string; path: string },
  ) {
    await useOwnClientIp(page);
    const email = await signIn(page);
    const slug = `nadia-tazi-${randomUUID().slice(0, 4)}`;
    createProfessionalProfile(email, options.theme, slug);
    const { name, profession } = EXAMPLE[options.locale];
    runSql(
      `UPDATE "Professional" SET "displayName" = '${name}', "profession" = '${profession}' WHERE "slug" = '${slug}';`,
    );
    addWeeklyAvailability(email);
    if (options.locale === "ar") {
      await page.context().addCookies([{ name: "NEXT_LOCALE", value: "ar", url: options.baseURL! }]);
    }
    await page.goto(options.path);
    await expect(page.locator("h1").first()).toBeVisible();
  }

  for (const locale of ["fr", "ar"] as const) {
    for (const [theme, label] of THEMES) {
      test(`P10, ${label}, ${locale}`, async ({ page, isMobile, baseURL }) => {
        await openReady(page, { theme, locale, baseURL, path: THEME_PATH });
        await shoot(page, `p10-${label}-${locale}-${device(isMobile)}`);
      });
    }

    test(`P10, Encre cochée, espace en Argile, ${locale}`, async ({ page, isMobile, baseURL }) => {
      await openReady(page, { theme: "CLAY", locale, baseURL, path: THEME_PATH });
      await page.waitForLoadState("networkidle");
      await page.locator("label[for=pro-theme-ink]").click();
      await shoot(page, `p10-A-argile-encre-cochee-${locale}-${device(isMobile)}`);
    });

    test(`P10, juste après « Appliquer » (Nuit et safran), ${locale}`, async ({
      page,
      isMobile,
      baseURL,
    }) => {
      await openReady(page, { theme: "CLAY", locale, baseURL, path: THEME_PATH });
      await page.waitForLoadState("networkidle");
      await page.locator("label[for=pro-theme-night_saffron]").click();
      await page.locator("main button[type=submit]").click();
      await expect(page.locator("main [role=status]")).toBeFocused();
      await shoot(page, `p10-applique-B-nuit-et-safran-${locale}-${device(isMobile)}`);
    });

    test(`P9, ligne « Thème », Encre, ${locale}`, async ({ page, isMobile, baseURL }) => {
      await openReady(page, { theme: "INK", locale, baseURL, path: SETTINGS_PATH });
      await shoot(page, `p9-ligne-theme-C-encre-${locale}-${device(isMobile)}`);
    });

    test(`P10, 320 px, police à 200 %, Nuit et safran, ${locale}`, async ({ page, isMobile, baseURL }) => {
      test.skip(!isMobile, "petit écran : sur téléphone");
      await page.setViewportSize({ width: 320, height: 640 });
      await openReady(page, { theme: "NIGHT_SAFFRON", locale, baseURL, path: THEME_PATH });
      await page.addStyleTag({ content: "html { font-size: 200% !important; }" });
      await page.waitForLoadState("networkidle");
      await page.locator("label[for=pro-theme-ink]").click();
      await shoot(page, `p10-B-nuit-et-safran-${locale}-320px-200pc`);
    });

    test(`P10, police à 200 % sur ordinateur, Nuit et safran, ${locale}`, async ({
      page,
      isMobile,
      baseURL,
    }) => {
      test.skip(isMobile, "ordinateur");
      await openReady(page, { theme: "NIGHT_SAFFRON", locale, baseURL, path: THEME_PATH });
      await page.addStyleTag({ content: "html { font-size: 200% !important; }" });
      await shoot(page, `p10-B-nuit-et-safran-${locale}-ordinateur-200pc`);
    });
  }
});
