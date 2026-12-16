import { randomUUID } from "node:crypto";
import { type BrowserContext, expect, type Page, test } from "@playwright/test";
import {
  bookAppointment,
  createBookableProfessional,
  type ProfessionalTheme,
  type TestRange,
} from "./helpers/database";

// Ticket 014 : captures de C1 pour la validation du porteur (matrice réduite de l'ADR 007, puis les états). Ne
// tournent que si `CAPTURES_DIR` est donné (dossier hors du dépôt Git, par ex. `docs/captures/014`, ignoré par Git) :
// `CAPTURES_DIR=… pnpm exec playwright test captures-014 --project=chromium-phone --project=chromium-desktop`
// depuis `e2e/`, le site construit et la base prête comme pour `pnpm test:e2e`.
const capturesDir = process.env.CAPTURES_DIR;

const DAY_MS = 24 * 60 * 60 * 1000;
/** Jour du Maroc dans `offset` jours (UTC+0). */
const moroccoDay = (offset: number) => {
  const date = new Date(Date.now() + offset * DAY_MS);
  return { iso: date.toISOString().slice(0, 10), weekday: date.getUTCDay() };
};

/** Semaine type de la maquette : visio le matin et le soir, sur place l'après-midi, dimanche fermé. */
const WEEK: TestRange[] = [1, 2, 3, 4, 5, 6].flatMap((weekday) => [
  { weekday, start: "09:00", end: "12:00", mode: "VIDEO" as const },
  { weekday, start: "14:00", end: "17:00", mode: "IN_PERSON" as const },
  { weekday, start: "18:00", end: "20:00", mode: "VIDEO" as const },
]);

const PROFESSIONALS: Record<ProfessionalTheme, { name: string; profession: string; set: string }> = {
  CLAY: { name: "Nadia Tazi", profession: "Professeure de mathématiques", set: "A-argile" },
  NIGHT_SAFFRON: { name: "Karim Alaoui", profession: "Coach sportif", set: "B-nuit-et-safran" },
  INK: { name: "ياسمين التازي", profession: "مستشارة في التوجيه الدراسي", set: "C-encre" },
};

test.describe("captures du ticket 014", () => {
  test.skip(!capturesDir, "captures seulement sur demande (CAPTURES_DIR)");
  test.skip(({ browserName }) => browserName !== "chromium", "captures dans Chromium");

  const device = (isMobile: boolean) => (isMobile ? "telephone" : "ordinateur");

  async function useLocale(context: BrowserContext, baseURL: string | undefined, locale: "fr" | "ar") {
    await context.addCookies([{ name: "NEXT_LOCALE", value: locale, url: baseURL! }]);
  }

  async function shoot(page: Page, name: string) {
    await page.evaluate(() => document.fonts.ready);
    await page.waitForLoadState("networkidle");
    await page.screenshot({ path: `${capturesDir}/${name}.png`, fullPage: true });
  }

  function bookable(
    theme: ProfessionalTheme,
    options: { ranges?: TestRange[]; displayName?: string; profession?: string } = {},
  ) {
    const slug = `capture-${randomUUID()}`;
    createBookableProfessional({
      slug,
      theme,
      displayName: options.displayName ?? PROFESSIONALS[theme].name,
      profession: options.profession ?? PROFESSIONALS[theme].profession,
      ranges: options.ranges ?? WEEK,
    });
    return slug;
  }

  // Matrice réduite : A-fr-téléphone, A-ar-ordinateur, B-ar-téléphone, B-fr-ordinateur, C-fr-téléphone, C-ar-ordinateur.
  const MATRIX: Array<{ theme: ProfessionalTheme; locale: "fr" | "ar"; isMobile: boolean }> = [
    { theme: "CLAY", locale: "fr", isMobile: true },
    { theme: "CLAY", locale: "ar", isMobile: false },
    { theme: "NIGHT_SAFFRON", locale: "ar", isMobile: true },
    { theme: "NIGHT_SAFFRON", locale: "fr", isMobile: false },
    { theme: "INK", locale: "fr", isMobile: true },
    { theme: "INK", locale: "ar", isMobile: false },
  ];

  for (const item of MATRIX) {
    test(`${PROFESSIONALS[item.theme].set}, ${item.locale}, ${device(item.isMobile)}`, async ({
      page,
      context,
      baseURL,
      isMobile,
    }) => {
      test.skip(isMobile !== item.isMobile, "un seul format par capture");
      const slug = bookable(item.theme);
      await useLocale(context, baseURL, item.locale);
      await page.goto(`/${slug}`);
      await shoot(page, `c1-${PROFESSIONALS[item.theme].set}-${item.locale}-${device(isMobile)}`);
    });
  }

  test("états, téléphone (Argile, français)", async ({ page, context, baseURL, isMobile }) => {
    test.skip(!isMobile, "téléphone");
    test.setTimeout(120_000);
    await useLocale(context, baseURL, "fr");

    // Aucun créneau.
    await page.goto(`/${bookable("CLAY", { ranges: [] })}`);
    await shoot(page, "c1-etat-aucun-creneau-fr-telephone");

    // Retour de C2 : créneau pris.
    const takenSlug = bookable("CLAY");
    const day = [2, 3].map(moroccoDay).find((candidate) => candidate.weekday !== 0)!;
    bookAppointment(takenSlug, `${day.iso}T09:00:00Z`);
    await page.goto(`/${takenSlug}?jour=${day.iso}&erreur=creneau-pris`);
    await shoot(page, "c1-etat-creneau-pris-fr-telephone");

    // Premier jour libre lointain.
    const far = moroccoDay(20);
    await page.goto(
      `/${bookable("CLAY", { ranges: [{ weekday: far.weekday, start: "15:00", end: "17:00", mode: "IN_PERSON" }] })}`,
    );
    await shoot(page, "c1-etat-jour-lointain-fr-telephone");

    // Nom et métier très longs.
    await page.goto(
      `/${bookable("CLAY", {
        displayName: "Centre de soutien scolaire Les Jardins de la Réussite",
        profession: "Cours particuliers de mathématiques, physique et chimie pour collège et lycée",
      })}`,
    );
    await shoot(page, "c1-etat-noms-longs-fr-telephone");

    // 50 heures le même jour : rendez-vous de 15 minutes.
    const fifty = `capture-${randomUUID()}`;
    createBookableProfessional({
      slug: fifty,
      durationMin: 15,
      ranges: [{ weekday: moroccoDay(2).weekday, start: "08:00", end: "20:30", mode: "VIDEO" }],
    });
    await page.goto(`/${fifty}`);
    await shoot(page, "c1-etat-50-heures-fr-telephone");

    // Hors ligne : un appui sur une heure.
    const offlineSlug = bookable("CLAY");
    await page.goto(`/${offlineSlug}`);
    await context.setOffline(true);
    await page.locator('main a[href*="/reserver?creneau="]').first().click();
    await expect(page.getByText("Vous semblez hors ligne.", { exact: false })).toBeVisible();
    await page.screenshot({ path: `${capturesDir}/c1-etat-hors-ligne-fr-telephone.png`, fullPage: true });
    await context.setOffline(false);
  });

  test("chargement d'un autre jour (plus de 300 ms)", async ({ page, isMobile }) => {
    test.skip(!isMobile, "téléphone");
    const slug = bookable("CLAY");
    await page.goto(`/${slug}`);
    await page.route(
      (url) => url.searchParams.has("jour"),
      async (route) => {
        if (route.request().headers().rsc) await new Promise((resolve) => setTimeout(resolve, 5_000));
        await route.continue();
      },
    );
    // Un jour ouvert (la semaine type est fermée le dimanche).
    const other = [3, 4, 5].map(moroccoDay).find((day) => day.weekday !== 0)!;
    await page.locator(`#c1-days a[href$="jour=${other.iso}"]`).click();
    await expect(page.locator('section[aria-busy="true"]')).toBeVisible();
    await page.screenshot({ path: `${capturesDir}/c1-etat-chargement-fr-telephone.png`, fullPage: true });
  });

  for (const [theme, locale] of [
    ["CLAY", "fr"],
    ["CLAY", "ar"],
    ["NIGHT_SAFFRON", "fr"],
    ["NIGHT_SAFFRON", "ar"],
  ] as const) {
    test(`320 px, police à 200 %, ${PROFESSIONALS[theme].set}, ${locale}`, async ({
      page,
      context,
      baseURL,
      isMobile,
    }) => {
      test.skip(!isMobile, "téléphone");
      await useLocale(context, baseURL, locale);
      await page.setViewportSize({ width: 320, height: 640 });
      await page.goto(`/${bookable(theme)}`);
      await page.addStyleTag({ content: "html { font-size: 200% !important; }" });
      await shoot(page, `c1-${PROFESSIONALS[theme].set}-${locale}-320px-200pc`);
    });
  }

  test("320 px, Argile, arabe", async ({ page, context, baseURL, isMobile }) => {
    test.skip(!isMobile, "téléphone");
    await useLocale(context, baseURL, "ar");
    await page.setViewportSize({ width: 320, height: 640 });
    await page.goto(`/${bookable("CLAY")}`);
    await shoot(page, "c1-A-argile-ar-320px");
  });
});
