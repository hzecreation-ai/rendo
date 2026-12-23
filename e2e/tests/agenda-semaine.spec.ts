import { randomUUID } from "node:crypto";
import { expect, type Locator, type Page, test } from "@playwright/test";
import {
  addAppointments,
  addWeeklyAvailability,
  createProfessionalProfile,
  type ProfessionalTheme,
  type TestAppointment,
} from "./helpers/database";
import { blockingAxeViolations, horizontalOverflow, signIn, useOwnClientIp } from "./helpers/pro-login";

// Ticket 016-b : agenda du professionnel, affichage Semaine (écran P5 ; maquette p5-agenda, version 2, partie 2.4 ;
// ADR 008). Interrupteur `AGENDA_VIEWS_VISIBLE` allumé, sa position par défaut depuis le 016-c (premier serveur des
// tests). Interrupteur éteint, la semaine reste inaccessible : test « interrupteur éteint » de `agenda-jour.spec.ts`.
// Le Maroc est à GMT toute l'année (depuis le 2026-09-20) : le jour du Maroc est le jour UTC.

const DAY_MS = 86_400_000;
const AGENDA_PATH = "/pro";

const TEXT = {
  fr: {
    prev: "Semaine précédente",
    next: "Semaine suivante",
    today: "Aujourd'hui",
    emptyWeek: "Aucun rendez-vous cette semaine-là.",
    noAppointmentShort: "Aucun rendez-vous",
    showDay: "Voir ce jour",
    periodLoadFailed: "Cette période n'a pas pu s'afficher. Réessayez dans un instant.",
    retry: "Réessayer",
    new: "Nouveau",
    past: "Passé",
  },
  ar: {
    prev: "الأسبوع السابق",
    next: "الأسبوع التالي",
    today: "اليوم",
    emptyWeek: "لا توجد مواعيد في هذا الأسبوع.",
    noAppointmentShort: "لا مواعيد",
    showDay: "عرض هذا اليوم",
    periodLoadFailed: "تعذّر عرض هذه الفترة. أعيدوا المحاولة بعد قليل.",
    retry: "إعادة المحاولة",
    new: "جديد",
    past: "انتهى",
  },
} as const;

type Locale = keyof typeof TEXT;

/** Minuit (UTC = Maroc) du jour `offset` à partir d'aujourd'hui. */
function dayStart(offset: number): Date {
  return new Date(Math.floor(Date.now() / DAY_MS) * DAY_MS + offset * DAY_MS);
}

/**
 * Minuit du lundi de la semaine prochaine, figé au chargement du fichier, et au moins deux jours plus tard (sinon la
 * semaine d'après). BUG-023 : l'ancien décalage en jours, figé au chargement mais ajouté à un « aujourd'hui »
 * recalculé à chaque appel, glissait d'un jour quand minuit passait entre le chargement du fichier et un test (lundi
 * devenait mardi) ; et un dimanche soir, le lundi « suivant » devenait aujourd'hui. La semaine `wk(…, 0)` reste ainsi
 * une semaine à venir, jamais celle d'aujourd'hui.
 */
const FIRST_MONDAY_MS = (() => {
  const offset = 7 - ((dayStart(0).getUTCDay() + 6) % 7);
  return dayStart(offset < 2 ? offset + 7 : offset).getTime();
})();

/** Instant du jour `weekday` (0 = lundi) de la semaine qui commence `7 × week` jours après `FIRST_MONDAY_MS`. */
function wk(weekday: number, hour: number, minute = 0, week = 0): Date {
  return new Date(FIRST_MONDAY_MS + (7 * week + weekday) * DAY_MS + (hour * 60 + minute) * 60_000);
}

const isoOf = (date: Date) => date.toISOString().slice(0, 10);

/** « jeudi 17 décembre » / « الخميس 17 دجنبر », comme l'écrit l'agenda. */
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

const capitalize = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);
/** Heure écrite en français, espaces insécables. */
const hm = (text: string) => text.replace(/ /g, " ");

interface AgendaOptions {
  baseURL?: string;
  theme?: ProfessionalTheme;
  locale?: Locale;
  hasSlots?: boolean;
  appointments?: TestAppointment[];
  path?: string;
}

/** Nouveau compte prêt (profil, plage du lundi 9 h – 12 h sauf `hasSlots: false`, rendez-vous), puis l'agenda. */
async function openAgenda(page: Page, options: AgendaOptions = {}): Promise<string> {
  const email = await signIn(page);
  createProfessionalProfile(email, options.theme ?? "CLAY", `e2e-${randomUUID()}`);
  if (options.hasSlots !== false) addWeeklyAvailability(email);
  if (options.appointments?.length) addAppointments(email, options.appointments);
  if (options.locale === "ar") {
    await page.context().addCookies([{ name: "NEXT_LOCALE", value: "ar", url: options.baseURL! }]);
  }
  await page.goto(options.path ?? weekPath(0));
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  return email;
}

/** Adresse de la semaine `wk(…, week)` (0 = semaine prochaine, ou la suivante un dimanche), ouverte un mercredi. */
function weekPath(week: number): string {
  return `${AGENDA_PATH}?view=week&date=${isoOf(wk(2, 0, 0, week))}`;
}

const ui = {
  period: (page: Page) => page.getByRole("heading", { level: 2 }),
  grid: (page: Page) => page.locator("[data-week-grid]"),
  /** Heures de la colonne des heures (décorative). */
  hours: (page: Page) => page.locator("[data-grid-hours] span span"),
  list: (page: Page) => page.locator("[data-week-list]"),
  blocks: (page: Page) => page.locator("[data-week-block]"),
  block: (page: Page, name: string) => page.locator("[data-week-block]").filter({ hasText: name }),
  rows: (page: Page) => page.locator("[data-week-list] a[data-appointment-id]"),
  emptyCard: (page: Page) => page.locator("[data-empty-period]"),
  banner: (page: Page) => page.locator("[data-new-appointments]"),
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

const DESKTOP = { width: 1280, height: 800 };

// Plusieurs tests ouvrent deux comptes (connexion par code) : délai plus long que les 30 s par défaut.
test.describe.configure({ timeout: 120_000 });

test.beforeEach(async ({ page }) => {
  await useOwnClientIp(page);
});

test.describe("agenda, affichage Semaine : grille (ordinateur)", () => {
  test.beforeEach(async ({ page, isMobile }) => {
    test.skip(isMobile, "grille : ordinateur");
    await page.setViewportSize(DESKTOP);
  });

  test("sept colonnes du lundi au dimanche, bornes, blocs à leur place et à leur hauteur, nom lu, statuts", async ({
    page,
  }) => {
    const errors: string[] = [];
    page.on("pageerror", (error) => errors.push(error.message));
    const longName = "Mohamed Amine Benjelloun El Alaoui Ismaili Bennani Tazi Fassi".slice(0, 60);
    await openAgenda(page, {
      appointments: [
        { name: "Salma Bennani", startsAt: wk(0, 10), status: "CONFIRMED", mode: "IN_PERSON" },
        { name: "Longue séance", startsAt: wk(1, 9), durationMin: 120 },
        { name: "Hind Berrada", startsAt: wk(2, 17) },
        { name: "Rachid Amrani", startsAt: wk(2, 17), status: "CANCELLED", cancelledBy: "CLIENT" },
        { name: "Mehdi Lahlou", startsAt: wk(3, 11), durationMin: 30 },
        { name: "Quart", startsAt: wk(4, 8), durationMin: 15 },
        { name: longName, clientName: "Fiche du client", startsAt: wk(5, 10) },
        { name: "Semaine suivante", startsAt: wk(0, 10, 0, 1) },
      ],
    });
    await expect(ui.grid(page)).toBeVisible();
    await expect(ui.list(page)).toBeHidden();
    await expect(page.getByText("Semaine suivante", { exact: true })).toHaveCount(0);

    // Titre « 14 – 20 décembre 2026 » (ou à cheval sur deux mois) : la fin porte toujours mois et année.
    const sunday = wk(6, 0);
    await expect(ui.period(page)).toContainText(
      `${sunday.getUTCDate()} ${new Intl.DateTimeFormat("fr", { month: "long", timeZone: "UTC" }).format(sunday)} ${sunday.getUTCFullYear()}`,
    );
    await expect(ui.prev(page)).toBeVisible();
    await expect(ui.next(page)).toBeVisible();

    // Sept jours, chacun une section titrée (h3) dans l'ordre, de gauche à droite.
    const headings = ui.grid(page).getByRole("heading", { level: 3 });
    await expect(headings).toHaveCount(7);
    for (let index = 0; index < 7; index += 1) {
      await expect(headings.nth(index)).toHaveAccessibleName(dayLabel(wk(index, 0), "fr"));
    }
    const sections = ui.grid(page).locator("section");
    await expect(sections).toHaveCount(7);
    const xs = await sections.evaluateAll((items) => items.map((item) => item.getBoundingClientRect().x));
    expect([...xs].sort((a, b) => a - b)).toEqual(xs);

    // Bornes : de 8 h (rendez-vous de vendredi, avant la plage de 9 h) à 18 h ; heure de 8 em (rendez-vous de
    // 15 min), soit 128 px.
    const hours = ui.hours(page);
    await expect(hours).toHaveText(
      ["8", "9", "10", "11", "12", "13", "14", "15", "16", "17"].map((h) => hm(`${h} h`)),
    );
    const hourPx = 128;
    const body = await box(sections.nth(4).locator("ol"));
    expect(Math.round(body.height)).toBe(10 * hourPx);
    // Chaque heure de la colonne des heures est en face de sa ligne (le haut de son heure, à quelques px).
    for (const index of [1, 5, 9]) {
      const label = await box(ui.hours(page).nth(index));
      expect(label.y - (body.y + index * hourPx), `heure ${index}`).toBeGreaterThanOrEqual(0);
      expect(label.y - (body.y + index * hourPx), `heure ${index}`).toBeLessThanOrEqual(8);
    }

    // Hauteur = durée (moins 2 × 2 px d'écart), 24 px au moins ; place = heure de début.
    for (const [name, minutes, day, startHour] of [
      ["Quart", 15, 4, 8],
      ["Mehdi Lahlou", 30, 3, 11],
      ["Salma Bennani", 60, 0, 10],
      ["Longue séance", 120, 1, 9],
    ] as const) {
      const block = await box(ui.block(page, name));
      expect(block.height, name).toBeGreaterThanOrEqual(24);
      expect(Math.abs(block.height - ((minutes / 60) * hourPx - 4)), name).toBeLessThanOrEqual(1.5);
      const column = await box(sections.nth(day).locator("ol"));
      expect(Math.abs(block.y - column.y - ((startHour - 8) * hourPx + 2)), name).toBeLessThanOrEqual(1.5);
    }

    // Nom lu : jour compris, statut complet ; mot court « Annulé » dans le bloc.
    await expect(ui.block(page, "Salma Bennani")).toHaveAccessibleName(
      `${capitalize(dayLabel(wk(0, 0), "fr"))}, ${hm("10 h 00")} à ${hm("11 h 00")}, Salma Bennani, sur place, confirmé`,
    );
    await expect(ui.block(page, "Salma Bennani")).toContainText("Confirmé");
    await expect(ui.block(page, "Hind Berrada")).toContainText("Réservé");
    const cancelled = ui.block(page, "Rachid Amrani");
    await expect(cancelled).toContainText("Annulé");
    await expect(cancelled).not.toContainText("Annulé par");
    await expect(cancelled).toHaveAccessibleName(/, visio, annulé par le client$/);
    // 90 min et plus : début et fin. Heure de 8 em (maquette 2.4, règle du 2026-12-16) : 30 min → 3 lignes, mot
    // du statut écrit ; 15 min → 1 ligne (icône du statut, heure, nom), sans le mot.
    await expect(ui.block(page, "Longue séance")).toContainText(`${hm("9 h 00")} – ${hm("11 h 00")}`);
    await expect(ui.block(page, "Mehdi Lahlou")).toHaveAttribute("data-line-count", "3");
    await expect(ui.block(page, "Mehdi Lahlou")).toContainText("Réservé");
    await expect(ui.block(page, "Quart")).toHaveAttribute("data-line-count", "1");
    await expect(ui.block(page, "Quart")).not.toContainText("Réservé");

    // Même heure : l'actif en premier, côte à côte, aucun ne cache l'autre.
    const active = await box(ui.block(page, "Hind Berrada"));
    const other = await box(cancelled);
    expect(active.x).toBeLessThan(other.x);
    expect(active.x + active.width).toBeLessThanOrEqual(other.x + 0.5);
    expect(Math.abs(active.y - other.y)).toBeLessThanOrEqual(1);

    // Nom tapé (CA3 du 016-a), « … » dans le bloc seulement, entier dans l'infobulle et dans le nom lu ;
    // l'infobulle reprend le nom lu, statut compris (maquette, partie 7).
    const long = ui.block(page, longName);
    await expect(long).toHaveAccessibleName(new RegExp(longName));
    await expect(long).toHaveAttribute(
      "title",
      `${capitalize(dayLabel(wk(5, 0), "fr"))}, ${hm("10 h 00")} à ${hm("11 h 00")}, ${longName}, visio, réservé`,
    );
    await expect(page.getByText("Fiche du client")).toHaveCount(0);
    expect(
      await long
        .locator(".truncate")
        .first()
        .evaluate(
          (node) => getComputedStyle(node).textOverflow === "ellipsis" && node.scrollWidth > node.clientWidth,
        ),
    ).toBe(true);

    // Chaque bloc mène au rendez-vous ; aucune mention de fuseau ; rien ne déborde de côté.
    await expect(ui.block(page, "Quart")).toHaveAttribute("href", /^\/pro\/rendez-vous\/[0-9a-f-]{36}$/);
    await expect(page.locator("body")).not.toContainText(/GMT|heure du Maroc|fuseau/i);
    expect(await horizontalOverflow(page)).toBeLessThanOrEqual(0);
    expect(errors).toEqual([]);
  });

  test("30 rendez-vous de 15 min le même jour : 30 blocs, aucun ne se cache", async ({ page }) => {
    const appointments: TestAppointment[] = Array.from({ length: 30 }, (_, index) => ({
      name: `Client ${index + 1}`,
      startsAt: wk(3, 8, index * 15),
      durationMin: 15,
    }));
    await openAgenda(page, { appointments });
    await expect(ui.blocks(page)).toHaveCount(30);
    const boxes = await ui
      .blocks(page)
      .evaluateAll((items) => items.map((item) => item.getBoundingClientRect().toJSON() as DOMRect));
    for (const [index, current] of boxes.entries()) {
      expect(current.height).toBeGreaterThanOrEqual(24);
      const following = boxes[index + 1];
      if (following) expect(current.y + current.height).toBeLessThanOrEqual(following.y + 0.5);
    }
    expect(await horizontalOverflow(page)).toBeLessThanOrEqual(0);
  });

  test("semaine vide : grille vide (8 h à 20 h sans plage), la phrase dessous, « Voir ce jour » ouvre ce jour", async ({
    page,
  }) => {
    await openAgenda(page, {
      hasSlots: false,
      appointments: [{ name: "Plus tard", startsAt: wk(0, 9, 0, 2) }],
    });
    await expect(ui.grid(page)).toBeVisible();
    await expect(ui.blocks(page)).toHaveCount(0);
    const hours = ui.hours(page);
    await expect(hours).toHaveCount(12);
    await expect(hours.first()).toHaveText("8 h");
    await expect(hours.last()).toHaveText("19 h");
    const card = ui.emptyCard(page);
    await expect(card).toContainText(TEXT.fr.emptyWeek);
    await expect(card).toContainText(
      `Prochain rendez-vous\u00A0: ${dayLabel(wk(0, 0, 0, 2), "fr")} à ${hm("9 h 00")}`,
    );
    expect((await box(card)).y).toBeGreaterThan((await box(ui.grid(page))).y);
    await card.getByRole("link", { name: TEXT.fr.showDay }).click();
    await expect(page).toHaveURL(new RegExp(`/pro\\?view=day&date=${isoOf(wk(0, 0, 0, 2))}$`));
    await expect(page.locator("main a[data-appointment-id]")).toHaveCount(1);
  });

  test("flèches : une semaine, à cheval sur deux mois et deux années ; « Aujourd'hui » garde la semaine", async ({
    page,
    browserName,
  }) => {
    // Un rendez-vous plus tard : l'agenda n'est pas vide (sinon la carte 4a remplace la grille).
    await openAgenda(page, {
      path: `${AGENDA_PATH}?view=week&date=2026-12-31`,
      appointments: [{ name: "Plus tard", startsAt: wk(0, 9, 0, 3) }],
    });
    await expect(ui.period(page)).toHaveText("28 décembre 2026 – 3 janvier 2027");
    await ui.prev(page).click();
    await expect(page).toHaveURL(/\/pro\?view=week&date=2026-12-24$/);
    await expect(ui.period(page)).toHaveText("21 – 27 décembre 2026");
    if (browserName !== "webkit") await expect(ui.prev(page)).toBeFocused();
    await page.goto(`${AGENDA_PATH}?view=week&date=2026-12-02`);
    await expect(ui.period(page)).toHaveText("30 novembre – 6 décembre 2026");
    await ui.next(page).click();
    await expect(page).toHaveURL(/\/pro\?view=week&date=2026-12-09$/);
    await expect(ui.period(page)).toHaveText("7 – 13 décembre 2026");
    await ui.today(page).click();
    await expect(page).toHaveURL(/\/pro\?view=week$/);
    // La semaine d'aujourd'hui : sa colonne porte les valeurs « jour en cours » du thème.
    const today = ui.grid(page).locator("h3[data-today]");
    await expect(today).toHaveAccessibleName(`aujourd'hui, ${dayLabel(dayStart(0), "fr")}`);
    const colors = await today.evaluate((node) => ({
      background: getComputedStyle(node).backgroundColor,
      expected: getComputedStyle(node).getPropertyValue("--color-today-bg").trim(),
    }));
    expect(colors.expected).not.toBe("");
    expect(colors.background).toBe(
      await page.evaluate((value) => {
        const probe = document.createElement("span");
        probe.style.color = value;
        document.body.append(probe);
        const color = getComputedStyle(probe).color;
        probe.remove();
        return color;
      }, colors.expected),
    );
  });

  test("mise à jour : « Nouveau » sur le bloc dans la semaine, encadré hors de la semaine", async ({
    page,
  }) => {
    const email = await openAgenda(page, { appointments: [{ name: "Déjà là", startsAt: wk(0, 9) }] });
    await waitForHydration(page);
    addAppointments(email, [{ name: "Omar Kettani", startsAt: wk(2, 9) }]);
    await triggerUpdate(page);
    const fresh = ui.block(page, "Omar Kettani");
    await expect(fresh).toContainText(TEXT.fr.new);
    await expect(fresh).toHaveAccessibleName(/^Nouveau, /);
    await expect(
      page.getByRole("status").filter({ hasText: "Nouveau rendez-vous\u00A0: Omar Kettani" }),
    ).toHaveText(`Nouveau rendez-vous\u00A0: Omar Kettani, ${dayLabel(wk(2, 0), "fr")} à ${hm("9 h 00")}.`);
    await expect(ui.banner(page)).toHaveCount(0);

    addAppointments(email, [{ name: "Nadia Tazi", startsAt: wk(3, 10, 0, 2) }]);
    await triggerUpdate(page);
    await expect(ui.banner(page)).toContainText("Nouveau rendez-vous\u00A0: Nadia Tazi");
    await ui.banner(page).getByRole("link", { name: TEXT.fr.showDay }).click();
    await expect(page).toHaveURL(new RegExp(`/pro\\?view=day&date=${isoOf(wk(3, 0, 0, 2))}$`));
  });

  test("hors ligne : changer de semaine affiche l'erreur et « Réessayer », le haut reste utilisable", async ({
    page,
  }) => {
    await openAgenda(page, { appointments: [{ name: "Salma Bennani", startsAt: wk(0, 10) }] });
    await waitForHydration(page);
    await page.context().setOffline(true);
    await ui.next(page).click();
    await expect(page.getByText(TEXT.fr.periodLoadFailed)).toBeVisible();
    await expect(page.getByRole("button", { name: TEXT.fr.retry })).toBeVisible();
    await expect(ui.prev(page)).toBeVisible();
    await page.context().setOffline(false);
    await page.getByRole("button", { name: TEXT.fr.retry }).click();
    await expect(ui.grid(page)).toBeVisible();
    await expect(ui.blocks(page)).toHaveCount(0);
  });

  test("arabe : lundi à droite, heures « 09:00 », flèches retournées, nom lu", async ({ page, baseURL }) => {
    await openAgenda(page, {
      baseURL,
      locale: "ar",
      appointments: [
        { name: "عمر الكتاني", startsAt: wk(0, 10), status: "CONFIRMED" },
        { name: "سارة", startsAt: wk(1, 10), durationMin: 120 },
      ],
    });
    await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
    const sections = ui.grid(page).locator("section");
    const [monday, tuesday] = [await box(sections.nth(0)), await box(sections.nth(1))];
    expect(monday.x).toBeGreaterThan(tuesday.x);
    await expect(ui.hours(page).first()).toHaveText("09:00");
    await expect(ui.block(page, "عمر الكتاني")).toHaveAccessibleName(
      `${dayLabel(wk(0, 0), "ar")}، 10:00 إلى 11:00، عمر الكتاني، فيديو، مؤكَّد`,
    );
    // Plage de 90 min et plus : écrite de gauche à droite, début à gauche (comme la liste et l'écran P3).
    const [startX, endX] = await ui
      .block(page, "سارة")
      .locator("bdi")
      .first()
      .evaluate((node) => {
        const text = node.firstChild!;
        const xOf = (from: number) => {
          const range = document.createRange();
          range.setStart(text, from);
          range.setEnd(text, from + 5);
          return range.getBoundingClientRect().x;
        };
        return [xOf(0), xOf(text.textContent!.length - 5)];
      });
    expect(startX).toBeLessThan(endX);
    const scale = await ui
      .prev(page, "ar")
      .locator("svg")
      .evaluate((icon) => getComputedStyle(icon).scale);
    expect(scale).toMatch(/^-1/);
    const sunday = wk(6, 0);
    await expect(ui.period(page)).toContainText(`${sunday.getUTCDate()} `);
    await expect(page.locator("body")).not.toContainText(/GMT|توقيت/);
  });

  test("police à 200 % sur ordinateur : la semaine passe en liste, rien ne déborde", async ({ page }) => {
    await openAgenda(page, {
      theme: "NIGHT_SAFFRON",
      appointments: [{ name: "Salma", startsAt: wk(0, 10) }],
    });
    await expect(ui.grid(page)).toBeVisible();
    await page.addStyleTag({ content: "html { font-size: 200% !important; }" });
    await expect(ui.grid(page)).toBeHidden();
    await expect(ui.list(page)).toBeVisible();
    expect(await horizontalOverflow(page)).toBeLessThanOrEqual(0);
  });
});

test.describe("agenda, affichage Semaine : liste (téléphone)", () => {
  test.beforeEach(async ({ isMobile }) => {
    test.skip(!isMobile, "liste : téléphone");
  });

  test("les sept jours l'un sous l'autre, lignes du Jour, jour vide sur une ligne, nombre à partir de 10", async ({
    page,
  }) => {
    const busy: TestAppointment[] = Array.from({ length: 10 }, (_, index) => ({
      name: `Client ${index + 1}`,
      startsAt: wk(3, 8 + index),
    }));
    await openAgenda(page, {
      appointments: [
        { name: "Adam", clientName: "Yasmine", startsAt: wk(0, 10), status: "CONFIRMED" },
        { name: "Rachid Amrani", startsAt: wk(0, 10), status: "CANCELLED", cancelledBy: "CLIENT" },
        ...busy,
      ],
    });
    await expect(ui.grid(page)).toBeHidden();
    const list = ui.list(page);
    await expect(list).toBeVisible();
    const headings = list.getByRole("heading", { level: 3 });
    await expect(headings).toHaveCount(7);
    await expect(headings.first()).toHaveText(capitalize(dayLabel(wk(0, 0), "fr")));
    // Lignes de l'affichage Jour : statut en mot entier ; nom tapé, jamais celui de la fiche.
    await expect(ui.rows(page).first()).toContainText("Adam");
    await expect(ui.rows(page).first()).toHaveAccessibleName(
      `${hm("10 h 00")} à ${hm("11 h 00")}, Adam, visio, confirmé`,
    );
    await expect(page.getByText("Yasmine")).toHaveCount(0);
    await expect(ui.rows(page).nth(1)).toContainText("Annulé par le client");
    // Mardi sans rendez-vous : une ligne pâle ; jeudi : 10 rendez-vous, nombre dans le titre.
    await expect(list.locator("section").nth(1)).toContainText(TEXT.fr.noAppointmentShort);
    await expect(headings.nth(3)).toContainText("10 rendez-vous");
    await expect(headings.first()).not.toContainText("rendez-vous");
    expect(await horizontalOverflow(page)).toBeLessThanOrEqual(0);
  });

  test("semaine vide : une seule carte, prochain rendez-vous et « Voir ce jour »", async ({ page }) => {
    await openAgenda(page, { appointments: [{ name: "Plus tard", startsAt: wk(1, 9, 0, 1) }] });
    await expect(ui.list(page)).toHaveCount(0);
    await expect(ui.grid(page)).toBeHidden();
    const card = ui.emptyCard(page);
    await expect(card).toHaveCount(1);
    await expect(card).toContainText(TEXT.fr.emptyWeek);
    await expect(card).toContainText(
      `Prochain rendez-vous\u00A0: ${dayLabel(wk(1, 0, 0, 1), "fr")} à ${hm("9 h 00")}`,
    );
    await expect(card.getByRole("link", { name: TEXT.fr.showDay })).toBeVisible();
  });

  test("semaine passée : lignes « Passé »", async ({ page }) => {
    await openAgenda(page, {
      path: `${AGENDA_PATH}?view=week&date=${isoOf(dayStart(-7))}`,
      appointments: [{ name: "Imane Chraibi", startsAt: new Date(dayStart(-7).getTime() + 10 * 3_600_000) }],
    });
    await expect(ui.rows(page)).toHaveCount(1);
    await expect(ui.rows(page).first()).toContainText(TEXT.fr.past);
    await expect(ui.rows(page).first()).toHaveAccessibleName(/, réservé, passé$/);
  });

  for (const locale of ["fr", "ar"] as const) {
    test(`${locale} : 320 px et police à 200 % : liste, rien ne déborde, noms entiers`, async ({
      page,
      baseURL,
    }) => {
      await page.setViewportSize({ width: 320, height: 640 });
      const longName = "Abdelkader Ben Mohamed El Ouazzani Chahdi Alaoui Bennani Tazi".slice(0, 60);
      await openAgenda(page, {
        baseURL,
        locale,
        theme: "NIGHT_SAFFRON",
        appointments: [
          { name: longName, startsAt: wk(0, 10), status: "CONFIRMED" },
          { name: "Omar", startsAt: wk(0, 10), status: "CANCELLED", cancelledBy: "PROFESSIONAL" },
        ],
      });
      await page.addStyleTag({ content: "html { font-size: 200% !important; }" });
      await expect(ui.list(page)).toBeVisible();
      await expect(ui.grid(page)).toBeHidden();
      expect(await horizontalOverflow(page), locale).toBeLessThanOrEqual(0);
      for (const element of [ui.prev(page, locale), ui.next(page, locale), ...(await ui.rows(page).all())]) {
        const isClipped = await element.evaluate((node) => node.scrollWidth > node.clientWidth + 1);
        expect(isClipped, locale).toBe(false);
      }
      await expect(ui.rows(page).filter({ hasText: longName })).toHaveCount(1);
      await expect(ui.list(page)).toContainText(TEXT[locale].noAppointmentShort);
    });
  }
});

test.describe("agenda, affichage Semaine : revue + QA", () => {
  test.beforeEach(async ({ page, isMobile }) => {
    test.skip(isMobile, "grille : ordinateur");
    await page.setViewportSize(DESKTOP);
  });

  test("« Voir ce jour » ouvre l'affichage Jour sans changer le choix retenu (maquette, partie 2.2)", async ({
    page,
  }) => {
    await openAgenda(page, { appointments: [{ name: "Plus tard", startsAt: wk(1, 9, 0, 2) }] });
    // Semaine choisie au sélecteur : la route pose le cookie et renvoie vers la semaine.
    await page.goto(`/api/pro/agenda/affichage?view=week&date=${isoOf(wk(2, 0))}`);
    await expect(ui.grid(page)).toBeVisible();
    const viewCookie = async () =>
      (await page.context().cookies()).find((cookie) => cookie.name === "agendaView")?.value;
    expect(await viewCookie()).toBe("week");
    await waitForHydration(page);
    await ui.emptyCard(page).getByRole("link", { name: TEXT.fr.showDay }).click();
    await expect(page).toHaveURL(new RegExp(`/pro\\?view=day&date=${isoOf(wk(1, 0, 0, 2))}$`));
    await expect(page.locator("main a[data-appointment-id]")).toHaveCount(1);
    expect(await viewCookie()).toBe("week");
    // L'agenda rouvert sans adresse reprend la semaine.
    await page.goto(AGENDA_PATH);
    await expect(ui.grid(page)).toBeVisible();
  });

  test("passés : sans fond, texte pâle ; annulés : fond gris (grille)", async ({ page }) => {
    const monday = dayStart(-7 - ((dayStart(0).getUTCDay() + 6) % 7));
    await openAgenda(page, {
      path: `${AGENDA_PATH}?view=week&date=${isoOf(monday)}`,
      appointments: [
        { name: "Imane Chraibi", startsAt: new Date(monday.getTime() + 10 * 3_600_000) },
        {
          name: "Omar Annulé",
          startsAt: new Date(monday.getTime() + 2 * DAY_MS + 10 * 3_600_000),
          status: "CANCELLED",
          cancelledBy: "CLIENT",
        },
        // Un rendez-vous à venir : l'agenda n'est pas vide (sinon la carte 4a remplace la grille).
        { name: "Plus tard", startsAt: wk(0, 9) },
      ],
    });
    await expect(ui.grid(page)).toBeVisible();
    const style = (name: string) =>
      ui.block(page, name).evaluate((node) => {
        const probe = (variable: string) => {
          const span = document.createElement("span");
          span.style.color = `var(${variable})`;
          node.parentElement!.append(span);
          const value = getComputedStyle(span).color;
          span.remove();
          return value;
        };
        return {
          background: getComputedStyle(node).backgroundColor,
          color: getComputedStyle(node).color,
          surface: probe("--color-surface"),
          soft: probe("--color-primary-soft"),
          muted: probe("--color-text-muted"),
          cancelledBg: probe("--color-cancelled-bg"),
        };
      });
    const past = await style("Imane Chraibi");
    expect(past.background).toBe(past.surface);
    expect(past.background).not.toBe(past.soft);
    expect(past.color).toBe(past.muted);
    await expect(ui.block(page, "Imane Chraibi")).toHaveAccessibleName(/, réservé, passé$/);
    const cancelled = await style("Omar Annulé");
    expect(cancelled.background).toBe(cancelled.cancelledBg);
    expect(cancelled.color).toBe(cancelled.muted);
  });

  // Revue + QA du 016-b, bloquant B1, corrigé selon la maquette (partie 2.4, règle du 2026-12-16 ; partie 9,
  // critères 7 et 7 bis) : le nombre de lignes d'un bloc dépend de sa durée et de la hauteur d'heure, et aucune
  // ligne n'est coupée ni rognée ; le mot du statut n'est écrit qu'en 3 lignes ; le nom lu ne change pas.
  for (const theme of ["CLAY", "NIGHT_SAFFRON", "INK"] as const) {
    test(`${theme} : blocs de 1, 2 ou 3 lignes selon la durée, aucune ligne rognée, fr et ar (T16b-13)`, async ({
      page,
      baseURL,
    }) => {
      // Semaine prochaine : heure de 4 em (aucun rendez-vous de moins de 30 min) ; la suivante : heure de 8 em.
      const cases = [
        { name: "Durée 40 min", week: 0, weekday: 0, durationMin: 40, lines: 1, status: "BOOKED" },
        { name: "Durée 45 min", week: 0, weekday: 1, durationMin: 45, lines: 2, status: "BOOKED" },
        { name: "Durée 50 min", week: 0, weekday: 2, durationMin: 50, lines: 2, status: "CONFIRMED" },
        { name: "Durée 60 min", week: 0, weekday: 3, durationMin: 60, lines: 3, status: "BOOKED" },
        { name: "Durée 20 min", week: 1, weekday: 0, durationMin: 20, lines: 1, status: "CONFIRMED" },
        { name: "Durée 25 min", week: 1, weekday: 1, durationMin: 25, lines: 2, status: "BOOKED" },
        { name: "Durée 30 min", week: 1, weekday: 2, durationMin: 30, lines: 3, status: "CANCELLED" },
      ] as const;
      const statusText = {
        fr: {
          BOOKED: { short: "Réservé", read: "réservé" },
          CONFIRMED: { short: "Confirmé", read: "confirmé" },
          CANCELLED: { short: "Annulé", read: "annulé par le client" },
        },
        ar: {
          BOOKED: { short: "محجوز", read: "محجوز" },
          CONFIRMED: { short: "مؤكَّد", read: "مؤكَّد" },
          CANCELLED: { short: "ملغى", read: "ألغاه الزبون" },
        },
      } as const;
      const pad = (value: number) => String(value).padStart(2, "0");
      const clock = (minuteOfDay: number, locale: Locale) => {
        const [hour, minute] = [Math.floor(minuteOfDay / 60), minuteOfDay % 60];
        return locale === "ar" ? `${pad(hour)}:${pad(minute)}` : hm(`${hour} h ${pad(minute)}`);
      };
      const readName = (item: (typeof cases)[number], locale: Locale) => {
        const day = dayLabel(wk(item.weekday, 0, 0, item.week), locale);
        const [start, end] = [clock(600, locale), clock(600 + item.durationMin, locale)];
        return locale === "ar"
          ? `${day}، ${start} إلى ${end}، ${item.name}، فيديو، ${statusText.ar[item.status].read}`
          : `${capitalize(day)}, ${start} à ${end}, ${item.name}, visio, ${statusText.fr[item.status].read}`;
      };

      await openAgenda(page, {
        baseURL,
        theme,
        appointments: cases.map((item) => ({
          name: item.name,
          startsAt: wk(item.weekday, 10, 0, item.week),
          durationMin: item.durationMin,
          status: item.status,
          ...(item.status === "CANCELLED" ? { cancelledBy: "CLIENT" as const } : {}),
        })),
      });
      for (const locale of ["fr", "ar"] as const) {
        if (locale === "ar") {
          await page.context().addCookies([{ name: "NEXT_LOCALE", value: "ar", url: baseURL! }]);
        }
        for (const week of [0, 1]) {
          await page.goto(weekPath(week));
          await expect(ui.grid(page)).toBeVisible();
          await expect(ui.grid(page)).toHaveAttribute(
            "style",
            new RegExp(`--agenda-hour: ?${week === 0 ? 4 : 8}em`),
          );
          for (const item of cases.filter((candidate) => candidate.week === week)) {
            const label = `${theme} ${locale} ${item.name}`;
            const block = ui.block(page, item.name);
            await expect(block, label).toHaveAttribute("data-line-count", String(item.lines));
            // Nom lu et infobulle : la phrase entière, statut compris, quel que soit le nombre de lignes.
            await expect(block, label).toHaveAccessibleName(readName(item, locale));
            await expect(block, label).toHaveAttribute("title", readName(item, locale));
            const shape = await block.evaluate((node) => {
              const bottom = node.getBoundingClientRect().bottom;
              const lines = [...node.querySelectorAll<HTMLElement>("[data-block-line]")];
              const lineHeight = parseFloat(getComputedStyle(node).lineHeight);
              return {
                texts: lines.map((line) => line.textContent ?? ""),
                startsWithIcon: lines.map((line) => line.firstElementChild?.tagName.toLowerCase() === "svg"),
                hasIcon: lines.map((line) => line.querySelector("svg") !== null),
                // Une seule ligne de texte par rangée (l'étiquette « Nouveau » peut la grandir un peu).
                isSingleTextLine: lines.every(
                  (line) => line.getBoundingClientRect().height < 1.6 * lineHeight,
                ),
                // Le bas de chaque rangée et de chaque icône reste dans le bloc ; rien ne déborde.
                isClipped: [...lines, ...node.querySelectorAll("[data-block-line] svg")].some(
                  (element) => element.getBoundingClientRect().bottom > bottom + 0.5,
                ),
                overflows: node.scrollHeight > node.clientHeight + 1,
              };
            });
            expect(shape.texts, label).toHaveLength(item.lines);
            expect(shape.isSingleTextLine, label).toBe(true);
            expect(shape.isClipped, label).toBe(false);
            expect(shape.overflows, label).toBe(false);
            const start = clock(600, locale);
            const statusWord = statusText[locale][item.status].short;
            expect(shape.texts[0], label).toContain(start);
            if (item.lines === 3) {
              // Heure ; icône du mode et nom ; icône et mot court du statut.
              expect(shape.startsWithIcon, label).toEqual([false, true, true]);
              expect(shape.texts[1], label).toContain(item.name);
              expect(shape.texts[2], label).toBe(statusWord);
            } else {
              // Icône du statut en tête de la ligne de l'heure ; le mot du statut n'est pas écrit.
              expect(shape.startsWithIcon[0], label).toBe(true);
              expect(shape.texts.join(" "), label).not.toContain(statusWord);
              if (item.lines === 2) {
                expect(shape.hasIcon, label).toEqual([true, true]);
                expect(shape.texts[1], label).toContain(item.name);
              } else {
                expect(shape.texts[0], label).toContain(item.name);
              }
            }
          }
        }
      }
    });
  }

  // Revue + QA du 016-b (2ᵉ passe) : l'étiquette « Nouveau », un peu plus haute que le texte, tient aussi dans les
  // blocs les plus serrés de chaque forme (heure de 4 em : 40, 45 et 60 min), sans rogner la dernière ligne.
  test("« Nouveau » dans des blocs de 1, 2 et 3 lignes : étiquette visible, aucune ligne rognée (T16b-14)", async ({
    page,
  }) => {
    const email = await openAgenda(page, { appointments: [{ name: "Déjà là", startsAt: wk(6, 9) }] });
    await waitForHydration(page);
    const cases = [
      { name: "Neuf 40", weekday: 0, durationMin: 40, lines: 1 },
      { name: "Neuf 45", weekday: 1, durationMin: 45, lines: 2 },
      { name: "Neuf 60", weekday: 2, durationMin: 60, lines: 3 },
    ] as const;
    addAppointments(
      email,
      cases.map((item) => ({
        name: item.name,
        startsAt: wk(item.weekday, 10),
        durationMin: item.durationMin,
      })),
    );
    await triggerUpdate(page);
    await expect(ui.grid(page)).toHaveAttribute("style", /--agenda-hour: ?4em/);
    for (const item of cases) {
      const block = ui.block(page, item.name);
      await expect(block, item.name).toContainText(TEXT.fr.new);
      await expect(block, item.name).toHaveAttribute("data-line-count", String(item.lines));
      const shape = await block.evaluate((node) => {
        const bottom = node.getBoundingClientRect().bottom;
        return {
          isClipped: [...node.querySelectorAll("[data-block-line], [data-block-line] svg")].some(
            (element) => element.getBoundingClientRect().bottom > bottom + 0.5,
          ),
          overflows: node.scrollHeight > node.clientHeight + 1,
        };
      });
      expect(shape.isClipped, item.name).toBe(false);
      expect(shape.overflows, item.name).toBe(false);
    }
  });
});

test.describe("agenda, affichage Semaine : accessibilité", () => {
  for (const theme of ["CLAY", "NIGHT_SAFFRON", "INK"] as const) {
    test(`${theme} : axe sans violation bloquante, fr et ar, avec rendez-vous et semaine vide`, async ({
      page,
      baseURL,
    }) => {
      for (const locale of ["fr", "ar"] as const) {
        await page.context().clearCookies();
        await openAgenda(page, {
          baseURL,
          theme,
          locale,
          appointments: [
            { name: "Salma Bennani", startsAt: wk(0, 10), status: "CONFIRMED" },
            { name: "Hind Berrada", startsAt: wk(2, 17) },
            { name: "Rachid Amrani", startsAt: wk(2, 17), status: "CANCELLED" },
            { name: "Quart", startsAt: wk(3, 11), durationMin: 15 },
            { name: "Passé", startsAt: new Date(dayStart(-7).getTime() + 10 * 3_600_000) },
          ],
        });
        expect(await blockingAxeViolations(page), `${theme} ${locale} semaine`).toEqual([]);
        await page.goto(`${AGENDA_PATH}?view=week&date=${isoOf(dayStart(-7))}`);
        await expect(page.locator("a[data-appointment-id], [data-week-block]").first()).toBeAttached();
        expect(await blockingAxeViolations(page), `${theme} ${locale} semaine passée`).toEqual([]);
        await page.goto(weekPath(3));
        await expect(ui.emptyCard(page)).toBeVisible();
        expect(await blockingAxeViolations(page), `${theme} ${locale} semaine vide`).toEqual([]);
      }
    });
  }
});
