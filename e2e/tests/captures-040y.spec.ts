import { randomUUID } from "node:crypto";
import { expect, type Page, test } from "@playwright/test";
import { readWhatsAppCode, waitForCodeStep } from "./helpers/client-login";
import {
  type ProfessionalTheme,
  createProfessionalProfile,
  readJson,
  runSql,
  uniqueMobile,
} from "./helpers/database";
import { LOGIN_PATH, signIn, useOwnClientIp } from "./helpers/pro-login";
import { enlargeText } from "./support/page-checks";

// Ticket 040-y : captures, pour la validation du porteur, de P2 (numéro regroupé ; adresse d'un compte entré par
// WhatsApp, avec l'icône « œil barré »), de « Connexion par WhatsApp » et de P1 (numéro regroupé à la sortie du
// champ). Français et arabe, téléphone de 360 px et ordinateur, puis 360 px avec la police à 200 % ; trois thèmes
// répartis (P1 garde l'identité du produit). Ne tournent que si `CAPTURES_DIR` est donné (dossier hors du dépôt) :
// `CAPTURES_DIR=… pnpm --filter @rdv/e2e exec playwright test captures-040y --project=chromium-phone-pro-whatsapp
// --project=chromium-desktop-pro-whatsapp`.
const capturesDir = process.env.CAPTURES_DIR;

type Locale = "fr" | "ar";

const CODE_TITLE = { fr: "Saisissez votre code", ar: "أدخلوا الرمز" } as const;
const THEME_NAMES: Record<ProfessionalTheme, string> = {
  CLAY: "argile",
  NIGHT_SAFFRON: "nuit",
  INK: "encre",
};

async function shoot(page: Page, name: string, isLarge: boolean) {
  if (isLarge) await enlargeText(page);
  await page.evaluate(() => document.fonts.ready);
  await page.screenshot({ path: `${capturesDir}/${name}.png`, fullPage: true });
}

/**
 * P2 au téléphone : écran défilé jusqu'en bas, tel qu'on le voit. En pleine page, la barre « Continuer » fixée se
 * dessine au milieu de l'image et cache l'aide du champ. À 200 %, elle n'est plus fixée : pleine page.
 */
async function shootProfile(
  page: Page,
  name: string,
  { isLarge, isPhone }: { isLarge: boolean; isPhone: boolean },
) {
  if (isLarge || !isPhone) return shoot(page, name, isLarge);
  await page.evaluate(() => document.fonts.ready);
  await page.evaluate(() =>
    window.scrollTo({ top: document.documentElement.scrollHeight, behavior: "instant" }),
  );
  await page.screenshot({ path: `${capturesDir}/${name}.png` });
}

/** Numéro tapé d'un trait (« 0612345678 »), puis sortie du champ. */
async function typeAndLeave(page: Page, selector: string) {
  const field = page.locator(selector);
  await field.fill(`0${uniqueMobile().slice(4)}`);
  await field.blur();
}

test.describe("captures du ticket 040-y @pro-whatsapp-on", () => {
  test.skip(!capturesDir, "captures seulement sur demande (CAPTURES_DIR)");
  test.describe.configure({ timeout: 120_000 });

  const series: {
    locale: Locale;
    isLarge: boolean;
    phoneTheme: ProfessionalTheme;
    desktopTheme: ProfessionalTheme;
  }[] = [
    { locale: "fr", isLarge: false, phoneTheme: "CLAY", desktopTheme: "INK" },
    { locale: "ar", isLarge: false, phoneTheme: "NIGHT_SAFFRON", desktopTheme: "CLAY" },
    { locale: "fr", isLarge: true, phoneTheme: "INK", desktopTheme: "INK" },
    { locale: "ar", isLarge: true, phoneTheme: "CLAY", desktopTheme: "CLAY" },
  ];

  for (const { locale, isLarge, phoneTheme, desktopTheme } of series) {
    test(`${locale}${isLarge ? ", police à 200 %" : ""}`, async ({ page, baseURL }, testInfo) => {
      const isPhone = testInfo.project.name.includes("phone");
      test.skip(isLarge && !isPhone, "200 % : téléphone seulement");
      const theme = isPhone ? phoneTheme : desktopTheme;
      const prefix = `${locale}-${isPhone ? "telephone360" : "ordinateur"}${isLarge ? "-200pc" : ""}`;
      const themed = `${prefix}-${THEME_NAMES[theme]}`;
      if (isPhone) await page.setViewportSize({ width: 360, height: 740 });
      await useOwnClientIp(page);
      await page.context().addCookies([{ name: "NEXT_LOCALE", value: locale, url: baseURL! }]);

      // P1, puis entrée par WhatsApp.
      await page.goto(`${LOGIN_PATH}?moyen=whatsapp`);
      const phone = uniqueMobile();
      await page.locator("#pro-login-phone").fill(`0${phone.slice(4)}`);
      await page.locator("#pro-login-phone").blur();
      await shoot(page, `${prefix}-1-p1-numero`, isLarge);
      await page.locator("form:visible button[value=send]").click();
      await waitForCodeStep(page, CODE_TITLE[locale]);
      await page.locator("#pro-login-code").fill(await readWhatsAppCode(phone));
      await page.locator("form:visible button[value=verify]").click();
      await expect(page).toHaveURL(/\/pro\/profil$/);

      // P2 demande l'adresse ; un profil dans le thème de la série (l'adresse du compte reste à prouver).
      const provisionalEmail = readJson<string>(
        `SELECT "email" FROM "User" WHERE "phoneNumber" = '${phone}'`,
      );
      createProfessionalProfile(provisionalEmail, theme, `e2e-${randomUUID()}`, null);
      await page.goto("/pro/profil");
      await expect(page.locator("#pro-profile-email")).toBeVisible();
      await shootProfile(page, `${themed}-2-p2-adresse`, { isLarge, isPhone });

      // P2, numéro à prouver (compte entré par e-mail).
      await page.context().clearCookies();
      const email = await signIn(page);
      createProfessionalProfile(email, theme, `e2e-${randomUUID()}`, null);
      await page.context().addCookies([{ name: "NEXT_LOCALE", value: locale, url: baseURL! }]);
      await page.goto("/pro/profil");
      await typeAndLeave(page, "#pro-profile-phone");
      await shootProfile(page, `${themed}-3-p2-numero`, { isLarge, isPhone });

      // Réglages, « Connexion par WhatsApp » : le nouveau numéro.
      runSql(
        `UPDATE "User" SET "phoneNumber" = '${uniqueMobile()}', "phoneNumberVerified" = true WHERE "email" = '${email}';`,
      );
      await page.goto("/pro/reglages/whatsapp");
      await page.locator("main a[data-hydrated]").click();
      await expect(page.locator("#p9-whatsapp-phone")).toBeFocused();
      await typeAndLeave(page, "#p9-whatsapp-phone");
      await shoot(page, `${themed}-4-connexion-par-whatsapp`, isLarge);
    });
  }
});
