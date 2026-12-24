import { randomUUID } from "node:crypto";
import { expect, type Locator, type Page, test } from "@playwright/test";
import { CLIENT_LOGIN_PATH, waitForCodeStep, waitForHydratedField } from "./helpers/client-login";
import {
  type ProfessionalTheme,
  createBookableProfessional,
  createProfessionalProfile,
  runSql,
  uniqueMobile,
} from "./helpers/database";
import { LOGIN_PATH, readLoginCode, signIn, uniqueEmail, useOwnClientIp } from "./helpers/pro-login";
import { enlargeText } from "./support/page-checks";

// BUG-033 : captures avant/après pour la validation du porteur, champ de numéro rempli, en français et en arabe : P1,
// P2, « Connexion par WhatsApp », C2, C6 et C7, à 320 et 360 px avec la police à 200 %, puis à 360 px et sur ordinateur
// avec la police normale. Ne tournent que si `CAPTURES_DIR` est donné (dossier hors du dépôt) : `CAPTURES_DIR=… pnpm
// --filter @rdv/e2e exec playwright test captures-bug033 --project=chromium-phone-pro-whatsapp
// --project=chromium-desktop-pro-whatsapp`. Valeurs fixes : deux séries se comparent au pixel près.
const capturesDir = process.env.CAPTURES_DIR;

type Locale = "fr" | "ar";

const MOROCCAN = "+212 6 12 34 56 78";
const FRENCH = "+33 6 12 34 56 78";

/** Remplit le champ, en sort, puis photographie l'écran à chaque taille de ce projet (téléphone ou ordinateur). */
async function shootSizes(page: Page, field: Locator, name: string, value: string, isPhone: boolean) {
  await waitForHydratedField(field);
  await field.fill(value);
  await field.blur();
  await page.evaluate(() => document.fonts.ready);
  const shoot = (size: string) =>
    page.screenshot({ path: `${capturesDir}/${name}-${size}.png`, fullPage: true });
  // Fenêtre haute avec la police normale : l'écran tient en entier, la barre du bas ne cache rien.
  await page.setViewportSize({ width: isPhone ? 360 : 1280, height: 1300 });
  await shoot(isPhone ? "360" : "ordinateur");
  if (!isPhone) return;
  await page.setViewportSize({ width: 360, height: 740 });
  await enlargeText(page);
  await shoot("360-200pc");
  await page.setViewportSize({ width: 320, height: 740 });
  await shoot("320-200pc");
}

test.describe("captures du BUG-033 @pro-whatsapp-on", () => {
  test.skip(!capturesDir, "captures seulement sur demande (CAPTURES_DIR)");
  test.describe.configure({ timeout: 180_000 });

  const series: { locale: Locale; p2: ProfessionalTheme; p9: ProfessionalTheme; c2: ProfessionalTheme }[] = [
    { locale: "fr", p2: "CLAY", p9: "INK", c2: "NIGHT_SAFFRON" },
    { locale: "ar", p2: "NIGHT_SAFFRON", p9: "CLAY", c2: "INK" },
  ];

  for (const { locale, p2, p9, c2 } of series) {
    test(locale, async ({ page, baseURL }, testInfo) => {
      const isPhone = testInfo.project.name.includes("phone");
      const useLocale = () =>
        page.context().addCookies([{ name: "NEXT_LOCALE", value: locale, url: baseURL! }]);
      await useOwnClientIp(page);
      await useLocale();

      await page.goto(`${LOGIN_PATH}?moyen=whatsapp`);
      const p1Phone = page.locator("#pro-login-phone");
      await shootSizes(page, p1Phone, `p1-${locale}`, "0612345678", isPhone);
      if (isPhone) {
        // Champ en erreur : numéro fixe, refusé par le serveur.
        await page.goto(`${LOGIN_PATH}?moyen=whatsapp`);
        await waitForHydratedField(p1Phone);
        await p1Phone.fill("05 22 12 34 56");
        await page.locator("form:visible button[value=send]").click();
        await expect(p1Phone).toHaveAttribute("aria-invalid", "true");
        await enlargeText(page);
        await page.screenshot({ path: `${capturesDir}/p1-${locale}-erreur-320-200pc.png`, fullPage: true });
      }

      await page.goto(CLIENT_LOGIN_PATH);
      await shootSizes(page, page.locator("#c6-phone"), `c6-${locale}`, MOROCCAN, isPhone);
      await page.goto(CLIENT_LOGIN_PATH);
      await shootSizes(page, page.locator("#c6-phone"), `c6-${locale}-etranger`, FRENCH, isPhone);

      const slug = `e2e-bug033-${randomUUID()}`;
      const ranges = [0, 1, 2, 3, 4, 5, 6].map((weekday) => ({
        weekday,
        start: "09:00",
        end: "12:00",
        mode: "VIDEO" as const,
      }));
      createBookableProfessional({ slug, theme: c2, ranges });
      const day = new Date(Date.now() + 3 * 86_400_000).toISOString().slice(0, 10);
      await page.goto(`/${slug}/reserver?creneau=${day}T09:00Z`);
      await shootSizes(page, page.locator("#c2-phone"), `c2-${locale}`, MOROCCAN, isPhone);

      // C7 : compte client entré par e-mail, sans numéro.
      const clientEmail = uniqueEmail();
      await page.goto(`${CLIENT_LOGIN_PATH}?moyen=email`);
      await page.locator("input[name=email]").fill(clientEmail);
      await page.locator("form:visible button[value=send]").click();
      await waitForCodeStep(page, locale === "fr" ? "Saisissez votre code" : "أدخلوا الرمز");
      await page.locator("input[name=code]").fill(await readLoginCode(clientEmail));
      await page.locator("form:visible button[value=verify]").click();
      await expect(page).toHaveURL(/\/mes-rendez-vous$/);
      await page.goto("/mes-rendez-vous/ajouter-numero");
      await shootSizes(page, page.locator("input[name=phone]"), `c7-${locale}`, MOROCCAN, isPhone);

      // P2 puis « Connexion par WhatsApp » (compte entré par e-mail).
      await page.context().clearCookies();
      const email = await signIn(page);
      createProfessionalProfile(email, p2, `e2e-${randomUUID()}`, null);
      await useLocale();
      await page.goto("/pro/profil");
      await shootSizes(page, page.locator("#pro-profile-phone"), `p2-${locale}`, "0612345678", isPhone);
      runSql(
        `UPDATE "User" SET "phoneNumber" = '${uniqueMobile()}', "phoneNumberVerified" = true WHERE "email" = '${email}'; ` +
          `UPDATE "Professional" SET "theme" = '${p9}' WHERE "userId" = (SELECT "id" FROM "User" WHERE "email" = '${email}');`,
      );
      await page.goto("/pro/reglages/whatsapp");
      await page.locator("main a[data-hydrated]").click();
      const newPhone = page.locator("#p9-whatsapp-phone");
      await expect(newPhone).toBeFocused();
      await shootSizes(page, newPhone, `p9-${locale}`, "0612345678", isPhone);
    });
  }
});
