import { randomUUID } from "node:crypto";
import { expect, type Page, test } from "@playwright/test";
import {
  addAppointments,
  addWeeklyAvailability,
  appointmentIdOf,
  createProfessionalProfile,
  type ProfessionalTheme,
  setProfessionalTheme,
  type TestAppointment,
} from "./helpers/database";
import { signIn, useOwnClientIp } from "./helpers/pro-login";

// Ticket 018 : captures pour la validation du porteur (CA6) : écran P6 dans les trois thèmes, en français et en arabe,
// sur téléphone et sur ordinateur, dans les états « rendez-vous à venir », « confirmation d'annulation » et « annulé » ;
// interrupteur `REMINDERS_VISIBLE` éteint (premier serveur, position par défaut) et allumé (deuxième serveur, tests
// `@reminders-on`) ; 320 px avec la police à 200 % ; rendez-vous commencé ; introuvable. Ne tournent que si
// `CAPTURES_DIR` est donné (dossier hors du dépôt Git, par ex. `docs/captures/018`, ignoré par Git) :
// `CAPTURES_DIR=… pnpm exec playwright test captures-018 --project=chromium-phone --project=chromium-desktop
// --project=chromium-phone-views-off --project=chromium-desktop-views-off` depuis `e2e/`, le site construit.
const capturesDir = process.env.CAPTURES_DIR;

type Locale = "fr" | "ar";

const DAY_MS = 86_400_000;
const todayStart = Math.floor(Date.now() / DAY_MS) * DAY_MS;
const at = (offset: number, hour: number, minute = 0) =>
  new Date(todayStart + offset * DAY_MS + (hour * 60 + minute) * 60_000);

const NAMES: Record<Locale, string> = { fr: "Youssef El Idrissi", ar: "يوسف الإدريسي" };

const CANCEL: Record<Locale, { cancel: string; yes: string }> = {
  fr: { cancel: "Annuler le rendez-vous", yes: "Oui, annuler le rendez-vous" },
  ar: { cancel: "إلغاء الموعد", yes: "نعم، إلغاء الموعد" },
};

const THEMES: Array<[ProfessionalTheme, string]> = [
  ["CLAY", "A-argile"],
  ["NIGHT_SAFFRON", "B-nuit-et-safran"],
  ["INK", "C-encre"],
];

test.describe("captures du ticket 018", () => {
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

  /** Compte prêt, un rendez-vous (après-demain, 16 h) dans la langue donnée ; rend l'adresse et l'identifiant. */
  async function prepare(
    page: Page,
    options: {
      theme: ProfessionalTheme;
      locale: Locale;
      baseURL?: string;
      appointment?: Partial<TestAppointment>;
    },
  ): Promise<{ email: string; id: string }> {
    await useOwnClientIp(page);
    const email = await signIn(page);
    createProfessionalProfile(email, options.theme, `nadia-tazi-${randomUUID().slice(0, 4)}`);
    addWeeklyAvailability(email);
    const name = options.appointment?.name ?? NAMES[options.locale];
    addAppointments(email, [
      {
        name,
        startsAt: at(2, 16),
        status: "CONFIRMED",
        mode: "IN_PERSON",
        phone: "+212661234567",
        reminders: [
          { kind: "DAY_BEFORE", status: "SENT", locale: options.locale },
          { kind: "HOUR_BEFORE", locale: options.locale },
        ],
        ...options.appointment,
      },
    ]);
    await useLocale(page, options.baseURL, options.locale);
    return { email, id: appointmentIdOf(email, name) };
  }

  async function openConfirm(page: Page, locale: Locale) {
    const cancel = page.getByRole("link", { name: CANCEL[locale].cancel, exact: true });
    await expect(cancel).toHaveAttribute("data-hydrated", "");
    await cancel.click();
    await expect(page.locator("[data-cancel-confirm]")).toBeVisible();
  }

  async function threeStates(page: Page, id: string, locale: Locale, name: (state: string) => string) {
    await page.goto(`/pro/rendez-vous/${id}`);
    await expect(page.locator("h1")).toBeVisible();
    await shoot(page, name("a-venir"));
    await openConfirm(page, locale);
    await shoot(page, name("confirmation"));
    await page.getByRole("button", { name: CANCEL[locale].yes, exact: true }).click();
    await expect(page).toHaveURL(/\?issue=done$/);
    await expect(page.getByRole("status").first()).toBeFocused();
    await shoot(page, name("annule"));
  }

  // Interrupteur éteint (position par défaut) : trois thèmes, fr et ar, trois états.
  test.describe("interrupteur éteint", () => {
    for (const locale of ["fr", "ar"] as const) {
      test(`trois thèmes, ${locale}`, async ({ page, isMobile, baseURL }) => {
        for (const [theme, set] of THEMES) {
          const { id } = await prepare(page, { theme, locale, baseURL });
          await threeStates(
            page,
            id,
            locale,
            (state) => `${state}-${set}-${locale}-${device(isMobile)}-interrupteur-eteint`,
          );
          await page.context().clearCookies();
        }
      });
    }

    test("320 px, police à 200 %, nom très long, numéro étranger, fr et ar", async ({
      page,
      isMobile,
      baseURL,
    }) => {
      test.skip(!isMobile, "téléphone seulement");
      await page.setViewportSize({ width: 320, height: 640 });
      for (const locale of ["fr", "ar"] as const) {
        const { id } = await prepare(page, {
          theme: "CLAY",
          locale,
          baseURL,
          appointment: {
            name: "عبد الرحمان بن عبد الله الإدريسي الحسني (Abderrahmane)",
            phone: "+33645129870",
            mode: "VIDEO",
          },
        });
        await page.goto(`/pro/rendez-vous/${id}`);
        await page.addStyleTag({ content: "html { font-size: 200% !important; }" });
        await shoot(page, `police-200-320px-a-venir-A-argile-${locale}-telephone`);
        await openConfirm(page, locale);
        await page.addStyleTag({ content: "html { font-size: 200% !important; }" });
        await shoot(page, `police-200-320px-confirmation-A-argile-${locale}-telephone`);
        await page.context().clearCookies();
      }
    });

    test("commencé et introuvable, Argile, fr", async ({ page, isMobile, baseURL }) => {
      const { email } = await prepare(page, {
        theme: "CLAY",
        locale: "fr",
        baseURL,
        appointment: { startsAt: new Date(Date.now() - 10 * 60_000), mode: "VIDEO" },
      });
      await page.goto(`/pro/rendez-vous/${appointmentIdOf(email, NAMES.fr)}`);
      await expect(page.locator("h1")).toBeVisible();
      await shoot(page, `commence-A-argile-fr-${device(isMobile)}`);
      await page.goto(`/pro/rendez-vous/${randomUUID()}`);
      await expect(page.locator("h1")).toBeVisible();
      await shoot(page, `introuvable-A-argile-fr-${device(isMobile)}`);
    });
  });

  // Interrupteur allumé (deuxième serveur) : aperçu du message exact.
  test.describe("interrupteur allumé", { tag: "@reminders-on" }, () => {
    for (const locale of ["fr", "ar"] as const) {
      test(`trois thèmes, ${locale}`, async ({ page, isMobile, baseURL }) => {
        for (const [theme, set] of THEMES) {
          const { id } = await prepare(page, { theme, locale, baseURL });
          await threeStates(
            page,
            id,
            locale,
            (state) => `${state}-${set}-${locale}-${device(isMobile)}-interrupteur-allume`,
          );
          await page.context().clearCookies();
        }
      });
    }

    test("client qui a réservé en arabe, page en français, avec un rappel en échec", async ({
      page,
      isMobile,
      baseURL,
    }) => {
      const { email, id } = await prepare(page, {
        theme: "CLAY",
        locale: "fr",
        baseURL,
        appointment: {
          reminders: [
            { kind: "DAY_BEFORE", status: "FAILED", locale: "ar" },
            { kind: "HOUR_BEFORE", locale: "ar" },
          ],
        },
      });
      setProfessionalTheme(email, "CLAY");
      await page.goto(`/pro/rendez-vous/${id}`);
      await openConfirm(page, "fr");
      await shoot(
        page,
        `confirmation-autre-langue-et-echec-A-argile-fr-${device(isMobile)}-interrupteur-allume`,
      );
    });
  });
});
