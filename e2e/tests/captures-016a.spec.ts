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

// Ticket 016-a : captures pour la validation du porteur (CA17 ; matrice réduite de l'ADR 007) : l'agenda en
// affichage Jour, l'encadré « nouveau » hors du jour, les états 4a, 4b, 4c et hors ligne, 320 px et police à
// 200 %. Ne tournent que si `CAPTURES_DIR` est donné (dossier hors du dépôt Git, par ex. `docs/captures/016-a`,
// ignoré par Git) :
// `CAPTURES_DIR=… pnpm exec playwright test captures-016a --project=chromium-phone-views-off --project=chromium-desktop-views-off`
// (interrupteur éteint, comme au 016-a)
// depuis `e2e/`, le site construit et la base prête comme pour `pnpm test:e2e`.
const capturesDir = process.env.CAPTURES_DIR;

type Locale = "fr" | "ar";

const DAY_MS = 86_400_000;
const at = (offset: number, hour: number, minute = 0) =>
  new Date(Math.floor(Date.now() / DAY_MS) * DAY_MS + offset * DAY_MS + (hour * 60 + minute) * 60_000);

/** Une journée réaliste, demain : passé, confirmé, réservé, un annulé et une nouvelle réservation à la même heure. */
const DAY: TestAppointment[] = [
  { name: "Salma Bennani", startsAt: at(1, 9), status: "CONFIRMED", mode: "IN_PERSON" },
  { name: "Youssef El Idrissi", startsAt: at(1, 16), status: "CONFIRMED" },
  { name: "Hind Berrada", startsAt: at(1, 17) },
  { name: "Rachid Amrani", startsAt: at(1, 17), status: "CANCELLED", cancelledBy: "CLIENT" },
  { name: "Imane Chraïbi", startsAt: at(1, 18) },
];

const DAY_AR: TestAppointment[] = [
  { name: "سلمى بناني", startsAt: at(1, 9), status: "CONFIRMED", mode: "IN_PERSON" },
  { name: "يوسف الإدريسي", startsAt: at(1, 16), status: "CONFIRMED" },
  { name: "هند برادة", startsAt: at(1, 17) },
  { name: "رشيد العمراني", startsAt: at(1, 17), status: "CANCELLED", cancelledBy: "CLIENT" },
];

test.describe("captures du ticket 016-a", { tag: "@views-off" }, () => {
  test.skip(!capturesDir, "captures seulement sur demande (CAPTURES_DIR)");
  test.skip(({ browserName }) => browserName !== "chromium", "captures dans Chromium");
  // Jusqu'à quatre comptes par test (connexion par code) : plus que les 30 s par défaut.
  test.describe.configure({ timeout: 120_000 });

  const device = (isMobile: boolean) => (isMobile ? "telephone" : "ordinateur");

  async function shoot(page: Page, name: string) {
    await page.evaluate(() => document.fonts.ready);
    await page.screenshot({ path: `${capturesDir}/${name}.png`, fullPage: true });
  }

  /** Nouveau compte prêt, ses rendez-vous, puis l'agenda à l'adresse `path`. Rend l'adresse e-mail. */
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
    await page.goto(options.path ?? "/pro");
    await expect(page.locator("h1")).toBeVisible();
    return email;
  }

  const tomorrow = () => `/pro?date=${at(1, 0).toISOString().slice(0, 10)}`;

  for (const [theme, set, locale, only] of [
    ["CLAY", "A-argile", "fr", null],
    ["NIGHT_SAFFRON", "B-nuit-et-safran", "ar", "phone"],
    ["INK", "C-encre", "fr", "desktop"],
    ["INK", "C-encre", "ar", "phone"],
    ["CLAY", "A-argile", "ar", "desktop"],
  ] as Array<[ProfessionalTheme, string, Locale, "phone" | "desktop" | null]>) {
    test(`jour, ${set}, ${locale}${only ? `, ${only}` : ""}`, async ({ page, isMobile, baseURL }) => {
      test.skip(only === "phone" && !isMobile, "téléphone seulement");
      test.skip(only === "desktop" && isMobile, "ordinateur seulement");
      await openReady(page, {
        theme,
        locale,
        baseURL,
        path: tomorrow(),
        appointments: locale === "ar" ? DAY_AR : DAY,
      });
      await shoot(page, `jour-${set}-${locale}-${device(isMobile)}`);
    });
  }

  test("encadré « nouveau » hors du jour (1c), Argile", async ({ page, isMobile, baseURL }) => {
    const email = await openReady(page, {
      theme: "CLAY",
      locale: "fr",
      baseURL,
      path: tomorrow(),
      appointments: DAY,
    });
    addAppointments(email, [{ name: "Omar Kettani", startsAt: at(2, 9) }]);
    await page.evaluate(() => document.dispatchEvent(new Event("visibilitychange")));
    await expect(page.locator("[data-new-appointments]")).toBeVisible();
    await shoot(page, `encadre-nouveau-A-argile-fr-${device(isMobile)}`);
  });

  test("états vides 4a, 4b, 4c et hors ligne (4g), Argile", async ({ page, isMobile, baseURL }) => {
    await openReady(page, { theme: "CLAY", locale: "fr", baseURL });
    await shoot(page, `etat-4a-agenda-vide-${device(isMobile)}`);
    await page.context().clearCookies();
    await openReady(page, { theme: "CLAY", locale: "fr", baseURL, hasSlots: false });
    await shoot(page, `etat-4b-sans-creneaux-${device(isMobile)}`);
    await page.context().clearCookies();
    await openReady(page, {
      theme: "CLAY",
      locale: "fr",
      baseURL,
      appointments: [{ name: "Omar Kettani", startsAt: at(3, 10) }],
    });
    await shoot(page, `etat-4c-jour-vide-${device(isMobile)}`);
    await page.context().clearCookies();
    await openReady(page, { theme: "CLAY", locale: "fr", baseURL, path: tomorrow(), appointments: DAY });
    await page.context().setOffline(true);
    await expect(page.getByText(/Vous semblez hors ligne/)).toBeVisible();
    await shoot(page, `etat-4g-hors-ligne-${device(isMobile)}`);
    await page.context().setOffline(false);
  });

  for (const locale of ["fr", "ar"] as const) {
    test(`320 px et police à 200 %, Nuit et safran, ${locale}`, async ({ page, isMobile, baseURL }) => {
      test.skip(!isMobile, "téléphone seulement");
      await page.setViewportSize({ width: 320, height: 640 });
      await openReady(page, {
        theme: "NIGHT_SAFFRON",
        locale,
        baseURL,
        path: tomorrow(),
        appointments: locale === "ar" ? DAY_AR : DAY,
      });
      await shoot(page, `jour-B-nuit-et-safran-${locale}-320px`);
      await page.addStyleTag({ content: "html { font-size: 200% !important; }" });
      await shoot(page, `jour-B-nuit-et-safran-${locale}-320px-200pc`);
    });
  }
});
