import { randomUUID } from "node:crypto";
import { expect, type Page, test } from "@playwright/test";
import {
  addAppointments,
  addWeeklyAvailability,
  appointmentIdOf,
  createBookableProfessional,
  createManagedAppointment,
  createProfessionalProfile,
} from "./helpers/database";
import { LOGIN_PATH, signIn, useOwnClientIp } from "./helpers/pro-login";
import { installFakePush } from "./helpers/push";
import { enlargeText } from "./support/page-checks";
import { misplacedPunctuation, orphanPunctuation, punctuationAfterLatin } from "./support/text-direction";

// BUG-034 : en arabe, le point qui termine une phrase finissant par un mot latin (« … Rendo. ») s'affichait à droite
// du mot, au milieu de la phrase. Mesuré à l'écran, caractère par caractère, à 320 px, police normale puis à 200 %.

const LOCALES = ["fr", "ar"] as const;
type Locale = (typeof LOCALES)[number];

test.describe.configure({ timeout: 120_000 });

test.beforeEach(async ({ page }) => {
  await useOwnClientIp(page);
});

async function useLocale(page: Page, baseURL: string | undefined, locale: Locale) {
  await page.context().addCookies([{ name: "NEXT_LOCALE", value: locale, url: baseURL! }]);
}

/**
 * Aucun signe du mauvais côté sur la page ouverte, à 320 px, police normale puis à 200 %. En arabe, aucun signe seul au
 * début d'une ligne non plus ; pas vérifié en français, où un mot plus large que la ligne se coupe avant son point.
 */
async function expectPunctuationInPlace(page: Page, screen: string, locale: Locale) {
  const check = async (size: string) => {
    expect.soft(await misplacedPunctuation(page), `${screen}, ${size}, mauvais côté`).toEqual([]);
    if (locale === "ar") expect.soft(await orphanPunctuation(page), `${screen}, ${size}, seul`).toEqual([]);
  };
  await page.setViewportSize({ width: 320, height: 740 });
  await check("320 px");
  await enlargeText(page);
  await check("320 px à 200 %");
}

/** Phrases de la page qui finissent par ce mot latin et un point : le test porte bien sur elles. */
async function sentencesEndingWith(page: Page, word: string): Promise<number> {
  const marks = await punctuationAfterLatin(page.locator("main"));
  return marks.filter(({ text }) => text.endsWith(`${word}.`)).length;
}

const PRIVACY_PATHS = { fr: "/confidentialite", ar: "/ar/confidentialite" } as const;

for (const locale of LOCALES) {
  test(`${locale} : « Confidentialité », le point termine la phrase (BUG-034)`, async ({ page }) => {
    await page.goto(PRIVACY_PATHS[locale]);
    if (locale === "ar") expect(await sentencesEndingWith(page, "Rendo")).toBe(2);
    // Un point intérieur reste dans le mot (CA2).
    expect(await sentencesEndingWith(page, "cndp.ma")).toBe(1);
    await expectPunctuationInPlace(page, "Confidentialité", locale);
  });

  test(`${locale} : « Confidentialité » avec le compte client, « … Google. » (BUG-034) @client-account-on`, async ({
    page,
  }) => {
    await page.goto(PRIVACY_PATHS[locale]);
    if (locale === "ar") expect(await sentencesEndingWith(page, "Google")).toBe(1);
    await expectPunctuationInPlace(page, "Confidentialité", locale);
  });

  test(`${locale} : « Notifications » bloquées ou impossibles, le point termine la phrase (BUG-034)`, async ({
    page,
    baseURL,
    isMobile,
    browserName,
  }) => {
    // iPhone (WebKit, téléphone) : étapes du blocage, « … iPhone. ». Ailleurs : navigateur sans notifications,
    // « … Rendo. » et « … Safari. ».
    const isIphone = isMobile && browserName === "webkit";
    await installFakePush(page, isIphone ? { initialPermission: "denied" } : { hasPushManager: false });
    const email = await signIn(page);
    createProfessionalProfile(email, "CLAY", `e2e-${randomUUID()}`);
    addWeeklyAvailability(email);
    await useLocale(page, baseURL, locale);
    await page.goto("/pro/reglages/notifications");
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    await expect(page.locator('main [aria-busy="true"]')).toHaveCount(0);
    if (isIphone) {
      await expect(page.locator("main ol li")).not.toHaveCount(0);
      if (locale === "ar") expect(await sentencesEndingWith(page, "iPhone")).toBe(1);
    } else {
      await expect.poll(() => sentencesEndingWith(page, "Safari")).toBe(1);
      expect(await sentencesEndingWith(page, "Rendo")).toBe(1);
    }
    await expectPunctuationInPlace(page, "Notifications", locale);
  });
}

// Les autres écrans en arabe n'ont pas le défaut : ce test le garde vrai.
test("ar : autres écrans du client et du professionnel, aucun signe mal placé (BUG-034)", async ({
  page,
  baseURL,
}) => {
  test.slow();
  await useLocale(page, baseURL, "ar");
  const slug = `e2e-bug034-${randomUUID().slice(0, 8)}`;
  // Noms en lettres latines : le cas qui mélange les deux sens.
  createBookableProfessional({
    slug,
    displayName: "Nadia Tazi",
    ranges: [0, 1, 2, 3, 4, 5, 6].map((weekday) => ({
      weekday,
      start: "09:00",
      end: "12:00",
      mode: "IN_PERSON",
    })),
  });
  const day = new Date(Date.now() + 3 * 86_400_000).toISOString().slice(0, 10);
  const token = createManagedAppointment({ slug, startsAt: new Date(`${day}T10:00:00Z`) });
  const paths = [
    "/ar",
    "/ar/suppression-compte",
    LOGIN_PATH,
    `/${slug}`,
    `/${slug}/reserver?creneau=${day}T09:00Z`,
    `/rdv/${token}`,
  ];
  for (const path of paths) {
    await page.goto(path);
    await expectPunctuationInPlace(page, path, "ar");
  }

  // Connexion en français (libellés de l'aide `signIn`), puis écrans en arabe.
  await page.context().clearCookies();
  const email = await signIn(page);
  createProfessionalProfile(email, "CLAY", `e2e-${randomUUID()}`);
  addWeeklyAvailability(email);
  addAppointments(email, [{ name: "Karim Benali", startsAt: new Date(`${day}T10:00:00Z`) }]);
  await useLocale(page, baseURL, "ar");
  const proPaths = [
    `/pro?date=${day}`,
    `/pro/rendez-vous/${appointmentIdOf(email, "Karim Benali")}`,
    "/pro/clients",
    "/pro/lien",
    "/pro/creneaux",
    "/pro/reglages",
    "/pro/reglages/compte",
    "/pro/reglages/theme",
  ];
  for (const path of proPaths) {
    await page.goto(path);
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    await expectPunctuationInPlace(page, path, "ar");
  }
});
