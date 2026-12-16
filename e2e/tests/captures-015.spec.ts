import { randomInt, randomUUID } from "node:crypto";
import { type BrowserContext, expect, type Page, test } from "@playwright/test";
import { createBookableProfessional, type ProfessionalTheme, type TestRange } from "./helpers/database";
import { useOwnClientIp } from "./helpers/pro-login";

// Ticket 015 : captures de C2 et C3 pour la validation du porteur (matrice réduite de l'ADR 007, puis les états).
// Ne tournent que si `CAPTURES_DIR` est donné (dossier hors du dépôt Git, par ex. `docs/captures/015`, ignoré) :
// `CAPTURES_DIR=… pnpm exec playwright test captures-015 --project=chromium-phone --project=chromium-desktop`
// depuis `e2e/`, le site construit et la base prête comme pour `pnpm test:e2e`.
const capturesDir = process.env.CAPTURES_DIR;

const DAY_MS = 24 * 60 * 60 * 1000;

const EVERY_DAY: TestRange[] = [0, 1, 2, 3, 4, 5, 6].flatMap((weekday) => [
  { weekday, start: "09:00", end: "12:00", mode: "VIDEO" as const },
  { weekday, start: "14:00", end: "17:00", mode: "IN_PERSON" as const },
]);

const PROFESSIONALS: Record<ProfessionalTheme, { name: string; profession: string; set: string }> = {
  CLAY: { name: "Nadia Tazi", profession: "Professeure de mathématiques", set: "A-argile" },
  NIGHT_SAFFRON: { name: "Karim Alaoui", profession: "Coach sportif", set: "B-nuit-et-safran" },
  INK: { name: "ياسمين التازي", profession: "مستشارة في التوجيه الدراسي", set: "C-encre" },
};

const LABELS = {
  fr: { name: "Votre nom", phone: "Votre numéro WhatsApp", submit: "Réserver" },
  ar: { name: "اسمكم", phone: "رقم واتساب الخاص بكم", submit: "حجز" },
} as const;

test.describe("captures du ticket 015", () => {
  test.skip(!capturesDir, "captures seulement sur demande (CAPTURES_DIR)");
  test.skip(({ browserName }) => browserName !== "chromium", "captures dans Chromium");

  test.beforeEach(async ({ page }) => {
    await useOwnClientIp(page);
  });

  const device = (isMobile: boolean) => (isMobile ? "telephone" : "ordinateur");

  async function useLocale(context: BrowserContext, baseURL: string | undefined, locale: "fr" | "ar") {
    await context.addCookies([{ name: "NEXT_LOCALE", value: locale, url: baseURL! }]);
  }

  async function shoot(page: Page, name: string) {
    await page.evaluate(() => document.fonts.ready);
    await page.screenshot({ path: `${capturesDir}/${name}.png`, fullPage: true });
  }

  /** Professionnel réservable et adresse de C2 (dans trois jours, 9 h visio ou 14 h sur place). */
  function c2Path(theme: ProfessionalTheme, hour: "09" | "14" = "14", offset = 3) {
    const slug = `capture-${randomUUID()}`;
    createBookableProfessional({
      slug,
      theme,
      displayName: PROFESSIONALS[theme].name,
      profession: PROFESSIONALS[theme].profession,
      ranges: EVERY_DAY,
    });
    const iso = new Date(Date.now() + offset * DAY_MS).toISOString().slice(0, 10);
    return `/${slug}/reserver?creneau=${iso}T${hour}:00Z`;
  }

  const phone = () => `+212 6 ${String(randomInt(10, 99))} ${String(randomInt(10, 99))} 56 78`;

  async function fill(page: Page, locale: "fr" | "ar", name: string, number: string) {
    await page.getByLabel(LABELS[locale].name, { exact: true }).fill(name);
    await page.getByLabel(LABELS[locale].phone, { exact: true }).fill(number);
  }

  // Matrice réduite : A-fr-téléphone, A-ar-ordinateur, B-ar-téléphone, B-fr-ordinateur, C-fr-téléphone, C-ar-ordinateur.
  const MATRIX: Array<{
    theme: ProfessionalTheme;
    locale: "fr" | "ar";
    isMobile: boolean;
    hour: "09" | "14";
  }> = [
    { theme: "CLAY", locale: "fr", isMobile: true, hour: "14" },
    { theme: "CLAY", locale: "ar", isMobile: false, hour: "09" },
    { theme: "NIGHT_SAFFRON", locale: "ar", isMobile: true, hour: "14" },
    { theme: "NIGHT_SAFFRON", locale: "fr", isMobile: false, hour: "09" },
    { theme: "INK", locale: "fr", isMobile: true, hour: "09" },
    { theme: "INK", locale: "ar", isMobile: false, hour: "14" },
  ];

  for (const item of MATRIX) {
    test(`${PROFESSIONALS[item.theme].set}, ${item.locale}, ${device(item.isMobile)} : C2 puis C3`, async ({
      page,
      context,
      baseURL,
      isMobile,
    }) => {
      test.skip(isMobile !== item.isMobile, "un seul format par capture");
      const name = `${PROFESSIONALS[item.theme].set}-${item.locale}-${device(isMobile)}`;
      await useLocale(context, baseURL, item.locale);
      await page.goto(c2Path(item.theme, item.hour));
      await shoot(page, `c2-${name}-arrivee`);
      await fill(page, item.locale, item.locale === "fr" ? "Salma Bennani" : "سلمى بناني", phone());
      await shoot(page, `c2-${name}-rempli`);
      await page.getByRole("button", { name: LABELS[item.locale].submit }).click();
      await expect(page).toHaveURL(/\/merci$/, { timeout: 15_000 });
      await shoot(page, `c3-${name}`);
    });
  }

  test("états de C2 et C3, téléphone (Argile, français)", async ({ page, context, baseURL, isMobile }) => {
    test.skip(!isMobile, "téléphone");
    test.setTimeout(120_000);
    await useLocale(context, baseURL, "fr");

    // Deux champs en erreur.
    await page.goto(c2Path("CLAY"));
    await page.getByRole("button", { name: "Réserver" }).click();
    await shoot(page, "c2-etat-erreurs-fr-telephone");

    // Fixe refusé par le serveur.
    await fill(page, "fr", "Salma", "+212 5 22 12 34 56");
    await page.getByRole("button", { name: "Réserver" }).click();
    await expect(page.getByText("Vérifiez ce numéro", { exact: false })).toBeVisible();
    await shoot(page, "c2-etat-fixe-refuse-fr-telephone");

    // En cours (réponse ralentie).
    await page.route("**/reserver?creneau=*", async (route) => {
      if (route.request().method() === "POST") await new Promise((resolve) => setTimeout(resolve, 4_000));
      await route.continue();
    });
    await fill(page, "fr", "Salma", phone());
    await page.getByRole("button", { name: "Réserver" }).click();
    await expect(page.locator("main button[aria-busy=true]")).toBeVisible();
    await page.screenshot({ path: `${capturesDir}/c2-etat-en-cours-fr-telephone.png`, fullPage: true });
    await expect(page).toHaveURL(/\/merci$/, { timeout: 15_000 });
    await page.unroute("**/reserver?creneau=*");

    // Hors ligne.
    await page.goto(c2Path("CLAY"));
    await fill(page, "fr", "Salma", phone());
    await context.setOffline(true);
    await page.getByRole("button", { name: "Réserver" }).click();
    await page.screenshot({ path: `${capturesDir}/c2-etat-hors-ligne-fr-telephone.png`, fullPage: true });
    await context.setOffline(false);

    // Nom très long, deux écritures ; numéro canadien ; C3 sur place.
    await page.goto(c2Path("CLAY"));
    await fill(
      page,
      "fr",
      "Maman de Yasmine et Adam Bennani — ياسمين وآدم بناني",
      `+1 514 555 ${randomInt(1000, 9999)}`,
    );
    await shoot(page, "c2-etat-nom-long-numero-canadien-fr-telephone");
    await page.getByRole("button", { name: "Réserver" }).click();
    await expect(page).toHaveURL(/\/merci$/, { timeout: 15_000 });
    await shoot(page, "c3-etat-numero-canadien-sur-place-fr-telephone");
  });

  for (const locale of ["fr", "ar"] as const) {
    test(`320 px, police à 200 %, Argile, ${locale} : C2 et C3`, async ({
      page,
      context,
      baseURL,
      isMobile,
    }) => {
      test.skip(!isMobile, "téléphone");
      await useLocale(context, baseURL, locale);
      await page.setViewportSize({ width: 320, height: 640 });
      await page.goto(c2Path("CLAY", "09"));
      await page.addStyleTag({ content: "html { font-size: 200% !important; }" });
      await fill(page, locale, locale === "fr" ? "Salma Bennani" : "سلمى بناني", phone());
      await shoot(page, `c2-A-argile-${locale}-320px-200pc`);
      await page.getByRole("button", { name: LABELS[locale].submit }).click();
      await expect(page).toHaveURL(/\/merci$/, { timeout: 15_000 });
      await page.addStyleTag({ content: "html { font-size: 200% !important; }" });
      await shoot(page, `c3-A-argile-${locale}-320px-200pc`);
    });
  }
});
