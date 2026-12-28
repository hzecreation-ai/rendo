import { expect, type Page } from "@playwright/test";
import {
  allOn,
  book,
  dayIn,
  newClientPhone,
  openOtherPerson,
  signInReadyProfessional,
  test,
} from "./helpers/all-on";
import { useOwnClientIp } from "./helpers/pro-login";
import { addPayment, payWithoutVideo, setAccountAge, setWeek } from "./helpers/subscription";
import { enlargeText } from "./support/page-checks";

// Ticket 059-r (CA9) : captures pour la validation du porteur, trois thèmes, français et arabe, téléphone et ordinateur,
// densité 2, navigateur dans la langue de l'écran. Ne tournent que si `CAPTURES_DIR` est donné (dossier hors du dépôt) :
// `CAPTURES_DIR=… pnpm exec playwright test captures-059r`, depuis `e2e/`, le site construit.
const capturesDir = process.env.CAPTURES_DIR;

const SLOTS = "/pro/reglages/creneaux";
const NAMES = { fr: "Nadia Tazi", ar: "نادية التازي" } as const;
const CLIENTS = { fr: "Salma Bennani", ar: "سلمى بناني" } as const;

const range = (weekday: number, start: string, end: string, mode: "VIDEO" | "IN_PERSON") => ({
  weekday,
  start,
  end,
  mode,
});
const VIDEO_ONLY = [range(1, "09:00", "12:00", "VIDEO"), range(1, "14:00", "18:00", "VIDEO")];

test.describe("captures du ticket 059-r", () => {
  test.skip(!capturesDir, "captures seulement sur demande (CAPTURES_DIR)");
  test.describe.configure({ timeout: 180_000 });
  test.beforeEach(async ({ page }) => {
    await useOwnClientIp(page);
  });

  async function shoot(page: Page, file: string) {
    await page.evaluate(() => document.fonts.ready);
    await page.screenshot({ path: `${capturesDir}/${file}.png`, fullPage: true });
  }

  async function capture(page: Page, path: string, file: string, isLarge = false) {
    await page.goto(path);
    await expect(page.getByRole("heading", { level: 1 }).first()).toBeVisible();
    if (path === SLOTS) await expect(page.locator('main input[name="enhanced"]')).toHaveCount(1);
    if (isLarge) await enlargeText(page);
    await shoot(page, file);
  }

  for (const locale of ["fr", "ar"] as const) {
    test.describe(locale, () => {
      test.use({ deviceScaleFactor: 2, locale: locale === "ar" ? "ar-MA" : "fr-FR" });

      for (const [theme, name] of [
        ["CLAY", "argile"],
        ["NIGHT_SAFFRON", "nuit-safran"],
        ["INK", "encre"],
      ] as const) {
        test(
          `${name}, ${locale}`,
          allOn("chromium-phone", "chromium-desktop"),
          async ({ page, browser, baseURL, isMobile }) => {
            const { slug } = await signInReadyProfessional(page, {
              baseURL,
              locale,
              name: NAMES[locale],
              theme,
            });
            const other = await openOtherPerson(browser, { baseURL, isMobile, locale });
            await book(other.page, {
              slug,
              day: dayIn(1),
              time: "14:00",
              name: CLIENTS[locale],
              phone: newClientPhone(),
              locale,
            });
            await other.context.close();
            const file = (view: string) =>
              `${view}-${name}-${locale}-${isMobile ? "telephone" : "ordinateur"}`;

            // Fin de la visio déjà connue.
            setWeek(slug, [...VIDEO_ONLY, range(4, "09:00", "12:00", "IN_PERSON")]);
            setAccountAge(slug, 26);
            addPayment(slug, { plan: "WITHOUT_VIDEO", months: 12, daysAgo: 1 });
            await capture(page, SLOTS, file("01-fin-annoncee"));
            await capture(page, "/pro?view=day", file("10-agenda-fin-de-la-visio"));

            // La formule change pendant que la page est ouverte.
            await page.goto(SLOTS);
            await page.locator('input[name="preset"][value="saturdayMorning"]').check();
            setAccountAge(slug, 60);
            await page.locator('main button[type="submit"]').click();
            await expect(page.locator("main [role=alert]")).toBeFocused();
            await shoot(page, file("05-refus-page-ouverte-avant"));

            // Sans visio : plages mêlées, puis plages en visio seulement.
            setWeek(slug, [
              range(1, "09:00", "12:00", "IN_PERSON"),
              range(1, "14:00", "18:00", "VIDEO"),
              range(2, "14:00", "18:00", "VIDEO"),
              range(4, "09:00", "12:00", "IN_PERSON"),
            ]);
            await capture(page, SLOTS, file("02-plages-fermees"));
            await page.locator('select[name^="end."]').first().selectOption("15:00");
            await page.locator('main button[type="submit"]').click();
            await expect(page.locator("main [role=alert]")).toBeFocused();
            await shoot(page, file("06-chevauchement"));
            await capture(page, "/pro/reglages", file("30-reglages"));
            setWeek(slug, VIDEO_ONLY);
            await capture(page, SLOTS, file("03-aucune-plage-sur-place"));
            await page.locator("[data-closed-range] button").first().click();
            await shoot(page, file("04-passee-sur-place"));
            await capture(page, "/pro?view=week", file("11-agenda-aucune-plage-sur-place"));
            await capture(page, "/pro/lien", file("20-votre-lien"));
            setWeek(slug, []);
            await capture(page, "/pro?view=day", file("12-agenda-rendez-vous-sans-plage"));
          },
        );
      }

      test(`320 px et 200 %, ${locale}`, allOn("chromium-phone"), async ({ page, baseURL }) => {
        const { slug } = await signInReadyProfessional(page, { baseURL, locale, name: NAMES[locale] });
        payWithoutVideo(slug);
        setWeek(slug, [range(3, "10:15", "12:45", "IN_PERSON"), range(3, "14:15", "23:45", "VIDEO")]);
        await capture(page, SLOTS, `41-200-pour-cent-${locale}-telephone`, true);
        await page.setViewportSize({ width: 320, height: 640 });
        await capture(page, SLOTS, `40-320-px-${locale}-telephone`);
        await capture(page, SLOTS, `42-320-px-200-pour-cent-${locale}-telephone`, true);
        setWeek(slug, VIDEO_ONLY);
        await capture(page, "/pro", `43-bandeau-320-px-200-pour-cent-${locale}-telephone`, true);
      });
    });
  }
});
