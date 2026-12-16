import { randomUUID } from "node:crypto";
import { expect, type Page, test } from "@playwright/test";
import {
  addAppointments,
  addWeeklyAvailability,
  createProfessionalProfile,
  type ProfessionalTheme,
  setProfessionalTheme,
  type TestAppointment,
} from "./helpers/database";
import { signIn, useOwnClientIp } from "./helpers/pro-login";

// Ticket 016-c : captures pour la validation du porteur (CA14) : les trois affichages (Jour, Semaine, Mois) avec le
// sélecteur, dans les trois thèmes, en français et en arabe, sur téléphone et sur ordinateur (dont les planches 1d,
// 1e, 2e, 2f) ; mois en liste à 320 px (5c) et semaine à 320 px (5d) ; mois vide ; police à 200 %. Interrupteur
// allumé (position par défaut). Ne tournent que si `CAPTURES_DIR` est donné (dossier hors du dépôt Git, par ex.
// `docs/captures/016-c`, ignoré par Git) :
// `CAPTURES_DIR=… pnpm exec playwright test captures-016c --project=chromium-phone --project=chromium-desktop`
// depuis `e2e/`, le site construit et la base prête comme pour `pnpm test:e2e`.
const capturesDir = process.env.CAPTURES_DIR;

type Locale = "fr" | "ar";
type View = "day" | "week" | "month";

const DAY_MS = 86_400_000;
const todayStart = Math.floor(Date.now() / DAY_MS) * DAY_MS;
const today = new Date(todayStart);
/** Instant du jour `day` du mois en cours + `month`, à l'heure donnée (heure du Maroc = UTC). */
const md = (day: number, hour: number, minute = 0, month = 0) =>
  new Date(Date.UTC(today.getUTCFullYear(), today.getUTCMonth() + month, day, hour, minute));
/** Instant à `offset` jours d'aujourd'hui. */
const at = (offset: number, hour: number, minute = 0) =>
  new Date(todayStart + offset * DAY_MS + (hour * 60 + minute) * 60_000);

const NAMES: Record<Locale, string[]> = {
  fr: [
    "Salma Bennani",
    "Karim Alaoui",
    "Youssef El Idrissi",
    "Imane Chraïbi",
    "Omar Kettani",
    "Hind Berrada",
    "Rachid Amrani",
    "Leïla Bensouda",
    "Mehdi Lahlou",
    "Yassine Tahiri",
  ],
  ar: [
    "سلمى بناني",
    "كريم العلوي",
    "يوسف الإدريسي",
    "إيمان الشرايبي",
    "عمر الكتاني",
    "هند برادة",
    "رشيد العمراني",
    "ليلى بنسودة",
    "مهدي لحلو",
    "ياسين التاهري",
  ],
};

/**
 * Un mois réaliste : un à quatre rendez-vous sur la plupart des jours ouvrés du mois en cours (passés compris), un
 * annulé de temps en temps, et la journée et la semaine d'aujourd'hui bien remplies.
 */
function realisticMonth(locale: Locale): TestAppointment[] {
  const names = NAMES[locale];
  const list: TestAppointment[] = [];
  const daysInMonth = new Date(Date.UTC(today.getUTCFullYear(), today.getUTCMonth() + 1, 0)).getUTCDate();
  for (let day = 1; day <= daysInMonth; day += 1) {
    const weekday = new Date(Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), day)).getUTCDay();
    if (weekday === 0) continue;
    const count = (day * 7) % 5;
    for (let index = 0; index < count; index += 1) {
      list.push({
        name: names[(day + index) % names.length]!,
        startsAt: md(day, 9 + index * 2),
        status: index === 1 && day % 3 === 0 ? "CANCELLED" : index % 2 === 0 ? "CONFIRMED" : "BOOKED",
        cancelledBy: "CLIENT",
        mode: index % 2 === 0 ? "VIDEO" : "IN_PERSON",
      });
    }
  }
  // Aujourd'hui : trois rendez-vous l'après-midi (si le mois n'en a pas déjà mis à ces heures-là).
  for (const [index, hour] of [16, 18].entries()) {
    list.push({ name: names[index + 3]!, startsAt: at(0, hour, 30), status: "CONFIRMED" });
  }
  return list;
}

test.describe("captures du ticket 016-c", () => {
  test.skip(!capturesDir, "captures seulement sur demande (CAPTURES_DIR)");
  test.skip(({ browserName }) => browserName !== "chromium", "captures dans Chromium");
  test.describe.configure({ timeout: 300_000 });

  const device = (isMobile: boolean) => (isMobile ? "telephone" : "ordinateur");

  async function shoot(page: Page, name: string) {
    await page.evaluate(() => document.fonts.ready);
    await page.screenshot({ path: `${capturesDir}/${name}.png`, fullPage: true });
  }

  async function useLocale(page: Page, baseURL: string | undefined, locale: Locale) {
    await page.context().addCookies([{ name: "NEXT_LOCALE", value: locale, url: baseURL! }]);
  }

  async function openReady(
    page: Page,
    options: { theme: ProfessionalTheme; locale: Locale; baseURL?: string; appointments?: TestAppointment[] },
  ): Promise<string> {
    await useOwnClientIp(page);
    const email = await signIn(page);
    createProfessionalProfile(email, options.theme, `nadia-tazi-${randomUUID().slice(0, 4)}`);
    addWeeklyAvailability(email);
    if (options.appointments?.length) addAppointments(email, options.appointments);
    await useLocale(page, options.baseURL, options.locale);
    return email;
  }

  const THEMES: Array<[ProfessionalTheme, string]> = [
    ["CLAY", "A-argile"],
    ["NIGHT_SAFFRON", "B-nuit-et-safran"],
    ["INK", "C-encre"],
  ];

  // Les trois affichages, trois thèmes, fr et ar (planches 1d, 1e, 2e, 2f comprises), sur l'appareil du projet.
  for (const locale of ["fr", "ar"] as const) {
    test(`trois affichages, trois thèmes, ${locale}`, async ({ page, isMobile, baseURL }) => {
      const email = await openReady(page, {
        theme: "CLAY",
        locale,
        baseURL,
        appointments: realisticMonth(locale),
      });
      for (const [theme, set] of THEMES) {
        setProfessionalTheme(email, theme);
        for (const view of ["day", "week", "month"] as View[]) {
          await page.goto(`/pro?view=${view}`);
          await expect(page.locator("h1")).toBeVisible();
          await shoot(
            page,
            `${view === "day" ? "jour" : view === "week" ? "semaine" : "mois"}-${set}-${locale}-${device(isMobile)}`,
          );
        }
      }
    });
  }

  test("320 px : mois en liste (5c, Encre, ar) et semaine (5d, Argile, fr)", async ({
    page,
    isMobile,
    baseURL,
  }) => {
    test.skip(!isMobile, "téléphone seulement");
    await page.setViewportSize({ width: 320, height: 640 });
    const email = await openReady(page, {
      theme: "INK",
      locale: "ar",
      baseURL,
      appointments: realisticMonth("ar"),
    });
    await page.goto("/pro?view=month");
    await expect(page.locator("[data-month-list]")).toBeVisible();
    await shoot(page, "etat-5c-mois-320px-C-encre-ar-telephone");
    setProfessionalTheme(email, "CLAY");
    await useLocale(page, baseURL, "fr");
    await page.goto("/pro?view=week");
    await expect(page.locator("h1")).toBeVisible();
    await shoot(page, "etat-5d-semaine-320px-A-argile-fr-telephone");
  });

  test("mois vide (grille sans nombres et prochain rendez-vous), Argile, fr", async ({
    page,
    isMobile,
    baseURL,
  }) => {
    await openReady(page, {
      theme: "CLAY",
      locale: "fr",
      baseURL,
      appointments: [{ name: "Omar Kettani", startsAt: md(8, 10, 0, 2) }],
    });
    await page.goto(`/pro?view=month&date=${md(15, 0, 0, 1).toISOString().slice(0, 10)}`);
    await expect(page.locator("[data-empty-period]")).toBeVisible();
    await shoot(page, `etat-mois-vide-A-argile-fr-${device(isMobile)}`);
  });

  for (const locale of ["fr", "ar"] as const) {
    test(`police à 200 %, Nuit et safran, ${locale}`, async ({ page, isMobile, baseURL }) => {
      await openReady(page, {
        theme: "NIGHT_SAFFRON",
        locale,
        baseURL,
        appointments: realisticMonth(locale),
      });
      for (const view of ["day", "week", "month"] as View[]) {
        await page.goto(`/pro?view=${view}`);
        await expect(page.locator("h1")).toBeVisible();
        await page.addStyleTag({ content: "html { font-size: 200% !important; }" });
        await shoot(
          page,
          `police-200-${view === "day" ? "jour" : view === "week" ? "semaine" : "mois"}-B-nuit-et-safran-${locale}-${device(isMobile)}`,
        );
      }
    });
  }
});
