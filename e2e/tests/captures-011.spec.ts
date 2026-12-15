import { randomUUID } from "node:crypto";
import { expect, type Page, test } from "@playwright/test";
import { addWeeklyAvailability, createProfessionalProfile, type ProfessionalTheme } from "./helpers/database";
import { signIn, useOwnClientIp } from "./helpers/pro-login";

// Ticket 011 : captures de P4 pour la validation du porteur (matrice réduite de l'ADR 007). Ne tournent que si
// `CAPTURES_DIR` est donné (dossier hors du dépôt Git, par ex. `docs/captures/011`, ignoré par Git) :
// `CAPTURES_DIR=… pnpm exec playwright test captures-011 --project=chromium-phone --project=chromium-desktop`
// depuis `e2e/`, le site construit et la base prête comme pour `pnpm test:e2e`.
const capturesDir = process.env.CAPTURES_DIR;

test.describe("captures du ticket 011", () => {
  test.skip(!capturesDir, "captures seulement sur demande (CAPTURES_DIR)");
  test.skip(({ browserName }) => browserName !== "chromium", "captures dans Chromium");

  const device = (isMobile: boolean) => (isMobile ? "telephone" : "ordinateur");

  async function shoot(page: Page, name: string) {
    await page.evaluate(() => document.fonts.ready);
    await page.waitForLoadState("networkidle");
    // Fenêtre au moins aussi haute que la page : la barre du bas, fixée, apparaît à la fin et non au milieu.
    const width = page.viewportSize()?.width ?? 400;
    const viewportHeight = page.viewportSize()?.height ?? 800;
    const height = await page.evaluate(() => document.documentElement.scrollHeight);
    if (height > viewportHeight) await page.setViewportSize({ width, height });
    await page.screenshot({ path: `${capturesDir}/${name}.png`, fullPage: true });
  }

  async function openP4(
    page: Page,
    options: {
      theme: ProfessionalTheme;
      locale: "fr" | "ar";
      baseURL?: string;
      isFirstVisit?: boolean;
      hasSlots?: boolean;
      copy?: "accept" | "refuse";
    },
  ) {
    await useOwnClientIp(page);
    if (options.copy) {
      await page.addInitScript((isRefused) => {
        Object.defineProperty(navigator, "clipboard", {
          configurable: true,
          value: {
            writeText: () =>
              isRefused ? Promise.reject(new DOMException("refusé", "NotAllowedError")) : Promise.resolve(),
          },
        });
        if (isRefused) document.execCommand = () => false;
      }, options.copy === "refuse");
    }
    const email = await signIn(page);
    createProfessionalProfile(email, options.theme, `nadia-tazi-${randomUUID().slice(0, 4)}`);
    if (options.hasSlots !== false) addWeeklyAvailability(email);
    if (options.locale === "ar") {
      await page.context().addCookies([{ name: "NEXT_LOCALE", value: "ar", url: options.baseURL! }]);
    }
    await page.goto(options.isFirstVisit === false ? "/pro/lien" : "/pro/lien?depuis=creneaux");
    await expect(page.locator("h1")).toBeVisible();
  }

  for (const [theme, set] of [
    ["CLAY", "A-argile"],
    ["NIGHT_SAFFRON", "B-nuit-et-safran"],
    ["INK", "C-encre"],
  ] as Array<[ProfessionalTheme, string]>) {
    test(`P4 en ${set}`, async ({ page, isMobile, baseURL }) => {
      await openP4(page, { theme, locale: "fr", baseURL });
      await shoot(page, `p4-${set}-fr-${device(isMobile)}`);
    });
  }

  test("P4 en arabe, Argile", async ({ page, isMobile, baseURL }) => {
    await openP4(page, { theme: "CLAY", locale: "ar", baseURL });
    await shoot(page, `p4-A-argile-ar-${device(isMobile)}`);
  });

  test("P4 depuis le menu, Nuit et safran, lien copié", async ({ page, isMobile, baseURL }) => {
    await openP4(page, {
      theme: "NIGHT_SAFFRON",
      locale: "fr",
      baseURL,
      isFirstVisit: false,
      copy: "accept",
    });
    await page.getByRole("button", { name: "Copier le lien" }).click();
    await expect(page.getByRole("button", { name: "Lien copié" })).toBeVisible();
    await shoot(page, `p4-B-nuit-et-safran-fr-menu-copie-${device(isMobile)}`);
  });

  test("P4 depuis le menu, Encre, arabe", async ({ page, isMobile, baseURL }) => {
    test.skip(isMobile, "menu en arabe : sur ordinateur (maquette 1b)");
    await openP4(page, { theme: "INK", locale: "ar", baseURL, isFirstVisit: false });
    await shoot(page, "p4-C-encre-ar-menu-ordinateur");
  });

  test("P4, copie refusée", async ({ page, isMobile, baseURL }) => {
    test.skip(!isMobile, "copie refusée : sur téléphone");
    await openP4(page, { theme: "CLAY", locale: "fr", baseURL, copy: "refuse" });
    await page.getByRole("button", { name: "Copier le lien" }).click();
    await expect(page.getByRole("alert").filter({ hasText: "n'a pas pu être copié" })).toBeVisible();
    await shoot(page, "p4-copie-refusee-telephone");
  });

  test("P4, sans créneaux", async ({ page, isMobile, baseURL }) => {
    test.skip(!isMobile, "sans créneaux : sur téléphone");
    await openP4(page, { theme: "CLAY", locale: "fr", baseURL, hasSlots: false });
    await shoot(page, "p4-sans-creneaux-telephone");
  });

  test("P4, hors ligne", async ({ page, isMobile, baseURL, context }) => {
    test.skip(!isMobile, "hors ligne : sur téléphone");
    await openP4(page, { theme: "CLAY", locale: "fr", baseURL });
    await context.setOffline(true);
    await expect(page.getByText("Vous semblez hors ligne.", { exact: false })).toBeVisible();
    await page.screenshot({ path: `${capturesDir}/p4-hors-ligne-telephone.png`, fullPage: true });
    await context.setOffline(false);
  });

  for (const locale of ["fr", "ar"] as const) {
    test(`P4, 320 px, police à 200 %, Nuit et safran, ${locale}`, async ({ page, isMobile, baseURL }) => {
      test.skip(!isMobile, "petit écran : sur téléphone");
      await page.setViewportSize({ width: 320, height: 640 });
      await openP4(page, { theme: "NIGHT_SAFFRON", locale, baseURL });
      await page.addStyleTag({ content: "html { font-size: 200% !important; }" });
      await shoot(page, `p4-B-nuit-et-safran-${locale}-320px-200pc`);
    });
  }
});
