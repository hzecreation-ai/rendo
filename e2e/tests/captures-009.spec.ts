import { randomUUID } from "node:crypto";
import { expect, type Page, test } from "@playwright/test";
import { createProfessionalProfile, type ProfessionalTheme } from "./helpers/database";
import { signIn, useOwnClientIp } from "./helpers/pro-login";

// Ticket 009 : captures de P2 pour la validation du porteur (matrice réduite de l'ADR 007). Ne tournent que si
// `CAPTURES_DIR` est donné (dossier hors du dépôt Git, par ex. `docs/captures/009`, ignoré par Git) :
// `CAPTURES_DIR=… pnpm exec playwright test captures-009 --project=chromium-phone --project=chromium-desktop`
// depuis `e2e/`, le site construit et la base prête comme pour `pnpm test:e2e`.
const capturesDir = process.env.CAPTURES_DIR;

test.describe("captures du ticket 009", () => {
  test.skip(!capturesDir, "captures seulement sur demande (CAPTURES_DIR)");
  test.skip(({ browserName }) => browserName !== "chromium", "captures dans Chromium");

  const device = (isMobile: boolean) => (isMobile ? "telephone" : "ordinateur");

  async function shoot(page: Page, name: string) {
    await page.evaluate(() => document.fonts.ready);
    await page.waitForLoadState("networkidle");
    await page.screenshot({ path: `${capturesDir}/${name}.png`, fullPage: true });
  }

  async function openP2(page: Page, theme: ProfessionalTheme | null, locale: "fr" | "ar", baseURL?: string) {
    await useOwnClientIp(page);
    const email = await signIn(page);
    // Thème B ou C : compte d'essai sans numéro, renvoyé sur P2 dans son thème.
    if (theme) createProfessionalProfile(email, theme, `e2e-${randomUUID()}`, null);
    if (locale === "ar") {
      await page.context().addCookies([{ name: "NEXT_LOCALE", value: "ar", url: baseURL! }]);
    }
    await page.goto("/pro/profil");
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  }

  async function fillExample(page: Page, locale: "fr" | "ar") {
    const [name, profession] =
      locale === "fr" ? ["Nadia Tazi", "Coach en prise de parole"] : ["نادية التازي", "مدربة في فن الخطابة"];
    await page.locator("#pro-profile-name").fill(name);
    await page.locator("#pro-profile-profession").fill(profession);
    await page.locator("#pro-profile-phone").fill("0661234567");
    await page.locator("#pro-profile-phone").blur();
  }

  for (const [theme, set] of [
    [null, "A-argile"],
    ["NIGHT_SAFFRON", "B-nuit-et-safran"],
    ["INK", "C-encre"],
  ] as Array<[ProfessionalTheme | null, string]>) {
    test(`P2 en ${set}`, async ({ page, isMobile, baseURL }) => {
      await openP2(page, theme, "fr", baseURL);
      if (!theme) await fillExample(page, "fr");
      await shoot(page, `p2-${set}-fr-${device(isMobile)}`);
    });
  }

  test("P2 en arabe, Argile", async ({ page, isMobile, baseURL }) => {
    await openP2(page, null, "ar", baseURL);
    await fillExample(page, "ar");
    await shoot(page, `p2-A-argile-ar-${device(isMobile)}`);
  });

  for (const [input, name] of [
    ["", "vides"],
    ["06 61 23", "incomplet"],
    ["05 22 12 34 56", "fixe"],
    ["06 00 00 00 01", "deja-utilise"],
  ]) {
    test(`P2, erreurs du numéro : ${name}`, async ({ page, isMobile, baseURL }) => {
      test.skip(!isMobile, "erreurs : sur téléphone");
      await openP2(page, null, "fr", baseURL);
      if (input) {
        await page.locator("#pro-profile-name").fill("Nadia Tazi");
        await page.locator("#pro-profile-phone").fill(input);
      }
      await page.getByRole("button", { name: "Continuer" }).click();
      await expect(page.locator("[aria-invalid=true]").first()).toBeVisible();
      await shoot(page, `p2-erreur-${name}-${device(isMobile)}`);
    });
  }

  for (const locale of ["fr", "ar"] as const) {
    test(`P2, 320 px, police à 200 %, Nuit et safran, ${locale}`, async ({ page, isMobile, baseURL }) => {
      test.skip(!isMobile, "petit écran : sur téléphone");
      await openP2(page, "NIGHT_SAFFRON", locale, baseURL);
      await page.setViewportSize({ width: 320, height: 640 });
      await page.addStyleTag({ content: "html { font-size: 200% !important; }" });
      await page.locator("#pro-profile-phone").fill("06 00 00 00 02");
      await page.locator("main form button[type=submit]").click();
      await expect(page.locator("[aria-invalid=true]").first()).toBeVisible();
      await shoot(page, `p2-B-nuit-et-safran-${locale}-320px-200pc`);
    });
  }
});
