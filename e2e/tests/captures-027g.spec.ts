import { randomUUID } from "node:crypto";
import { expect, type Page, test } from "@playwright/test";
import { requestWhatsAppCode } from "./helpers/client-login";
import { runSql, uniqueMobile } from "./helpers/database";
import { interceptGoogle, landOnGoogle } from "./helpers/google";
import { readLoginCode, useOwnClientIp } from "./helpers/pro-login";

// Ticket 027-g : captures de C6 avec « Continuer avec Google » (maquette C6, partie 12), du message « ce numéro a déjà
// son compte » (CA9) et de la page « Confidentialité » (CA10), pour la validation du porteur : français et arabe,
// téléphone et ordinateur, puis 320 px avec la police à 200 %. Ne tournent que si `CAPTURES_DIR` est donné (dossier
// hors du dépôt Git) ; la page de Google est interceptée, rien ne part chez Google (clés factices) :
// `CAPTURES_DIR=… pnpm --filter @rdv/e2e exec playwright test captures-027g --project=chromium-phone-views-off
// --project=chromium-desktop-views-off`.
// « Avant » : C6 sans Google est l'écran du ticket 027-d (captures `captures-027d`), inchangé sans les clés (CA2).
const capturesDir = process.env.CAPTURES_DIR;

const TEXT = {
  fr: {
    google: "Continuer avec Google",
    useEmail: "Recevoir plutôt un code par e-mail",
    sendWhatsApp: "Recevoir un code sur WhatsApp",
    codeTitle: "Saisissez votre code",
  },
  ar: {
    google: "المتابعة باستخدام Google",
    useEmail: "تلقي رمز عبر البريد الإلكتروني بدلًا من ذلك",
    sendWhatsApp: "تلقي رمز على واتساب",
    codeTitle: "أدخلوا الرمز",
  },
} as const;

async function shoot(page: Page, name: string, large: boolean) {
  if (large) await page.addStyleTag({ content: "html { font-size: 200% !important; }" });
  await page.evaluate(() => document.fonts.ready);
  await page.screenshot({ path: `${capturesDir}/027g-${name}.png`, fullPage: true });
}

/** Connexion du client par un code e-mail (compte sans numéro), en français. */
async function signInByEmail(page: Page): Promise<void> {
  const email = `client-${randomUUID()}@example.com`;
  await page.goto("/connexion?moyen=email");
  await page.getByLabel("Votre adresse e-mail").fill(email);
  await page.getByRole("button", { name: "Recevoir un code par e-mail", exact: true }).click();
  const title = page.getByRole("heading", { level: 1, name: "Saisissez votre code" });
  await expect(title).toBeFocused();
  await page.getByLabel("Code à 6 chiffres").fill(await readLoginCode(email));
  await page.getByRole("button", { name: "Continuer", exact: true }).click();
  await expect(page).toHaveURL(/\/mes-rendez-vous$/);
}

test.describe("captures du ticket 027-g @client-account-on", () => {
  test.skip(!capturesDir, "captures seulement sur demande (CAPTURES_DIR)");

  const series = [
    { locale: "fr", large: false },
    { locale: "ar", large: false },
    { locale: "fr", large: true },
    { locale: "ar", large: true },
  ] as const;

  for (const { locale, large } of series) {
    test(`${locale}${large ? ", 320 px à 200 %" : ""}`, async ({ page, baseURL, browserName }, testInfo) => {
      test.skip(browserName !== "chromium", "captures avec Chromium seulement");
      const device = testInfo.project.name.includes("phone") ? "telephone" : "ordinateur";
      test.skip(large && device === "ordinateur", "320 px : une seule série suffit");
      const prefix = `${locale}-${large ? "320px-200pc" : device}`;
      const text = TEXT[locale];
      if (large) await page.setViewportSize({ width: 320, height: 640 });
      await page.context().addCookies([{ name: "NEXT_LOCALE", value: locale, url: baseURL ?? "" }]);
      await useOwnClientIp(page);
      const requestedGoogle = await interceptGoogle(page);

      // 6a : arrivée, formulaire WhatsApp, puis « ou », Google et son aide.
      await page.goto("/connexion");
      await expect(page.getByRole("button", { name: text.google, exact: true })).toBeVisible();
      await shoot(page, `${prefix}-1-whatsapp-et-google`, large);

      // 6b : formulaire e-mail, le bloc Google sans son aide.
      await page.getByRole("button", { name: text.useEmail, exact: true }).click();
      await expect(page.locator("#c6-email")).toBeFocused();
      await shoot(page, `${prefix}-2-email-et-google`, large);

      // 7f : écran du code, sans bloc Google.
      await page.goto("/connexion");
      await requestWhatsAppCode(page, uniqueMobile(), text.sendWhatsApp);
      await expect(page.getByRole("heading", { level: 1, name: text.codeTitle })).toBeFocused();
      await shoot(page, `${prefix}-3-code-sans-google`, large);

      // 7b : refus chez Google, retour sur C6 avec l'encadré.
      await page.goto("/connexion");
      await page.getByRole("button", { name: text.google, exact: true }).click();
      const state = (await landOnGoogle(page, requestedGoogle)).searchParams.get("state");
      await page.goto(`/api/auth/callback/google?error=access_denied&state=${state}`);
      await expect(page.locator("main").getByRole("alert")).toBeVisible();
      await shoot(page, `${prefix}-4-refus-chez-google`, large);

      // 7c : adresse non confirmée par Google.
      await page.goto("/connexion?error=google_email_unverified");
      await expect(page.locator("main").getByRole("alert")).toBeVisible();
      await shoot(page, `${prefix}-5-adresse-non-confirmee`, large);

      // Page « Confidentialité » avec le compte client (CA10), une fois par langue et par appareil.
      if (!large) {
        await page.goto(locale === "fr" ? "/confidentialite#donnees" : "/ar/confidentialite#donnees");
        await shoot(page, `${prefix}-7-confidentialite`, false);
      }
    });
  }

  test("CA9 : « ce numéro a déjà son compte » sur « Ajouter votre numéro »", async ({
    page,
    browserName,
  }, testInfo) => {
    test.skip(browserName !== "chromium", "captures avec Chromium seulement");
    const device = testInfo.project.name.includes("phone") ? "telephone" : "ordinateur";
    const phone = uniqueMobile();
    runSql(
      `INSERT INTO "User" ("id", "name", "email", "emailVerified", "phoneNumber", "phoneNumberVerified", "createdAt", "updatedAt") ` +
        `VALUES (gen_random_uuid(), '', 'autre-${randomUUID()}@example.com', true, '${phone}', true, now(), now());`,
    );
    await useOwnClientIp(page);
    await signInByEmail(page);
    await page.goto("/mes-rendez-vous/ajouter-numero");
    await requestWhatsAppCode(page, phone);
    await expect(page.getByText("Ce numéro a déjà son compte.", { exact: false })).toBeVisible();
    await shoot(page, `fr-${device}-6-numero-deja-son-compte`, false);
  });
});
