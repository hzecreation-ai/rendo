import { randomUUID } from "node:crypto";
import { expect, type Page, test } from "@playwright/test";
import {
  addAppointments,
  addWeeklyAvailability,
  createProfessionalProfile,
  type ProfessionalTheme,
  type TestAppointment,
} from "./helpers/database";
import { signIn, useOwnClientIp } from "./helpers/pro-login";

// Ticket 016-b : captures pour la validation du porteur (CA14) : l'affichage Semaine en grille (1a, 1b, Nuit et
// safran), en liste (2c, 2d), semaines vides (4d, 4e), 15 min et nom très long (4j), police à 200 %. Sur le deuxième
// serveur des tests (interrupteur allumé, `@views-visible`). Ne tournent que si `CAPTURES_DIR` est donné (dossier
// hors du dépôt Git, par ex. `docs/captures/016-b`, ignoré par Git) :
// `CAPTURES_DIR=… pnpm exec playwright test captures-016b --project=chromium-phone-views --project=chromium-desktop-views`
// depuis `e2e/`, le site construit et la base prête comme pour `pnpm test:e2e`.
const capturesDir = process.env.CAPTURES_DIR;

type Locale = "fr" | "ar";

const DAY_MS = 86_400_000;
const todayStart = Math.floor(Date.now() / DAY_MS) * DAY_MS;
/** Lundi de la semaine en cours (heure du Maroc = UTC). */
const MONDAY = todayStart - ((new Date(todayStart).getUTCDay() + 6) % 7) * DAY_MS;
/** Instant du jour `weekday` (0 = lundi) de la semaine en cours + `week`. */
const wk = (weekday: number, hour: number, minute = 0, week = 0) =>
  new Date(MONDAY + (week * 7 + weekday) * DAY_MS + (hour * 60 + minute) * 60_000);

/** Une semaine réaliste (planche 1a) : passés, confirmés, réservés, annulés, même heure, nom très long. */
function week(names: readonly string[]): TestAppointment[] {
  const [salma, karim, youssef, imane, omar, hind, rachid, leila, mehdi, yassine, sara, long] = names;
  return [
    { name: salma!, startsAt: wk(0, 10), status: "CONFIRMED", mode: "IN_PERSON" },
    { name: karim!, startsAt: wk(0, 17), status: "CONFIRMED" },
    { name: youssef!, startsAt: wk(1, 16), status: "CONFIRMED" },
    { name: imane!, startsAt: wk(1, 18) },
    { name: omar!, startsAt: wk(2, 9) },
    { name: hind!, startsAt: wk(2, 17) },
    { name: rachid!, startsAt: wk(2, 17), status: "CANCELLED", cancelledBy: "CLIENT" },
    {
      name: leila!,
      startsAt: wk(3, 10),
      status: "CANCELLED",
      cancelledBy: "PROFESSIONAL",
      mode: "IN_PERSON",
    },
    { name: mehdi!, startsAt: wk(3, 11), durationMin: 30 },
    { name: yassine!, startsAt: wk(4, 9, 30), status: "CONFIRMED" },
    { name: sara!, startsAt: wk(4, 15), mode: "IN_PERSON" },
    { name: long!, startsAt: wk(5, 10), durationMin: 120 },
  ];
}

const WEEK_FR = week([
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
  "Sara Fassi",
  "Mohamed Amine Benjelloun El Alaoui Ismaili",
]);

const WEEK_AR = week([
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
  "سارة الفاسي",
  "محمد أمين بنجلون العلوي الإسماعيلي",
]);

test.describe("captures du ticket 016-b", { tag: "@views-visible" }, () => {
  test.skip(!capturesDir, "captures seulement sur demande (CAPTURES_DIR)");
  test.skip(({ browserName }) => browserName !== "chromium", "captures dans Chromium");
  test.describe.configure({ timeout: 120_000 });

  const device = (isMobile: boolean) => (isMobile ? "telephone" : "ordinateur");

  async function shoot(page: Page, name: string) {
    await page.evaluate(() => document.fonts.ready);
    await page.screenshot({ path: `${capturesDir}/${name}.png`, fullPage: true });
  }

  async function openReady(
    page: Page,
    options: {
      theme: ProfessionalTheme;
      locale: Locale;
      baseURL?: string;
      path?: string;
      hasSlots?: boolean;
      appointments?: TestAppointment[];
    },
  ): Promise<string> {
    await useOwnClientIp(page);
    const email = await signIn(page);
    createProfessionalProfile(email, options.theme, `nadia-tazi-${randomUUID().slice(0, 4)}`);
    if (options.hasSlots !== false) addWeeklyAvailability(email);
    if (options.appointments?.length) addAppointments(email, options.appointments);
    if (options.locale === "ar") {
      await page.context().addCookies([{ name: "NEXT_LOCALE", value: "ar", url: options.baseURL! }]);
    }
    await page.goto(options.path ?? "/pro?view=week");
    await expect(page.locator("h1")).toBeVisible();
    return email;
  }

  for (const [theme, set, locale, only] of [
    ["CLAY", "A-argile", "fr", null],
    ["INK", "C-encre", "ar", null],
    ["NIGHT_SAFFRON", "B-nuit-et-safran", "fr", "desktop"],
  ] as Array<[ProfessionalTheme, string, Locale, "desktop" | null]>) {
    test(`semaine, ${set}, ${locale}${only ? `, ${only}` : ""}`, async ({ page, isMobile, baseURL }) => {
      test.skip(only === "desktop" && isMobile, "ordinateur seulement");
      await openReady(page, { theme, locale, baseURL, appointments: locale === "ar" ? WEEK_AR : WEEK_FR });
      await shoot(page, `semaine-${set}-${locale}-${device(isMobile)}`);
    });
  }

  test("semaine vide (4d téléphone, 4e ordinateur), Argile", async ({ page, isMobile, baseURL }) => {
    await openReady(page, {
      theme: "CLAY",
      locale: "fr",
      baseURL,
      path: `/pro?view=week&date=${wk(2, 0, 0, 1).toISOString().slice(0, 10)}`,
      appointments: [{ name: "Omar Kettani", startsAt: wk(0, 9, 0, 3) }],
    });
    await shoot(page, `etat-${isMobile ? "4d" : "4e"}-semaine-vide-${device(isMobile)}`);
  });

  test("15 min et nom très long (4j), Argile, ordinateur", async ({ page, isMobile, baseURL }) => {
    test.skip(isMobile, "ordinateur seulement");
    await openReady(page, {
      theme: "CLAY",
      locale: "fr",
      baseURL,
      path: `/pro?view=week&date=${wk(2, 0, 0, 1).toISOString().slice(0, 10)}`,
      appointments: [
        { name: "Mohamed Amine Benjelloun El Alaoui Ismaili", startsAt: wk(5, 8, 0, 1), durationMin: 15 },
        { name: "حسن بنجلون", startsAt: wk(5, 8, 15, 1), durationMin: 15, status: "CONFIRMED" },
        { name: "Sara Fassi", startsAt: wk(5, 8, 30, 1), durationMin: 15 },
        { name: "Karim Alaoui", startsAt: wk(5, 8, 45, 1), durationMin: 15, status: "CANCELLED" },
        { name: "Imane Chraïbi", startsAt: wk(5, 9, 0, 1), durationMin: 15, status: "CONFIRMED" },
        { name: "Salma Bennani", startsAt: wk(1, 10, 0, 1), status: "CONFIRMED" },
      ],
    });
    await shoot(page, "etat-4j-15-min-nom-long-ordinateur");
  });

  // Correction de B1 (maquette 2.4, règle du 2026-12-16) : 1, 2 ou 3 lignes selon la durée, heure de 4 em (40, 45,
  // 50, 60 min) puis de 8 em (20, 25, 30 min).
  for (const [theme, set, locale] of [
    ["CLAY", "A-argile", "fr"],
    ["INK", "C-encre", "ar"],
  ] as Array<[ProfessionalTheme, string, Locale]>) {
    test(`blocs courts, ${set}, ${locale}, ordinateur`, async ({ page, isMobile, baseURL }) => {
      test.skip(isMobile, "ordinateur seulement");
      const names = locale === "ar" ? WEEK_AR : WEEK_FR;
      const at = (index: number) => names[index]!.name;
      await openReady(page, {
        theme,
        locale,
        baseURL,
        path: `/pro?view=week&date=${wk(2, 0, 0, 1).toISOString().slice(0, 10)}`,
        appointments: [
          { name: at(0), startsAt: wk(0, 10, 0, 1), durationMin: 40 },
          { name: at(2), startsAt: wk(1, 10, 0, 1), durationMin: 45, status: "CONFIRMED" },
          { name: at(4), startsAt: wk(2, 10, 0, 1), durationMin: 50 },
          { name: at(6), startsAt: wk(3, 10, 0, 1), durationMin: 60, status: "CANCELLED" },
          { name: at(0), startsAt: wk(0, 10, 0, 2), durationMin: 20, status: "CONFIRMED" },
          { name: at(2), startsAt: wk(1, 10, 0, 2), durationMin: 25 },
          { name: at(4), startsAt: wk(2, 10, 0, 2), durationMin: 30 },
        ],
      });
      await shoot(page, `blocs-courts-4em-${set}-${locale}-ordinateur`);
      await page.goto(`/pro?view=week&date=${wk(2, 0, 0, 2).toISOString().slice(0, 10)}`);
      await expect(page.locator("[data-week-grid]")).toBeVisible();
      await shoot(page, `blocs-courts-8em-${set}-${locale}-ordinateur`);
    });
  }

  for (const locale of ["fr", "ar"] as const) {
    test(`police à 200 %, Nuit et safran, ${locale}`, async ({ page, isMobile, baseURL }) => {
      await openReady(page, {
        theme: "NIGHT_SAFFRON",
        locale,
        baseURL,
        appointments: locale === "ar" ? WEEK_AR : WEEK_FR,
      });
      await page.addStyleTag({ content: "html { font-size: 200% !important; }" });
      await shoot(page, `semaine-B-nuit-et-safran-${locale}-200pc-${device(isMobile)}`);
    });
  }
});
