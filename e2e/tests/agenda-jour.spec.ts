import { randomUUID } from "node:crypto";
import { expect, type Page, test } from "@playwright/test";
import {
  addAppointments,
  addWeeklyAvailability,
  createProfessionalProfile,
  type ProfessionalTheme,
  type TestAppointment,
} from "./helpers/database";
import {
  blockingAxeViolations,
  horizontalOverflow,
  signIn,
  uniqueEmail,
  useOwnClientIp,
} from "./helpers/pro-login";
import { expectSecurityHeaders } from "./support/page-checks";

// Ticket 016-a : agenda du professionnel, affichage Jour (écran P5 ; maquette p5-agenda, version 2 ; ADR 008).
// Depuis le 016-c, l'interrupteur `AGENDA_VIEWS_VISIBLE` est allumé par défaut : ces tests gardent le comportement
// du 016-a, interrupteur éteint (le filet de sécurité de l'ADR 008, point 6). Marqués `@views-off` : ils tournent
// sur le deuxième serveur des tests (projets « …-views-off » de `playwright.config.ts`). Interrupteur allumé, le
// Jour, la Semaine et le Mois sont vérifiés par `agenda-semaine.spec.ts` et `agenda-mois.spec.ts`.
// Le Maroc est à GMT toute l'année (depuis le 2026-09-20) : le jour du Maroc est le jour UTC.

const DAY_MS = 86_400_000;
const AGENDA_PATH = "/pro";
const LINK_PATH = "/pro/lien";

const TEXT = {
  fr: {
    title: "Votre agenda",
    openLink: "Votre lien de réservation",
    linkHint: "Envoyez votre lien à vos clients\u00A0: ils choisiront leur créneau, sans rien installer.",
    empty: "Aucun rendez-vous pour le moment.",
    noSlotsTitle: "Vous n'avez pas encore de créneaux.",
    noSlotsText: "Vos clients ne peuvent pas encore réserver. Indiquez vos jours et vos heures.",
    noSlotsAction: "Indiquer vos créneaux",
    emptyDay: "Aucun rendez-vous ce jour-là.",
    showDay: "Voir ce jour",
    today: "Aujourd'hui",
    prev: "Jour précédent",
    next: "Jour suivant",
    nav: "Menu principal",
    navAgenda: "Agenda",
    navLink: "Votre lien",
    menu: "Menu",
    homeLink: "Rendo, votre agenda",
    navSettings: "Réglages",
    past: "Passé",
    new: "Nouveau",
    offline: "Vous semblez hors ligne. L'agenda sera mis à jour au retour du réseau.",
    periodLoadFailed: "Cette période n'a pas pu s'afficher. Réessayez dans un instant.",
    retry: "Réessayer",
    viewLabel: "Affichage de l'agenda",
    status: {
      booked: "Réservé",
      confirmed: "Confirmé",
      cancelledByClient: "Annulé par le client",
      cancelledByPro: "Annulé par vous",
    },
  },
  ar: {
    title: "جدول مواعيدكم",
    openLink: "رابط الحجز الخاص بكم",
    linkHint: "أرسلوا رابطكم إلى زبائنكم: سيختارون موعدهم دون تثبيت أي شيء.",
    empty: "لا توجد مواعيد حاليًا.",
    noSlotsTitle: "لم تحدّدوا أوقاتكم بعد.",
    noSlotsText: "لا يمكن لزبائنكم الحجز بعد. حدّدوا أيامكم وساعاتكم.",
    noSlotsAction: "تحديد أوقاتكم",
    emptyDay: "لا توجد مواعيد في هذا اليوم.",
    showDay: "عرض هذا اليوم",
    today: "اليوم",
    prev: "اليوم السابق",
    next: "اليوم التالي",
    nav: "القائمة الرئيسية",
    navAgenda: "جدول المواعيد",
    navLink: "رابطكم",
    menu: "القائمة",
    homeLink: "روندو، جدول مواعيدكم",
    navSettings: "الإعدادات",
    past: "انتهى",
    new: "جديد",
    offline: "يبدو أنكم غير متصلين بالإنترنت. سيتم تحديث جدول المواعيد عند عودة الاتصال.",
    periodLoadFailed: "تعذّر عرض هذه الفترة. أعيدوا المحاولة بعد قليل.",
    retry: "إعادة المحاولة",
    viewLabel: "طريقة عرض جدول المواعيد",
    status: {
      booked: "محجوز",
      confirmed: "مؤكَّد",
      cancelledByClient: "ألغاه الزبون",
      cancelledByPro: "ألغيتموه",
    },
  },
} as const;

type Locale = keyof typeof TEXT;

/** Minuit (UTC = Maroc) du jour `offset` à partir d'aujourd'hui. */
function dayStart(offset: number): Date {
  const now = Date.now();
  return new Date(Math.floor(now / DAY_MS) * DAY_MS + offset * DAY_MS);
}

/** Instant du jour `offset` à l'heure donnée (heure du Maroc = UTC). */
function at(offset: number, hour: number, minute = 0): Date {
  return new Date(dayStart(offset).getTime() + (hour * 60 + minute) * 60_000);
}

/** `AAAA-MM-JJ` du jour `offset`. */
function isoDay(offset: number): string {
  return dayStart(offset).toISOString().slice(0, 10);
}

/** « jeudi 17 décembre » / « الخميس 17 دجنبر », comme l'écrit l'agenda. */
function dayLabel(offset: number, locale: Locale): string {
  const parts = new Intl.DateTimeFormat(locale === "ar" ? "ar-MA-u-nu-latn" : "fr", {
    weekday: "long",
    day: "numeric",
    month: "long",
    timeZone: "UTC",
  }).formatToParts(dayStart(offset));
  const part = (type: string) => parts.find((item) => item.type === type)?.value ?? "";
  return `${part("weekday")} ${part("day")} ${part("month")}`;
}

/** Classe du bouton plein (et non `hover:bg-primary-soft` d'un bouton à contour). */
const FILLED = /(^|\s)bg-primary(\s|$)/;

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

/** Nouveau compte prêt (profil, une plage sauf `hasSlots: false`, rendez-vous), puis l'agenda. Rend l'adresse. */
async function openAgenda(page: Page, options: AgendaOptions = {}): Promise<string> {
  const email = await signIn(page);
  createProfessionalProfile(email, options.theme ?? "CLAY", `e2e-${randomUUID()}`);
  if (options.hasSlots !== false) addWeeklyAvailability(email);
  if (options.appointments?.length) addAppointments(email, options.appointments);
  if (options.locale === "ar") {
    await page.context().addCookies([{ name: "NEXT_LOCALE", value: "ar", url: options.baseURL! }]);
  }
  await page.goto(options.path ?? AGENDA_PATH);
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  return email;
}

const ui = {
  period: (page: Page) => page.getByRole("heading", { level: 2 }),
  rows: (page: Page) => page.locator("main ul a[data-appointment-id]"),
  openLink: (page: Page, locale: Locale = "fr") =>
    page.getByRole("link", { name: TEXT[locale].openLink, exact: true }),
  today: (page: Page, locale: Locale = "fr") =>
    page.getByRole("link", { name: TEXT[locale].today, exact: true }),
  prev: (page: Page, locale: Locale = "fr") =>
    page.getByRole("link", { name: TEXT[locale].prev, exact: true }),
  next: (page: Page, locale: Locale = "fr") =>
    page.getByRole("link", { name: TEXT[locale].next, exact: true }),
  /** Encadré « nouveau rendez-vous » hors du jour affiché. */
  banner: (page: Page) => page.locator("[data-new-appointments]"),
  /** Boutons pleins (couleur principale) de la zone principale : jamais plus d'un (règle 3). */
  filledButtons: (page: Page) => page.locator("main a.bg-primary, main button.bg-primary"),
};

/**
 * Page hydratée : les effets du premier rendu ont tourné (la barre d'onglets publie sa hauteur dans le même rendu
 * que celui où l'agenda lance sa minuterie et écoute le retour sur l'onglet).
 */
async function waitForHydration(page: Page) {
  await expect
    .poll(() => page.evaluate(() => document.documentElement.style.getPropertyValue("--pro-tab-bar-height")))
    .not.toBe("");
}

/** Demande une mise à jour tout de suite (comme un retour sur l'onglet) au lieu d'attendre 30 s. */
async function triggerUpdate(page: Page) {
  await page.evaluate(() => document.dispatchEvent(new Event("visibilitychange")));
}

// Plusieurs tests ouvrent deux à six comptes (connexion par code) : délai plus long que les 30 s par défaut.
test.describe.configure({ timeout: 120_000 });

test.beforeEach(async ({ page }) => {
  await useOwnClientIp(page);
});

test.describe("agenda, affichage Jour", { tag: "@views-off" }, () => {
  test("liste du jour : ordre, statuts, mode, nom lu, nom très long entier, titre « Demain »", async ({
    page,
    isMobile,
  }) => {
    const errors: string[] = [];
    page.on("pageerror", (error) => errors.push(error.message));
    const longName = "Abdelkader Ben Mohamed El Ouazzani Chahdi Alaoui Bennani Tazi".slice(0, 60);
    await openAgenda(page, {
      path: `${AGENDA_PATH}?date=${isoDay(1)}`,
      appointments: [
        { name: "Hind Berrada", startsAt: at(1, 17), mode: "VIDEO" },
        { name: "Rachid Amrani", startsAt: at(1, 17), status: "CANCELLED", cancelledBy: "CLIENT" },
        { name: "Salma Bennani", startsAt: at(1, 9), status: "CONFIRMED", mode: "IN_PERSON" },
        { name: "Karim Lahlou", startsAt: at(1, 11), status: "CANCELLED", cancelledBy: "PROFESSIONAL" },
        { name: longName, startsAt: at(1, 18, 30), durationMin: 15 },
        { name: "Autre jour", startsAt: at(2, 9) },
      ],
    });
    const t = TEXT.fr;
    await expect(page).toHaveTitle("Votre agenda · Rendo");
    await expect(ui.period(page)).toContainText(`Demain, ${dayLabel(1, "fr")}`);
    // Sur ordinateur, le titre dit aussi le nombre de rendez-vous non annulés.
    if (!isMobile) await expect(ui.period(page)).toContainText("3 rendez-vous");
    const labels = await ui
      .rows(page)
      .evaluateAll((rows) => rows.map((row) => row.querySelector(".sr-only")?.textContent));
    expect(labels).toEqual([
      `${hm("9 h 00")} à ${hm("10 h 00")}, Salma Bennani, sur place, confirmé`,
      `${hm("11 h 00")} à ${hm("12 h 00")}, Karim Lahlou, visio, annulé par vous`,
      `${hm("17 h 00")} à ${hm("18 h 00")}, Hind Berrada, visio, réservé`,
      `${hm("17 h 00")} à ${hm("18 h 00")}, Rachid Amrani, visio, annulé par le client`,
      `${hm("18 h 30")} à ${hm("18 h 45")}, ${longName}, visio, réservé`,
    ]);
    // Statuts en mot (et icône) : rien ne dépend de la couleur seule.
    for (const [index, word] of [
      t.status.confirmed,
      t.status.cancelledByPro,
      t.status.booked,
      t.status.cancelledByClient,
    ].entries()) {
      await expect(ui.rows(page).nth(index)).toContainText(word);
    }
    await expect(ui.rows(page).nth(0)).toContainText("Sur place");
    await expect(ui.rows(page).nth(2)).toContainText("Visio");
    // Chaque ligne entière mène au rendez-vous ; aucun autre jour dans la liste.
    await expect(ui.rows(page).nth(0)).toHaveAttribute("href", /^\/pro\/rendez-vous\/[0-9a-f-]{36}$/);
    await expect(page.getByText("Autre jour")).toHaveCount(0);
    // Nom de 60 caractères : entier, à la ligne, jamais coupé par « … ».
    const name = ui.rows(page).nth(4).getByText(longName, { exact: true });
    await expect(name).toBeVisible();
    expect(
      await name.evaluate(
        (element) =>
          element.scrollWidth > element.clientWidth || getComputedStyle(element).textOverflow === "ellipsis",
      ),
    ).toBe(false);
    // Une seule action principale : aucun bouton plein ; le lien à contour, visible sans défiler.
    await expect(ui.filledButtons(page)).toHaveCount(0);
    await expect(ui.openLink(page)).toBeInViewport();
    await expect(ui.openLink(page)).toHaveAttribute("href", LINK_PATH);
    // Aucune mention de fuseau sur les écrans du professionnel (décision 26).
    await expect(page.locator("body")).not.toContainText(/GMT|heure du Maroc|fuseau/i);
    // L'entrée « Agenda » du menu est l'entrée en cours.
    await expect(page.getByRole("link", { name: t.navAgenda, exact: true })).toHaveAttribute(
      "aria-current",
      "page",
    );
    expect(errors).toEqual([]);
  });

  test("rendez-vous ouvert : écran P6 (ticket 018), qui ramène à son jour", async ({ page }) => {
    await openAgenda(page, {
      path: `${AGENDA_PATH}?date=${isoDay(1)}`,
      appointments: [{ name: "Salma Bennani", startsAt: at(1, 9), status: "CONFIRMED" }],
    });
    await ui.rows(page).first().click();
    await expect(page).toHaveURL(/\/pro\/rendez-vous\//);
    await expect(page.getByRole("heading", { level: 1, name: "Salma Bennani" })).toBeVisible();
    // « Votre agenda » sur ordinateur, flèche « Retour à l'agenda » sur téléphone.
    await page.getByRole("link", { name: /^(Votre agenda|Retour à l'agenda)$/ }).click();
    await expect(page).toHaveURL(new RegExp(`/pro\\?date=${isoDay(1)}$`));
  });

  test("jours passés : consultables, tout y est « Passé » (mot et nom lu)", async ({ page }) => {
    await openAgenda(page, {
      path: `${AGENDA_PATH}?date=${isoDay(-3)}`,
      appointments: [
        { name: "Imane Chraibi", startsAt: at(-3, 10), status: "CONFIRMED" },
        { name: "Futur", startsAt: at(4, 10) },
      ],
    });
    await expect(ui.period(page)).toContainText(capitalize(dayLabel(-3, "fr")));
    await expect(ui.rows(page)).toHaveCount(1);
    await expect(ui.rows(page).first()).toContainText(TEXT.fr.past);
    await expect(ui.rows(page).first()).toHaveAccessibleName(/, confirmé, passé$/);
  });

  test("cloisonnement : A ne voit rien de B, ni par ?date= ni par la route de l'agenda", async ({
    page,
    browser,
    baseURL,
    request,
  }) => {
    // B, dans un autre navigateur, a un rendez-vous demain.
    const other = await browser.newContext({ baseURL });
    const otherPage = await other.newPage();
    await useOwnClientIp(otherPage);
    const otherEmail = await signIn(otherPage, uniqueEmail());
    createProfessionalProfile(otherEmail, "INK", `e2e-${randomUUID()}`);
    addWeeklyAvailability(otherEmail);
    addAppointments(otherEmail, [{ name: "Client secret de B", startsAt: at(1, 10) }]);
    await other.close();

    await openAgenda(page, { path: `${AGENDA_PATH}?date=${isoDay(1)}` });
    await expect(page.getByText("Client secret de B")).toHaveCount(0);
    await expect(ui.rows(page)).toHaveCount(0);
    const response = await page.request.get(`/api/pro/agenda?date=${isoDay(1)}`);
    expect(response.status()).toBe(200);
    expect(response.headers()["cache-control"]).toContain("no-store");
    expectSecurityHeaders(response.headers());
    const body = await response.text();
    expect(body).not.toContain("Client secret de B");
    expect(body).not.toContain("+212");
    // Sans session : refus, jamais de renvoi ni de données.
    const anonymous = await request.get(`/api/pro/agenda?date=${isoDay(1)}`, { maxRedirects: 0 });
    expect(anonymous.status()).toBe(401);
    expectSecurityHeaders(anonymous.headers());
  });

  test("flèches et « Aujourd'hui » sans recharger : adresse, focus, retour du navigateur, rechargement", async ({
    page,
    isMobile,
    browserName,
  }) => {
    await openAgenda(page, { appointments: [{ name: "Omar Kettani", startsAt: at(1, 9) }] });
    await expect(ui.period(page)).toContainText(`Aujourd'hui · ${capitalize(dayLabel(0, "fr"))}`);
    await expect(ui.period(page)).toHaveAttribute("aria-live", "polite");
    // Un marqueur dans la page : il disparaîtrait si la page était rechargée.
    await page.evaluate(() => ((window as unknown as { __kept: boolean }).__kept = true));

    await ui.next(page).click();
    await expect(page).toHaveURL(new RegExp(`/pro\\?date=${isoDay(1)}$`));
    await expect(ui.period(page)).toContainText(`Demain, ${dayLabel(1, "fr")}`);
    await expect(ui.rows(page)).toHaveCount(1);
    // Safari ne donne pas le focus à un lien cliqué : le focus gardé se vérifie dans Chromium.
    if (!isMobile && browserName !== "webkit") await expect(ui.next(page)).toBeFocused();

    await ui.prev(page).click();
    await ui.prev(page).click();
    await expect(page).toHaveURL(new RegExp(`/pro\\?date=${isoDay(-1)}$`));
    await expect(ui.period(page)).toContainText(capitalize(dayLabel(-1, "fr")));

    await page.goBack();
    await expect(page).toHaveURL(new RegExp(`/pro\\?date=${isoDay(0)}$`));
    await expect(ui.period(page)).toContainText("Aujourd'hui");
    await page.goBack();
    await expect(ui.period(page)).toContainText("Demain");
    expect(await page.evaluate(() => (window as unknown as { __kept?: boolean }).__kept)).toBe(true);

    await page.reload();
    await expect(ui.period(page)).toContainText("Demain");
    await ui.today(page).click();
    await expect(page).toHaveURL(/\/pro$/);
    await expect(ui.period(page)).toContainText("Aujourd'hui");
  });

  test("ouverture : /pro montre aujourd'hui ; date invalide → aujourd'hui, sans erreur", async ({ page }) => {
    await openAgenda(page, { path: `${AGENDA_PATH}?date=2026-02-31` });
    await expect(ui.period(page)).toContainText(`Aujourd'hui · ${capitalize(dayLabel(0, "fr"))}`);
    await page.goto(`${AGENDA_PATH}?date=pas-une-date`);
    await expect(ui.period(page)).toContainText("Aujourd'hui");
  });

  test("interrupteur éteint : pas de sélecteur, ?view= ignoré, aucun cookie agendaView", async ({ page }) => {
    await openAgenda(page, { path: `${AGENDA_PATH}?view=week&date=${isoDay(2)}` });
    await expect(ui.period(page)).toContainText(capitalize(dayLabel(2, "fr")));
    await expect(page.getByRole("navigation", { name: TEXT.fr.viewLabel })).toHaveCount(0);
    await expect(page.getByRole("link", { name: "Semaine", exact: true })).toHaveCount(0);
    await page.goto(`${AGENDA_PATH}?view=month`);
    await expect(ui.period(page)).toContainText("Aujourd'hui");
    // La route du sélecteur ne pose rien et renvoie vers l'agenda.
    await page.goto(`/api/pro/agenda/affichage?view=week&date=${isoDay(2)}`);
    await expect(page).toHaveURL(/\/pro$/);
    const cookies = await page.context().cookies();
    expect(cookies.map((cookie) => cookie.name)).not.toContain("agendaView");
  });

  test("mise à jour : un nouveau rendez-vous apparaît, dans le jour affiché puis hors du jour (encadré)", async ({
    page,
  }) => {
    const email = await openAgenda(page, {
      path: `${AGENDA_PATH}?date=${isoDay(1)}`,
      appointments: [{ name: "Déjà là", startsAt: at(1, 8) }],
    });
    await expect(ui.rows(page)).toHaveCount(1);
    const scrollBefore = await page.evaluate(() => window.scrollY);

    // Dans le jour affiché : la ligne arrive avec « Nouveau », annoncée au lecteur d'écran.
    addAppointments(email, [{ name: "Omar Kettani", startsAt: at(1, 9) }]);
    await triggerUpdate(page);
    await expect(ui.rows(page)).toHaveCount(2);
    const fresh = ui.rows(page).filter({ hasText: "Omar Kettani" });
    await expect(fresh).toContainText(TEXT.fr.new);
    await expect(fresh).toHaveAccessibleName(/^nouveau, /);
    await expect(
      page.getByRole("status").filter({ hasText: "Nouveau rendez-vous\u00A0: Omar Kettani" }),
    ).toHaveText(`Nouveau rendez-vous\u00A0: Omar Kettani, ${dayLabel(1, "fr")} à ${hm("9 h 00")}.`);
    expect(await page.evaluate(() => window.scrollY)).toBe(scrollBefore);

    // Hors du jour affiché : encadré, qui mène au jour ; il disparaît une fois ce jour ouvert.
    addAppointments(email, [{ name: "Nadia Tazi", startsAt: at(3, 10) }]);
    await triggerUpdate(page);
    const banner = ui.banner(page).filter({
      hasText: `Nouveau rendez-vous\u00A0: Nadia Tazi, ${dayLabel(3, "fr")} à ${hm("10 h 00")}.`,
    });
    await expect(banner).toBeVisible();
    await banner.getByRole("link", { name: TEXT.fr.showDay }).click();
    await expect(page).toHaveURL(new RegExp(`/pro\\?date=${isoDay(3)}$`));
    await expect(ui.rows(page).filter({ hasText: "Nadia Tazi" })).toContainText(TEXT.fr.new);
    await ui.prev(page).click();
    await expect(ui.period(page)).toContainText(capitalize(dayLabel(2, "fr")));
    await triggerUpdate(page);
    await expect(ui.banner(page)).toHaveCount(0);
  });

  test("plusieurs nouveaux hors du jour : leur nombre et le plus proche", async ({ page }) => {
    const email = await openAgenda(page, { appointments: [{ name: "Déjà là", startsAt: at(5, 8) }] });
    addAppointments(email, [
      { name: "Plus tard", startsAt: at(4, 15) },
      { name: "Plus proche", startsAt: at(2, 11) },
    ]);
    await triggerUpdate(page);
    const banner = ui.banner(page);
    await expect(banner).toContainText(
      `2 nouveaux rendez-vous. Le plus proche\u00A0: ${dayLabel(2, "fr")} à ${hm("11 h 00")}.`,
    );
    await expect(banner.getByRole("link", { name: TEXT.fr.showDay })).toHaveAttribute(
      "href",
      `/pro?date=${isoDay(2)}`,
    );
  });

  test("jour vide avec un rendez-vous plus tard : « Prochain rendez-vous » et « Voir ce jour »", async ({
    page,
  }) => {
    await openAgenda(page, { appointments: [{ name: "Plus tard", startsAt: at(3, 10) }] });
    await expect(page.getByText(TEXT.fr.emptyDay)).toBeVisible();
    await expect(
      page.getByText(`Prochain rendez-vous\u00A0: ${dayLabel(3, "fr")} à ${hm("10 h 00")}`),
    ).toBeVisible();
    await expect(ui.filledButtons(page)).toHaveCount(0);
    await page.getByRole("link", { name: TEXT.fr.showDay }).click();
    await expect(page).toHaveURL(new RegExp(`/pro\\?date=${isoDay(3)}$`));
    await expect(ui.rows(page)).toHaveCount(1);
    // Après le dernier rendez-vous : la phrase seule.
    await ui.next(page).click();
    await expect(page.getByText(TEXT.fr.emptyDay)).toBeVisible();
    await expect(page.getByText(/Prochain rendez-vous/)).toHaveCount(0);
  });

  test("hors ligne : contenu gardé et message ; un autre jour ne se charge pas, « Réessayer » à contour", async ({
    page,
    context,
  }) => {
    await openAgenda(page, { appointments: [{ name: "Omar Kettani", startsAt: at(0, 23, 30) }] });
    await expect(ui.rows(page)).toHaveCount(1);
    await context.setOffline(true);
    await expect(page.getByText(TEXT.fr.offline)).toBeVisible();
    await expect(page.getByText(/^Dernière mise à jour\u00A0: /)).toBeVisible();
    await expect(ui.rows(page)).toHaveCount(1);
    await ui.next(page).click();
    await expect(page.getByRole("alert").filter({ hasText: TEXT.fr.periodLoadFailed })).toBeVisible();
    const retry = page.getByRole("button", { name: TEXT.fr.retry });
    await expect(retry).not.toHaveClass(FILLED);
    // Le haut reste utilisable.
    await expect(ui.prev(page)).toBeVisible();
    await context.setOffline(false);
    await retry.click();
    await expect(ui.period(page)).toContainText("Demain");
    await expect(page.getByText(TEXT.fr.emptyDay)).toBeVisible();
  });

  test("clavier : menu, lien, « Aujourd'hui », flèches, puis les rendez-vous", async ({
    page,
    isMobile,
    browserName,
  }) => {
    test.skip(isMobile, "clavier : sur ordinateur");
    test.skip(browserName === "webkit", "Safari ne donne pas le focus aux liens par Tab sans réglage");
    const t = TEXT.fr;
    await openAgenda(page, { appointments: [{ name: "Omar Kettani", startsAt: at(0, 23, 30) }] });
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
      ui.today(page),
      ui.prev(page),
      ui.next(page),
      ui.rows(page).first(),
    ];
    for (const element of order) {
      await page.keyboard.press("Tab");
      await expect(element).toBeFocused();
    }
    // Entrée sur une flèche : changement de jour, le focus reste sur la flèche.
    await ui.next(page).focus();
    await page.keyboard.press("Enter");
    await expect(ui.period(page)).toContainText("Demain");
    await expect(ui.next(page)).toBeFocused();
  });

  test("nom affiché = nom tapé pour le rendez-vous (Appointment.bookedName), jamais celui de la fiche", async ({
    page,
  }) => {
    // CA3 : une fiche « Yasmine », un rendez-vous réservé sous le nom « Adam » → l'agenda montre « Adam », dans la
    // ligne comme sur l'écran du rendez-vous. Le nom passe par une seule fonction (`agendaDisplayNameOf`).
    await openAgenda(page, {
      path: `${AGENDA_PATH}?date=${isoDay(1)}`,
      appointments: [{ name: "Adam", clientName: "Yasmine", startsAt: at(1, 10) }],
    });
    await expect(ui.rows(page)).toHaveCount(1);
    await expect(ui.rows(page).first().getByText("Adam", { exact: true })).toBeVisible();
    await expect(page.locator("main")).not.toContainText("Yasmine");
    await ui.rows(page).first().click();
    await expect(page.getByRole("heading", { level: 1, name: "Adam" })).toBeVisible();
    await expect(page.locator("main")).not.toContainText("Yasmine");
  });
});

test.describe("agenda : bouton « Votre lien de réservation » et agendas vides", { tag: "@views-off" }, () => {
  for (const locale of ["fr", "ar"] as const) {
    test(`${locale} : à contour avec des rendez-vous, plein si l'agenda est vide, « Indiquer vos créneaux » sans créneaux`, async ({
      page,
      baseURL,
      isMobile,
    }) => {
      const t = TEXT[locale];
      // Visible sans défiler à 360 × 640 (téléphone) et 1280 × 720 (ordinateur, taille du projet).
      if (isMobile) await page.setViewportSize({ width: 360, height: 640 });
      // Avec un rendez-vous à venir : le lien à contour, aucun bouton plein.
      await openAgenda(page, { baseURL, locale, appointments: [{ name: "Omar", startsAt: at(2, 9) }] });
      await expect(ui.openLink(page, locale)).toBeInViewport();
      await expect(ui.openLink(page, locale)).not.toHaveClass(FILLED);
      await expect(ui.filledButtons(page)).toHaveCount(0);

      // Agenda vide, créneaux indiqués (4a) : la carte et un seul bouton du lien, plein.
      await page.context().clearCookies();
      await openAgenda(page, { baseURL, locale });
      await expect(page.getByRole("heading", { level: 3, name: t.empty })).toBeVisible();
      await expect(page.getByText(t.linkHint)).toBeVisible();
      await expect(ui.openLink(page, locale)).toHaveCount(1);
      await expect(ui.openLink(page, locale)).toBeInViewport();
      await expect(ui.filledButtons(page)).toHaveCount(1);
      await expect(ui.openLink(page, locale)).toHaveClass(FILLED);
      await expect(ui.prev(page, locale)).toBeVisible();

      // Sans créneaux ni rendez-vous (4b) : « Indiquer vos créneaux » plein vers P3, le lien à contour, pas de flèches.
      await page.context().clearCookies();
      await openAgenda(page, { baseURL, locale, hasSlots: false });
      await expect(page.getByRole("heading", { level: 3, name: t.noSlotsTitle })).toBeVisible();
      await expect(page.getByText(t.noSlotsText)).toBeVisible();
      const slots = page.getByRole("link", { name: t.noSlotsAction });
      await expect(slots).toHaveAttribute("href", "/pro/creneaux");
      await expect(slots).toHaveClass(FILLED);
      await expect(ui.filledButtons(page)).toHaveCount(1);
      await expect(ui.openLink(page, locale)).not.toHaveClass(FILLED);
      await expect(ui.openLink(page, locale)).toBeInViewport();
      await expect(ui.prev(page, locale)).toHaveCount(0);
      await expect(ui.next(page, locale)).toHaveCount(0);
    });
  }

  test("arabe : titres, statuts, heures « 09:00 », flèches retournées", async ({ page, baseURL }) => {
    const t = TEXT.ar;
    await openAgenda(page, {
      baseURL,
      locale: "ar",
      path: `${AGENDA_PATH}?date=${isoDay(1)}`,
      appointments: [
        { name: "عمر الكتاني", startsAt: at(1, 9), status: "CONFIRMED" },
        { name: "رشيد العمراني", startsAt: at(1, 17), status: "CANCELLED", cancelledBy: "CLIENT" },
      ],
    });
    await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
    await expect(page).toHaveTitle(`${t.title} · روندو`);
    await expect(page.getByRole("heading", { level: 1, name: t.title })).toBeVisible();
    await expect(ui.period(page)).toContainText(`غدًا، ${dayLabel(1, "ar")}`);
    await expect(ui.rows(page).first()).toHaveAccessibleName("09:00 إلى 10:00، عمر الكتاني، فيديو، مؤكَّد");
    await expect(ui.rows(page).nth(1)).toContainText(t.status.cancelledByClient);
    const scale = await ui
      .prev(page, "ar")
      .locator("svg")
      .evaluate((icon) => getComputedStyle(icon).scale);
    expect(scale).toMatch(/^-1/);
    await expect(page.locator("body")).not.toContainText(/GMT|توقيت/);
  });
});

test.describe(
  "agenda : thèmes, petit écran, police agrandie, valeurs extrêmes",
  { tag: "@views-off" },
  () => {
    for (const theme of ["CLAY", "NIGHT_SAFFRON", "INK"] as const) {
      test(`${theme} : axe sans violation bloquante, fr et ar, avec rendez-vous et dans les deux états vides`, async ({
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
              { name: "Salma Bennani", startsAt: at(0, 23), status: "CONFIRMED" },
              { name: "Rachid Amrani", startsAt: at(0, 22), status: "CANCELLED" },
              { name: "Hier", startsAt: at(-1, 10) },
            ],
          });
          expect(await blockingAxeViolations(page), `${theme} ${locale} liste`).toEqual([]);
          await ui.prev(page, locale).click();
          await expect(ui.rows(page)).toHaveCount(1);
          expect(await blockingAxeViolations(page), `${theme} ${locale} jour passé`).toEqual([]);
          await page.context().clearCookies();
          await openAgenda(page, { baseURL, theme, locale });
          expect(await blockingAxeViolations(page), `${theme} ${locale} agenda vide`).toEqual([]);
          await page.context().clearCookies();
          await openAgenda(page, { baseURL, theme, locale, hasSlots: false });
          expect(await blockingAxeViolations(page), `${theme} ${locale} sans créneaux`).toEqual([]);
        }
      });
    }

    for (const locale of ["fr", "ar"] as const) {
      test(`${locale} : 320 px et police à 200 % (Nuit et safran) : « Menu » en haut, rien ne déborde, noms entiers`, async ({
        page,
        baseURL,
      }) => {
        const t = TEXT[locale];
        await page.setViewportSize({ width: 320, height: 640 });
        // 60 caractères : le maximum de `bookedName` (contrainte de la base, ticket 015).
        const longName = "Abdelkader Ben Mohamed El Ouazzani Chahdi Alaoui Bennani Tazi".slice(0, 60);
        await openAgenda(page, {
          baseURL,
          theme: "NIGHT_SAFFRON",
          locale,
          appointments: [
            { name: longName, startsAt: at(0, 23), status: "CONFIRMED" },
            { name: "Omar", startsAt: at(0, 22), status: "CANCELLED", cancelledBy: "PROFESSIONAL" },
          ],
        });
        await page.addStyleTag({ content: "html { font-size: 200% !important; }" });
        expect(await horizontalOverflow(page), locale).toBeLessThanOrEqual(0);
        // Menu du bas remplacé par « Menu » en haut ; il ouvre la liste des entrées, Échap la ferme.
        const menu = page.locator("summary", { hasText: t.menu });
        await expect(menu).toBeVisible();
        await expect(page.locator("nav.sticky")).toBeHidden();
        await menu.click();
        await expect(page.getByRole("link", { name: t.navLink, exact: true })).toBeVisible();
        await page.keyboard.press("Escape");
        await expect(page.getByRole("link", { name: t.navLink, exact: true })).toBeHidden();
        for (const element of [
          ui.openLink(page, locale),
          ui.today(page, locale),
          ...(await ui.rows(page).all()),
        ]) {
          const isClipped = await element.evaluate((node) => node.scrollWidth > node.clientWidth + 1);
          expect(isClipped, locale).toBe(false);
        }
        await expect(ui.rows(page).filter({ hasText: longName })).toHaveCount(1);
      });
    }

    test("30 rendez-vous le même jour, de 15 et de 120 min : tous affichés, rien ne déborde", async ({
      page,
    }) => {
      const appointments: TestAppointment[] = Array.from({ length: 30 }, (_, index) => ({
        name: `Client ${index + 1}`,
        startsAt: at(1, 0, index * 15),
        durationMin: 15,
      }));
      appointments.push({ name: "Longue séance", startsAt: at(1, 18), durationMin: 120 });
      await openAgenda(page, { path: `${AGENDA_PATH}?date=${isoDay(1)}`, appointments });
      await expect(ui.rows(page)).toHaveCount(31);
      await expect(ui.rows(page).last()).toHaveAccessibleName(
        new RegExp(`^${hm("18 h 00")} à ${hm("20 h 00")}, Longue séance`),
      );
      expect(await horizontalOverflow(page)).toBeLessThanOrEqual(0);
    });
  },
);

// Ajouts de la passe « revue + QA » (16/12/2026) : menu selon l'écran, garde de la route, minuterie de 30 s en
// pause quand la page est cachée, `updateFailed` au troisième échec.
test.describe("agenda : menu, route et mise à jour (revue + QA)", { tag: "@views-off" }, () => {
  test("menu : sur le côté sur ordinateur, onglets en bas sur téléphone, entrée en cours marquée", async ({
    page,
    isMobile,
  }) => {
    await openAgenda(page);
    const side = page
      .locator("header nav")
      .filter({ has: page.getByRole("link", { name: TEXT.fr.navAgenda }) });
    const tabs = page.locator("nav.sticky");
    const visibleNav = isMobile ? tabs : side.first();
    await expect(isMobile ? side.first() : tabs).toBeHidden();
    await expect(visibleNav).toBeVisible();
    await expect(visibleNav).toHaveAttribute("aria-label", TEXT.fr.nav);
    await expect(visibleNav.getByRole("link", { name: TEXT.fr.navAgenda })).toHaveAttribute(
      "aria-current",
      "page",
    );
    await expect(visibleNav.getByRole("link", { name: TEXT.fr.navLink })).not.toHaveAttribute("aria-current");
    await expect(page.locator("summary", { hasText: TEXT.fr.menu })).toBeHidden();
    if (isMobile) {
      // Les onglets restent collés en bas de l'écran.
      const box = (await tabs.boundingBox())!;
      expect(box.y + box.height).toBeGreaterThan(page.viewportSize()!.height - 2);
    }
    await visibleNav.getByRole("link", { name: TEXT.fr.navLink }).click();
    await expect(page).toHaveURL(/\/pro\/lien$/);
    const navOnLink = isMobile ? page.locator("nav.sticky") : page.locator("header nav").first();
    await expect(navOnLink.getByRole("link", { name: TEXT.fr.navLink })).toHaveAttribute(
      "aria-current",
      "page",
    );
  });

  test("route de l'agenda : 403 tant que la mise en route n'est pas finie, sans données", async ({
    page,
  }) => {
    await signIn(page);
    const response = await page.request.get(`/api/pro/agenda?date=${isoDay(0)}`, { maxRedirects: 0 });
    expect(response.status()).toBe(403);
    expect(response.headers()["cache-control"]).toContain("no-store");
    expect(await response.text()).toBe("");
  });

  test("mise à jour toutes les 30 s, en pause quand la page est cachée, tout de suite au retour", async ({
    page,
  }) => {
    const email = await signIn(page);
    createProfessionalProfile(email, "CLAY", `e2e-${randomUUID()}`);
    addWeeklyAvailability(email);
    // Horloge de la page arrêtée avant le chargement (la connexion est faite avant, avec l'horloge réelle) : elle
    // n'avance que par `runFor`, même si la page est lente à démarrer (BUG-049).
    const now = Date.now();
    await page.clock.install({ time: now });
    await page.clock.pauseAt(now + 1_000);
    await page.goto(AGENDA_PATH);
    await expect(ui.period(page)).toContainText("Aujourd'hui");
    await waitForHydration(page);
    const calls: string[] = [];
    page.on("request", (request) => {
      if (new URL(request.url()).pathname === "/api/pro/agenda") calls.push(request.url());
    });
    await page.clock.runFor(29_000);
    // Laisse à une requête éventuelle le temps d'apparaître (temps réel) avant de compter.
    await page.waitForTimeout(500);
    expect(calls).toHaveLength(0);
    // Réponse attendue : la minuterie suivante n'est relancée qu'après elle.
    const firstAnswer = page.waitForResponse((response) => response.url().includes("/api/pro/agenda?"));
    await page.clock.runFor(2_000);
    await firstAnswer;
    expect(calls).toHaveLength(1);
    // since = l'instant du serveur au premier affichage, renvoyé tel quel.
    expect(new URL(calls[0]!).searchParams.get("since")).toMatch(/^\d{4}-\d{2}-\d{2}T/);

    // Page cachée : plus rien ne part, même après plusieurs minutes.
    await page.evaluate(() => {
      Object.defineProperty(document, "visibilityState", { configurable: true, get: () => "hidden" });
      document.dispatchEvent(new Event("visibilitychange"));
    });
    await page.clock.runFor(180_000);
    await page.waitForTimeout(500);
    expect(calls).toHaveLength(1);

    // Retour sur l'onglet : une requête aussitôt.
    await page.evaluate(() => {
      Object.defineProperty(document, "visibilityState", { configurable: true, get: () => "visible" });
      document.dispatchEvent(new Event("visibilitychange"));
    });
    await expect.poll(() => calls.length).toBe(2);
  });

  test("mise à jour en échec : rien les deux premières fois, « updateFailed » à la troisième, effacé au succès", async ({
    page,
  }) => {
    await openAgenda(page, { appointments: [{ name: "Omar Kettani", startsAt: at(2, 9) }] });
    await waitForHydration(page);
    const updateFailed = page.getByText("L'agenda n'a pas pu être mis à jour. Nouvel essai dans un instant.");
    await page.route("**/api/pro/agenda?*", (route) => route.fulfill({ status: 500 }));
    for (let attempt = 1; attempt <= 3; attempt += 1) {
      const answered = page.waitForResponse((response) => response.url().includes("/api/pro/agenda?"));
      await triggerUpdate(page);
      await answered;
      // La page doit avoir fini de traiter l'échec : une nouvelle demande annulerait celle en cours (WebKit).
      await page.waitForTimeout(300);
      if (attempt < 3) await expect(updateFailed).toHaveCount(0);
    }
    await expect(updateFailed).toBeVisible();
    // Le contenu reste à l'écran.
    await expect(page.getByText(TEXT.fr.emptyDay)).toBeVisible();
    await page.unroute("**/api/pro/agenda?*");
    await triggerUpdate(page);
    await expect(updateFailed).toHaveCount(0);
  });
});

test.describe("agenda : réseau lent (revue + QA)", { tag: "@views-off" }, () => {
  test("un autre jour qui tarde : squelette (4f), le haut reste en place, puis la liste", async ({
    page,
  }) => {
    await openAgenda(page, { appointments: [{ name: "Omar Kettani", startsAt: at(1, 9) }] });
    await waitForHydration(page);
    await page.route("**/api/pro/agenda?*", async (route) => {
      await new Promise((resolve) => setTimeout(resolve, 1_500));
      await route.continue();
    });
    await ui.next(page).click();
    await expect(page.locator("[aria-busy=true]")).toBeVisible();
    await expect(ui.period(page)).toContainText(`Demain, ${dayLabel(1, "fr")}`);
    await expect(ui.next(page)).toBeVisible();
    await expect(ui.rows(page)).toHaveCount(1);
    await expect(page.locator("[aria-busy=true]")).toHaveCount(0);
  });
});

// Le téléphone peut se croire dans un autre fuseau (beaucoup se croient encore à UTC+1 au Maroc) : le jour et les
// heures viennent du serveur, jamais de l'horloge ni du fuseau du navigateur (ADR 006 et 008).
for (const timezoneId of ["Pacific/Kiritimati", "Pacific/Pago_Pago", "Europe/Paris"]) {
  test.describe(`agenda : navigateur réglé sur ${timezoneId} (revue + QA)`, { tag: "@views-off" }, () => {
    test.use({ timezoneId });

    test("titres, jours et heures restent ceux du Maroc, avec et sans recharger", async ({ page }) => {
      await openAgenda(page, { appointments: [{ name: "Omar Kettani", startsAt: at(1, 9) }] });
      await waitForHydration(page);
      await expect(ui.period(page)).toContainText(`Aujourd'hui · ${capitalize(dayLabel(0, "fr"))}`);
      await ui.next(page).click();
      await expect(page).toHaveURL(new RegExp(`/pro\\?date=${isoDay(1)}$`));
      await expect(ui.period(page)).toContainText(`Demain, ${dayLabel(1, "fr")}`);
      await expect(ui.rows(page).first()).toHaveAccessibleName(
        new RegExp(`^${hm("9 h 00")} à ${hm("10 h 00")}, `),
      );
      await ui.next(page).click();
      await expect(ui.period(page)).toContainText(capitalize(dayLabel(2, "fr")));
      await expect(ui.period(page)).not.toContainText("Demain");
    });
  });
}

test.describe("agenda sans JavaScript", { tag: "@views-off" }, () => {
  test.use({ javaScriptEnabled: false });

  test("les flèches, « Aujourd'hui » et le bouton du lien sont de vrais liens", async ({ page, baseURL }) => {
    // Connexion avec JavaScript (formulaire de code), puis la session dans un navigateur sans JavaScript.
    const browser = page.context().browser()!;
    const withScripts = await browser.newContext({ baseURL });
    const scriptPage = await withScripts.newPage();
    await useOwnClientIp(scriptPage);
    const email = await signIn(scriptPage, uniqueEmail());
    createProfessionalProfile(email, "CLAY", `e2e-${randomUUID()}`);
    addWeeklyAvailability(email);
    addAppointments(email, [{ name: "Omar Kettani", startsAt: at(1, 9) }]);
    await page.context().addCookies(await withScripts.cookies());
    await withScripts.close();

    await page.goto(AGENDA_PATH);
    await expect(ui.period(page)).toContainText("Aujourd'hui");
    await ui.next(page).click();
    await expect(page).toHaveURL(new RegExp(`/pro\\?date=${isoDay(1)}$`));
    await expect(ui.rows(page)).toHaveCount(1);
    await ui.today(page).click();
    await expect(page).toHaveURL(/\/pro$/);
    await expect(ui.period(page)).toContainText("Aujourd'hui");
    await ui.openLink(page).click();
    await expect(page).toHaveURL(/\/pro\/lien$/);
  });
});
