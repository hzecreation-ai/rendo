import { randomUUID } from "node:crypto";
import { expect, type Page, test } from "@playwright/test";
import {
  addAppointments,
  addWeeklyAvailability,
  appointmentIdOf,
  createProfessionalProfile,
  type ProfessionalTheme,
  type TestAppointment,
} from "./helpers/database";
import { signIn, useOwnClientIp } from "./helpers/pro-login";

// Ticket 021-f : captures pour la validation du porteur (CA5). Interrupteur `REMINDERS_VISIBLE` allumé (deuxième
// serveur, tests `@reminders-on`). Argile, fr et ar, téléphone et ordinateur : P6 « confirmé, rappel lu », « message
// en échec », « annulé par vous », « annulé par le client » et la ligne de l'agenda avec « Message en échec » ; matrice
// réduite dans « Nuit et safran » et « Encre » (P6 en échec et agenda). Ne tournent que si `CAPTURES_DIR` est donné
// (dossier ignoré par Git, par ex. `docs/captures/021-f`) : `CAPTURES_DIR=… pnpm exec playwright test captures-021f
// --project=chromium-phone-views-off --project=chromium-desktop-views-off` depuis `e2e/`, le site construit.
const capturesDir = process.env.CAPTURES_DIR;

type Locale = "fr" | "ar";

const DAY_MS = 86_400_000;
const todayStart = Math.floor(Date.now() / DAY_MS) * DAY_MS;
const at = (offset: number, hour: number, minute = 0) =>
  new Date(todayStart + offset * DAY_MS + (hour * 60 + minute) * 60_000);

const NAMES: Record<Locale, { main: string; other: string; late: string }> = {
  fr: { main: "Youssef El Idrissi", other: "Salma Bennani", late: "Imane Chraïbi" },
  ar: { main: "يوسف الإدريسي", other: "سلمى بناني", late: "إيمان الشرايبي" },
};

const CANCEL: Record<Locale, { cancel: string; yes: string }> = {
  fr: { cancel: "Annuler le rendez-vous", yes: "Oui, annuler le rendez-vous" },
  ar: { cancel: "إلغاء الموعد", yes: "نعم، إلغاء الموعد" },
};

const THEMES: Record<ProfessionalTheme, string> = {
  CLAY: "A-argile",
  NIGHT_SAFFRON: "B-nuit-et-safran",
  INK: "C-encre",
};

test.describe("captures du ticket 021-f", { tag: "@reminders-on" }, () => {
  test.skip(!capturesDir, "captures seulement sur demande (CAPTURES_DIR)");
  test.skip(({ browserName }) => browserName !== "chromium", "captures dans Chromium");
  test.describe.configure({ timeout: 300_000 });

  const device = (isMobile: boolean) => (isMobile ? "telephone" : "ordinateur");

  async function shoot(page: Page, name: string) {
    await page.evaluate(() => document.fonts.ready);
    await page.screenshot({ path: `${capturesDir}/${name}.png`, fullPage: true });
  }

  /** Compte prêt avec quatre rendez-vous : confirmé et lu, en échec, annulé par le client, à venir sans échec. */
  async function prepare(page: Page, theme: ProfessionalTheme, locale: Locale, baseURL?: string) {
    await useOwnClientIp(page);
    const email = await signIn(page);
    createProfessionalProfile(email, theme, `nadia-tazi-${randomUUID().slice(0, 4)}`);
    addWeeklyAvailability(email);
    const names = NAMES[locale];
    const appointments: TestAppointment[] = [
      {
        name: names.main,
        // Ce soir à 23 h : rappel de la veille parti hier à 23 h, lu, confirmé 7 minutes après (captures prises avant 22 h).
        startsAt: at(0, 23),
        status: "CONFIRMED",
        confirmedAt: at(-1, 23, 7),
        reminders: [
          { kind: "DAY_BEFORE", status: "READ", sentAt: at(-1, 23), locale },
          { kind: "HOUR_BEFORE", locale },
        ],
      },
      {
        name: names.other,
        startsAt: at(2, 18),
        mode: "IN_PERSON",
        reminders: [
          { kind: "DAY_BEFORE", status: "FAILED", errorCode: "NOT_ON_WHATSAPP", locale },
          { kind: "HOUR_BEFORE", locale },
        ],
      },
      {
        name: names.late,
        startsAt: at(2, 10),
        status: "CANCELLED",
        cancelledBy: "CLIENT",
        reminders: [
          { kind: "DAY_BEFORE", status: "SKIPPED", locale },
          { kind: "HOUR_BEFORE", status: "SKIPPED", locale },
        ],
      },
    ];
    addAppointments(email, appointments);
    await page.context().addCookies([{ name: "NEXT_LOCALE", value: locale, url: baseURL! }]);
    return { email, names };
  }

  async function openP6(page: Page, email: string, name: string) {
    await page.goto(`/pro/rendez-vous/${appointmentIdOf(email, name)}`);
    await expect(page.locator("[data-messages-card]")).toBeVisible();
  }

  async function openAgenda(page: Page) {
    await page.goto(`/pro?date=${new Date(todayStart + 2 * DAY_MS).toISOString().slice(0, 10)}`);
    await expect(page.locator("[data-message-failed]")).toHaveCount(1);
  }

  for (const locale of ["fr", "ar"] as const) {
    test(`Argile, ${locale} : états de P6 et ligne de l'agenda`, async ({ page, isMobile, baseURL }) => {
      const { email, names } = await prepare(page, "CLAY", locale, baseURL);
      const suffix = `A-argile-${locale}-${device(isMobile)}`;
      await openAgenda(page);
      await shoot(page, `p5-agenda-message-en-echec-${suffix}`);
      await openP6(page, email, names.main);
      await shoot(page, `p6-confirme-rappel-lu-${suffix}`);
      await openP6(page, email, names.other);
      await shoot(page, `p6-message-en-echec-${suffix}`);
      await openP6(page, email, names.late);
      await shoot(page, `p6-annule-par-le-client-${suffix}`);
      await openP6(page, email, names.main);
      const cancel = page.getByRole("link", { name: CANCEL[locale].cancel, exact: true });
      await expect(cancel).toHaveAttribute("data-hydrated", "");
      await cancel.click();
      await page.getByRole("button", { name: CANCEL[locale].yes, exact: true }).click();
      await expect(page).toHaveURL(/\?issue=done$/);
      await expect(page.locator("[data-message-kind=CANCELLED_BY_PROFESSIONAL]")).toBeVisible();
      await shoot(page, `p6-annule-par-vous-${suffix}`);
    });
  }

  for (const [theme, locale] of [
    ["NIGHT_SAFFRON", "ar"],
    ["INK", "fr"],
  ] as const) {
    test(`${THEMES[theme]}, ${locale} : P6 en échec et agenda`, async ({ page, isMobile, baseURL }) => {
      const { email, names } = await prepare(page, theme, locale, baseURL);
      const suffix = `${THEMES[theme]}-${locale}-${device(isMobile)}`;
      await openAgenda(page);
      await shoot(page, `p5-agenda-message-en-echec-${suffix}`);
      await openP6(page, email, names.other);
      await shoot(page, `p6-message-en-echec-${suffix}`);
    });
  }

  test("Argile, 320 px et police à 200 %, ar : P6 en échec", async ({ page, isMobile, baseURL }) => {
    test.skip(!isMobile, "téléphone seulement");
    await page.setViewportSize({ width: 320, height: 640 });
    const { email, names } = await prepare(page, "CLAY", "ar", baseURL);
    await openP6(page, email, names.other);
    await page.addStyleTag({ content: "html { font-size: 200% !important; }" });
    await shoot(page, "p6-message-en-echec-police-200-320px-A-argile-ar-telephone");
  });
});
