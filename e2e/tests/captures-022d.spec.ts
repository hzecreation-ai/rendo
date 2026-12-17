import { randomUUID } from "node:crypto";
import { expect, type Page, test } from "@playwright/test";
import {
  addAppointments,
  addWeeklyAvailability,
  appointmentIdOf,
  createBookableProfessional,
  createManagedAppointment,
  createProfessionalProfile,
  type ProfessionalTheme,
  type TestManagedAppointment,
} from "./helpers/database";
import { signIn, useOwnClientIp } from "./helpers/pro-login";

// Ticket 022-d : captures pour la validation du porteur : boutons « Rejoindre la visio » de C4 (avant l'ouverture,
// fenêtre ouverte avant et après le début), de P6 (avant l'ouverture, fenêtre ouverte) et étiquette « Visio ouverte »
// de l'agenda P5 ; fr et ar, téléphone et ordinateur ; trois thèmes pour C4 ; 320 px avec la police à 200 %.
// Deuxième serveur (`@video-on` : interrupteur `VIDEO_VISIBLE` allumé). Ne tournent que si `CAPTURES_DIR` est donné
// (dossier hors du dépôt Git, par ex. `docs/captures/022-d`, ignoré par Git) :
// `CAPTURES_DIR=… pnpm exec playwright test captures-022d --project=chromium-phone-views-off
// --project=chromium-desktop-views-off` depuis `e2e/`, le site construit et la base prête comme pour `pnpm test:e2e`.
const capturesDir = process.env.CAPTURES_DIR;

type Locale = "fr" | "ar";

const MINUTE_MS = 60_000;

const THEMES: Array<[ProfessionalTheme, string]> = [
  ["CLAY", "A-argile"],
  ["NIGHT_SAFFRON", "B-nuit-et-safran"],
  ["INK", "C-encre"],
];

const PRO: Record<Locale, { name: string; profession: string }> = {
  fr: { name: "Nadia Tazi", profession: "Professeure de mathématiques" },
  ar: { name: "نادية التازي", profession: "أستاذة الرياضيات" },
};

function prepareC4(
  theme: ProfessionalTheme,
  locale: Locale,
  startsInMin: number,
  appointment: Partial<Omit<TestManagedAppointment, "slug" | "startsAt">> = {},
): string {
  const slug = `c4v-cap-${randomUUID().slice(0, 8)}`;
  createBookableProfessional({
    slug,
    displayName: PRO[locale].name,
    profession: PRO[locale].profession,
    theme,
    ranges: [],
  });
  return createManagedAppointment({
    slug,
    startsAt: new Date(Date.now() + startsInMin * MINUTE_MS),
    mode: "VIDEO",
    locale,
    ...appointment,
  });
}

test.describe("captures du ticket 022-d @video-on", () => {
  test.skip(!capturesDir, "captures seulement sur demande (CAPTURES_DIR)");
  test.skip(({ browserName }) => browserName !== "chromium", "captures dans Chromium");
  test.describe.configure({ timeout: 300_000 });

  const device = (isMobile: boolean) => (isMobile ? "telephone" : "ordinateur");

  async function phoneWidth(page: Page, isMobile: boolean, width = 375) {
    if (isMobile) await page.setViewportSize({ width, height: 812 });
  }

  async function shoot(page: Page, name: string) {
    await page.evaluate(() => document.fonts.ready);
    await page.screenshot({ path: `${capturesDir}/${name}.png`, fullPage: true });
  }

  async function openC4(page: Page, token: string) {
    await page.goto(`/rdv/${token}`);
    await expect(page.locator("[data-video-line]")).toBeVisible();
  }

  for (const locale of ["fr", "ar"] as const) {
    test(`C4 avant l'ouverture, fenêtre ouverte avant et après le début, ${locale}`, async ({
      page,
      isMobile,
    }) => {
      await phoneWidth(page, isMobile);
      const suffix = `${locale}-${device(isMobile)}`;
      // 6a : la veille.
      await openC4(page, prepareC4("CLAY", locale, 24 * 60));
      await shoot(page, `c4-avant-ouverture-A-argile-${suffix}`);
      // 6b : dans la fenêtre, 10 minutes avant le début.
      await openC4(page, prepareC4("CLAY", locale, 10));
      await shoot(page, `c4-fenetre-avant-debut-A-argile-${suffix}`);
      // 6c : après le début, confirmé, Encre.
      await openC4(page, prepareC4("INK", locale, -10, { status: "CONFIRMED" }));
      await shoot(page, `c4-fenetre-apres-debut-C-encre-${suffix}`);
    });
  }

  test("C4 fenêtre ouverte, trois thèmes, fr et ar", async ({ page, isMobile }) => {
    await phoneWidth(page, isMobile);
    for (const locale of ["fr", "ar"] as const) {
      for (const [theme, set] of THEMES) {
        await openC4(page, prepareC4(theme, locale, 10));
        await shoot(page, `c4-fenetre-${set}-${locale}-${device(isMobile)}`);
      }
    }
  });

  test("C4 à 320 px avec la police à 200 %, fr et ar", async ({ page, isMobile }) => {
    test.skip(!isMobile, "téléphone seulement");
    await page.setViewportSize({ width: 320, height: 640 });
    for (const locale of ["fr", "ar"] as const) {
      await openC4(page, prepareC4("CLAY", locale, 10));
      await page.addStyleTag({ content: "html { font-size: 200% !important; }" });
      await shoot(page, `c4-320px-police-200-fenetre-A-argile-${locale}-telephone`);
    }
  });

  test("P6 et agenda, fr et ar", async ({ page, context, baseURL, isMobile }) => {
    await phoneWidth(page, isMobile);
    await useOwnClientIp(page);
    const email = await signIn(page);
    createProfessionalProfile(email, "CLAY", `nadia-tazi-${randomUUID().slice(0, 4)}`);
    addWeeklyAvailability(email);
    const open = "Youssef El Idrissi";
    const started = "Salma Bennani";
    const later = "Omar Fassi";
    addAppointments(email, [
      { name: open, startsAt: new Date(Date.now() + 10 * MINUTE_MS), mode: "VIDEO", status: "CONFIRMED" },
      // Commencé il y a 10 minutes, 15 minutes (pas de chevauchement avec le suivant).
      { name: started, startsAt: new Date(Date.now() - 10 * MINUTE_MS), durationMin: 15, mode: "VIDEO" },
      { name: later, startsAt: new Date(Date.now() + 3 * 60 * MINUTE_MS), mode: "VIDEO" },
    ]);
    const suffix = device(isMobile);
    for (const locale of ["fr", "ar"] as const) {
      await context.addCookies([{ name: "NEXT_LOCALE", value: locale, url: baseURL! }]);
      for (const [name, state] of [
        [open, "fenetre-avant-debut"],
        [started, "fenetre-apres-debut"],
        [later, "avant-ouverture"],
      ] as const) {
        await page.goto(`/pro/rendez-vous/${appointmentIdOf(email, name)}`);
        await expect(page.locator("[data-video-line]")).toBeVisible();
        await shoot(page, `p6-${state}-A-argile-${locale}-${suffix}`);
      }
      await page.goto("/pro");
      await expect(page.locator("[data-video-open]").first()).toBeVisible();
      await shoot(page, `p5-agenda-visio-ouverte-A-argile-${locale}-${suffix}`);
      if (isMobile) {
        await page.setViewportSize({ width: 320, height: 640 });
        await page.goto(`/pro/rendez-vous/${appointmentIdOf(email, open)}`);
        await page.addStyleTag({ content: "html { font-size: 200% !important; }" });
        await shoot(page, `p6-320px-police-200-fenetre-A-argile-${locale}-telephone`);
        await phoneWidth(page, isMobile);
      }
    }
  });
});
