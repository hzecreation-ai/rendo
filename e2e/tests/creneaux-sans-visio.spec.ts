import { expect, type Locator, type Page, test as firstServerTest } from "@playwright/test";
import {
  allOn,
  appointmentRow,
  book,
  dayIn,
  letTimePass,
  type Locale,
  newClientPhone,
  nextMessage,
  openAgendaDay,
  openOtherPerson,
  signInReadyProfessional,
  slotLink,
  test,
  textOf,
} from "./helpers/all-on";
import { type ProfessionalTheme, readJson } from "./helpers/database";
import { useOwnClientIp } from "./helpers/pro-login";
import {
  addPayment,
  changePlan,
  makeSubscriptionReadable,
  makeSubscriptionUnreadable,
  payWithoutVideo,
  setAccountAge,
  setWeek,
  suspendProfessional,
} from "./helpers/subscription";
import {
  blockingAxeViolations,
  enlargeText,
  layoutProblems as rawLayoutProblems,
  singleThemeOf,
  wideFontProblems,
  withBarInFlow,
} from "./support/page-checks";
import { misplacedPunctuation } from "./support/text-direction";

// Ticket 059-r : « Vos créneaux » sans visio, ses bandeaux dans l'agenda, Réglages et « Votre lien ». Cinquième serveur :
// l'abonnement y est ouvert ; premier serveur : il ne l'est pas, rien ne change.

const SLOTS = "/pro/reglages/creneaux";
const NAME = "Nadia Tazi";
const DATA_THEME = { CLAY: "clay", NIGHT_SAFFRON: "night-saffron", INK: "ink" } as const;

/** Textes exacts de l'avis du PO du 2026-12-28 (deux formules, partie 4). */
const TEXT = {
  fr: {
    help: "Changez les heures jour par jour.",
    endsOn: (d: string) =>
      `Vos clients peuvent réserver en visio jusqu'au ${d}. Ensuite, vos plages en visio seront fermées, pas effacées.`,
    closed:
      "Votre formule est sans visio\u00A0: vos plages en visio sont fermées. Elles sont gardées et rouvriront si la visio revient.",
    noInPerson:
      "Vous n'avez aucune plage sur place\u00A0: vos clients ne peuvent pas réserver pour le moment.",
    tag: "Visio · fermée",
    toInPerson: "Passer sur place",
    toInPersonMonday: /^Passer sur place la plage du lundi, 9\sh\s–\u2060\s12\sh$/,
    refused:
      "Votre formule est maintenant sans visio. Vos créneaux n'ont pas été enregistrés. Passez sur place, ou retirez, les plages en visio ajoutées ou modifiées, puis enregistrez.",
    refusedRange: "Cette plage n'est pas enregistrée\u00A0: la visio est fermée.",
    refusedLinks: [
      /^Mardi, 9\sh\s–\s11\sh\s: plage non enregistrée$/,
      /^Samedi, 9\sh\s–\s13\sh\s: plage non enregistrée$/,
    ],
    hint: "Jours et heures",
    fullHint: "Jours, heures, visio ou sur place",
    bannerEnds: (d: string) => `Vos clients peuvent réserver en visio jusqu'au ${d}.`,
    bannerNoInPerson: "Vos clients ne peuvent pas réserver\u00A0: vous n'avez aucune plage sur place.",
    bannerLink: "Voir vos créneaux",
    linkClosed: "Vos clients ne peuvent pas réserver avec ce lien pour le moment.",
  },
  ar: {
    help: "غيّروا الساعات يومًا بيوم.",
    endsOn: (d: string) =>
      `يمكن لزبائنكم الحجز عبر الفيديو إلى غاية ${d}. بعد ذلك، ستُغلق فترات الفيديو دون حذفها.`,
    closed: "صيغتكم بدون فيديو: فترات الفيديو مغلقة. نحتفظ بها وستُفتح من جديد إذا عاد الفيديو.",
    noInPerson: "ليست لديكم أي فترة حضورية: لا يمكن لزبائنكم الحجز حاليًا.",
    tag: "فيديو · مغلقة",
    toInPerson: "تحويل إلى حضوري",
    toInPersonMonday: /^تحويل إلى حضوري، فترة الاثنين، \u206609:00\s–\u2060\s12:00\u2069$/,
    refused:
      "صيغتكم الآن بدون فيديو. لم تُحفظ أوقاتكم. حوّلوا فترات الفيديو التي أضفتموها أو غيّرتموها إلى حضورية، أو احذفوها، ثم احفظوا.",
    refusedRange: "هذه الفترة غير محفوظة: الفيديو مغلق.",
    refusedLinks: [
      /^الثلاثاء، \u206609:00\s–\s11:00\u2069: فترة غير محفوظة$/,
      /^السبت، \u206609:00\s–\s13:00\u2069: فترة غير محفوظة$/,
    ],
    hint: "الأيام والساعات",
    fullHint: "الأيام والساعات، فيديو أو حضوريًا",
    bannerEnds: (d: string) => `يمكن لزبائنكم الحجز عبر الفيديو إلى غاية ${d}.`,
    bannerNoInPerson: "لا يمكن لزبائنكم الحجز: ليست لديكم أي فترة حضورية.",
    bannerLink: "عرض أوقاتكم المتاحة",
    linkClosed: "لا يمكن لزبائنكم الحجز بهذا الرابط حاليًا.",
  },
} as const;

test.describe.configure({ timeout: 120_000 });
for (const each of [test, firstServerTest]) {
  each.beforeEach(async ({ page }) => {
    await useOwnClientIp(page);
  });
}

/** « 4 février 2027 » / « 4 فبراير 2027 ». */
function written(isoDay: string, locale: Locale): string {
  const date = new Date(isoDay);
  const month = new Intl.DateTimeFormat(locale === "ar" ? "ar-MA-u-nu-latn" : "fr", {
    month: "long",
    timeZone: "UTC",
  }).format(date);
  const day = date.getUTCDate();
  return `${day === 1 && locale === "fr" ? "1er" : day} ${month} ${date.getUTCFullYear()}`;
}

const banner = (page: Page) => page.locator("[data-subscription-banner]");
const closedRows = (page: Page) => page.locator("main [data-closed-range]");
const mainText = (page: Page, text: string) => page.locator("main").getByText(text, { exact: true });
/** Choix « Visio | Sur place » d'une plage. */
const modeChoices = (page: Page) => page.locator('main input[type="radio"][name^="mode."]');
const startOf = (scope: Page | Locator) => scope.locator('select[name^="start."]');

/**
 * Défauts de mise en page, barre « Enregistrer » remise à sa place, sans les libellés des heures réservés au lecteur
 * d'écran (1 px de large exprès : ils « débordent » toujours).
 */
async function layoutProblems(page: Page, measure = rawLayoutProblems): Promise<string[]> {
  const style = await page.addStyleTag({ content: "main label.sr-only { display: none !important; }" });
  const problems = await withBarInFlow(page, (measured) => measure(measured));
  await style.evaluate((element) => (element as Element).remove());
  return problems;
}

/** P3 prêt à servir : scripts chargés. */
async function openSlots(page: Page) {
  await page.goto(SLOTS);
  await expect(page.locator('main input[name="enhanced"]')).toHaveCount(1);
}

const button = (page: Page, locale: Locale, key: string) =>
  page.getByRole("button", { name: textOf(locale)("proSlots", key), exact: true });

async function save(page: Page, locale: Locale) {
  await button(page, locale, "save").click();
  await expect(page).toHaveURL(/\/pro\/reglages\?/);
}

/** Semaine enregistrée : « 1 09:00-12:00 VIDEO ». */
const savedWeek = (slug: string) =>
  readJson<string[] | null>(
    `SELECT json_agg(w."weekday" || ' ' || w."startLocal" || '-' || w."endLocal" || ' ' || w."mode" ` +
      `ORDER BY w."weekday", w."startLocal") FROM "WeeklyAvailability" w ` +
      `JOIN "Professional" p ON p."id" = w."professionalId" WHERE p."slug" = '${slug}'`,
  ) ?? [];

const MONDAY_VIDEO = { weekday: 1, start: "09:00", end: "12:00", mode: "VIDEO" } as const;
const MONDAY_IN_PERSON = { weekday: 1, start: "14:00", end: "17:00", mode: "IN_PERSON" } as const;

for (const { theme, locale, project } of [
  { theme: "CLAY", locale: "fr", project: "chromium-phone" },
  { theme: "NIGHT_SAFFRON", locale: "ar", project: "webkit-phone" },
  { theme: "INK", locale: "ar", project: "chromium-phone" },
  { theme: "CLAY", locale: "ar", project: "chromium-desktop" },
  { theme: "NIGHT_SAFFRON", locale: "fr", project: "chromium-desktop" },
  { theme: "INK", locale: "fr", project: "webkit-desktop" },
] as const satisfies readonly { theme: ProfessionalTheme; locale: Locale; project: string }[]) {
  test(
    `${DATA_THEME[theme]}, ${locale} : plages fermées gardées, aucune plage sur place, « Tout sur place », retour de la visio (CA1, CA2, CA5, CA6)`,
    allOn(project),
    async ({ page, browser, baseURL, isMobile }) => {
      const text = TEXT[locale];
      const t = textOf(locale);
      const { slug } = await signInReadyProfessional(page, { baseURL, locale, name: NAME, theme });
      const other = await openOtherPerson(browser, { baseURL, isMobile, locale });
      const day = dayIn(3);
      const check = async (label: string) => {
        expect(await singleThemeOf(page), label).toBe(DATA_THEME[theme]);
        expect(await blockingAxeViolations(page), label).toEqual([]);
        expect(await layoutProblems(page), label).toEqual([]);
        expect(await misplacedPunctuation(page), label).toEqual([]);
      };
      payWithoutVideo(slug);
      const before = savedWeek(slug);

      // Réglages : « Jours et heures », puis P3.
      await page.goto("/pro/reglages");
      const row = page.locator(`main a[href="${SLOTS}"]`);
      await expect(row).toContainText(text.hint);
      await expect(row).not.toContainText(text.fullHint);
      await row.click();
      await expect(page).toHaveURL(SLOTS);
      await expect(page.locator('main input[name="enhanced"]')).toHaveCount(1);

      // Aucun choix de mode ; les sept matins en visio sont fermés, chacun à sa place dans son jour.
      await expect(modeChoices(page)).toHaveCount(0);
      await expect(button(page, locale, "allModes.video")).toHaveCount(0);
      await expect(button(page, locale, "allModes.inPerson")).toBeVisible();
      await expect(mainText(page, text.help)).toBeVisible();
      await expect(closedRows(page)).toHaveCount(7);
      await expect(mainText(page, text.tag)).toHaveCount(7);
      await expect(startOf(page)).toHaveCount(7);
      await expect(mainText(page, text.closed)).toBeVisible();
      await expect(mainText(page, text.noInPerson)).toHaveCount(0);
      const monday = page.locator("main section > ul > li").first();
      await expect(monday.locator("li").first()).toHaveAttribute("data-closed-range", "");
      await expect(monday.locator("li").nth(1).locator("select")).toHaveCount(2);
      const move = closedRows(page).first().getByRole("button").first();
      await expect(move).toHaveAccessibleName(text.toInPersonMonday);
      await expect(move).toHaveText(text.toInPerson);
      for (const control of await closedRows(page).first().getByRole("button").all()) {
        const box = (await control.boundingBox())!;
        expect(Math.min(box.height, box.width)).toBeGreaterThanOrEqual(48);
      }
      await expect(page.locator("main .bg-primary button, main button.bg-primary")).toHaveCount(1);
      await check("plages fermées");

      // Enregistrer sans y toucher : rien ne change en base.
      await save(page, locale);
      expect(savedWeek(slug)).toEqual(before);
      await page.goto("/pro");
      await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
      await expect(banner(page)).toHaveCount(0);

      // La visio revient : mêmes plages, ouvertes sans rien refaire ; le client les voit.
      changePlan(slug, "WITH_VIDEO");
      await openSlots(page);
      await expect(closedRows(page)).toHaveCount(0);
      await expect(page.locator('main input[name^="mode."][value="VIDEO"]:checked')).toHaveCount(7);
      await expect(page.locator("main")).not.toContainText(text.closed);
      await other.page.goto(`/${slug}?jour=${day}`);
      await expect(slotLink(other.page, slug, day, "09:00")).toBeVisible();

      // Sans visio et plus aucune plage sur place : P3, l'agenda et « Votre lien » le disent.
      changePlan(slug, "WITHOUT_VIDEO");
      setWeek(
        slug,
        [0, 1, 2, 3, 4, 5, 6].map((weekday) => ({ ...MONDAY_VIDEO, weekday })),
      );
      await page.goto("/pro/lien");
      await expect(mainText(page, text.linkClosed)).toBeVisible();
      for (const view of ["day", "week", "month"]) {
        await page.goto(`/pro?view=${view}`);
        await expect(banner(page).locator("p"), view).toHaveText(text.bannerNoInPerson);
        expect(await layoutProblems(page), view).toEqual([]);
      }
      await check("bandeau, aucune plage sur place");
      await expect(page.locator("main [role=alert]")).toHaveCount(0);
      const link = banner(page).getByRole("link", { name: text.bannerLink, exact: true });
      expect((await link.boundingBox())!.height).toBeGreaterThanOrEqual(48);
      await link.click();
      await expect(page).toHaveURL(SLOTS);
      await expect(page.locator('main input[name="enhanced"]')).toHaveCount(1);
      const top = await mainText(page, text.closed).boundingBox();
      expect((await mainText(page, text.noInPerson).boundingBox())!.y).toBeGreaterThan(top!.y);
      await check("aucune plage sur place");

      // « Tout sur place », puis « Enregistrer » : un client peut réserver.
      await button(page, locale, "allModes.inPerson").click();
      await expect(closedRows(page)).toHaveCount(0);
      await expect(button(page, locale, "allModes.inPerson")).toHaveCount(0);
      await expect(startOf(page).first()).toBeFocused();
      await expect(
        page.getByRole("status").filter({ hasText: t("proSlots", "allModes.doneInPerson") }),
      ).toBeAttached();
      // Le message décrit ce qui est enregistré : il reste jusque-là.
      await expect(mainText(page, text.noInPerson)).toBeVisible();
      await save(page, locale);
      expect(savedWeek(slug).every((range) => range.endsWith("IN_PERSON"))).toBe(true);
      await openSlots(page);
      await expect(mainText(page, text.closed)).toHaveCount(0);
      await expect(mainText(page, text.noInPerson)).toHaveCount(0);
      await expect(page.locator("main")).not.toContainText(t("proSlots", "allModes.label"));
      await check("sans plage fermée");
      await page.goto("/pro");
      await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
      await expect(banner(page)).toHaveCount(0);
      await other.page.goto(`/${slug}?jour=${day}`);
      await expect(slotLink(other.page, slug, day, "09:00")).toBeVisible();
      await other.context.close();
    },
  );
}

for (const project of ["chromium-desktop", "webkit-phone"] as const) {
  test(
    `${project} : une plage passée sur place au clavier, ajout, proposition, retrait et chevauchement (CA1, CA2)`,
    allOn(project),
    async ({ page, baseURL }) => {
      const { slug } = await signInReadyProfessional(page, { baseURL, locale: "fr", name: NAME });
      payWithoutVideo(slug);
      setWeek(slug, [
        MONDAY_VIDEO,
        { weekday: 1, start: "14:00", end: "18:00", mode: "VIDEO" },
        { weekday: 2, start: "14:00", end: "18:00", mode: "VIDEO" },
        { weekday: 3, start: "14:00", end: "18:00", mode: "VIDEO" },
      ]);
      await openSlots(page);

      // Au clavier : la plage devient ordinaire, focus sur son heure de début.
      const first = page.getByRole("button", { name: TEXT.fr.toInPersonMonday });
      await first.focus();
      await page.keyboard.press("Enter");
      const mondayStart = page.getByLabel("Début, lundi, plage 1", { exact: true });
      await expect(mondayStart).toBeFocused();
      await expect(closedRows(page)).toHaveCount(3);

      // « Retirer » une plage fermée, puis une plage ajoutée, puis une proposition qui en rencontre une fermée.
      await page.getByRole("button", { name: /^Retirer la plage du mercredi/ }).click();
      await expect(closedRows(page)).toHaveCount(2);
      const dayRow = (name: string) =>
        page
          .locator("main section > ul > li")
          .filter({ has: page.getByRole("heading", { level: 3, name, exact: true }) });
      await dayRow("jeudi").getByRole("button", { name: "Ajouter une plage" }).click();
      await expect(modeChoices(page)).toHaveCount(0);
      await page.getByRole("checkbox", { name: /^Le samedi matin/ }).check();
      await page.getByRole("checkbox", { name: /^En semaine, en journée/ }).check();
      await expect(mainText(page, textOf("fr")("proSlots", "preset.kept"))).toBeVisible();
      await page.getByRole("checkbox", { name: /^En semaine, en journée/ }).uncheck();

      // Chevauchement : l'erreur est sous la plage sur place, placée ici avant la plage fermée.
      await page.getByLabel("Fin, lundi, plage 1", { exact: true }).selectOption("15:00");
      await button(page, "fr", "save").click();
      const summary = page.locator("main [role=alert]");
      await expect(summary).toBeFocused();
      await expect(mondayStart).toHaveAttribute("aria-invalid", "true");
      await expect(dayRow("lundi")).toContainText(/Cette plage chevauche celle de 14\sh\s–\u2060\s18\sh\./);
      await expect(closedRows(page).first()).not.toContainText("chevauche");
      await summary.getByRole("link").click();
      await expect(mondayStart).toBeFocused();
      await page.getByLabel("Fin, lundi, plage 1", { exact: true }).selectOption("11:00");
      await save(page, "fr");
      expect(savedWeek(slug)).toEqual([
        "1 09:00-11:00 IN_PERSON",
        "1 14:00-18:00 VIDEO",
        "2 14:00-18:00 VIDEO",
        "4 09:00-12:00 IN_PERSON",
        "6 09:00-13:00 IN_PERSON",
      ]);

      // Plus aucune plage : l'erreur habituelle.
      setWeek(slug, [MONDAY_VIDEO]);
      await openSlots(page);
      await page.getByRole("button", { name: /^Retirer la plage du lundi/ }).click();
      await button(page, "fr", "save").click();
      await expect(summary).toHaveText(textOf("fr")("proSlots", "error.noRange"));
      expect(savedWeek(slug)).toEqual(["1 09:00-12:00 VIDEO"]);
    },
  );
}

for (const [locale, project] of [
  ["fr", "chromium-phone"],
  ["ar", "webkit-desktop"],
] as const) {
  test(
    `${locale} : la formule change pendant que la page est ouverte : refus clair, saisie gardée (CA3)`,
    allOn(project),
    async ({ page, baseURL }) => {
      const text = TEXT[locale];
      const { slug } = await signInReadyProfessional(page, { baseURL, locale, name: NAME });
      setWeek(slug, [MONDAY_VIDEO, MONDAY_IN_PERSON, { ...MONDAY_VIDEO, weekday: 2 }]);
      const before = savedWeek(slug);
      await openSlots(page);
      await expect(modeChoices(page)).toHaveCount(6);
      // Lundi ne change pas ; mardi finit plus tôt ; samedi s'ajoute, en visio.
      await page.locator('select[name^="end."]').nth(2).selectOption("11:00");
      await page.locator('input[name="preset"][value="saturdayMorning"]').check();
      payWithoutVideo(slug);
      await button(page, locale, "save").click();
      const summary = page.locator("main [role=alert]");
      await expect(summary.locator("p")).toHaveText(text.refused);
      await expect(summary).toBeFocused();
      expect(savedWeek(slug)).toEqual(before);

      // La page est passée « sans visio » ; les deux plages en cause sont signalées, pas celle du lundi.
      await expect(modeChoices(page)).toHaveCount(0);
      await expect(mainText(page, text.closed)).toBeVisible();
      await expect(closedRows(page)).toHaveCount(3);
      const inCause = page.locator("main [data-closed-range] button[aria-describedby]");
      const links = summary.getByRole("link");
      await expect(inCause).toHaveCount(2);
      await expect(mainText(page, text.refusedRange)).toHaveCount(2);
      await expect(links).toHaveText([...text.refusedLinks]);
      // Chaque lien, au clavier, mène au bouton de sa plage, qui dit pourquoi elle est refusée.
      for (const index of [0, 1]) {
        await links.nth(index).focus();
        await page.keyboard.press("Enter");
        await expect(inCause.nth(index)).toBeFocused();
        await expect(inCause.nth(index)).toHaveAccessibleDescription(text.refusedRange);
      }
      expect(await misplacedPunctuation(page)).toEqual([]);
      expect(await blockingAxeViolations(page)).toEqual([]);
      expect(await layoutProblems(page)).toEqual([]);

      // Renvoyée telle quelle : refusée encore. Mardi passé sur place, samedi retiré : enregistré.
      await button(page, locale, "save").click();
      await expect(summary.locator("p")).toHaveText(text.refused);
      expect(savedWeek(slug)).toEqual(before);
      await inCause.first().click();
      await expect(inCause).toHaveCount(1);
      await expect(links).toHaveText([text.refusedLinks[1]]);
      await expect(mainText(page, text.refusedRange)).toHaveCount(1);
      await closedRows(page).last().getByRole("button").last().click();
      await expect(inCause).toHaveCount(0);
      await expect(links).toHaveCount(0);
      await expect(mainText(page, text.refusedRange)).toHaveCount(0);
      await expect(summary.locator("p")).toHaveText(text.refused);
      await save(page, locale);
      expect(savedWeek(slug)).toEqual([
        "1 09:00-12:00 VIDEO",
        "1 14:00-17:00 IN_PERSON",
        "2 09:00-11:00 IN_PERSON",
      ]);
    },
  );
}

test(
  "envoi direct d'une plage en visio : refusé par le serveur ; sans JavaScript, une proposition est sur place (CA1, CA3)",
  allOn("chromium-desktop"),
  async ({ page, browser, baseURL }) => {
    const { slug } = await signInReadyProfessional(page, { baseURL, locale: "fr", name: NAME });
    payWithoutVideo(slug);
    setWeek(slug, [MONDAY_VIDEO, MONDAY_IN_PERSON]);
    const before = savedWeek(slug);
    await openSlots(page);
    // Page falsifiée : la plage sur place est envoyée en visio.
    await page
      .locator('input[type="hidden"][name^="mode."][value="IN_PERSON"]')
      .evaluate((input) => ((input as HTMLInputElement).value = "VIDEO"));
    await button(page, "fr", "save").click();
    await expect(page.locator("main [role=alert]")).toContainText(TEXT.fr.refused);
    expect(savedWeek(slug)).toEqual(before);

    const storageState = await page.context().storageState();
    const context = await browser.newContext({ javaScriptEnabled: false, baseURL, storageState });
    const plain = await context.newPage();
    await useOwnClientIp(plain);
    await plain.goto(SLOTS);
    await expect(closedRows(plain)).toHaveCount(1);
    await plain.locator('input[name="preset"][value="saturdayMorning"]').check({ force: true });
    await plain.getByRole("button", { name: "Enregistrer", exact: true }).click();
    await expect(plain).toHaveURL(/\/pro\/reglages\?/);
    expect(savedWeek(slug)).toEqual([...before, "6 09:00-13:00 IN_PERSON"]);
    await context.close();
  },
);

for (const [locale, project] of [
  ["fr", "chromium-phone"],
  ["ar", "chromium-desktop"],
  ["ar", "webkit-phone"],
] as const) {
  test(
    `${locale}, ${project} : fin de la visio déjà connue : annoncée par P3, puis par l'agenda les 7 derniers jours (CA4, CA5 bis)`,
    allOn(project),
    async ({ page, baseURL }) => {
      const text = TEXT[locale];
      const { slug } = await signInReadyProfessional(page, { baseURL, locale, name: NAME });
      // Essai sans paiement derrière : rien à annoncer.
      setAccountAge(slug, 10);
      await openSlots(page);
      await expect(page.locator("main")).not.toContainText(text.endsOn("").slice(0, 25));

      let videoEnd = setAccountAge(slug, 10);
      addPayment(slug, { plan: "WITHOUT_VIDEO", months: 12, daysAgo: 1 });
      await openSlots(page);
      await expect(mainText(page, text.endsOn(written(videoEnd, locale)))).toBeVisible();
      await expect(modeChoices(page)).toHaveCount(28);
      await expect(button(page, locale, "allModes.video")).toBeVisible();
      await expect(closedRows(page)).toHaveCount(0);
      expect(await blockingAxeViolations(page)).toEqual([]);
      expect(await layoutProblems(page)).toEqual([]);
      expect(await misplacedPunctuation(page)).toEqual([]);

      for (const [age, isShown] of [
        [10, false],
        [23, false],
        [24, true],
        [30, true],
        [31, false],
      ] as const) {
        videoEnd = setAccountAge(slug, age);
        await page.goto("/pro");
        await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
        if (isShown) {
          await expect(banner(page).locator("p"), `${age} jours`).toHaveText(
            text.bannerEnds(written(videoEnd, locale)),
          );
        } else await expect(banner(page), `${age} jours`).toHaveCount(0);
      }

      setAccountAge(slug, 30);
      await page.goto("/pro");
      expect(await blockingAxeViolations(page)).toEqual([]);
      expect(await layoutProblems(page)).toEqual([]);
      await banner(page).getByRole("link", { name: text.bannerLink, exact: true }).click();
      await expect(page).toHaveURL(SLOTS);
      // Encore ouverte : une plage en visio s'ajoute.
      await expect(modeChoices(page)).toHaveCount(28);

      // Aucune plage en visio : pas de bandeau.
      setWeek(slug, [MONDAY_IN_PERSON]);
      await page.goto("/pro");
      await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
      await expect(banner(page)).toHaveCount(0);
    },
  );
}

for (const [locale, project] of [
  ["fr", "chromium-phone"],
  ["ar", "webkit-desktop"],
] as const) {
  test(
    `${locale} : sans aucune plage : la carte « sans créneaux » seule ; avec un rendez-vous, le bandeau reste (CA5)`,
    allOn(project),
    async ({ page, browser, baseURL, isMobile }) => {
      const t = textOf(locale);
      const { slug } = await signInReadyProfessional(page, { baseURL, locale, name: NAME });
      payWithoutVideo(slug);
      const card = page.getByText(t("proAgenda", "noSlots.title"), { exact: true });
      setWeek(slug, []);
      for (const view of ["day", "week", "month"]) {
        await page.goto(`/pro?view=${view}`);
        await expect(card, view).toBeVisible();
        await expect(banner(page), view).toHaveCount(0);
      }
      expect(await layoutProblems(page)).toEqual([]);
      await page.goto("/pro/lien");
      await expect(mainText(page, t("proLink", "noSlots"))).toBeVisible();
      await expect(mainText(page, TEXT[locale].linkClosed)).toHaveCount(0);

      setWeek(
        slug,
        [0, 1, 2, 3, 4, 5, 6].map((weekday) => ({ ...MONDAY_IN_PERSON, weekday })),
      );
      const other = await openOtherPerson(browser, { baseURL, isMobile, locale });
      await book(other.page, {
        slug,
        day: dayIn(3),
        time: "14:00",
        name: "Salma Bennani",
        phone: newClientPhone(),
        locale,
      });
      await other.context.close();
      setWeek(slug, []);
      await page.goto("/pro?view=day");
      await expect(card).toHaveCount(0);
      await expect(banner(page).locator("p")).toHaveText(TEXT[locale].bannerNoInPerson);
    },
  );
}

test(
  "visio réservée, puis formule sans visio : agenda, rappel et « Rejoindre la visio » pour les deux (CA8)",
  allOn("chromium-desktop"),
  async ({ page: pro, browser, baseURL, isMobile }) => {
    const t = textOf("fr");
    const { slug } = await signInReadyProfessional(pro, { baseURL, locale: "fr", name: NAME });
    const other = await openOtherPerson(browser, { baseURL, isMobile, locale: "fr" });
    const client = other.page;
    const phone = newClientPhone();
    const id = await book(client, {
      slug,
      day: dayIn(2),
      time: "09:00",
      name: "Salma Bennani",
      phone,
      locale: "fr",
    });
    payWithoutVideo(slug);
    setWeek(slug, [MONDAY_VIDEO]);
    letTimePass(id, { reminder: "HOUR_BEFORE" });
    const reminder = await nextMessage(phone, 1);
    expect(reminder.templateName).toBe("rappel_visio");
    letTimePass(id, { startsInMin: 5 });

    await client.goto(`/visio/${reminder.urlButton!.value}`);
    await client.getByRole("button", { name: t("video", "prejoin.enter"), exact: true }).click();
    await expect(client.getByRole("group", { name: t("video", "room.controls") })).toBeVisible({
      timeout: 20_000,
    });
    const startsAt = readJson<string>(`SELECT "startsAt" FROM "Appointment" WHERE "id" = '${id}'`);
    await openAgendaDay(pro, startsAt.slice(0, 10));
    await expect(banner(pro).locator("p")).toHaveText(TEXT.fr.bannerNoInPerson);
    await appointmentRow(pro, id).click();
    await pro.getByRole("link", { name: t("proAppointment", "joinVideo"), exact: true }).click();
    await pro.getByRole("button", { name: t("video", "prejoin.enter"), exact: true }).click();
    await expect(pro.getByRole("group", { name: t("video", "room.controls") })).toBeVisible({
      timeout: 20_000,
    });
    await other.context.close();
  },
);

for (const [locale, project] of [
  ["fr", "chromium-phone"],
  ["ar", "chromium-phone"],
  ["fr", "webkit-phone"],
  ["ar", "webkit-phone"],
] as const) {
  test(
    `${locale}, ${project} : heures les plus longues, 320 px, police à 200 % et police large : rien n'est coupé`,
    allOn(project),
    async ({ page, baseURL }) => {
      const { slug } = await signInReadyProfessional(page, { baseURL, locale, name: NAME });
      payWithoutVideo(slug);
      setWeek(slug, [
        { weekday: 3, start: "10:15", end: "12:45", mode: "IN_PERSON" },
        { weekday: 3, start: "14:15", end: "23:45", mode: "VIDEO" },
      ]);
      await openSlots(page);
      expect(await layoutProblems(page, wideFontProblems)).toEqual([]);
      await page.setViewportSize({ width: 320, height: 640 });
      expect(await layoutProblems(page)).toEqual([]);
      await enlargeText(page);
      expect(await layoutProblems(page)).toEqual([]);
      // Heures de la plage fermée : deux lignes au plus, coupées après le tiret, jamais au milieu d'une heure.
      const lines = await closedRows(page)
        .locator("bdi")
        .evaluate((element) => {
          const { lineHeight } = getComputedStyle(element);
          return Math.round(element.getBoundingClientRect().height / parseFloat(lineHeight));
        });
      expect(lines).toBeLessThanOrEqual(2);
      expect(await misplacedPunctuation(page)).toEqual([]);
      expect(await blockingAxeViolations(page)).toEqual([]);

      setWeek(slug, [MONDAY_VIDEO]);
      for (const path of [SLOTS, "/pro?view=day", "/pro?view=week", "/pro?view=month"]) {
        await page.goto(path);
        await enlargeText(page);
        await expect(
          mainText(page, path === SLOTS ? TEXT[locale].noInPerson : TEXT[locale].bannerNoInPerson),
        ).toBeVisible();
        expect(await layoutProblems(page), path).toEqual([]);
      }
    },
  );
}

for (const locale of ["fr", "ar"] as const) {
  firstServerTest(
    `${locale} : abonnement pas ouvert, même avec un paiement sans visio noté : rien ne change (CA7)`,
    async ({ page, baseURL }) => {
      const text = TEXT[locale];
      const { slug } = await signInReadyProfessional(page, { baseURL, locale, name: NAME });
      payWithoutVideo(slug);
      setWeek(slug, [MONDAY_VIDEO]);
      await page.goto("/pro/reglages");
      await expect(page.locator(`main a[href="${SLOTS}"]`)).toContainText(text.fullHint);
      await openSlots(page);
      await expect(modeChoices(page)).toHaveCount(2);
      await expect(button(page, locale, "allModes.video")).toBeVisible();
      await expect(closedRows(page)).toHaveCount(0);
      await expect(page.locator("main")).not.toContainText(text.closed);
      await page.goto("/pro");
      await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
      await expect(banner(page)).toHaveCount(0);
    },
  );
}

// --- Ajouts de la revue + QA ------------------------------------------------------------------------------------------

const TUESDAY_VIDEO = { ...MONDAY_VIDEO, weekday: 2 } as const;

for (const project of ["chromium-phone", "webkit-desktop"] as const) {
  test(
    `${project} : page ouverte sans visio, la visio revient avant l'envoi : seule la plage passée sur place change (CA2, CA6)`,
    allOn(project),
    async ({ page, baseURL }) => {
      const { slug } = await signInReadyProfessional(page, { baseURL, locale: "fr", name: NAME });
      payWithoutVideo(slug);
      setWeek(slug, [MONDAY_VIDEO, TUESDAY_VIDEO]);
      await openSlots(page);
      changePlan(slug, "WITH_VIDEO");
      await save(page, "fr");
      expect(savedWeek(slug)).toEqual(["1 09:00-12:00 VIDEO", "2 09:00-12:00 VIDEO"]);

      changePlan(slug, "WITHOUT_VIDEO");
      await openSlots(page);
      await page.getByRole("button", { name: TEXT.fr.toInPersonMonday }).click();
      changePlan(slug, "WITH_VIDEO");
      await save(page, "fr");
      expect(savedWeek(slug)).toEqual(["1 09:00-12:00 IN_PERSON", "2 09:00-12:00 VIDEO"]);
    },
  );
}

test(
  "sans JavaScript, formule changée pendant que la page est ouverte : refusée à chaque envoi, saisie gardée, acceptée au retour de la visio (CA3)",
  allOn("chromium-desktop"),
  async ({ page, browser, baseURL }) => {
    const { slug } = await signInReadyProfessional(page, { baseURL, locale: "fr", name: NAME });
    setWeek(slug, [MONDAY_VIDEO, TUESDAY_VIDEO]);
    const before = savedWeek(slug);
    const storageState = await page.context().storageState();
    const context = await browser.newContext({ javaScriptEnabled: false, baseURL, storageState });
    const plain = await context.newPage();
    await useOwnClientIp(plain);
    const send = () => plain.getByRole("button", { name: "Enregistrer", exact: true }).click();

    // Rien de changé : la page d'avant s'enregistre, les plages restent en visio.
    await plain.goto(SLOTS);
    await expect(modeChoices(plain)).toHaveCount(4);
    payWithoutVideo(slug);
    await send();
    await expect(plain).toHaveURL(/\/pro\/reglages\?/);
    expect(savedWeek(slug)).toEqual(before);

    changePlan(slug, "WITH_VIDEO");
    await plain.goto(SLOTS);
    await plain.locator('select[name^="end."]').nth(1).selectOption("11:00");
    changePlan(slug, "WITHOUT_VIDEO");
    for (const attempt of [1, 2]) {
      await send();
      await expect(plain.locator("main [role=alert]"), `envoi ${attempt}`).toContainText(TEXT.fr.refused);
      await expect(closedRows(plain)).toHaveCount(2);
      await expect(closedRows(plain).nth(1).locator("bdi")).toHaveText(/^9\sh\s–\s11\sh$/);
      // La plage en cause seule porte le texte ; son lien est une ancre ordinaire vers son bouton.
      await expect(mainText(plain, TEXT.fr.refusedRange)).toHaveCount(1);
      const move = closedRows(plain).nth(1).getByRole("button").first();
      await expect(move).toHaveAccessibleDescription(TEXT.fr.refusedRange);
      const link = plain.locator("main [role=alert]").getByRole("link");
      await expect(link).toHaveAttribute("href", `#${await move.getAttribute("id")}`);
      expect(savedWeek(slug), `envoi ${attempt}`).toEqual(before);
    }
    changePlan(slug, "WITH_VIDEO");
    await send();
    await expect(plain).toHaveURL(/\/pro\/reglages\?/);
    expect(savedWeek(slug)).toEqual(["1 09:00-12:00 VIDEO", "2 09:00-11:00 VIDEO"]);
    await context.close();
  },
);

test(
  "double envoi, puis page plus ancienne : une plage fermée n'est ni doublée ni remise après son retrait (CA2, CA3)",
  allOn("chromium-desktop"),
  async ({ page, baseURL }) => {
    const { slug } = await signInReadyProfessional(page, { baseURL, locale: "fr", name: NAME });
    payWithoutVideo(slug);
    setWeek(slug, [MONDAY_VIDEO, MONDAY_IN_PERSON, TUESDAY_VIDEO]);
    const before = savedWeek(slug);
    const older = await page.context().newPage();
    await useOwnClientIp(older);
    await openSlots(older);
    await openSlots(page);
    await button(page, "fr", "save").evaluate((element) => {
      (element as HTMLButtonElement).click();
      (element as HTMLButtonElement).click();
    });
    await expect(page).toHaveURL(/\/pro\/reglages\?/);
    expect(savedWeek(slug)).toEqual(before);

    await openSlots(page);
    await page.getByRole("button", { name: /^Retirer la plage du mardi/ }).click();
    await save(page, "fr");
    const after = ["1 09:00-12:00 VIDEO", "1 14:00-17:00 IN_PERSON"];
    expect(savedWeek(slug)).toEqual(after);
    await button(older, "fr", "save").click();
    await expect(older.locator("main [role=alert]")).toContainText(TEXT.fr.refused);
    expect(savedWeek(slug)).toEqual(after);
  },
);

test(
  "abonnement illisible au moment de l'envoi : rien d'enregistré, saisie gardée, puis le nouvel envoi passe (CA3)",
  allOn("webkit-phone"),
  async ({ page, baseURL }) => {
    const { slug } = await signInReadyProfessional(page, { baseURL, locale: "fr", name: NAME });
    payWithoutVideo(slug);
    setWeek(slug, [MONDAY_VIDEO, TUESDAY_VIDEO]);
    const before = savedWeek(slug);
    await openSlots(page);
    await page.getByRole("button", { name: TEXT.fr.toInPersonMonday }).click();
    makeSubscriptionUnreadable(slug);
    await button(page, "fr", "save").click();
    await expect(mainText(page, textOf("fr")("proSlots", "error.saveFailed"))).toBeVisible();
    await expect(closedRows(page)).toHaveCount(1);
    await expect(modeChoices(page)).toHaveCount(0);
    expect(savedWeek(slug)).toEqual(before);
    makeSubscriptionReadable(slug);
    await save(page, "fr");
    expect(savedWeek(slug)).toEqual(["1 09:00-12:00 IN_PERSON", "2 09:00-12:00 VIDEO"]);
  },
);

for (const [locale, project] of [
  ["fr", "chromium-phone"],
  ["ar", "chromium-desktop"],
] as const) {
  test(
    `${locale} : compte suspendu : son bandeau seul ; P3 ne dit « fermées » que si la dernière formule est sans visio (CA5)`,
    allOn(project),
    async ({ page, baseURL }) => {
      const text = TEXT[locale];
      const { slug } = await signInReadyProfessional(page, { baseURL, locale, name: NAME });
      setWeek(slug, [MONDAY_VIDEO]);
      const shoot = async (file: string) => {
        const directory = process.env.CAPTURES_DIR;
        if (directory) await page.screenshot({ path: `${directory}/${file}-${locale}.png`, fullPage: true });
      };
      const check = async (name: string, isClosed: boolean) => {
        for (const view of ["day", "week", "month"]) {
          await page.goto(`/pro?view=${view}`);
          await expect(banner(page), `${name}, ${view}`).toHaveCount(1);
          await expect(banner(page).locator("p"), `${name}, ${view}`).toHaveText(
            textOf(locale)("proAgenda", "subscriptionBanner.suspended"),
          );
        }
        await shoot(`60-suspendu-${name}-agenda`);
        await openSlots(page);
        await expect(mainText(page, text.closed), name).toHaveCount(isClosed ? 1 : 0);
        await expect(closedRows(page), name).toHaveCount(isClosed ? 1 : 0);
        await expect(modeChoices(page), name).toHaveCount(isClosed ? 0 : 2);
        await expect(mainText(page, text.noInPerson), name).toHaveCount(0);
        await expect(page.locator("main"), name).not.toContainText(text.endsOn("").slice(0, 25));
        await shoot(`61-suspendu-${name}-creneaux`);
        await page.goto("/pro/lien");
        await expect(mainText(page, text.linkClosed), name).toHaveCount(1);
      };

      // Impayé après l'essai : aucune formule, la visio était comprise.
      setAccountAge(slug, 60);
      await check("impaye-apres-essai", false);
      // À la main, dernier jour de visio : la fin de la visio est connue, mais ne se dit pas.
      setAccountAge(slug, 30);
      addPayment(slug, { plan: "WITHOUT_VIDEO", months: 12, daysAgo: 1 });
      suspendProfessional(slug);
      await check("fin-de-visio-connue", false);
      setAccountAge(slug, 60);
      changePlan(slug, "WITH_VIDEO");
      await check("avec-visio", false);
      changePlan(slug, "WITHOUT_VIDEO");
      await check("sans-visio", true);
      await openSlots(page);
      await save(page, locale);
      expect(savedWeek(slug)).toEqual(["1 09:00-12:00 VIDEO"]);
    },
  );
}

test(
  "au clavier : ordre dans une plage fermée, focus après « Retirer » et « Tout sur place »",
  allOn("chromium-desktop", "chromium-phone"),
  async ({ page, baseURL }) => {
    const { slug } = await signInReadyProfessional(page, { baseURL, locale: "fr", name: NAME });
    payWithoutVideo(slug);
    setWeek(slug, [MONDAY_IN_PERSON, TUESDAY_VIDEO, { ...MONDAY_VIDEO, weekday: 3 }]);
    await openSlots(page);
    const tuesday = closedRows(page).first();
    await tuesday.getByRole("button").first().focus();
    await page.keyboard.press("Tab");
    await expect(tuesday.getByRole("button", { name: /^Retirer la plage du mardi/ })).toBeFocused();
    await page.keyboard.press("Enter");
    await expect(closedRows(page)).toHaveCount(1);
    const addOnTuesday = page
      .locator("main section > ul > li")
      .filter({ has: page.getByRole("heading", { level: 3, name: "mardi", exact: true }) })
      .getByRole("button", { name: "Ajouter une plage" });
    await expect(addOnTuesday).toBeFocused();
    await button(page, "fr", "allModes.inPerson").focus();
    await page.keyboard.press("Enter");
    // La plage changée, pas la première de la semaine, déjà sur place.
    await expect(page.getByLabel("Début, mercredi, plage 1", { exact: true })).toBeFocused();
  },
);

for (const [locale, project] of [
  ["fr", "webkit-phone"],
  ["ar", "chromium-phone"],
] as const) {
  test(
    `${locale} : plages refusées aux heures longues, 320 px et police à 200 % : rien n'est coupé (recette PO, CA3)`,
    allOn(project),
    async ({ page, baseURL }) => {
      const { slug } = await signInReadyProfessional(page, { baseURL, locale, name: NAME });
      setWeek(slug, [{ weekday: 3, start: "14:15", end: "23:30", mode: "VIDEO" }]);
      await openSlots(page);
      await page.locator('select[name^="end."]').selectOption("23:45");
      payWithoutVideo(slug);
      await button(page, locale, "save").click();
      const link = page.locator("main [role=alert]").getByRole("link");
      await expect(link).toBeVisible();
      await page.setViewportSize({ width: 320, height: 640 });
      expect(await layoutProblems(page)).toEqual([]);
      await enlargeText(page);
      await expect(mainText(page, TEXT[locale].refusedRange)).toBeVisible();
      expect(await layoutProblems(page)).toEqual([]);
      expect(await misplacedPunctuation(page)).toEqual([]);
      expect(await blockingAxeViolations(page)).toEqual([]);
      await link.click();
      await expect(closedRows(page).getByRole("button").first()).toBeFocused();
    },
  );
}

for (const [locale, project] of [
  ["fr", "chromium-desktop"],
  ["ar", "webkit-phone"],
] as const) {
  test(
    `${locale} : plusieurs plages refusées, deux le même jour : chacune garde son texte et son lien quand une autre est retirée ou passée sur place (CA3)`,
    allOn(project),
    async ({ page, baseURL }) => {
      const text = TEXT[locale];
      const { slug } = await signInReadyProfessional(page, { baseURL, locale, name: NAME });
      const afternoon = { start: "14:00", end: "18:00", mode: "VIDEO" } as const;
      setWeek(slug, [
        MONDAY_VIDEO,
        { weekday: 1, ...afternoon },
        TUESDAY_VIDEO,
        { weekday: 3, ...afternoon },
      ]);
      await openSlots(page);
      const ends = page.locator('select[name^="end."]');
      await ends.nth(0).selectOption("11:00");
      await ends.nth(1).selectOption("17:00");
      await ends.nth(3).selectOption("16:00");
      payWithoutVideo(slug);
      await button(page, locale, "save").click();

      const links = page.locator("main [role=alert]").getByRole("link");
      const refused = closedRows(page).filter({ hasText: text.refusedRange });
      const expectRefused = async (hours: readonly RegExp[]) => {
        await expect(refused).toHaveCount(hours.length);
        await expect(links).toHaveCount(hours.length);
        for (const [index, pattern] of hours.entries()) {
          await expect(refused.nth(index).locator("bdi")).toHaveText(pattern);
          await expect(links.nth(index)).toHaveText(pattern);
          await links.nth(index).click();
          const move = refused.nth(index).getByRole("button").first();
          await expect(move).toBeFocused();
          await expect(move).toHaveText(text.toInPerson);
          await expect(move).toHaveAccessibleDescription(text.refusedRange);
        }
        await expect(page.locator("main [data-closed-range] button[aria-describedby]")).toHaveCount(
          hours.length,
        );
      };
      const [morning, lateAfternoon, wednesday] = [/11(:00|\sh)/, /17(:00|\sh)/, /16(:00|\sh)/];
      await expectRefused([morning, lateAfternoon, wednesday]);
      expect(await blockingAxeViolations(page)).toEqual([]);

      // Celle du dessus est retirée : les suivantes gardent les leurs, sans décalage.
      await refused.first().getByRole("button").last().click();
      await expectRefused([lateAfternoon, wednesday]);
      await refused.first().getByRole("button").first().click();
      await expect(page.locator('main select[name^="end."]')).toHaveCount(1);
      await expect(page.locator("main select[aria-describedby]")).toHaveCount(0);
      await expectRefused([wednesday]);
      // « Tout sur place » : plus rien à signaler.
      await button(page, locale, "allModes.inPerson").click();
      await expect(links).toHaveCount(0);
      await expect(mainText(page, text.refusedRange)).toHaveCount(0);
      await save(page, locale);
      expect(savedWeek(slug)).toEqual([
        "1 14:00-17:00 IN_PERSON",
        "2 09:00-12:00 IN_PERSON",
        "3 14:00-16:00 IN_PERSON",
      ]);
    },
  );
}

test(
  "plages ajoutées à la main puis refusées : liens de l'encadré dans l'ordre de la semaine, puis des heures (CA3)",
  allOn("chromium-desktop"),
  async ({ page, baseURL }) => {
    const { slug } = await signInReadyProfessional(page, { baseURL, locale: "fr", name: NAME });
    setWeek(slug, [{ weekday: 1, start: "14:00", end: "18:00", mode: "VIDEO" }]);
    await openSlots(page);
    const add = (day: string) =>
      page
        .locator("main section > ul > li")
        .filter({ has: page.getByRole("heading", { level: 3, name: day, exact: true }) })
        .getByRole("button", { name: "Ajouter une plage" })
        .click();
    // Mercredi d'abord, puis lundi, plus tôt que la plage déjà enregistrée, qui change aussi.
    await add("mercredi");
    await page.getByLabel("Fin, lundi, plage 1", { exact: true }).selectOption("17:00");
    await add("lundi");
    await page.getByLabel("Début, lundi, plage 2", { exact: true }).selectOption("08:00");
    await page.getByLabel("Fin, lundi, plage 2", { exact: true }).selectOption("10:00");
    payWithoutVideo(slug);
    await button(page, "fr", "save").click();
    const links = page.locator("main [role=alert]").getByRole("link");
    await expect(links).toHaveText([/^Lundi, 8\sh/, /^Lundi, 14\sh/, /^Mercredi, 9\sh/]);
    // Chaque lien mène à sa plage, où qu'elle soit à l'écran.
    await links.first().click();
    await expect(
      page.getByRole("button", { name: /^Passer sur place la plage du lundi, 8\sh/ }),
    ).toBeFocused();
  },
);
