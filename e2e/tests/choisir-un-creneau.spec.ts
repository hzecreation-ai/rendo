import { randomUUID } from "node:crypto";
import { type BrowserContext, expect, type Page, test } from "@playwright/test";
import { bookAppointment, createBookableProfessional, type TestRange } from "./helpers/database";
import { blockingAxeViolations, layoutProblems } from "./support/page-checks";

// Ticket 014 : écran C1 « Choisir un créneau » (page du lien `/{slug}`), maquette `c1-choisir-un-creneau.md`.
// Les professionnels sont créés par les tests (plages connues) ; les trois de démonstration servent aux thèmes.

const LOCALES = ["fr", "ar"] as const;
type Locale = (typeof LOCALES)[number];

/** Textes exacts du ticket (packages/i18n/src/messages/<langue>/booking.json et common.json). */
const TEXT = {
  fr: {
    title: "Choisissez un créneau",
    pageTitle: (name: string) => `${name} · Prendre rendez-vous`,
    duration: (minutes: number) => `Rendez-vous de ${minutes} min`,
    daysLabel: "Jours",
    previousDays: "Jours précédents",
    nextDays: "Jours suivants",
    dayUnavailable: "aucun créneau libre",
    timeZoneNote: "Heures du Maroc (GMT)",
    morning: "Matin",
    afternoon: "Après-midi",
    evening: "Soir",
    video: "Visio",
    inPerson: "Sur place",
    noSlot: (name: string) => `${name} n'a aucun créneau libre pour le moment. Revenez un peu plus tard.`,
    slotTaken: "Ce créneau vient d'être pris. Choisissez-en un autre.",
    slotUnavailable: "Ce créneau n'est plus disponible. Choisissez-en un autre.",
    poweredBy: "Rendez-vous gérés avec Rendo",
    privacy: "Confidentialité",
    offline: "Vous semblez hors ligne. Vérifiez votre connexion, puis réessayez.",
    loading: "Chargement…",
    otherLanguage: "العربية",
  },
  ar: {
    title: "اختاروا موعدًا",
    pageTitle: (name: string) => `${name} · حجز موعد`,
    duration: (minutes: number) => `موعد مدته ${minutes} دقيقة`,
    daysLabel: "الأيام",
    previousDays: "الأيام السابقة",
    nextDays: "الأيام التالية",
    dayUnavailable: "لا يوجد موعد متاح",
    timeZoneNote: "بتوقيت المغرب (GMT)",
    morning: "الصباح",
    afternoon: "بعد الظهر",
    evening: "المساء",
    video: "فيديو",
    inPerson: "حضوريًا",
    noSlot: (name: string) => `لا توجد لدى ${name} مواعيد متاحة حاليًا. عودوا لاحقًا.`,
    slotTaken: "تم حجز هذا الموعد للتو. اختاروا موعدًا آخر.",
    slotUnavailable: "هذا الموعد لم يعد متاحًا. اختاروا موعدًا آخر.",
    poweredBy: "تُدار المواعيد عبر روندو",
    privacy: "الخصوصية",
    offline: "يبدو أنكم غير متصلين بالإنترنت. تحققوا من الاتصال ثم أعيدوا المحاولة.",
    loading: "جارٍ التحميل…",
    otherLanguage: "Français",
  },
} as const;

/** Nom lu d'une heure : « 9 h 00, Visio » / « 09:00، فيديو » (espaces selon le moteur). */
function slotName(locale: Locale, hours: number, mode: string, minutes = 0): RegExp {
  const pad = (value: number) => String(value).padStart(2, "0");
  const time = locale === "fr" ? `${hours}\\s+h\\s+${pad(minutes)}` : `${pad(hours)}:${pad(minutes)}`;
  return new RegExp(`^${time}\\s*[,،]\\s*${mode}$`);
}

const DAY_MS = 24 * 60 * 60 * 1000;
const FR_DAYS = ["dimanche", "lundi", "mardi", "mercredi", "jeudi", "vendredi", "samedi"];
const FR_MONTHS = [
  "janvier",
  "février",
  "mars",
  "avril",
  "mai",
  "juin",
  "juillet",
  "août",
  "septembre",
  "octobre",
  "novembre",
  "décembre",
];

/** Jour du Maroc dans `offset` jours (le Maroc est à UTC+0 toute l'année depuis le 2026-09-20, ADR 006). */
function moroccoDay(offset: number) {
  const date = new Date(Date.now() + offset * DAY_MS);
  const dayOfMonth = date.getUTCDate();
  return {
    iso: date.toISOString().slice(0, 10),
    weekday: date.getUTCDay(),
    /** Nom lu en français : « mercredi 16 décembre » (« 1er » le premier du mois). */
    frName: `${FR_DAYS[date.getUTCDay()]} ${dayOfMonth === 1 ? "1er" : dayOfMonth} ${FR_MONTHS[date.getUTCMonth()]}`,
  };
}

/** Trois plages chaque jour de la semaine : matin en visio, après-midi sur place, soir en visio. */
const EVERY_DAY: TestRange[] = [0, 1, 2, 3, 4, 5, 6].flatMap((weekday) => [
  { weekday, start: "09:00", end: "12:00", mode: "VIDEO" as const },
  { weekday, start: "14:00", end: "17:00", mode: "IN_PERSON" as const },
  { weekday, start: "18:00", end: "20:00", mode: "VIDEO" as const },
]);

function newSlug(): string {
  return `e2e-c1-${randomUUID()}`;
}

async function useLocale(context: BrowserContext, baseURL: string | undefined, locale: Locale) {
  await context.addCookies([{ name: "NEXT_LOCALE", value: locale, url: baseURL! }]);
}

const ui = {
  strip: (page: Page) => page.locator("#c1-days"),
  dayLinks: (page: Page) => page.locator("#c1-days a"),
  selectedDay: (page: Page) => page.locator('#c1-days [aria-current="date"]'),
  dayTitle: (page: Page) => page.getByRole("heading", { level: 2 }),
  slotLinks: (page: Page) => page.locator('main a[href*="/reserver?creneau="]'),
};

test.describe("écran C1 : contenu (CA1, CA4, CA10, CA11)", () => {
  for (const locale of LOCALES) {
    test(`${locale} : en-tête, titre, durée, jour, heures par moment, mode sous chaque heure, bas de page`, async ({
      page,
      context,
      baseURL,
    }) => {
      const slug = newSlug();
      const target = moroccoDay(2);
      createBookableProfessional({
        slug,
        ranges: EVERY_DAY.filter((range) => range.weekday === target.weekday),
      });
      await useLocale(context, baseURL, locale);
      const response = await page.goto(`/${slug}`);
      expect(response?.status()).toBe(200);
      const text = TEXT[locale];

      await expect(page.locator("html")).toHaveAttribute("lang", locale);
      await expect(page.locator("html")).toHaveAttribute("dir", locale === "ar" ? "rtl" : "ltr");
      await expect(page).toHaveTitle(text.pageTitle("Nadia Tazi"));
      await expect(page.getByRole("heading", { level: 1 })).toHaveText(text.title);
      await expect(page.getByRole("heading", { level: 1 })).toHaveCount(1);
      await expect(page.getByText("Nadia Tazi", { exact: true })).toBeVisible();
      await expect(page.getByText("Professeure de mathématiques", { exact: true })).toBeVisible();
      await expect(page.getByText(text.duration(60), { exact: true })).toBeVisible();
      const languageLink = page.getByRole("link", { name: text.otherLanguage });
      await expect(languageLink).toHaveAttribute("hreflang", locale === "fr" ? "ar" : "fr");

      // Premier jour libre choisi : le seul jour de la semaine qui a des plages, dans deux jours.
      await expect(ui.selectedDay(page)).toHaveAttribute("href", `/${slug}?jour=${target.iso}`);
      if (locale === "fr") {
        await expect(ui.dayTitle(page)).toHaveText(
          target.frName.replace(/^./, (first) => first.toUpperCase()),
        );
      }
      // « Heures du Maroc (GMT) » exactement une fois, à côté du titre du jour, jamais sur une case d'heure.
      await expect(page.getByText(text.timeZoneNote, { exact: true })).toHaveCount(1);
      await expect(ui.slotLinks(page).filter({ hasText: "Maroc" })).toHaveCount(0);

      // Moments de la journée (h3) et heures : 9, 10, 11 h en visio ; 14, 15, 16 h sur place ; 18, 19 h en visio.
      await expect(page.getByRole("heading", { level: 3 })).toHaveText([
        text.morning,
        text.afternoon,
        text.evening,
      ]);
      await expect(ui.slotLinks(page)).toHaveCount(8);
      const nine = page.getByRole("link", {
        name: slotName(locale, 9, text.video),
      });
      await expect(nine).toHaveAttribute("href", `/${slug}/reserver?creneau=${target.iso}T09:00Z`);
      await expect(
        page.getByRole("link", {
          name: slotName(locale, 14, text.inPerson),
        }),
      ).toBeVisible();
      for (const link of await ui.slotLinks(page).all()) {
        await expect(link).toContainText(new RegExp(`${text.video}|${text.inPerson}`));
        await expect(link.locator("svg")).toHaveAttribute("aria-hidden", "true");
      }
      // Une seule heure par case, aucune deuxième heure ni nom de fuseau.
      expect(await page.locator("main").textContent()).not.toMatch(/Paris|UTC|heure :/);

      // Bas de page : signature sans lien ; « Confidentialité » en lien vers la page de la langue (ticket 037).
      await expect(page.getByText(text.poweredBy, { exact: true })).toBeVisible();
      await expect(page.getByRole("link", { name: text.poweredBy })).toHaveCount(0);
      await expect(page.getByRole("link", { name: text.privacy, exact: true })).toHaveAttribute(
        "href",
        locale === "ar" ? "/ar/confidentialite" : "/confidentialite",
      );
      // Aucun bouton « Continuer » ni bouton plein sur l'écran normal.
      await expect(page.getByRole("button", { name: /Continuer|متابعة/ })).toHaveCount(0);
    });
  }

  test("bande : aujourd'hui à J+30, jours sans heure non cliquables, nom lu complet (CA1 ter, CA11)", async ({
    page,
  }) => {
    const slug = newSlug();
    const target = moroccoDay(3);
    createBookableProfessional({
      slug,
      ranges: EVERY_DAY.filter((range) => range.weekday === target.weekday),
    });
    await page.goto(`/${slug}`);

    await expect(page.getByRole("region", { name: "Jours" })).toBeVisible();
    const cells = ui.strip(page).locator("li > *");
    await expect(cells).toHaveCount(31);
    await expect(cells.first()).toContainText(String(new Date().getUTCDate()));
    // Aujourd'hui, demain, après-demain : pas de plage, donc ni lien ni focus ; nom lu « …, aucun créneau libre ».
    const today = moroccoDay(0);
    const todayCell = cells.first();
    await expect(todayCell).toHaveAttribute("aria-disabled", "true");
    expect(await todayCell.evaluate((element) => element.tagName)).toBe("SPAN");
    await expect(todayCell.locator(".sr-only")).toHaveText(`${today.frName}, aucun créneau libre`);
    await expect(todayCell).toHaveCSS("border-top-style", "dashed");
    // Jours libres : liens, avec leur nom complet.
    await expect(ui.selectedDay(page).locator(".sr-only")).toHaveText(target.frName);
    await expect(ui.dayLinks(page).first()).toHaveAttribute("aria-current", "date");
    // Un jour libre par semaine sur 31 jours : 4 ou 5 liens.
    expect(await ui.dayLinks(page).count()).toBeGreaterThanOrEqual(4);
    const lastDay = moroccoDay(30);
    await expect(cells.last().locator(".sr-only")).toContainText(lastDay.frName);
  });

  test("premier jour libre lointain : choisi d'office, mois du jour choisi (CA1 ter)", async ({ page }) => {
    const slug = newSlug();
    const target = moroccoDay(20);
    createBookableProfessional({
      slug,
      ranges: [{ weekday: target.weekday, start: "10:00", end: "11:00", mode: "IN_PERSON" }],
    });
    // Un rendez-vous déjà pris remplit les deux premières semaines.
    bookAppointment(slug, `${moroccoDay(6).iso}T10:00:00Z`);
    bookAppointment(slug, `${moroccoDay(13).iso}T10:00:00Z`);
    await page.goto(`/${slug}`);
    await expect(ui.selectedDay(page)).toHaveAttribute("href", `/${slug}?jour=${target.iso}`);
    const month = FR_MONTHS[new Date(`${target.iso}T00:00:00Z`).getUTCMonth()]!;
    await expect(
      page
        .locator("main")
        .getByText(new RegExp(`^${month}`, "i"))
        .first(),
    ).toBeVisible();
    await expect(ui.slotLinks(page)).toHaveCount(1);
  });

  test("50 heures le même jour : toutes affichées", async ({ page }) => {
    const slug = newSlug();
    const target = moroccoDay(2);
    createBookableProfessional({
      slug,
      durationMin: 15,
      ranges: [{ weekday: target.weekday, start: "08:00", end: "20:30", mode: "VIDEO" }],
    });
    await page.goto(`/${slug}`);
    await expect(ui.slotLinks(page)).toHaveCount(50);
    await expect(page.getByText("Rendez-vous de 15 min", { exact: true })).toBeVisible();
  });

  test("fuseau du professionnel hors du Maroc : la mention « Heures du Maroc » n'est pas écrite (CA10)", async ({
    page,
  }) => {
    const slug = newSlug();
    createBookableProfessional({ slug, timeZone: "Europe/Paris", ranges: EVERY_DAY });
    await page.goto(`/${slug}`);
    await expect(ui.slotLinks(page).first()).toBeVisible();
    await expect(page.getByText(TEXT.fr.timeZoneNote)).toHaveCount(0);
  });
});

test.describe("heure du Maroc, quel que soit le réglage du téléphone (CA2, CA3, CA9)", () => {
  test("navigateur à Paris, 23 h 30 : mêmes jours et mêmes heures qu'à Casablanca, une seule heure", async ({
    browser,
    baseURL,
  }) => {
    const slug = newSlug();
    createBookableProfessional({ slug, ranges: EVERY_DAY });
    const contents: string[] = [];
    for (const timezoneId of ["Europe/Paris", "Africa/Casablanca"]) {
      const context = await browser.newContext({ baseURL, timezoneId, locale: "fr-FR" });
      const page = await context.newPage();
      // 23 h 30 à Paris (22 h 30 au Maroc) pour le navigateur : il ne recalcule rien, tout vient du serveur.
      await page.clock.setFixedTime(new Date("2026-12-15T22:30:00Z"));
      await page.goto(`/${slug}`);
      await expect(ui.slotLinks(page).first()).toBeVisible();
      contents.push((await page.locator("main").innerText()).trim());
      await expect(page.getByText(TEXT.fr.timeZoneNote, { exact: true })).toHaveCount(1);
      await context.close();
    }
    expect(contents[0]).toBe(contents[1]);
    // La bande commence au jour du Maroc d'aujourd'hui (date du serveur), pas à celui du navigateur.
    expect(contents[0]).toContain(moroccoDay(0).frName);
  });
});

test.describe("un appui sur une heure ouvre C2 (CA1 bis, CA7)", () => {
  test("avec JavaScript : une heure mène à C2 avec ce créneau, en un geste", async ({ page }) => {
    const slug = newSlug();
    const target = moroccoDay(2);
    createBookableProfessional({
      slug,
      ranges: EVERY_DAY.filter((range) => range.weekday === target.weekday),
    });
    await page.goto(`/${slug}`);
    await page.getByRole("link", { name: slotName("fr", 14, "Sur place") }).click();
    await expect(page).toHaveURL(`/${slug}/reserver?creneau=${target.iso}T14:00Z`);
  });

  test.describe("JavaScript coupé", () => {
    test.use({ javaScriptEnabled: false });

    test("choisir un autre jour, puis une heure, mène à C2", async ({ page }) => {
      const slug = newSlug();
      createBookableProfessional({ slug, ranges: EVERY_DAY });
      await page.goto(`/${slug}`);
      await expect(page.getByRole("heading", { level: 1 })).toHaveText(TEXT.fr.title);
      const other = moroccoDay(5);
      await page.locator(`#c1-days a[href$="jour=${other.iso}"]`).click();
      await expect(page).toHaveURL(`/${slug}?jour=${other.iso}`);
      await expect(ui.selectedDay(page)).toHaveAttribute("href", `/${slug}?jour=${other.iso}`);
      await page.getByRole("link", { name: slotName("fr", 18, "Visio") }).click();
      await expect(page).toHaveURL(`/${slug}/reserver?creneau=${other.iso}T18:00Z`);
    });
  });
});

test.describe("changement de jour avec JavaScript (CA7, CA11)", () => {
  test("le focus reste sur le jour, l'annonce est lue, la page ne se recharge pas", async ({
    page,
    isMobile,
  }) => {
    test.skip(isMobile, "clavier : sur ordinateur");
    const slug = newSlug();
    createBookableProfessional({ slug, ranges: EVERY_DAY });
    await page.goto(`/${slug}`);
    await expect(ui.slotLinks(page).first()).toBeVisible();
    // Marque posée sur la page : elle disparaîtrait si la page entière était rechargée.
    await page.evaluate(() => Object.assign(window, { c1Marker: true }));
    const other = moroccoDay(4);
    const otherDay = page.locator(`#c1-days a[href$="jour=${other.iso}"]`);
    await otherDay.focus();
    await page.keyboard.press("Enter");
    await expect(page).toHaveURL(`/${slug}?jour=${other.iso}`);
    await expect(otherDay).toHaveAttribute("aria-current", "date");
    await expect(otherDay).toBeFocused();
    const title = other.frName.replace(/^./, (first) => first.toUpperCase());
    await expect(ui.dayTitle(page)).toHaveText(title);
    await expect(page.getByRole("status")).toHaveText(`${title}\u00A0: 8 créneaux libres.`);
    expect(await page.evaluate(() => (window as unknown as { c1Marker?: boolean }).c1Marker)).toBe(true);
  });

  test("réponse lente (plus de 300 ms) : squelette et « Chargement… » lu", async ({ page, browserName }) => {
    test.skip(browserName !== "chromium", "une fois suffit");
    const slug = newSlug();
    createBookableProfessional({ slug, ranges: EVERY_DAY });
    await page.goto(`/${slug}`);
    await expect(ui.slotLinks(page).first()).toBeVisible();
    // Les réponses de Next.js au changement de jour (en-tête `rsc`) sont retardées de 2 s.
    await page.route(
      (url) => url.searchParams.has("jour"),
      async (route) => {
        if (route.request().headers().rsc) await new Promise((resolve) => setTimeout(resolve, 2_000));
        await route.continue();
      },
    );
    const other = moroccoDay(5);
    const otherDay = page.locator(`#c1-days a[href$="jour=${other.iso}"]`);
    await otherDay.click();
    // Recette PO du 16/12/2026, R1 : le jour touché est mis en avant dès l'appui, pendant le chargement.
    await expect(otherDay).toHaveAttribute("aria-current", "date");
    await expect(ui.selectedDay(page)).toHaveCount(1);
    await expect(page.getByRole("status")).toHaveText(TEXT.fr.loading);
    await expect(otherDay).toHaveAttribute("aria-current", "date");
    await expect(page.locator('section[aria-busy="true"] ul > li')).toHaveCount(4);
    await expect(ui.slotLinks(page)).toHaveCount(0);
    await expect(ui.slotLinks(page).first()).toBeVisible({ timeout: 10_000 });
    await expect(page.getByRole("status")).toContainText("8 créneaux libres.");
  });

  test("flèches : la bande glisse, le focus reste sur la flèche, grisées aux bouts", async ({
    page,
    isMobile,
  }) => {
    test.skip(isMobile, "flèches au clavier : sur ordinateur");
    const slug = newSlug();
    createBookableProfessional({ slug, ranges: EVERY_DAY });
    await page.setViewportSize({ width: 420, height: 800 });
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto(`/${slug}`);
    const previous = page.getByRole("button", { name: TEXT.fr.previousDays });
    const next = page.getByRole("button", { name: TEXT.fr.nextDays });
    await expect(previous).toHaveAttribute("aria-disabled", "true");
    await expect(next).not.toHaveAttribute("aria-disabled", "true");
    const scrollOf = () => ui.strip(page).evaluate((element) => element.scrollLeft);
    await next.focus();
    await page.keyboard.press("Enter");
    await expect.poll(scrollOf).toBeGreaterThan(100);
    await expect(next).toBeFocused();
    await expect(previous).not.toHaveAttribute("aria-disabled", "true");
    for (let i = 0; i < 12; i += 1) await page.keyboard.press("Enter");
    await expect(next).toHaveAttribute("aria-disabled", "true");
    await expect(next).toBeFocused();
  });
});

test.describe("retour de C2 (CA5 bis)", () => {
  for (const [param, key] of [
    ["creneau-pris", "slotTaken"],
    ["creneau-indisponible", "slotUnavailable"],
  ] as const) {
    test(`erreur=${param} : même jour, heure prise absente, message en haut qui reçoit le focus`, async ({
      page,
    }) => {
      const slug = newSlug();
      const target = moroccoDay(2);
      createBookableProfessional({ slug, ranges: EVERY_DAY });
      bookAppointment(slug, `${target.iso}T09:00:00Z`);
      await page.goto(`/${slug}?jour=${target.iso}&erreur=${param}`);
      // (L'annonceur de changement de page de Next.js porte aussi `role="alert"`, hors de `main`.)
      const alert = page.locator("main").getByRole("alert");
      await expect(alert).toHaveText(TEXT.fr[key]);
      await expect(alert).toBeFocused();
      await expect(ui.selectedDay(page)).toHaveAttribute("href", `/${slug}?jour=${target.iso}`);
      await expect(ui.slotLinks(page)).toHaveCount(7);
      await expect(page.getByRole("link", { name: slotName("fr", 9, "Visio") })).toHaveCount(0);
      // Message au-dessus du titre de l'écran.
      const alertBox = (await alert.boundingBox())!;
      const titleBox = (await page.getByRole("heading", { level: 1 }).boundingBox())!;
      expect(alertBox.y).toBeLessThan(titleBox.y);
    });
  }

  test("plus aucune heure libre : l'encadré « aucun créneau » reçoit le focus et est annoncé (recette PO, R2)", async ({
    page,
  }) => {
    // Même rendu qu'au retour de C2 quand la dernière heure libre vient d'être prise : plus aucune heure à montrer.
    const slug = newSlug();
    createBookableProfessional({ slug, ranges: [] });
    await page.goto(`/${slug}?erreur=creneau-pris`);
    const alert = page.locator("main").getByRole("alert");
    await expect(alert).toHaveText(TEXT.fr.noSlot("Nadia Tazi"));
    await expect(alert).toBeFocused();
    await expect(page.getByText(TEXT.fr.slotTaken)).toHaveCount(0);
    await expect(ui.slotLinks(page)).toHaveCount(0);
  });

  test("valeur inconnue : ignorée", async ({ page }) => {
    const slug = newSlug();
    createBookableProfessional({ slug, ranges: EVERY_DAY });
    await page.goto(`/${slug}?erreur=autre-chose`);
    await expect(ui.slotLinks(page).first()).toBeVisible();
    await expect(page.locator("main").getByRole("alert")).toHaveCount(0);
  });
});

test.describe("états (CA5)", () => {
  for (const locale of LOCALES) {
    test(`${locale} : professionnel sans plage, ni bande ni heure, message avec son nom`, async ({
      page,
      context,
      baseURL,
    }) => {
      const slug = newSlug();
      createBookableProfessional({ slug, ranges: [] });
      await useLocale(context, baseURL, locale);
      await page.goto(`/${slug}`);
      await expect(page.getByText(TEXT[locale].noSlot("Nadia Tazi"), { exact: true })).toBeVisible();
      await expect(ui.strip(page)).toHaveCount(0);
      await expect(ui.slotLinks(page)).toHaveCount(0);
      await expect(page.getByText(TEXT[locale].timeZoneNote)).toHaveCount(0);
      await expect(page.getByRole("heading", { level: 1 })).toHaveText(TEXT[locale].title);
    });
  }

  test("aucune heure libre sur 30 jours (toutes prises) : même message", async ({ page }) => {
    // Cinq écritures en base avant d'ouvrir la page : plus long que les autres quand la machine est chargée.
    test.slow();
    const slug = newSlug();
    const days = [6, 13, 20, 27].map(moroccoDay);
    // Une seule heure par semaine, toujours prise ; le jour J+34 est hors de l'horizon.
    createBookableProfessional({
      slug,
      ranges: [{ weekday: days[0]!.weekday, start: "10:00", end: "11:00", mode: "VIDEO" }],
    });
    for (const day of days) bookAppointment(slug, `${day.iso}T10:00:00Z`);
    await page.goto(`/${slug}`);
    await expect(page.getByText(TEXT.fr.noSlot("Nadia Tazi"))).toBeVisible();
    await expect(ui.strip(page)).toHaveCount(0);
  });

  test("hors ligne : un appui sur une heure affiche le message, la page reste visible", async ({
    page,
    context,
  }) => {
    const slug = newSlug();
    createBookableProfessional({ slug, ranges: EVERY_DAY });
    await page.goto(`/${slug}`);
    const url = page.url();
    await expect(ui.slotLinks(page).first()).toBeVisible();
    await context.setOffline(true);
    await ui.slotLinks(page).first().click();
    await expect(page.getByText(TEXT.fr.offline)).toBeVisible();
    expect(page.url()).toBe(url);
    await expect(ui.slotLinks(page).first()).toBeVisible();
    // Même chose pour un jour.
    await page.locator(`#c1-days a[href$="jour=${moroccoDay(5).iso}"]`).click();
    expect(page.url()).toBe(url);
    await context.setOffline(false);
    await expect(page.getByText(TEXT.fr.offline)).toHaveCount(0);
  });

  test("lien inconnu : page « introuvable » (404)", async ({ page }) => {
    const response = await page.goto(`/${newSlug()}`);
    expect(response?.status()).toBe(404);
    await expect(page.getByText(TEXT.fr.title)).toHaveCount(0);
  });

  test("créneaux impossibles à calculer : message et « Réessayer », seule action, qui recharge la page", async ({
    page,
  }) => {
    // Fuseau inconnu enregistré (donnée abîmée) : le calcul échoue, la page le dit au lieu de tomber en erreur.
    const slug = newSlug();
    createBookableProfessional({ slug, timeZone: "Mars/Olympus", ranges: EVERY_DAY });
    const response = await page.goto(`/${slug}`);
    expect(response?.status()).toBe(200);
    await expect(
      page.getByText("Les créneaux n'ont pas pu s'afficher. Réessayez dans un instant.", { exact: true }),
    ).toBeVisible();
    await expect(page.locator("main button")).toHaveCount(1);
    await expect(ui.strip(page)).toHaveCount(0);
    await expect(ui.slotLinks(page)).toHaveCount(0);
    await page.getByRole("button", { name: "Réessayer" }).click();
    await expect(page).toHaveURL(new RegExp(`/${slug}\\??$`));
  });
});

test.describe("vie privée (revue + QA du 15/12/2026)", () => {
  test("la page ne transmet rien des clients ni du compte du professionnel", async ({ page }) => {
    const slug = newSlug();
    const target = moroccoDay(2);
    createBookableProfessional({
      slug,
      ranges: EVERY_DAY.filter((range) => range.weekday === target.weekday),
    });
    bookAppointment(slug, `${target.iso}T09:00:00Z`);
    await page.goto(`/${slug}`);
    await expect(ui.slotLinks(page)).toHaveCount(7);
    // HTML complet, données transmises au navigateur comprises (charge utile de React).
    const html = await page.content();
    expect(html).not.toContain("Client e2e");
    expect(html).not.toMatch(/\+2126\d{8}/);
    expect(html).not.toContain(`${slug}@example.com`);
    expect(html).not.toContain(`${target.iso}T09:00Z`);
  });
});

test.describe("mise en page (CA1, CA12)", () => {
  test("ordinateur : deux colonnes, la carte du professionnel au début de la ligne (fr à gauche, ar à droite)", async ({
    page,
    context,
    baseURL,
    isMobile,
  }) => {
    test.skip(isMobile, "ordinateur");
    const slug = newSlug();
    createBookableProfessional({ slug, ranges: EVERY_DAY });
    await page.setViewportSize({ width: 1280, height: 900 });
    for (const locale of LOCALES) {
      await useLocale(context, baseURL, locale);
      await page.goto(`/${slug}`);
      const card = (await page.locator("header").boundingBox())!;
      const main = (await page.locator("main").boundingBox())!;
      if (locale === "fr") expect(card.x + card.width).toBeLessThan(main.x);
      else expect(main.x + main.width).toBeLessThan(card.x);
      // Heures en 4 colonnes.
      const columns = await ui
        .slotLinks(page)
        .first()
        .evaluate((link) => getComputedStyle(link.closest("ul")!).gridTemplateColumns.split(" ").length);
      expect(columns).toBe(4);
    }
  });

  for (const locale of LOCALES) {
    test(`${locale} : cases d'au moins 48 × 48 px, 8 px d'écart`, async ({ page, context, baseURL }) => {
      // BUG-014 : plages d'un seul jour de la semaine, dans deux jours. Avec des plages tous les jours, le premier
      // jour affiché est aujourd'hui tant qu'il reste une heure libre : entre 14 h et 15 h (délai de 4 h), il n'en
      // reste qu'une (19 h) et il n'y a plus de deuxième case pour mesurer l'écart.
      const slug = newSlug();
      const target = moroccoDay(2);
      createBookableProfessional({
        slug,
        ranges: EVERY_DAY.filter((range) => range.weekday === target.weekday),
      });
      await useLocale(context, baseURL, locale);
      await page.goto(`/${slug}`);
      await expect(ui.selectedDay(page)).toHaveAttribute("href", `/${slug}?jour=${target.iso}`);
      await expect(ui.slotLinks(page)).toHaveCount(8);
      const targets = [
        ui.dayLinks(page).first(),
        ui.slotLinks(page).first(),
        page.getByRole("button", { name: TEXT[locale].previousDays }),
        page.getByRole("button", { name: TEXT[locale].nextDays }),
        page.getByRole("link", { name: TEXT[locale].otherLanguage }),
      ];
      for (const target of targets) {
        const box = (await target.boundingBox())!;
        expect(box.width).toBeGreaterThanOrEqual(48);
        expect(box.height).toBeGreaterThanOrEqual(48);
      }
      // Écart entre les deux premières heures du matin (9 h et 10 h), voisines sur la même ligne.
      const [first, second] = await ui.slotLinks(page).evaluateAll((links) =>
        links.slice(0, 2).map((link) => {
          const { top, left, right } = link.getBoundingClientRect();
          return { top, left, right };
        }),
      );
      expect(Math.abs(second!.top - first!.top)).toBeLessThan(1);
      const gap = second!.left > first!.left ? second!.left - first!.right : first!.left - second!.right;
      expect(gap).toBeGreaterThanOrEqual(7.5);
    });
  }

  test("nom et métier très longs, nom arabe sur page française : à la ligne, jamais coupés", async ({
    page,
  }) => {
    const slug = newSlug();
    createBookableProfessional({
      slug,
      displayName: "Centre de soutien scolaire Les Jardins de la Réussite",
      profession: "Cours particuliers de mathématiques, physique et chimie pour collège et lycée",
      ranges: EVERY_DAY,
    });
    await page.setViewportSize({ width: 320, height: 640 });
    await page.goto(`/${slug}`);
    expect(await layoutProblems(page, "#c1-days")).toEqual([]);
    const name = page.getByText("Centre de soutien scolaire Les Jardins de la Réussite", { exact: true });
    await expect(name).toHaveAttribute("dir", "auto");
    await expect(name).toHaveCSS("text-overflow", "clip");
    // Le nom est dans un `<bdi>` (BUG-008) : on mesure son paragraphe.
    expect(
      await name.evaluate((element) => {
        const paragraph = element.closest("p")!;
        return paragraph.scrollWidth <= paragraph.clientWidth;
      }),
    ).toBe(true);

    const arabicSlug = newSlug();
    createBookableProfessional({
      slug: arabicSlug,
      displayName: "حسن بنجلون",
      profession: "Avocat",
      ranges: EVERY_DAY,
    });
    await page.goto(`/${arabicSlug}`);
    await expect(page.getByText("حسن بنجلون", { exact: true })).toHaveAttribute("dir", "auto");
    await expect(page.locator("header [aria-hidden='true']").first()).toHaveText("ح ب");
    expect(await layoutProblems(page, "#c1-days")).toEqual([]);
  });
});

test.describe("trois thèmes (CA6, CA9, CA12)", () => {
  const DEMO = [
    { slug: "demo-salma", theme: "clay" },
    { slug: "demo-karim", theme: "night-saffron" },
    { slug: "demo-yasmine", theme: "ink" },
  ] as const;

  for (const demo of DEMO) {
    for (const locale of LOCALES) {
      test(`${demo.theme}, ${locale} : axe sans violation critique ni sérieuse`, async ({
        page,
        context,
        baseURL,
      }) => {
        await useLocale(context, baseURL, locale);
        await page.goto(`/${demo.slug}`);
        await expect(page.locator("[data-theme]")).toHaveAttribute("data-theme", demo.theme);
        await expect(page.getByRole("heading", { level: 1 })).toHaveText(TEXT[locale].title);
        expect(await blockingAxeViolations(page)).toEqual([]);
      });

      test(`${demo.theme}, ${locale} : 320 px et police à 200 %, rien de coupé, seule la bande glisse`, async ({
        page,
        context,
        baseURL,
      }) => {
        await useLocale(context, baseURL, locale);
        await page.setViewportSize({ width: 320, height: 640 });
        await page.goto(`/${demo.slug}`);
        await page.addStyleTag({ content: "html { font-size: 200% !important; }" });
        await page.evaluate(() => document.fonts.ready);
        expect(await layoutProblems(page, "#c1-days")).toEqual([]);
        // La bande défile de côté ; la page, non.
        expect(await ui.strip(page).evaluate((element) => element.scrollWidth > element.clientWidth)).toBe(
          true,
        );
        // Toutes les heures restent atteignables : dans la largeur de la page.
        for (const link of await ui.slotLinks(page).all()) {
          const box = (await link.boundingBox())!;
          expect(box.x).toBeGreaterThanOrEqual(0);
          expect(box.x + box.width).toBeLessThanOrEqual(321);
        }
      });
    }
  }
});

test.describe("clavier (CA11, CA12)", () => {
  for (const locale of LOCALES) {
    test(`${locale} : langue, flèches, jours libres puis heures, dans l'ordre de lecture, focus visible`, async ({
      page,
      context,
      baseURL,
      browserName,
      isMobile,
    }) => {
      test.skip(isMobile, "clavier : sur ordinateur");
      test.skip(browserName === "webkit", "Safari ne donne pas le focus aux liens par Tab sans réglage");
      const slug = newSlug();
      const target = moroccoDay(2);
      createBookableProfessional({
        slug,
        ranges: EVERY_DAY.filter((range) => range.weekday === target.weekday),
      });
      await useLocale(context, baseURL, locale);
      await page.goto(`/${slug}`);
      await expect(ui.slotLinks(page).first()).toBeVisible();
      const days = await ui
        .dayLinks(page)
        .evaluateAll((links) => links.map((link) => link.getAttribute("href")!));
      const slots = await ui
        .slotLinks(page)
        .evaluateAll((links) => links.map((link) => link.getAttribute("href")!));
      // Autant d'appuis que d'éléments attendus : le nombre de jours libres (4 ou 5) dépend de l'heure du passage
      // (le dernier jour de l'horizon n'a d'heure libre que si l'heure de son créneau est déjà passée aujourd'hui).
      const expectedCount = 2 + days.length + 1 + slots.length;
      const order: string[] = [];
      for (let i = 0; i < expectedCount; i += 1) {
        await page.keyboard.press("Tab");
        order.push(
          await page.evaluate(() => {
            const element = document.activeElement as HTMLElement;
            return element.getAttribute("aria-label") ?? element.getAttribute("href") ?? "";
          }),
        );
      }
      const language = await page
        .getByRole("link", { name: TEXT[locale].otherLanguage })
        .getAttribute("href");
      expect(slots).toHaveLength(8);
      expect(order).toEqual([language, TEXT[locale].previousDays, ...days, TEXT[locale].nextDays, ...slots]);
      const outline = await page.evaluate(() => getComputedStyle(document.activeElement!).outlineStyle);
      expect(outline).not.toBe("none");
    });
  }
});

test.describe("légèreté (CA6)", () => {
  test.skip(({ browserName, isMobile }) => browserName !== "chromium" || !isMobile, "mesure dans Chromium");

  /** ADR 007, complément 2 : 180 Ko pour C1 ; polices ≤ 100 Ko, une seule famille ; affichage ≤ 2,5 s. */
  const JS_BUDGET_BYTES = 180 * 1024;
  const FONT_BUDGET_BYTES = 100 * 1024;
  const LCP_BUDGET_MS = 2_500;

  async function loadAndMeasure(page: Page, path: string) {
    const transfers: Array<Promise<{ type: string; url: string; bytes: number }>> = [];
    page.on("response", (response) => {
      const type = response.request().resourceType();
      transfers.push(
        response
          .request()
          .sizes()
          .then((sizes) => ({ type, url: response.url(), bytes: sizes.responseBodySize })),
      );
    });
    await page.goto(path);
    await page.evaluate(() => document.fonts.ready);
    await page.waitForLoadState("networkidle");
    return Promise.all(transfers);
  }

  for (const slug of ["demo-salma", "demo-karim", "demo-yasmine"]) {
    for (const locale of LOCALES) {
      test(`/${slug} en ${locale} : JavaScript ≤ 180 Ko, une police ≤ 100 Ko, aucune image`, async ({
        page,
        context,
        baseURL,
      }, testInfo) => {
        await useLocale(context, baseURL, locale);
        const transfers = await loadAndMeasure(page, `/${slug}`);
        const total = (type: string) =>
          transfers.filter((item) => item.type === type).reduce((sum, item) => sum + item.bytes, 0);
        const families = await page.evaluate(() =>
          [...document.fonts]
            .filter((face) => face.status === "loaded")
            .map((face) => face.family.replace(/^["']|["']$/g, ""))
            .filter((family) => !family.endsWith(" Fallback")),
        );
        testInfo.annotations.push({
          type: "mesures",
          description: `${slug} ${locale} : JavaScript ${(total("script") / 1024).toFixed(1)} Ko, polices ${(total("font") / 1024).toFixed(1)} Ko (${[...new Set(families)].join(", ")})`,
        });
        expect(total("script")).toBeLessThanOrEqual(JS_BUDGET_BYTES);
        expect(new Set(families).size).toBeLessThanOrEqual(1);
        expect(total("font")).toBeLessThanOrEqual(FONT_BUDGET_BYTES);
        expect(transfers.filter((item) => item.type === "image" || item.type === "media")).toEqual([]);
      });

      test(`/${slug} en ${locale} : affichage principal ≤ 2,5 s en réseau mobile lent simulé`, async ({
        page,
        context,
        baseURL,
      }, testInfo) => {
        await useLocale(context, baseURL, locale);
        // Réglages de Lighthouse « mobile » : 150 ms d'aller-retour, 1,6 Mbit/s, processeur 4 fois plus lent.
        const session = await page.context().newCDPSession(page);
        await session.send("Network.enable");
        await session.send("Network.emulateNetworkConditions", {
          offline: false,
          latency: 150,
          downloadThroughput: (1.6 * 1024 * 1024) / 8,
          uploadThroughput: (750 * 1024) / 8,
        });
        await session.send("Emulation.setCPUThrottlingRate", { rate: 4 });
        await page.goto(`/${slug}`);
        const lcpMs = await page.evaluate(
          () =>
            new Promise<number>((resolve) => {
              new PerformanceObserver((list) => {
                const entries = list.getEntries();
                resolve(entries[entries.length - 1]!.startTime);
              }).observe({ type: "largest-contentful-paint", buffered: true });
            }),
        );
        testInfo.annotations.push({ type: "affichage principal", description: `${Math.round(lcpMs)} ms` });
        expect(lcpMs).toBeLessThanOrEqual(LCP_BUDGET_MS);
      });
    }
  }
});
