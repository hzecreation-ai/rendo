import { expect, type Page } from "@playwright/test";
import { allOn, type Locale, signInReadyProfessional, test, useLocale } from "./helpers/all-on";
import { addAppointments, type ProfessionalTheme } from "./helpers/database";
import { LOGIN_PATH } from "./helpers/pro-login";
import { payWithoutVideo } from "./helpers/subscription";
import { enlargeText } from "./support/page-checks";

// Ticket 059-o (CA7) : captures pour la validation du porteur, abonnement ouvert, données fictives, aucun prix.
// Ne tournent que si `CAPTURES_DIR` est donné (dossier hors du dépôt Git), le site construit, depuis `e2e/` :
// `CAPTURES_DIR=… pnpm exec playwright test captures-059o`.
const capturesDir = process.env.CAPTURES_DIR;

type Device = "telephone" | "ordinateur";

async function shoot(page: Page, file: string, fullPage = true) {
  await page.evaluate(() => document.fonts.ready);
  await page.screenshot({ path: `${capturesDir}/${file}.png`, fullPage });
}

async function capturePages(page: Page, baseURL: string | undefined, locale: Locale, device: Device) {
  await useLocale(page.context(), baseURL, locale);
  await page.goto(LOGIN_PATH);
  await expect(page.locator("[data-trial-notice]:visible")).toBeVisible();
  await shoot(page, `1-connexion-${locale}-${device}`);

  await page.goto(locale === "ar" ? "/ar/confidentialite" : "/confidentialite");
  await shoot(page, `3-confidentialite-${locale}-${device}`);
  for (const [name, id] of [
    ["donnees", "donnees"],
    ["destinataires", "destinataires"],
    ["duree", "duree"],
  ] as const) {
    await page
      .locator(`section[aria-labelledby="${id}"]`)
      .screenshot({ path: `${capturesDir}/3-confidentialite-${name}-${locale}-${device}.png` });
  }
}

async function captureDeletion(
  page: Page,
  baseURL: string | undefined,
  view: { locale: Locale; device: Device; theme: ProfessionalTheme; name: string; clients: [string, string] },
) {
  const { locale, device, theme, name, clients } = view;
  const { email, slug } = await signInReadyProfessional(page, { baseURL, locale, name, theme });
  addAppointments(
    email,
    clients.map((client, index) => ({
      name: client,
      startsAt: new Date(Date.now() + (index + 2) * 86_400_000),
    })),
  );
  payWithoutVideo(slug);
  await page.goto("/pro/reglages/compte?supprimer");
  await expect(page.locator("[data-confirm-line=subscription]")).toBeVisible();
  await shoot(page, `2-suppression-${locale}-${device}`);
  if (device === "telephone") {
    await page.setViewportSize({ width: 320, height: 640 });
    await enlargeText(page);
    await shoot(page, `4-suppression-${locale}-320px-200pc`);
  }
}

test.describe("captures du ticket 059-o", () => {
  test.skip(!capturesDir, "captures seulement sur demande (CAPTURES_DIR)");
  test.describe.configure({ timeout: 120_000 });

  for (const locale of ["fr", "ar"] as const) {
    test(
      `connexion et confidentialité, ${locale}, téléphone`,
      allOn("chromium-phone"),
      async ({ page, baseURL }) => {
        await capturePages(page, baseURL, locale, "telephone");
        await page.goto(LOGIN_PATH);
        await page.setViewportSize({ width: 320, height: 640 });
        await enlargeText(page);
        await shoot(page, `4-connexion-${locale}-320px-200pc`);
      },
    );
    test(
      `connexion et confidentialité, ${locale}, ordinateur`,
      allOn("chromium-desktop"),
      ({ page, baseURL }) => capturePages(page, baseURL, locale, "ordinateur"),
    );
  }

  test("suppression, fr, téléphone", allOn("chromium-phone"), ({ page, baseURL }) =>
    captureDeletion(page, baseURL, {
      locale: "fr",
      device: "telephone",
      theme: "CLAY",
      name: "Nadia Tazi",
      clients: ["Salma Bennani", "Karim Alaoui"],
    }),
  );
  test("suppression, ar, téléphone", allOn("chromium-phone"), ({ page, baseURL }) =>
    captureDeletion(page, baseURL, {
      locale: "ar",
      device: "telephone",
      theme: "NIGHT_SAFFRON",
      name: "كريم العلوي",
      clients: ["سلمى بناني", "يوسف الإدريسي"],
    }),
  );
  test("suppression, fr, ordinateur", allOn("chromium-desktop"), ({ page, baseURL }) =>
    captureDeletion(page, baseURL, {
      locale: "fr",
      device: "ordinateur",
      theme: "INK",
      name: "Yasmine Berrada",
      clients: ["Salma Bennani", "Karim Alaoui"],
    }),
  );
  test("suppression, ar, ordinateur", allOn("chromium-desktop"), ({ page, baseURL }) =>
    captureDeletion(page, baseURL, {
      locale: "ar",
      device: "ordinateur",
      theme: "CLAY",
      name: "كريم العلوي",
      clients: ["سلمى بناني", "يوسف الإدريسي"],
    }),
  );
});
