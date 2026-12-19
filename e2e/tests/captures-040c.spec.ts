import { randomUUID } from "node:crypto";
import { expect, type Page, test } from "@playwright/test";
import { readWhatsAppCode } from "./helpers/client-login";
import { type ProfessionalTheme, createProfessionalProfile, runSql, uniqueMobile } from "./helpers/database";
import { signIn, useOwnClientIp } from "./helpers/pro-login";

// Ticket 040-c : captures de la ligne « Connexion par WhatsApp » de P9, du sous-écran (numéro actuel, nouveau numéro,
// erreur « même numéro », code), du retour à P9 avec le message, et de la carte de P11, pour la validation du porteur
// (français et arabe, téléphone et ordinateur, puis 320 px avec la police à 200 % ; trois thèmes répartis sur les
// séries). Ne tournent que si `CAPTURES_DIR` est donné (dossier hors du dépôt Git) :
// `CAPTURES_DIR=… pnpm --filter @rdv/e2e exec playwright test captures-040c --project=chromium-phone-pro-whatsapp
// --project=chromium-desktop-pro-whatsapp`.
const capturesDir = process.env.CAPTURES_DIR;

async function shoot(page: Page, name: string, large: boolean) {
  if (large) await page.addStyleTag({ content: "html { font-size: 200% !important; }" });
  await page.evaluate(() => document.fonts.ready);
  await page.screenshot({ path: `${capturesDir}/${name}.png`, fullPage: true });
}

const typed = (e164: string) => `0${e164.slice(4)}`;

test.describe("captures du ticket 040-c @pro-whatsapp-on", () => {
  test.skip(!capturesDir, "captures seulement sur demande (CAPTURES_DIR)");

  const series: {
    locale: "fr" | "ar";
    large: boolean;
    phoneTheme: ProfessionalTheme;
    desktopTheme: ProfessionalTheme;
  }[] = [
    { locale: "fr", large: false, phoneTheme: "CLAY", desktopTheme: "INK" },
    { locale: "ar", large: false, phoneTheme: "NIGHT_SAFFRON", desktopTheme: "CLAY" },
    { locale: "fr", large: true, phoneTheme: "NIGHT_SAFFRON", desktopTheme: "NIGHT_SAFFRON" },
    { locale: "ar", large: true, phoneTheme: "INK", desktopTheme: "INK" },
  ];

  for (const { locale, large, phoneTheme, desktopTheme } of series) {
    test(`${locale}${large ? ", 320 px à 200 %" : ""}`, async ({ page, baseURL }, testInfo) => {
      const device = testInfo.project.name.includes("phone") ? "telephone" : "ordinateur";
      test.skip(large && device === "ordinateur", "320 px : une seule série suffit");
      const prefix = `${locale}-${large ? "320px-200pc" : device}`;
      if (large) await page.setViewportSize({ width: 320, height: 640 });
      await useOwnClientIp(page);

      const email = await signIn(page);
      const phone = uniqueMobile();
      createProfessionalProfile(
        email,
        device === "telephone" ? phoneTheme : desktopTheme,
        `e2e-${randomUUID()}`,
        null,
      );
      runSql(
        `UPDATE "User" SET "phoneNumber" = '${phone}', "phoneNumberVerified" = true WHERE "email" = '${email}';`,
      );
      await page.context().addCookies([{ name: "NEXT_LOCALE", value: locale, url: baseURL ?? "" }]);

      await page.goto("/pro/reglages");
      await shoot(page, `${prefix}-1-p9-ligne`, large);

      await page.goto("/pro/reglages/whatsapp");
      const change = page.locator("main a[data-hydrated]");
      await expect(change).toBeAttached();
      await shoot(page, `${prefix}-2-numero-actuel`, large);

      await change.click();
      const field = page.locator("#p9-whatsapp-phone");
      await expect(field).toBeFocused();
      await shoot(page, `${prefix}-3-nouveau-numero`, large);

      await field.fill(typed(phone));
      await page.locator("button[value=send]").click();
      await expect(field).toHaveAttribute("aria-invalid", "true");
      await shoot(page, `${prefix}-4-meme-numero`, large);

      const newPhone = uniqueMobile();
      await page.locator("#p9-whatsapp-phone").fill(typed(newPhone));
      await page.locator("button[value=send]").click();
      await expect(page.locator("#p9-whatsapp-code")).toBeVisible();
      await shoot(page, `${prefix}-5-code`, large);

      await page.locator("#p9-whatsapp-code").fill(await readWhatsAppCode(newPhone));
      await page.locator("button[value=verify]").click();
      await expect(page).toHaveURL(/enregistre=whatsapp/);
      await expect(page.getByRole("status").first()).toBeFocused();
      await shoot(page, `${prefix}-6-p9-numero-change`, large);

      await page.goto("/pro/reglages/compte");
      await shoot(page, `${prefix}-7-p11-carte`, large);
    });
  }
});
