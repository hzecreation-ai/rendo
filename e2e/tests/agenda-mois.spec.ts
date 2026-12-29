import { randomUUID } from "node:crypto";
import {
  type Browser,
  type BrowserContext,
  devices,
  expect,
  type Locator,
  type Page,
  test,
} from "@playwright/test";
import {
  addAppointments,
  addWeeklyAvailability,
  createProfessionalProfile,
  type ProfessionalTheme,
  setProfessionalTheme,
  type TestAppointment,
} from "./helpers/database";
import {
  blockingAxeViolations,
  horizontalOverflow,
  signIn,
  uniqueEmail,
  useOwnClientIp,
} from "./helpers/pro-login";

// Ticket 016-c : agenda du professionnel, affichage Mois (maquette p5-agenda, version 2, parties 2.5 et 7 ; ADR 008)
// et mise en service des trois affichages (interrupteur `AGENDA_VIEWS_VISIBLE` allumé, position par défaut, premier
// serveur des tests). Interrupteur éteint : `agenda-jour.spec.ts` (`@views-off`).
// Le Maroc est à GMT toute l'année (depuis le 2026-09-20) : le jour du Maroc est le jour UTC.

const DAY_MS = 86_400_000;
const AGENDA_PATH = "/pro";

const TEXT = {
  fr: {
    prev: "Mois précédent",
    next: "Mois suivant",
    today: "Aujourd'hui",
    viewLabel: "Affichage de l'agenda",
    views: { day: "Jour", week: "Semaine", month: "Mois" },
    openLink: "Votre lien de réservation",
    emptyMonth: "Aucun rendez-vous ce mois-là.",
    countHint: "Sous chaque date\u00A0: le nombre de rendez-vous. Touchez un jour pour le voir.",
    showDay: "Voir ce jour",
    periodLoadFailed: "Cette période n'a pas pu s'afficher. Réessayez dans un instant.",
    retry: "Réessayer",
    navAgenda: "Agenda",
    navLink: "Votre lien",
    homeLink: "Rendo, votre agenda",
    navSettings: "Réglages",
    dayPrev: "Jour précédent",
    weekPrev: "Semaine précédente",
    new: "Nouveau",
  },
  ar: {
    prev: "الشهر السابق",
    next: "الشهر التالي",
    today: "اليوم",
    viewLabel: "طريقة عرض جدول المواعيد",
    views: { day: "يوم", week: "أسبوع", month: "شهر" },
    openLink: "رابط الحجز الخاص بكم",
    emptyMonth: "لا توجد مواعيد في هذا الشهر.",
    countHint: "تحت كل تاريخ: عدد المواعيد. اضغطوا على يوم لعرضه.",
    showDay: "عرض هذا اليوم",
    periodLoadFailed: "تعذّر عرض هذه الفترة. أعيدوا المحاولة بعد قليل.",
    retry: "إعادة المحاولة",
    navAgenda: "جدول المواعيد",
    navLink: "رابطكم",
    homeLink: "روندو، جدول مواعيدكم",
    navSettings: "الإعدادات",
    dayPrev: "اليوم السابق",
    weekPrev: "الأسبوع السابق",
    new: "جديد",
  },
} as const;

type Locale = keyof typeof TEXT;
type View = "day" | "week" | "month";

const THEMES: ProfessionalTheme[] = ["CLAY", "NIGHT_SAFFRON", "INK"];
const LOCALES: Locale[] = ["fr", "ar"];

/** Minuit (UTC = Maroc) d'aujourd'hui. */
function todayStart(): Date {
  return new Date(Math.floor(Date.now() / DAY_MS) * DAY_MS);
}

/** 1er du mois `offset` à partir du mois en cours (0 = ce mois-ci, 1 = le mois prochain). */
function monthStart(offset: number): Date {
  const today = todayStart();
  return new Date(Date.UTC(today.getUTCFullYear(), today.getUTCMonth() + offset, 1));
}

/** Instant du jour `day` (1 à 31) du mois `offset`, à l'heure donnée (heure du Maroc = UTC). */
function md(offset: number, day: number, hour: number, minute = 0): Date {
  const first = monthStart(offset);
  return new Date(Date.UTC(first.getUTCFullYear(), first.getUTCMonth(), day, hour, minute));
}

const isoOf = (date: Date) => date.toISOString().slice(0, 10);

/** Adresse du mois `offset`, ouverte le 15. */
function monthPath(offset: number): string {
  return `${AGENDA_PATH}?view=month&date=${isoOf(md(offset, 15, 0))}`;
}

/** « Décembre 2026 » / « دجنبر 2026 », comme l'écrit l'agenda. */
function monthTitle(date: Date, locale: Locale): string {
  const format = (options: Intl.DateTimeFormatOptions) =>
    new Intl.DateTimeFormat(locale === "ar" ? "ar-MA-u-nu-latn" : "fr", { ...options, timeZone: "UTC" })
      .formatToParts(date)
      .find((part) => part.type !== "literal")!.value;
  const month = format({ month: "long" });
  return `${locale === "fr" ? capitalize(month) : month} ${format({ year: "numeric" })}`;
}

/** « mardi 5 janvier » / « الثلاثاء 5 يناير », comme l'écrit l'agenda. */
function dayLabel(date: Date, locale: Locale): string {
  const parts = new Intl.DateTimeFormat(locale === "ar" ? "ar-MA-u-nu-latn" : "fr", {
    weekday: "long",
    day: "numeric",
    month: "long",
    timeZone: "UTC",
  }).formatToParts(date);
  const part = (type: string) => parts.find((item) => item.type === type)?.value ?? "";
  return `${part("weekday")} ${part("day")} ${part("month")}`;
}

/** Nombre de semaines (lignes) de la grille du mois `offset`, calculé à la main. */
function weekRows(offset: number): number {
  const first = monthStart(offset);
  const days = new Date(Date.UTC(first.getUTCFullYear(), first.getUTCMonth() + 1, 0)).getUTCDate();
  const blanks = (first.getUTCDay() + 6) % 7;
  return Math.ceil((blanks + days) / 7);
}

function daysIn(offset: number): number {
  const first = monthStart(offset);
  return new Date(Date.UTC(first.getUTCFullYear(), first.getUTCMonth() + 1, 0)).getUTCDate();
}

const capitalize = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);

/** Classe du bouton plein (et non `hover:bg-primary-soft` d'un bouton à contour). */
const FILLED = /(^|\s)bg-primary(\s|$)/;

interface AgendaOptions {
  baseURL?: string;
  theme?: ProfessionalTheme;
  locale?: Locale;
  hasSlots?: boolean;
  appointments?: TestAppointment[];
  path?: string;
}

/** Nouveau compte prêt (profil, une plage sauf `hasSlots: false`, rendez-vous), puis l'agenda. Rend l'adresse. */
async function openAgenda(page: Page, options: AgendaOptions = {}): Promise<string> {
  const email = await signIn(page);
  createProfessionalProfile(email, options.theme ?? "CLAY", `e2e-${randomUUID()}`);
  if (options.hasSlots !== false) addWeeklyAvailability(email);
  if (options.appointments?.length) addAppointments(email, options.appointments);
  if (options.locale === "ar") await useLocale(page.context(), options.baseURL, "ar");
  await page.goto(options.path ?? monthPath(1));
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  return email;
}

async function useLocale(context: BrowserContext, baseURL: string | undefined, locale: Locale) {
  await context.addCookies([{ name: "NEXT_LOCALE", value: locale, url: baseURL! }]);
}

const ui = {
  period: (page: Page) => page.getByRole("heading", { level: 2 }),
  grid: (page: Page) => page.locator("table[data-month-grid]"),
  cells: (page: Page) => page.locator("table[data-month-grid] a[data-month-day]"),
  cell: (page: Page, date: Date) => page.locator(`table[data-month-grid] a[data-month-day="${isoOf(date)}"]`),
  list: (page: Page) => page.locator("[data-month-list]"),
  listRows: (page: Page) => page.locator("[data-month-list] a[data-month-day]"),
  emptyCard: (page: Page) => page.locator("[data-empty-period]"),
  banner: (page: Page) => page.locator("[data-new-appointments]"),
  selector: (page: Page, locale: Locale = "fr") =>
    page.getByRole("navigation", { name: TEXT[locale].viewLabel, exact: true }),
  view: (page: Page, view: View, locale: Locale = "fr") =>
    ui.selector(page, locale).getByRole("link", { name: TEXT[locale].views[view], exact: true }),
  openLink: (page: Page, locale: Locale = "fr") =>
    page.getByRole("link", { name: TEXT[locale].openLink, exact: true }),
  prev: (page: Page, locale: Locale = "fr") =>
    page.getByRole("link", { name: TEXT[locale].prev, exact: true }),
  next: (page: Page, locale: Locale = "fr") =>
    page.getByRole("link", { name: TEXT[locale].next, exact: true }),
  today: (page: Page, locale: Locale = "fr") =>
    page.getByRole("link", { name: TEXT[locale].today, exact: true }),
};

/** Page hydratée : les effets du premier rendu ont tourné (voir `agenda-jour.spec.ts`). */
async function waitForHydration(page: Page) {
  await expect
    .poll(() => page.evaluate(() => document.documentElement.style.getPropertyValue("--pro-tab-bar-height")))
    .not.toBe("");
}

/** Demande une mise à jour tout de suite (comme un retour sur l'onglet) au lieu d'attendre 30 s. */
async function triggerUpdate(page: Page) {
  await page.evaluate(() => document.dispatchEvent(new Event("visibilitychange")));
}

async function box(locator: Locator) {
  const value = await locator.boundingBox();
  expect(value).not.toBeNull();
  return value!;
}

/** Entièrement visible sans défiler (dans la fenêtre au chargement). */
async function expectAboveTheFold(page: Page, locator: Locator, label: string) {
  const { y, height } = await box(locator);
  const viewport = page.viewportSize()!;
  expect(y + height, label).toBeLessThanOrEqual(viewport.height);
}

async function agendaViewCookie(context: BrowserContext): Promise<string | undefined> {
  return (await context.cookies()).find((cookie) => cookie.name === "agendaView")?.value;
}

/**
 * Un autre appareil du même professionnel, un ordinateur : la session copiée, sans le choix d'affichage du premier
 * (deux contextes de navigateur = deux appareils, cookies séparés).
 */
async function otherComputer(browser: Browser, from: BrowserContext, baseURL: string | undefined) {
  const { viewport, userAgent, deviceScaleFactor, isMobile, hasTouch } = devices["Desktop Chrome"];
  const context = await browser.newContext({
    viewport,
    userAgent,
    deviceScaleFactor,
    isMobile,
    hasTouch,
    baseURL,
  });
  await context.addCookies((await from.cookies()).filter((cookie) => cookie.name !== "agendaView"));
  const page = await context.newPage();
  await useOwnClientIp(page);
  return { context, page };
}

// Plusieurs tests ouvrent deux ou trois comptes (connexion par code) : délai plus long que les 30 s par défaut.
test.describe.configure({ timeout: 120_000 });

test.beforeEach(async ({ page }) => {
  await useOwnClientIp(page);
});

/**
 * Jeu de données du mois prochain, compté à la main. Calculé à chaque test, comme les adresses du mois : figé au
 * chargement du fichier, il tombait dans le mauvais mois si minuit du dernier jour du mois passait entre-temps (BUG-023).
 */
const nextMonthData = (): TestAppointment[] => [
  { name: "Omar Kettani", startsAt: md(1, 5, 9), status: "CONFIRMED" },
  { name: "Salma Bennani", startsAt: md(1, 5, 11) },
  { name: "Youssef El Idrissi", startsAt: md(1, 5, 16), mode: "IN_PERSON" },
  { name: "Annulé client", startsAt: md(1, 5, 17), status: "CANCELLED", cancelledBy: "CLIENT" },
  { name: "Annulé seul", startsAt: md(1, 12, 10), status: "CANCELLED", cancelledBy: "PROFESSIONAL" },
  { name: "Imane Chraibi", startsAt: md(1, 20, 23, 30) },
];
/** Attendu : le 5 → 3 (l'annulé ne compte pas), le 12 → rien (seul un annulé), le 20 → 1. */

test.describe("agenda, affichage Mois : grille (ordinateur)", () => {
  test.beforeEach(async ({ isMobile }) => {
    test.skip(isMobile, "grille avec « N rendez-vous » : sur ordinateur");
  });

  test("titre, tableau titré par le h2, en-têtes, cases du mois, nombres non annulés, cases hors du mois vides", async ({
    page,
  }) => {
    await openAgenda(page, { appointments: nextMonthData() });
    const title = monthTitle(monthStart(1), "fr");
    await expect(ui.period(page)).toHaveText(title);
    await expect(ui.grid(page)).toBeVisible();
    await expect(ui.list(page)).toBeHidden();
    // Tableau titré par le titre de la période.
    await expect(page.getByRole("table", { name: title })).toBeVisible();
    // Sept en-têtes de colonnes, du lundi au dimanche, nom entier écrit sur ordinateur.
    await expect(page.getByRole("columnheader")).toHaveText(
      ["lundi", "mardi", "mercredi", "jeudi", "vendredi", "samedi", "dimanche"],
      { useInnerText: true },
    );
    await expect(ui.grid(page).locator("th[scope=col]")).toHaveCount(7);
    // Lignes et cases : un lien par jour du mois, rien dans les cases hors du mois.
    await expect(ui.grid(page).locator("tbody tr")).toHaveCount(weekRows(1));
    await expect(ui.cells(page)).toHaveCount(daysIn(1));
    const blankCells = weekRows(1) * 7 - daysIn(1);
    await expect(ui.grid(page).locator("tbody td:not(:has(a))")).toHaveCount(blankCells);

    const fifth = ui.cell(page, md(1, 5, 0));
    await expect(fifth).toContainText("3 rendez-vous");
    await expect(fifth).toHaveAccessibleName(`${capitalize(dayLabel(md(1, 5, 0), "fr"))}, 3 rendez-vous`);
    await expect(fifth).toHaveAttribute("href", `/pro?view=day&date=${isoOf(md(1, 5, 0))}`);
    const twelfth = ui.cell(page, md(1, 12, 0));
    await expect(twelfth.locator("[data-month-count]")).toHaveCount(0);
    await expect(twelfth).toHaveAccessibleName(
      `${capitalize(dayLabel(md(1, 12, 0), "fr"))}, aucun rendez-vous`,
    );
    await expect(ui.cell(page, md(1, 20, 0))).toContainText("1 rendez-vous");
    await expect(ui.grid(page).locator("[data-month-count]")).toHaveCount(2);
    // Sur ordinateur, ni la phrase d'aide du téléphone ni noms de clients.
    await expect(page.getByText(TEXT.fr.countHint)).toBeHidden();
    await expect(page.getByText("Omar Kettani")).toHaveCount(0);
    // Aucune mention de fuseau.
    await expect(page.locator("body")).not.toContainText(/GMT|heure du Maroc|fuseau/i);
  });

  test("flèches et « Aujourd'hui » : mois suivant, précédent, retour au mois en cours ; ?date= ouvre son mois", async ({
    page,
    browserName,
  }) => {
    await openAgenda(page, {
      path: `${AGENDA_PATH}?view=month&date=${isoOf(md(1, 28, 0))}`,
      // Un rendez-vous plus tard : l'agenda n'est pas vide, chaque mois montre sa grille.
      appointments: [{ name: "Plus tard", startsAt: md(4, 3, 10) }],
    });
    await expect(ui.period(page)).toHaveText(monthTitle(monthStart(1), "fr"));
    await waitForHydration(page);
    await ui.next(page).click();
    await expect(page).toHaveURL(new RegExp(`/pro\\?view=month&date=${isoOf(md(2, 28, 0))}$`));
    await expect(ui.period(page)).toHaveText(monthTitle(monthStart(2), "fr"));
    if (browserName !== "webkit") await expect(ui.next(page)).toBeFocused();
    await ui.prev(page).click();
    await ui.prev(page).click();
    await expect(ui.period(page)).toHaveText(monthTitle(monthStart(0), "fr"));
    await ui.prev(page).click();
    await expect(ui.period(page)).toHaveText(monthTitle(monthStart(-1), "fr"));
    await ui.today(page).click();
    await expect(page).toHaveURL(/\/pro\?view=month$/);
    await expect(ui.period(page)).toHaveText(monthTitle(monthStart(0), "fr"));
    // Aujourd'hui : case entourée, `aria-current="date"`, nom lu « Aujourd'hui, … ».
    const today = ui.cell(page, todayStart());
    await expect(today).toHaveAttribute("aria-current", "date");
    await expect(today).toHaveAccessibleName(
      `Aujourd'hui, ${dayLabel(todayStart(), "fr")}, aucun rendez-vous`,
    );
    await expect(ui.grid(page).locator('[aria-current="date"]')).toHaveCount(1);
  });

  test("mois passé : rendez-vous passés comptés, annulés exclus, numéros pâles", async ({ page }) => {
    await openAgenda(page, {
      path: monthPath(-1),
      appointments: [
        { name: "Passé un", startsAt: md(-1, 10, 9), status: "CONFIRMED" },
        { name: "Passé deux", startsAt: md(-1, 10, 10) },
        { name: "Passé annulé", startsAt: md(-1, 10, 11), status: "CANCELLED", cancelledBy: "CLIENT" },
      ],
    });
    const tenth = ui.cell(page, md(-1, 10, 0));
    await expect(tenth).toContainText("2 rendez-vous");
    await expect(tenth.locator("span[aria-hidden]").first()).toHaveClass(/text-text-muted/);
  });

  test("case du mois → affichage Jour à cette date, sans changer l'affichage retenu (S-034)", async ({
    page,
    context,
  }) => {
    await openAgenda(page, { appointments: nextMonthData() });
    await waitForHydration(page);
    expect(await agendaViewCookie(context)).toBeUndefined();
    await ui.cell(page, md(1, 5, 0)).click();
    await expect(page).toHaveURL(new RegExp(`/pro\\?view=day&date=${isoOf(md(1, 5, 0))}$`));
    await expect(ui.period(page)).toContainText(capitalize(dayLabel(md(1, 5, 0), "fr")));
    await expect(page.locator("a[data-appointment-id]")).toHaveCount(4);
    await expect(ui.view(page, "day")).toHaveAttribute("aria-current", "true");
    expect(await agendaViewCookie(context)).toBeUndefined();
    // Rouvrir l'agenda sur cet ordinateur : toujours la semaine (rien n'a été choisi au sélecteur).
    await page.goto(AGENDA_PATH);
    await expect(ui.view(page, "week")).toHaveAttribute("aria-current", "true");
  });

  test("mois vide : grille sans nombres, « Aucun rendez-vous ce mois-là. », prochain rendez-vous et « Voir ce jour »", async ({
    page,
    context,
  }) => {
    await openAgenda(page, {
      appointments: [{ name: "Plus tard", startsAt: md(3, 8, 10) }],
    });
    await expect(ui.grid(page)).toBeVisible();
    await expect(ui.grid(page).locator("[data-month-count]")).toHaveCount(0);
    await expect(ui.emptyCard(page)).toContainText(TEXT.fr.emptyMonth);
    await expect(ui.emptyCard(page)).toContainText(
      `Prochain rendez-vous\u00A0: ${dayLabel(md(3, 8, 0), "fr")}`,
    );
    // La carte est sous la grille.
    expect((await box(ui.emptyCard(page))).y).toBeGreaterThan((await box(ui.grid(page))).y);
    await waitForHydration(page);
    await page.getByRole("link", { name: TEXT.fr.showDay }).click();
    await expect(page).toHaveURL(new RegExp(`/pro\\?view=day&date=${isoOf(md(3, 8, 0))}$`));
    expect(await agendaViewCookie(context)).toBeUndefined();
  });

  test("mise à jour : le nombre du jour change sans recharger, sans « Nouveau » ; hors du mois, l'encadré", async ({
    page,
  }) => {
    const email = await openAgenda(page, { appointments: nextMonthData() });
    await waitForHydration(page);
    await page.evaluate(() => ((window as unknown as { __kept: boolean }).__kept = true));
    addAppointments(email, [{ name: "Nouvelle cliente", startsAt: md(1, 5, 18) }]);
    await triggerUpdate(page);
    await expect(ui.cell(page, md(1, 5, 0))).toContainText("4 rendez-vous");
    await expect(ui.grid(page)).not.toContainText(TEXT.fr.new);
    await expect(
      page.getByRole("status").filter({ hasText: "Nouveau rendez-vous\u00A0: Nouvelle cliente" }),
    ).toHaveCount(1);
    await expect(ui.banner(page)).toHaveCount(0);
    // Un nouveau rendez-vous hors du mois affiché : l'encadré du 016-a.
    addAppointments(email, [{ name: "Hors du mois", startsAt: md(2, 3, 10) }]);
    await triggerUpdate(page);
    await expect(ui.banner(page)).toContainText("Hors du mois");
    expect(await page.evaluate(() => (window as unknown as { __kept?: boolean }).__kept)).toBe(true);
  });

  test("hors ligne : changer de mois → « Cette période n'a pas pu s'afficher » et « Réessayer »", async ({
    page,
    context,
  }) => {
    await openAgenda(page, { appointments: nextMonthData() });
    await waitForHydration(page);
    await context.setOffline(true);
    await ui.next(page).click();
    await expect(page.getByRole("alert").filter({ hasText: TEXT.fr.periodLoadFailed })).toBeVisible();
    const retry = page.getByRole("button", { name: TEXT.fr.retry });
    await expect(retry).not.toHaveClass(FILLED);
    await expect(ui.selector(page)).toBeVisible();
    await context.setOffline(false);
    await retry.click();
    await expect(ui.period(page)).toHaveText(monthTitle(monthStart(2), "fr"));
    await expect(ui.grid(page)).toBeVisible();
  });

  test("clavier : menu, lien, Jour / Semaine / Mois, Aujourd'hui, flèches, puis une case par jour ; Entrée ouvre", async ({
    page,
    browserName,
  }) => {
    test.skip(browserName === "webkit", "Safari ne donne pas le focus aux liens par Tab sans réglage");
    const t = TEXT.fr;
    await openAgenda(page, { appointments: nextMonthData() });
    await waitForHydration(page);
    const order = [
      page.getByRole("link", { name: t.homeLink }),
      page.getByRole("link", { name: t.navAgenda, exact: true }),
      // Entrée « Clients » du menu (ticket 019).
      page.getByRole("link", { name: "Clients", exact: true }),
      page.getByRole("link", { name: t.navLink, exact: true }),
      page.getByRole("link", { name: t.navSettings, exact: true }),
      // Nom en bas du menu de côté, vers « Votre compte » (ticket 034).
      page.getByRole("link", { name: /, votre compte$/ }),
      ui.openLink(page),
      ui.view(page, "day"),
      ui.view(page, "week"),
      ui.view(page, "month"),
      ui.today(page),
      ui.prev(page),
      ui.next(page),
      ui.cell(page, md(1, 1, 0)),
      ui.cell(page, md(1, 2, 0)),
    ];
    for (const element of order) {
      await page.keyboard.press("Tab");
      await expect(element).toBeFocused();
    }
    // Une case par jour (au plus 31 arrêts), pas de flèches du clavier dans la grille.
    for (let day = 3; day <= daysIn(1); day += 1) await page.keyboard.press("Tab");
    await expect(ui.cell(page, md(1, daysIn(1), 0))).toBeFocused();
    await page.keyboard.press("Shift+Tab");
    await expect(ui.cell(page, md(1, daysIn(1) - 1, 0))).toBeFocused();
    await page.keyboard.press("Enter");
    await expect(page).toHaveURL(new RegExp(`/pro\\?view=day&date=${isoOf(md(1, daysIn(1) - 1, 0))}$`));
  });

  test("lignes : février de 4 semaines, mois de 5 et de 6 semaines ; 30 rendez-vous un jour", async ({
    page,
  }) => {
    const many: TestAppointment[] = Array.from({ length: 30 }, (_, index) => ({
      name: `Client ${index + 1}`,
      startsAt: new Date(Date.UTC(2027, 7, 10, 7, index * 20)),
      durationMin: 15,
    }));
    // Un rendez-vous très lointain : l'agenda n'est jamais « vide », quelle que soit la date du test.
    many.push({ name: "Très loin", startsAt: new Date(Date.UTC(2098, 0, 5, 9)) });
    await openAgenda(page, { path: `${AGENDA_PATH}?view=month&date=2027-02-10`, appointments: many });
    const rows = ui.grid(page).locator("tbody tr");
    await expect(ui.period(page)).toHaveText("Février 2027");
    await expect(rows).toHaveCount(4);
    await expect(ui.cells(page)).toHaveCount(28);
    await page.goto(`${AGENDA_PATH}?view=month&date=2028-02-01`);
    await expect(ui.cells(page)).toHaveCount(29);
    await page.goto(`${AGENDA_PATH}?view=month&date=2026-12-17`);
    await expect(rows).toHaveCount(5);
    await expect(ui.cells(page)).toHaveCount(31);
    await page.goto(`${AGENDA_PATH}?view=month&date=2027-08-31`);
    await expect(rows).toHaveCount(6);
    const tenth = ui.grid(page).locator('a[data-month-day="2027-08-10"]');
    await expect(tenth).toContainText("30 rendez-vous");
    expect(await horizontalOverflow(page)).toBeLessThanOrEqual(0);
  });

  // Décision du PO du 2026-12-16 (CA4 et CA13 corrigés) : sur ordinateur à 200 %, la zone fait encore plus de
  // 21 em ; le mois reste en grille, forme courte (« 3 ») avec la phrase d'aide, sans texte coupé ni défilement de
  // côté. Thème Nuit et safran (police la plus large, ADR 007). Ajouté à la passe revue + QA.
  for (const locale of LOCALES) {
    test(`${locale} : à 1280 px et police à 200 %, toujours la grille, « 30 » tient, rien de coupé`, async ({
      page,
      baseURL,
    }) => {
      const thirty: TestAppointment[] = Array.from({ length: 30 }, (_, index) => ({
        name: `Client ${index + 1}`,
        startsAt: new Date(md(1, 10, 7).getTime() + index * 20 * 60_000),
        durationMin: 15,
      }));
      await page.setViewportSize({ width: 1280, height: 720 });
      await openAgenda(page, {
        baseURL,
        locale,
        theme: "NIGHT_SAFFRON",
        appointments: [...nextMonthData(), ...thirty],
      });
      await page.addStyleTag({ content: "html { font-size: 200% !important; }" });
      await expect(ui.grid(page)).toBeVisible();
      await expect(ui.list(page)).toBeHidden();
      await expect(ui.cells(page)).toHaveCount(daysIn(1));
      const tenth = ui.cell(page, md(1, 10, 0));
      await expect(tenth.locator("[data-month-count]")).toHaveText("30", { useInnerText: true });
      await expect(ui.cell(page, md(1, 5, 0)).locator("[data-month-count]")).toHaveText("3", {
        useInnerText: true,
      });
      await expect(ui.cell(page, md(1, 5, 0))).toHaveAccessibleName(
        locale === "fr"
          ? `${capitalize(dayLabel(md(1, 5, 0), "fr"))}, 3 rendez-vous`
          : `${dayLabel(md(1, 5, 0), "ar")}، 3 مواعيد`,
      );
      await expect(page.getByText(TEXT[locale].countHint)).toBeVisible();
      // Chaque case garde au moins 48 px, et son numéro et son nombre y tiennent sans être coupés.
      for (const cell of await ui.cells(page).all()) {
        const cellBox = await box(cell);
        expect(cellBox.width).toBeGreaterThanOrEqual(48);
        expect(cellBox.height).toBeGreaterThanOrEqual(48);
        const isClipped = await cell.evaluate((element) =>
          // Le nom lu (`sr-only`) est coupé exprès : seuls les textes affichés comptent.
          [element, ...element.querySelectorAll("span:not(.sr-only)")].some(
            (item) => item.scrollWidth > item.clientWidth + 1 && getComputedStyle(item).display !== "inline",
          ),
        );
        expect(isClipped, (await cell.getAttribute("data-month-day")) ?? "").toBe(false);
      }
      const countBox = await box(tenth.locator("[data-month-count]"));
      const tenthBox = await box(tenth);
      expect(countBox.x).toBeGreaterThanOrEqual(tenthBox.x - 0.5);
      expect(countBox.x + countBox.width).toBeLessThanOrEqual(tenthBox.x + tenthBox.width + 0.5);
      expect(await horizontalOverflow(page)).toBeLessThanOrEqual(0);
    });
  }
});

test.describe("agenda, affichage Mois : téléphone", () => {
  test.beforeEach(async ({ isMobile }) => {
    test.skip(!isMobile, "téléphone");
  });

  for (const locale of LOCALES) {
    test(`${locale} : à 360 px, grille d'un bord à l'autre, cases ≥ 48 × 48 px, « 3 » et la phrase d'aide`, async ({
      page,
      baseURL,
    }) => {
      await page.setViewportSize({ width: 360, height: 640 });
      await openAgenda(page, { baseURL, locale, appointments: nextMonthData() });
      const t = TEXT[locale];
      await expect(ui.grid(page)).toBeVisible();
      await expect(ui.list(page)).toBeHidden();
      const grid = await box(ui.grid(page));
      expect(grid.x).toBeLessThanOrEqual(0.5);
      expect(grid.width).toBeGreaterThanOrEqual(359);
      for (const cell of await ui.cells(page).all()) {
        const { width, height } = await box(cell);
        expect(width).toBeGreaterThanOrEqual(48);
        expect(height).toBeGreaterThanOrEqual(48);
      }
      const fifth = ui.cell(page, md(1, 5, 0));
      await expect(fifth.locator("[data-month-count]")).toHaveText("3", { useInnerText: true });
      await expect(fifth).toHaveAccessibleName(
        locale === "fr"
          ? `${capitalize(dayLabel(md(1, 5, 0), "fr"))}, 3 rendez-vous`
          : `${dayLabel(md(1, 5, 0), "ar")}، 3 مواعيد`,
      );
      await expect(page.getByText(t.countHint)).toBeVisible();
      // En-têtes : nom court écrit, nom entier lu.
      const firstHeader = page.getByRole("columnheader").first();
      await expect(firstHeader).toHaveAccessibleName(locale === "fr" ? "lundi" : "الاثنين");
      await expect(firstHeader.locator("[aria-hidden]")).toHaveText(locale === "fr" ? "lun." : "ن");
      expect(await horizontalOverflow(page)).toBeLessThanOrEqual(0);
    });

    test(`${locale} : à 320 px et à 200 %, le mois en liste des jours qui ont des rendez-vous`, async ({
      page,
      baseURL,
    }) => {
      await page.setViewportSize({ width: 320, height: 640 });
      await openAgenda(page, { baseURL, locale, theme: "INK", appointments: nextMonthData() });
      await expect(ui.grid(page)).toBeHidden();
      await expect(ui.listRows(page)).toHaveCount(2);
      const fifthDay = md(1, 5, 0);
      const weekday = new Intl.DateTimeFormat(locale === "ar" ? "ar-MA-u-nu-latn" : "fr", {
        weekday: "long",
        timeZone: "UTC",
      }).format(fifthDay);
      await expect(ui.listRows(page).first()).toHaveText(
        locale === "fr" ? `${capitalize(weekday)} 5 · 3 rendez-vous` : `${weekday} 5 · 3 مواعيد`,
      );
      await expect(ui.listRows(page).first()).toHaveAttribute(
        "href",
        `/pro?view=day&date=${isoOf(fifthDay)}`,
      );
      expect(await horizontalOverflow(page)).toBeLessThanOrEqual(0);
      // Police à 200 % sur un téléphone plus large : toujours la liste, rien de coupé.
      await page.setViewportSize({ width: 412, height: 800 });
      await page.addStyleTag({ content: "html { font-size: 200% !important; }" });
      await expect(ui.grid(page)).toBeHidden();
      await expect(ui.listRows(page)).toHaveCount(2);
      for (const row of await ui.listRows(page).all()) {
        const isClipped = await row.evaluate((element) => element.scrollWidth > element.clientWidth + 1);
        expect(isClipped).toBe(false);
      }
      expect(await horizontalOverflow(page)).toBeLessThanOrEqual(0);
      // Le sélecteur reste visible et chaque choix garde 48 px.
      for (const view of ["day", "week", "month"] as const) {
        expect((await box(ui.view(page, view, locale))).height).toBeGreaterThanOrEqual(48);
      }
      await ui.listRows(page).first().click();
      await expect(page).toHaveURL(new RegExp(`/pro\\?view=day&date=${isoOf(fifthDay)}$`));
    });
  }
});

test.describe("agenda : mise en service des trois affichages (interrupteur allumé)", () => {
  for (const locale of LOCALES) {
    test(`${locale} : sélecteur visible sans défiler à 360 × 640 et 1280 × 720, vrais liens, jamais un bouton plein`, async ({
      page,
      baseURL,
      isMobile,
    }) => {
      await page.setViewportSize(isMobile ? { width: 360, height: 640 } : { width: 1280, height: 720 });
      await openAgenda(page, {
        baseURL,
        locale,
        path: AGENDA_PATH,
        appointments: [{ name: "Omar Kettani", startsAt: md(1, 5, 9) }],
      });
      const t = TEXT[locale];
      const selector = ui.selector(page, locale);
      await expect(selector).toBeVisible();
      await expect(selector.getByRole("link")).toHaveText([t.views.day, t.views.week, t.views.month]);
      for (const view of ["day", "week", "month"] as const) {
        const link = ui.view(page, view, locale);
        await expectAboveTheFold(page, link, `${locale} ${view}`);
        await expect(link).not.toHaveClass(FILLED);
        expect((await box(link)).height).toBeGreaterThanOrEqual(48);
        await expect(link).toHaveAttribute(
          "href",
          new RegExp(`^/api/pro/agenda/affichage\\?view=${view}&date=`),
        );
      }
      // Ouverture : Jour sur téléphone, Semaine sur ordinateur (S-034).
      const opening: View = isMobile ? "day" : "week";
      await expect(ui.view(page, opening, locale)).toHaveAttribute("aria-current", "true");
      await expect(selector.locator('[aria-current="true"]')).toHaveCount(1);
      // Le bouton du lien, visible sans défiler, dans les trois affichages ; aucune mention de fuseau.
      for (const view of ["day", "week", "month"] as const) {
        await page.goto(`${AGENDA_PATH}?view=${view}`);
        await expectAboveTheFold(page, ui.openLink(page, locale), `${locale} lien ${view}`);
        await expectAboveTheFold(page, ui.view(page, view, locale), `${locale} sélecteur ${view}`);
        await expect(page.locator("body")).not.toContainText(/GMT|heure du Maroc|fuseau|توقيت/i);
      }
    });
  }

  test("ouverture selon l'appareil, puis mémoire par appareil : un autre appareil garde la sienne", async ({
    page,
    context,
    browser,
    baseURL,
    isMobile,
  }) => {
    await openAgenda(page, { path: AGENDA_PATH });
    const opening: View = isMobile ? "day" : "week";
    await expect(ui.view(page, opening)).toHaveAttribute("aria-current", "true");
    await waitForHydration(page);
    // Choix « Mois » au sélecteur : retenu sur cet appareil. Aucune attente avant de rouvrir l'agenda, comme un
    // professionnel pressé : la page n'est plus relue après le choix, rien ne ramène à l'ancienne adresse (BUG-060).
    await ui.view(page, "month").click();
    await expect(page).toHaveURL(/\/pro\?view=month&date=/);
    await expect(ui.view(page, "month")).toHaveAttribute("aria-current", "true");
    await expect.poll(() => agendaViewCookie(context)).toBe("month");
    // Nouvelle ouverture sur le même appareil : le mois, à la période d'aujourd'hui.
    await page.goto(AGENDA_PATH);
    await expect(ui.view(page, "month")).toHaveAttribute("aria-current", "true");
    await expect(ui.period(page)).toHaveText(monthTitle(monthStart(0), "fr"));
    // Un autre appareil (autre navigateur, même compte) n'a rien retenu : il s'ouvre selon sa classe.
    const other = await otherComputer(browser, context, baseURL);
    await other.page.goto(AGENDA_PATH);
    await expect(ui.view(other.page, "week")).toHaveAttribute("aria-current", "true");
    expect(await agendaViewCookie(other.context)).toBeUndefined();
    await other.context.close();
  });

  // BUG-060 : la page entière était relue après chaque choix ; quitter l'agenda à ce moment ramenait dessus.
  test("choix de l'affichage : retenu sans relire la page entière en arrière-plan", async ({
    page,
    context,
    isMobile,
  }) => {
    await openAgenda(page, { path: AGENDA_PATH });
    const opening: View = isMobile ? "day" : "week";
    await expect(ui.view(page, opening)).toHaveAttribute("aria-current", "true");
    await waitForHydration(page);
    const pageReads: string[] = [];
    page.on("request", (request) => {
      const headers = request.headers();
      const isAgendaPage = new URL(request.url()).pathname === AGENDA_PATH;
      if (isAgendaPage && "rsc" in headers && !("next-router-prefetch" in headers))
        pageReads.push(request.url());
    });
    await ui.view(page, "month").click();
    await expect.poll(() => agendaViewCookie(context)).toBe("month");
    await expect(ui.period(page)).toHaveText(monthTitle(monthStart(0), "fr"));
    await ui.next(page).click();
    await expect(ui.period(page)).toHaveText(monthTitle(monthStart(1), "fr"));
    await ui.view(page, "day").click();
    await expect.poll(() => agendaViewCookie(context)).toBe("day");
    await expect(ui.view(page, "day")).toHaveAttribute("aria-current", "true");
    expect(pageReads).toEqual([]);
  });

  test("choix de l'affichage : retenu en quittant la page aussitôt, et au retour par le menu", async ({
    page,
    context,
  }) => {
    await openAgenda(page, { path: AGENDA_PATH });
    await waitForHydration(page);
    // Un lien suivi dans la foulée du choix, sans rien attendre.
    await page.evaluate(() => {
      document.querySelector<HTMLElement>('a[href*="affichage?view=month"]')!.click();
      location.assign("/pro/clients");
    });
    await expect(page).toHaveURL(/\/pro\/clients$/);
    await expect.poll(() => agendaViewCookie(context)).toBe("month");
    await page.getByRole("link", { name: "Agenda", exact: true }).click();
    await expect(ui.view(page, "month")).toHaveAttribute("aria-current", "true");
    // Le choix fait pendant la visite vaut aussi pour les pages déjà vues, gardées par le navigateur.
    await waitForHydration(page);
    await ui.view(page, "day").click();
    await expect.poll(() => agendaViewCookie(context)).toBe("day");
    await page.getByRole("link", { name: "Clients", exact: true }).click();
    await expect(page).toHaveURL(/\/pro\/clients$/);
    await page.getByRole("link", { name: "Agenda", exact: true }).click();
    await expect(ui.view(page, "day")).toHaveAttribute("aria-current", "true");
  });

  test("affichage Jour, interrupteur allumé : flèches et « Aujourd'hui » gardent ?view=day", async ({
    page,
  }) => {
    await openAgenda(page, {
      path: `${AGENDA_PATH}?view=day`,
      appointments: [{ name: "Omar Kettani", startsAt: md(1, 5, 9) }],
    });
    const prev = page.getByRole("link", { name: TEXT.fr.dayPrev, exact: true });
    await expect(prev).toHaveAttribute(
      "href",
      `/pro?view=day&date=${isoOf(new Date(todayStart().getTime() - DAY_MS))}`,
    );
    await expect(ui.today(page)).toHaveAttribute("href", "/pro?view=day");
    await waitForHydration(page);
    await ui.view(page, "week").click();
    await expect(page.getByRole("link", { name: TEXT.fr.weekPrev, exact: true })).toBeVisible();
    await expect(page).toHaveURL(new RegExp(`/pro\\?view=week&date=${isoOf(todayStart())}$`));
  });
});

test.describe("agenda : sélecteur sans JavaScript", () => {
  test.use({ javaScriptEnabled: false });

  test("les trois liens marchent sans JavaScript et le choix est retenu", async ({ page, baseURL }) => {
    // Connexion avec JavaScript (formulaire de code), puis la session dans un navigateur sans JavaScript.
    const browser = page.context().browser()!;
    const withScripts = await browser.newContext({ baseURL });
    const scriptPage = await withScripts.newPage();
    await useOwnClientIp(scriptPage);
    const email = await signIn(scriptPage, uniqueEmail());
    createProfessionalProfile(email, "CLAY", `e2e-${randomUUID()}`);
    addWeeklyAvailability(email);
    addAppointments(email, nextMonthData());
    await page.context().addCookies(await withScripts.cookies());
    await withScripts.close();

    await page.goto(monthPath(1));
    await ui.view(page, "week").click();
    await expect(page).toHaveURL(new RegExp(`/pro\\?view=week&date=${isoOf(md(1, 15, 0))}$`));
    await expect(ui.view(page, "week")).toHaveAttribute("aria-current", "true");
    expect(await agendaViewCookie(page.context())).toBe("week");
    await ui.view(page, "month").click();
    await expect(page).toHaveURL(new RegExp(`/pro\\?view=month&date=${isoOf(md(1, 15, 0))}$`));
    await expect(ui.cell(page, md(1, 5, 0))).toBeVisible();
    // Une case du mois : l'affichage Jour, sans changer le choix retenu.
    await ui.cell(page, md(1, 5, 0)).click();
    await expect(page).toHaveURL(new RegExp(`/pro\\?view=day&date=${isoOf(md(1, 5, 0))}$`));
    expect(await agendaViewCookie(page.context())).toBe("month");
    await page.goto(AGENDA_PATH);
    await expect(ui.view(page, "month")).toHaveAttribute("aria-current", "true");
  });
});

test.describe("agenda : accessibilité des trois affichages", () => {
  test.describe.configure({ timeout: 300_000 });

  // Un test par thème : 20 écrans chacun, 60 en tout (BUG-049).
  for (const theme of THEMES) {
    test(`${theme} : axe sans violation critique ou sérieuse, fr et ar, trois affichages et deux états vides`, async ({
      page,
      browser,
      baseURL,
    }) => {
      // Trois professionnels, chacun dans son navigateur : avec rendez-vous, agenda vide, sans créneaux.
      const withAppointments = await openAgenda(page, {
        path: AGENDA_PATH,
        appointments: [
          { name: "Omar Kettani", startsAt: new Date(todayStart().getTime() + 23 * 3_600_000) },
          ...nextMonthData(),
        ],
      });
      const others: { email: string; page: Page; context: BrowserContext; check: Locator }[] = [];
      for (const hasSlots of [true, false]) {
        const context = await browser.newContext({ baseURL });
        const otherPage = await context.newPage();
        await useOwnClientIp(otherPage);
        const email = await openAgenda(otherPage, { hasSlots, path: AGENDA_PATH });
        others.push({
          email,
          page: otherPage,
          context,
          // Carte de l'agenda vide ou « sans créneaux » (titre h3), dans les trois affichages.
          check: otherPage.locator("main h3"),
        });
      }
      const failures: string[] = [];
      let screenCount = 0;
      const checkScreen = async (target: Page, name: string) => {
        screenCount += 1;
        for (const violation of await blockingAxeViolations(target)) failures.push(`${name} : ${violation}`);
      };
      setProfessionalTheme(withAppointments, theme);
      for (const other of others) setProfessionalTheme(other.email, theme);
      for (const locale of LOCALES) {
        await useLocale(page.context(), baseURL, locale);
        for (const view of ["day", "week", "month"] as const) {
          await page.goto(`${AGENDA_PATH}?view=${view}`);
          await expect(ui.view(page, view, locale)).toHaveAttribute("aria-current", "true");
          await checkScreen(page, `${locale} ${view}`);
        }
        // Le mois prochain, avec ses nombres.
        await page.goto(monthPath(1));
        await expect(ui.cell(page, md(1, 5, 0))).toBeVisible();
        await checkScreen(page, `${locale} mois avec nombres`);
        for (const [index, other] of others.entries()) {
          await useLocale(other.context, baseURL, locale);
          for (const view of ["day", "week", "month"] as const) {
            await other.page.goto(`${AGENDA_PATH}?view=${view}`);
            await expect(other.check).toBeVisible();
            await checkScreen(
              other.page,
              `${locale} ${view} ${index === 0 ? "agenda vide" : "sans créneaux"}`,
            );
          }
        }
      }
      for (const other of others) await other.context.close();
      expect(failures).toEqual([]);
      expect(screenCount).toBe(20);
    });
  }
});
