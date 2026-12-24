import { randomInt, randomUUID } from "node:crypto";
import { type BrowserContext, expect, type Page, test } from "@playwright/test";
import {
  bookAppointment,
  createBookableProfessional,
  type ProfessionalTheme,
  readAppointments,
  runSql,
  type TestRange,
} from "./helpers/database";
import { waitForHydratedField } from "./helpers/client-login";
import { useOwnClientIp } from "./helpers/pro-login";
import {
  blockingAxeViolations,
  enlargeText,
  layoutProblems,
  phoneFieldProblemsAtAllSizes,
} from "./support/page-checks";
import { lineCountOf, misplacedPunctuation, orphanPunctuation } from "./support/text-direction";

// Ticket 015 : le client réserve sans compte (écrans C2 « Vos coordonnées » et C3 « Rendez-vous réservé »),
// maquettes `c2-vos-coordonnees.md` et `c3-rendez-vous-reserve.md`. Professionnels créés par les tests.

const LOCALES = ["fr", "ar"] as const;
type Locale = (typeof LOCALES)[number];

/** Textes exacts du ticket (packages/i18n/src/messages/<langue>/booking.json, time.json, common.json). */
const TEXT = {
  fr: {
    detailsPageTitle: (name: string) => `Vos coordonnées · ${name}`,
    detailsTitle: "Vos coordonnées",
    slotHeading: "Votre créneau",
    change: "Changer",
    changeLabel: "Changer de créneau",
    nameLabel: "Votre nom",
    nameHelp: (name: string) => `${name} le verra dans son agenda.`,
    phoneLabel: "Votre numéro WhatsApp",
    phoneHelp:
      "Vous y recevrez les rappels de ce rendez-vous. Numéro étranger\u00A0: remplacez +212 par l'indicatif de votre pays.",
    notice: (name: string) =>
      `Votre nom et votre numéro sont transmis à ${name} et gardés par Rendo. Ils servent aussi à vous envoyer les rappels par WhatsApp (Meta). Vous pouvez les consulter, les corriger ou les faire effacer.`,
    submit: "Réserver",
    nameRequired: "Indiquez votre nom.",
    invalidPhone: "Vérifiez ce numéro\u00A0: il faut un numéro de mobile, avec l'indicatif du pays.",
    slotTaken: "Ce créneau vient d'être pris. Choisissez-en un autre.",
    slotUnavailable: "Ce créneau n'est plus disponible. Choisissez-en un autre.",
    oneZone: (time: string) => `${time} (heure du Maroc, GMT)`,
    video: "Visio",
    inPerson: "Sur place",
    donePageTitle: (name: string) => `Rendez-vous réservé · ${name}`,
    doneTitle: "Votre rendez-vous est réservé",
    summaryLabel: "Votre rendez-vous",
    modeVideo: "Le lien de la visio sera dans votre rappel WhatsApp.",
    modeInPerson: (name: string) => `À l'adresse convenue avec ${name}.`,
    remindersInfo: (phone: string) =>
      `Vous recevrez un rappel sur WhatsApp la veille, puis une heure avant, au ${phone}. Vous pourrez y confirmer ou annuler.`,
    remindersInfoHourOnly: (phone: string) =>
      `Vous recevrez un rappel sur WhatsApp une heure avant, au ${phone}. Vous pourrez y confirmer ou annuler.`,
    finish: "Terminé",
    offline: "Vous semblez hors ligne. Vérifiez votre connexion, puis réessayez.",
    failed: "La réservation n'a pas abouti. Réessayez dans un instant.",
  },
  ar: {
    detailsPageTitle: (name: string) => `معلوماتكم · ${name}`,
    detailsTitle: "معلوماتكم",
    slotHeading: "موعدكم",
    change: "تغيير",
    changeLabel: "تغيير الموعد",
    nameLabel: "اسمكم",
    nameHelp: (name: string) => `سيظهر في جدول مواعيد ${name}.`,
    phoneLabel: "رقم واتساب الخاص بكم",
    phoneHelp: "ستصلكم تذكيرات هذا الموعد على هذا الرقم. رقم أجنبي: عوّضوا ‎+212 برمز بلدكم.",
    notice: (name: string) =>
      `يُرسَل اسمكم ورقمكم إلى ${name} وتحتفظ بهما روندو. ويُستعملان أيضًا لإرسال التذكيرات عبر واتساب (Meta). يمكنكم الاطلاع عليهما أو تصحيحهما أو طلب حذفهما.`,
    submit: "حجز",
    nameRequired: "اكتبوا اسمكم.",
    invalidPhone: "تحققوا من هذا الرقم: يجب أن يكون رقم هاتف محمول مع رمز البلد.",
    slotTaken: "تم حجز هذا الموعد للتو. اختاروا موعدًا آخر.",
    slotUnavailable: "هذا الموعد لم يعد متاحًا. اختاروا موعدًا آخر.",
    oneZone: (time: string) => `${time} (بتوقيت المغرب، GMT)`,
    video: "فيديو",
    inPerson: "حضوريًا",
    donePageTitle: (name: string) => `تم الحجز · ${name}`,
    doneTitle: "تم حجز موعدكم",
    summaryLabel: "موعدكم",
    modeVideo: "سيكون رابط الفيديو في تذكير واتساب.",
    modeInPerson: (name: string) => `في العنوان المتفق عليه مع ${name}.`,
    remindersInfo: (phone: string) =>
      `ستتوصلون بتذكير على واتساب في اليوم السابق، ثم قبل ساعة، على الرقم ${phone}. ويمكنكم تأكيد الموعد أو إلغاؤه من خلاله.`,
    remindersInfoHourOnly: (phone: string) =>
      `ستتوصلون بتذكير على واتساب قبل ساعة، على الرقم ${phone}. ويمكنكم تأكيد الموعد أو إلغاؤه من خلاله.`,
    finish: "إنهاء",
    offline: "يبدو أنكم غير متصلين بالإنترنت. تحققوا من الاتصال ثم أعيدوا المحاولة.",
  },
} as const;

const HOUR_MS = 60 * 60 * 1000;
const DAY_MS = 24 * HOUR_MS;

/** Attente après « Réserver » : l'action serveur écrit en base ; plus longue quand la machine est chargée. */
const AFTER_SUBMIT = { timeout: 15_000 };
const FR_DAYS = ["Dimanche", "Lundi", "Mardi", "Mercredi", "Jeudi", "Vendredi", "Samedi"];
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
const AR_DAYS = ["الأحد", "الاثنين", "الثلاثاء", "الأربعاء", "الخميس", "الجمعة", "السبت"];
const AR_MONTHS = [
  "يناير",
  "فبراير",
  "مارس",
  "أبريل",
  "ماي",
  "يونيو",
  "يوليوز",
  "غشت",
  "شتنبر",
  "أكتوبر",
  "نونبر",
  "دجنبر",
];

/** Jour du Maroc dans `offset` jours (le Maroc est à UTC+0 toute l'année, ADR 006). */
function moroccoDay(offset: number) {
  const date = new Date(Date.now() + offset * DAY_MS);
  const day = date.getUTCDate();
  return {
    iso: date.toISOString().slice(0, 10),
    weekday: date.getUTCDay(),
    title: {
      fr: `${FR_DAYS[date.getUTCDay()]} ${day === 1 ? "1er" : day} ${FR_MONTHS[date.getUTCMonth()]}`,
      ar: `${AR_DAYS[date.getUTCDay()]} ${day} ${AR_MONTHS[date.getUTCMonth()]}`,
    },
  };
}

/** Chaque jour : matin en visio, après-midi sur place. */
const EVERY_DAY: TestRange[] = [0, 1, 2, 3, 4, 5, 6].flatMap((weekday) => [
  { weekday, start: "09:00", end: "12:00", mode: "VIDEO" as const },
  { weekday, start: "14:00", end: "17:00", mode: "IN_PERSON" as const },
]);

function newSlug(): string {
  return `e2e-c2-${randomUUID()}`;
}

/** Mobile marocain fictif, différent à chaque appel : la limite par numéro (5 par heure) ne gêne pas les tests. */
function uniquePhone(): { typed: string; e164: string; spoken: string } {
  const digits = String(randomInt(10_000_000, 99_999_999));
  const e164 = `+2126${digits}`;
  const grouped = `+212 6 ${digits.slice(0, 2)} ${digits.slice(2, 4)} ${digits.slice(4, 6)} ${digits.slice(6)}`;
  return { typed: grouped, e164, spoken: grouped };
}

/**
 * Vérifie que `value` (adresse de la page, valeur du témoin) ne contient ni le nom ni le numéro du client.
 * BUG-009 : on cherche le numéro entier sous toutes ses formes (E.164, sans « + », national « 06… », 9 ou 8
 * chiffres, chiffres séparés par des espaces, points, tirets…), jamais un morceau de 3 chiffres comme « 612 » :
 * l'adresse et le témoin portent des identifiants aléatoires (adresse `e2e-c2-<uuid>`, identifiant du rendez-vous)
 * qui contiennent souvent de tels morceaux. 8 chiffres précis dans un identifiant hexadécimal : une chance sur
 * plusieurs centaines de millions.
 */
function expectNoClientData(value: string, number: { e164: string; typed: string }, label: string): void {
  expect(value, label).not.toMatch(/Salma|سلمى/);
  const national = number.e164.slice(4); // « 6 » + 8 chiffres
  for (const form of [number.e164, number.e164.slice(1), `0${national}`, national, national.slice(1)]) {
    expect(value, `${label} : ${form}`).not.toContain(form);
  }
  // Chiffres séparés (« 6 12 34 56 78 », « 6.12.34.56.78 », « 6-12-34-56-78 »), avec ou sans indicatif.
  const separated = new RegExp(national.split("").join("[\\s.\\-_/+]*"));
  expect(value, `${label} : chiffres séparés`).not.toMatch(separated);
  expect(decodeURIComponent(value), `${label} : forme décodée`).not.toMatch(separated);
}

/** Chiffres arabes orientaux (clavier arabe du téléphone). */
function toEasternDigits(text: string): string {
  return text.replace(/[0-9]/g, (digit) => String.fromCharCode(0x0660 + Number(digit)));
}

// Chaque test a sa propre adresse IP (limite de 20 envois par quart d'heure et par adresse, CA8).
test.beforeEach(async ({ page }) => {
  await useOwnClientIp(page);
});

async function useLocale(context: BrowserContext, baseURL: string | undefined, locale: Locale) {
  await context.addCookies([{ name: "NEXT_LOCALE", value: locale, url: baseURL! }]);
}

/** Professionnel réservable et adresse de C2 pour 9 h (visio) ou 14 h (sur place), dans `offset` jours. */
function setup(
  options: { offset?: number; hour?: "09" | "14"; theme?: ProfessionalTheme; name?: string } = {},
) {
  const slug = newSlug();
  const { offset = 3, hour = "09", theme = "CLAY", name = "Nadia Tazi" } = options;
  createBookableProfessional({ slug, ranges: EVERY_DAY, theme, displayName: name });
  const day = moroccoDay(offset);
  return {
    slug,
    day,
    path: `/${slug}/reserver?creneau=${day.iso}T${hour}:00Z`,
    startsAt: `${day.iso}T${hour}:00:00`,
  };
}

const ui = {
  name: (page: Page, locale: Locale = "fr") => page.getByLabel(TEXT[locale].nameLabel, { exact: true }),
  phone: (page: Page, locale: Locale = "fr") => page.getByLabel(TEXT[locale].phoneLabel, { exact: true }),
  submit: (page: Page, locale: Locale = "fr") => page.getByRole("button", { name: TEXT[locale].submit }),
  alert: (page: Page) => page.locator("main").getByRole("alert"),
};

async function fillAndSubmit(page: Page, name: string, phone: string, locale: Locale = "fr") {
  await ui.name(page, locale).fill(name);
  await ui.phone(page, locale).fill(phone);
  await ui.submit(page, locale).click();
}

test.describe("parcours C1 → C2 → C3 (CA1, CA4 à CA7)", () => {
  for (const locale of LOCALES) {
    test(`${locale} : une heure, deux champs, la mention, « Réserver », puis la confirmation`, async ({
      page,
      context,
      baseURL,
    }) => {
      const { slug, day } = setup();
      const text = TEXT[locale];
      await useLocale(context, baseURL, locale);
      await page.goto(`/${slug}?jour=${day.iso}`);
      await page.locator(`main a[href="/${slug}/reserver?creneau=${day.iso}T14:00Z"]`).click();

      // C2.
      await expect(page).toHaveURL(`/${slug}/reserver?creneau=${day.iso}T14:00Z`);
      // BUG-010 : attendre la prise en main ; envoyé avant, le formulaire part en HTML ordinaire.
      await expect(page.locator("main form[data-hydrated]")).toBeAttached();
      await expect(page).toHaveTitle(text.detailsPageTitle("Nadia Tazi"));
      await expect(page.getByRole("heading", { level: 1 })).toHaveText(text.detailsTitle);
      const card = page.getByRole("region", { name: text.slotHeading });
      await expect(card).toContainText(day.title[locale]);
      await expect(card).toContainText(text.oneZone(locale === "fr" ? "14 h 00" : "14:00"));
      await expect(card).toContainText(text.inPerson);
      const change = card.getByRole("link", { name: text.changeLabel });
      await expect(change).toHaveText(text.change);
      await expect(change).toHaveAttribute("href", `/${slug}?jour=${day.iso}`);
      // Aucun lien de langue sur C2.
      await expect(page.getByRole("link", { name: /العربية|Français/ })).toHaveCount(0);
      // Deux champs, et rien d'autre.
      await expect(page.locator("main input:not([type=hidden])")).toHaveCount(2);
      const phone = ui.phone(page, locale);
      await expect(phone).toHaveValue("+212 ");
      for (const [name, value] of [
        ["type", "tel"],
        ["inputmode", "tel"],
        ["autocomplete", "tel"],
        ["dir", "ltr"],
      ]) {
        await expect(phone).toHaveAttribute(name!, value!);
      }
      await expect(ui.name(page, locale)).toHaveAttribute("dir", "auto");
      await expect(ui.name(page, locale)).toHaveAttribute("autocomplete", "name");
      await expect(ui.name(page, locale)).toHaveAttribute("maxlength", "60");
      await expect(page.getByText(text.nameHelp("Nadia Tazi"))).toBeVisible();
      await expect(page.getByText(text.phoneHelp)).toBeVisible();
      const notice = page.getByText(text.notice("Nadia Tazi"));
      await expect(notice).toBeVisible();
      // La mention est avant « Réserver », à l'écran et dans l'ordre du code.
      const order = await page.evaluate(() => {
        const button = document.querySelector("main button[type=submit]")!;
        const mention = [...document.querySelectorAll("main div")].find((element) =>
          element.textContent?.includes("Meta"),
        )!;
        return mention.compareDocumentPosition(button) & Node.DOCUMENT_POSITION_FOLLOWING;
      });
      expect(order).toBeTruthy();
      await expect(page.getByRole("button")).toHaveCount(1);

      const number = uniquePhone();
      await fillAndSubmit(page, locale === "fr" ? "Salma Bennani" : "سلمى بناني", number.typed, locale);

      // C3.
      await expect(page).toHaveURL(`/${slug}/merci`, AFTER_SUBMIT);
      await expect(page).toHaveTitle(text.donePageTitle("Nadia Tazi"));
      const title = page.getByRole("heading", { level: 1 });
      await expect(title).toHaveText(text.doneTitle);
      await expect(title).toBeFocused();
      const summary = page.getByRole("region", { name: text.summaryLabel });
      await expect(summary).toContainText(day.title[locale]);
      await expect(summary).toContainText(text.oneZone(locale === "fr" ? "14 h 00" : "14:00"));
      await expect(summary).toContainText(text.inPerson);
      await expect(summary).toContainText(text.modeInPerson("Nadia Tazi"));
      await expect(page.getByText(text.remindersInfo(number.spoken))).toBeVisible();
      const spokenPhone = page.locator("main bdi[dir=ltr]");
      await expect(spokenPhone).toHaveText(number.spoken);
      await expect(page.getByText(/aujourd'hui|demain|اليوم(?! السابق)|غدًا|غدا/)).toHaveCount(0);
      // L'adresse ne contient ni le nom ni le numéro.
      // BUG-009 : numéro entier sous toutes ses formes, pas un morceau qui peut tomber dans l'identifiant aléatoire.
      expect(page.url()).not.toContain("%");
      expectNoClientData(page.url(), number, "adresse de C3");
      await expect(page.getByRole("link", { name: /العربية|Français/ })).toHaveCount(0);

      // Ce qui est enregistré : nom tapé, E.164, mode de la plage, deux rappels dans la langue du client.
      const [saved, ...others] = readAppointments(slug);
      expect(others).toEqual([]);
      expect(saved).toMatchObject({
        mode: "IN_PERSON",
        bookedName: locale === "fr" ? "Salma Bennani" : "سلمى بناني",
        phoneE164: number.e164,
        reminders: [
          { kind: "DAY_BEFORE", status: "PLANNED", locale },
          { kind: "HOUR_BEFORE", status: "PLANNED", locale },
        ],
      });

      // « Terminé » ramène à C1 du même professionnel ; l'heure réservée n'y est plus proposée.
      await page.getByRole("link", { name: text.finish }).click();
      await expect(page).toHaveURL(`/${slug}`);
      await page.goto(`/${slug}?jour=${day.iso}`);
      await expect(page.locator(`main a[href$="creneau=${day.iso}T14:00Z"]`)).toHaveCount(0);
    });
  }

  test("visio, réservé moins de 24 h avant : phrase de la visio, un seul rappel annoncé (CA7, CA7 bis)", async ({
    page,
    browserName,
  }) => {
    test.skip(browserName !== "chromium", "une fois suffit");
    // Dans 5 à 7 heures, à l'heure pile, quel que soit le moment du test (BUG-051) : plus de 4 h, moins de 24 h.
    const start = new Date((Math.floor(Date.now() / HOUR_MS) + 6) * HOUR_MS);
    // Les plages s'arrêtent à 23 h : à la place d'un créneau de 23 h, celui de minuit.
    if (start.getUTCHours() === 23) start.setTime(start.getTime() + HOUR_MS);
    const slug = newSlug();
    createBookableProfessional({
      slug,
      ranges: [0, 1, 2, 3, 4, 5, 6].map((weekday) => ({
        weekday,
        start: "00:00",
        end: "23:00",
        mode: "VIDEO",
      })),
    });
    await page.goto(`/${slug}/reserver?creneau=${start.toISOString().slice(0, 16)}Z`);
    const number = uniquePhone();
    await fillAndSubmit(page, "Mehdi", number.typed);
    await expect(page).toHaveURL(`/${slug}/merci`, AFTER_SUBMIT);
    await expect(page.getByText(TEXT.fr.modeVideo)).toBeVisible();
    await expect(page.getByText(TEXT.fr.remindersInfoHourOnly(number.spoken))).toBeVisible();
    expect(readAppointments(slug)[0]?.reminders.map((reminder) => reminder.status)).toEqual([
      "SKIPPED",
      "PLANNED",
    ]);
  });

  test("numéro étranger et chiffres arabes orientaux : enregistrés au format international (CA1 quater)", async ({
    page,
    browserName,
  }) => {
    test.skip(browserName !== "chromium", "une fois suffit (règles couvertes par les tests unitaires)");
    test.slow();
    const first = setup();
    await page.goto(first.path);
    const canadian = `+1 514 555 ${String(randomInt(1000, 9999))}`;
    await fillAndSubmit(page, "Client de Montréal", canadian);
    await expect(page.getByText(TEXT.fr.remindersInfo(canadian))).toBeVisible();
    expect(readAppointments(first.slug)[0]?.phoneE164).toBe(canadian.replace(/ /g, ""));

    // Numéros différents à chaque passage : la limite par numéro (5 par heure) reste loin.
    const eastern = uniquePhone();
    const second = setup();
    await page.goto(second.path);
    await ui.name(page).fill("سلمى");
    await ui.phone(page).fill(toEasternDigits(`0${eastern.e164.slice(4)}`));
    await ui.submit(page).click();
    await expect(page).toHaveURL(`/${second.slug}/merci`, AFTER_SUBMIT);
    expect(readAppointments(second.slug)[0]?.phoneE164).toBe(eastern.e164);

    const withZero = uniquePhone();
    const third = setup();
    await page.goto(third.path);
    await fillAndSubmit(page, "Salma", `+212 0${withZero.e164.slice(4)}`);
    await expect(page).toHaveURL(`/${third.slug}/merci`, AFTER_SUBMIT);
    expect(readAppointments(third.slug)[0]?.phoneE164).toBe(withZero.e164);
  });

  // BUG-003 : un numéro copié depuis WhatsApp ou les contacts d'un téléphone en arabe porte des marques invisibles.
  for (const locale of LOCALES) {
    test(`${locale} : numéro collé avec des marques de direction invisibles : accepté (BUG-003)`, async ({
      page,
      context,
      baseURL,
      browserName,
    }) => {
      test.skip(browserName !== "chromium", "une fois suffit (règles couvertes par les tests unitaires)");
      await useLocale(context, baseURL, locale);
      const number = uniquePhone();
      const pasted =
        locale === "fr"
          ? `\u202A${number.typed.replace(/ /g, "\u00A0")}\u202C`
          : `\u2066${toEasternDigits(number.typed)}\u2069\u200F`;
      const { slug, path } = setup();
      await page.goto(path);
      await fillAndSubmit(page, locale === "fr" ? "Salma" : "سلمى", pasted, locale);
      await expect(page).toHaveURL(`/${slug}/merci`, AFTER_SUBMIT);
      await expect(page.getByText(TEXT[locale].remindersInfo(number.spoken))).toBeVisible();
      expect(readAppointments(slug)[0]?.phoneE164).toBe(number.e164);
    });
  }
});

test.describe("BUG-035 : numéro de la phrase des rappels d'un seul tenant sur C3", () => {
  /** Change la réservation déjà affichée : numéros fixes (les retours à la ligne en dépendent) et phrase du rappel. */
  function setReceipt(slug: string, phoneE164: string, isDayBeforePlanned: boolean) {
    const professional = `(SELECT "id" FROM "Professional" WHERE "slug" = '${slug}')`;
    runSql(
      `UPDATE "Client" SET "phoneE164" = '${phoneE164}' WHERE "professionalId" = ${professional}; ` +
        `UPDATE "Reminder" SET "status" = '${isDayBeforePlanned ? "PLANNED" : "SKIPPED"}' ` +
        `WHERE "kind" = 'DAY_BEFORE' AND "appointmentId" IN ` +
        `(SELECT "id" FROM "Appointment" WHERE "professionalId" = ${professional});`,
    );
  }

  for (const locale of LOCALES) {
    test(`${locale} : une seule ligne à 320, 360 et 1280 px, le point avec le numéro ; 200 % sans débordement`, async ({
      page,
      context,
      baseURL,
    }) => {
      test.slow();
      // « Encre » en arabe : c'est dans ce thème que le numéro se coupait à 1280 px.
      const { slug, path } = setup({ theme: locale === "ar" ? "INK" : "CLAY" });
      await useLocale(context, baseURL, locale);
      await page.goto(path);
      await fillAndSubmit(page, "Salma", uniquePhone().typed, locale);
      await expect(page).toHaveURL(`/${slug}/merci`, AFTER_SUBMIT);

      for (const spoken of ["+212 6 12 34 56 78", "+33 6 45 12 98 70"]) {
        for (const isDayBeforePlanned of [true, false]) {
          setReceipt(slug, spoken.replaceAll(" ", ""), isDayBeforePlanned);
          await page.setViewportSize({ width: 1280, height: 800 });
          await page.reload();
          const text = TEXT[locale];
          const sentence = (isDayBeforePlanned ? text.remindersInfo : text.remindersInfoHourOnly)(spoken);
          // Contenu lu inchangé (CA5).
          await expect(page.getByText(sentence, { exact: true })).toBeVisible();
          const phone = page.locator("main bdi[dir=ltr]");
          await expect(phone).toHaveText(spoken);
          const label = `${spoken}, ${isDayBeforePlanned ? "deux rappels" : "un seul rappel"}`;
          for (const width of [1280, 360, 320]) {
            await page.setViewportSize({ width, height: 800 });
            expect.soft(await lineCountOf(phone), `${label}, ${width} px`).toBe(1);
            expect.soft(await misplacedPunctuation(page), `${label}, ${width} px`).toEqual([]);
            expect.soft(await orphanPunctuation(page), `${label}, ${width} px`).toEqual([]);
          }
          // Police à 200 % (CA4) : coupé seulement s'il est plus large que la ligne ; le point reste avec lui.
          await enlargeText(page);
          expect.soft(await layoutProblems(page), `${label}, 320 px à 200 %`).toEqual([]);
          expect.soft(await misplacedPunctuation(page), `${label}, 320 px à 200 %`).toEqual([]);
          expect.soft(await orphanPunctuation(page), `${label}, 320 px à 200 %`).toEqual([]);
          const { phoneWidth, lineWidth } = await phone.evaluate((element) => {
            const measured = element.cloneNode(true) as HTMLElement;
            measured.style.cssText = "position: absolute; white-space: nowrap;";
            element.after(measured);
            const phoneWidth = measured.getBoundingClientRect().width;
            measured.remove();
            return { phoneWidth, lineWidth: element.closest("p > span")!.getBoundingClientRect().width };
          });
          if (phoneWidth < lineWidth) expect.soft(await lineCountOf(phone), `${label}, 200 %`).toBe(1);
        }
      }
    });
  }
});

test.describe("adresse de C2 sans créneau valable : retour à C1 sans message (CA1)", () => {
  test("créneau absent, mal formé, hors des plages, pris : C1", async ({ page, browserName }) => {
    test.skip(browserName !== "chromium", "une fois suffit");
    const { slug, day } = setup();
    bookAppointment(slug, `${day.iso}T10:00:00Z`);
    for (const query of ["", "?creneau=demain", `?creneau=${day.iso}T09:30Z`]) {
      await page.goto(`/${slug}/reserver${query}`);
      await expect(page).toHaveURL(new RegExp(`/${slug}(\\?jour=${day.iso})?$`));
      await expect(ui.alert(page)).toHaveCount(0);
    }
    await page.goto(`/${slug}/reserver?creneau=${day.iso}T10:00Z`);
    await expect(page).toHaveURL(`/${slug}?jour=${day.iso}`);
    await expect(ui.alert(page)).toHaveCount(0);
  });
});

test.describe("erreurs des champs (CA1 ter, CA1 quater, CA1 quinquies)", () => {
  for (const locale of LOCALES) {
    test(`${locale} : nom vide et numéro laissé à « +212 » : deux erreurs reliées, focus sur le nom, rien d'envoyé`, async ({
      page,
      context,
      baseURL,
    }) => {
      const { slug, path } = setup();
      await useLocale(context, baseURL, locale);
      await page.goto(path);
      await ui.submit(page, locale).click();
      const name = ui.name(page, locale);
      const phone = ui.phone(page, locale);
      await expect(name).toHaveAttribute("aria-invalid", "true");
      await expect(phone).toHaveAttribute("aria-invalid", "true");
      await expect(name).toBeFocused();
      await expect(
        page.locator(`#${await name.getAttribute("aria-describedby").then((ids) => ids!.split(" ")[0])}`),
      ).toHaveText(TEXT[locale].nameRequired);
      await expect(page.getByText(TEXT[locale].invalidPhone)).toBeVisible();
      await expect(page).toHaveURL(path);
      expect(readAppointments(slug)).toEqual([]);
    });
  }

  test("fixe marocain : refusé par le serveur, saisie gardée, focus sur le numéro ; Entrée envoie", async ({
    page,
  }) => {
    const { slug, path } = setup();
    await page.goto(path);
    await ui.name(page).fill("Salma");
    await ui.phone(page).fill("+212 5 22 12 34 56");
    await ui.phone(page).press("Enter");
    await expect(page.getByText(TEXT.fr.invalidPhone)).toBeVisible();
    await expect(ui.phone(page)).toBeFocused();
    await expect(ui.phone(page)).toHaveAttribute("aria-invalid", "true");
    await expect(ui.phone(page)).toHaveValue("+212 5 22 12 34 56");
    await expect(ui.name(page)).toHaveValue("Salma");
    expect(readAppointments(slug)).toEqual([]);
  });
});

test.describe("BUG-010 : prise en main de la page", () => {
  test("scripts lents : la page signale sa prise en main, puis la réservation est enregistrée", async ({
    page,
    browserName,
  }) => {
    test.skip(browserName !== "chromium", "une fois suffit");
    const { slug, path } = setup();
    // Scripts retardés : la page reste un moment sans React, comme sur un poste ou un réseau chargé.
    await page.route("**/_next/static/**/*.js", async (route) => {
      await new Promise((resolve) => setTimeout(resolve, 1_500));
      await route.continue();
    });
    await page.goto(path, { waitUntil: "domcontentloaded" });
    const form = page.locator("main form");
    await expect(form).toBeAttached();
    await expect(form).not.toHaveAttribute("data-hydrated");
    await expect(form).toHaveAttribute("data-hydrated", "", { timeout: 15_000 });
    const number = uniquePhone();
    await fillAndSubmit(page, "Salma", number.typed);
    await expect(page).toHaveURL(`/${slug}/merci`, AFTER_SUBMIT);
    expect(readAppointments(slug)).toMatchObject([{ bookedName: "Salma", phoneE164: number.e164 }]);
  });
});

test.describe("sans JavaScript (CA3)", () => {
  test.use({ javaScriptEnabled: false });

  test("C1 → C2 → erreurs du serveur → C3", async ({ page }) => {
    const { slug, day } = setup();
    await page.goto(`/${slug}?jour=${day.iso}`);
    await page.locator(`main a[href="/${slug}/reserver?creneau=${day.iso}T09:00Z"]`).click();
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(TEXT.fr.detailsTitle);
    await ui.name(page).fill("");
    await ui.phone(page).fill("abc");
    await ui.submit(page).click();
    await expect(page.getByText(TEXT.fr.nameRequired)).toBeVisible();
    await expect(page.getByText(TEXT.fr.invalidPhone)).toBeVisible();
    await expect(ui.phone(page)).toHaveValue("abc");
    const number = uniquePhone();
    await fillAndSubmit(page, "Salma", number.typed);
    await expect(page).toHaveURL(`/${slug}/merci`, AFTER_SUBMIT);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(TEXT.fr.doneTitle);
    await expect(page.getByText(TEXT.fr.modeVideo)).toBeVisible();
    const [saved] = readAppointments(slug);
    expect(saved?.phoneE164).toBe(number.e164);
  });
});

test.describe("réservation sûre (CA2, CA3)", () => {
  test("créneau pris entre l'affichage et l'envoi : C1, même jour, « créneau pris » ; la saisie revient sur C2", async ({
    page,
  }) => {
    const { slug, day, path } = setup();
    await page.goto(path);
    bookAppointment(slug, `${day.iso}T09:00:00Z`);
    const number = uniquePhone();
    await fillAndSubmit(page, "Salma", number.typed);
    await expect(page).toHaveURL(`/${slug}?jour=${day.iso}&erreur=creneau-pris`, AFTER_SUBMIT);
    await expect(ui.alert(page)).toHaveText(TEXT.fr.slotTaken);
    await page.locator(`main a[href="/${slug}/reserver?creneau=${day.iso}T10:00Z"]`).click();
    await expect(ui.name(page)).toHaveValue("Salma");
    await expect(ui.phone(page)).toHaveValue(number.typed);
  });

  test("plage retirée entre l'affichage et l'envoi : « plus disponible »", async ({ page, browserName }) => {
    test.skip(browserName !== "chromium", "une fois suffit");
    const { slug, day, path } = setup();
    await page.goto(path);
    runSql(
      `DELETE FROM "WeeklyAvailability" WHERE "professionalId" = (SELECT "id" FROM "Professional" WHERE "slug" = '${slug}');`,
    );
    await fillAndSubmit(page, "Salma", uniquePhone().typed);
    await expect(page).toHaveURL(`/${slug}?jour=${day.iso}&erreur=creneau-indisponible`, AFTER_SUBMIT);
  });

  test("double appui sur « Réserver » : un seul rendez-vous ; second appui sans effet pendant l'envoi", async ({
    page,
  }) => {
    const { slug, path } = setup();
    await page.goto(path);
    await ui.name(page).fill("Salma");
    await ui.phone(page).fill(uniquePhone().typed);
    // Réponse ralentie : le bouton passe en « Réservation… », occupé.
    await page.route(`**/reserver?creneau=*`, async (route) => {
      if (route.request().method() === "POST") await new Promise((resolve) => setTimeout(resolve, 800));
      await route.continue();
    });
    await ui.submit(page).dblclick();
    await expect(page.locator("main button[aria-busy=true]")).toBeVisible();
    await expect(page).toHaveURL(`/${slug}/merci`, { timeout: 15_000 });
    expect(readAppointments(slug)).toHaveLength(1);
  });

  test("« Retour » depuis C3, puis « Réserver » de nouveau : toujours un seul rendez-vous ; recharger C3 ne change rien", async ({
    page,
  }) => {
    const { slug, path } = setup();
    await page.goto(path);
    const number = uniquePhone();
    await fillAndSubmit(page, "Salma", number.typed);
    await expect(page).toHaveURL(`/${slug}/merci`, AFTER_SUBMIT);
    await page.reload();
    await expect(page.getByText(TEXT.fr.remindersInfo(number.spoken))).toBeVisible();
    // « Retour » : le navigateur rend la main dès que l'adresse redevient celle de C2, puis le site redemande C2 au
    // serveur, qui renvoie à C3 (réservation de cette visite). Attendre C3 avant toute autre navigation.
    await page.goBack();
    await expect(page).toHaveURL(`/${slug}/merci`, AFTER_SUBMIT);
    await expect(page.getByText(TEXT.fr.remindersInfo(number.spoken))).toBeVisible();
    // C2 rechargée par le navigateur avec ce créneau : la réservation de cette visite renvoie à C3.
    await page.goto(path);
    await expect(page).toHaveURL(`/${slug}/merci`, AFTER_SUBMIT);
    expect(readAppointments(slug)).toHaveLength(1);
  });

  // BUG-011 : réseau coupé pendant l'envoi alors que le navigateur se croit en ligne (réseau mobile faible).
  test("BUG-011 : coupure pendant l'envoi (en ligne) : encadré d'échec, saisie gardée ; puis « Réserver » envoie", async ({
    page,
  }) => {
    const { slug, path } = setup();
    await page.goto(path);
    await expect(page.locator("main form[data-hydrated]")).toBeAttached();
    await page.route("**/*", (route) =>
      route.request().method() === "POST" ? route.abort("internetdisconnected") : route.continue(),
    );
    const number = uniquePhone();
    await fillAndSubmit(page, "Salma", number.typed);
    await expect(ui.alert(page)).toHaveText(TEXT.fr.failed);
    await expect(ui.name(page)).toHaveValue("Salma");
    await expect(ui.phone(page)).toHaveValue(number.typed);
    expect(readAppointments(slug)).toEqual([]);
    await page.unroute("**/*");
    await ui.submit(page).click();
    await expect(page).toHaveURL(`/${slug}/merci`, AFTER_SUBMIT);
    expect(readAppointments(slug)).toHaveLength(1);
  });

  test("hors ligne : message, saisie gardée, rien ne part ; au retour du réseau, « Réserver » envoie", async ({
    page,
    context,
  }) => {
    const { slug, path } = setup();
    await page.goto(path);
    await ui.name(page).fill("Salma");
    const number = uniquePhone();
    await ui.phone(page).fill(number.typed);
    await context.setOffline(true);
    await ui.submit(page).click();
    await expect(page.locator("main").getByRole("status")).toHaveText(TEXT.fr.offline);
    await expect(ui.name(page)).toHaveValue("Salma");
    expect(readAppointments(slug)).toEqual([]);
    await context.setOffline(false);
    await ui.submit(page).click();
    await expect(page).toHaveURL(`/${slug}/merci`, AFTER_SUBMIT);
    expect(readAppointments(slug)).toHaveLength(1);
  });
});

test.describe("« Changer » et saisie gardée (CA1 bis)", () => {
  test("« Changer » ramène à C1 sur le jour ; revenir à C2 remet le nom et le numéro", async ({ page }) => {
    const { slug, day, path } = setup();
    await page.goto(path);
    await ui.name(page).fill("Maman de Yasmine");
    await ui.phone(page).fill("+33 6 45 12 98 70");
    await page.getByRole("link", { name: TEXT.fr.changeLabel }).click();
    await expect(page).toHaveURL(`/${slug}?jour=${day.iso}`);
    await page.locator(`main a[href="/${slug}/reserver?creneau=${day.iso}T11:00Z"]`).click();
    await expect(ui.name(page)).toHaveValue("Maman de Yasmine");
    await expect(ui.phone(page)).toHaveValue("+33 6 45 12 98 70");
  });
});

test.describe("page C3 (CA7 ter)", () => {
  test("ouverte sans réservation de cette visite (autre navigateur, adresse partagée) : C1, sans message", async ({
    page,
    browser,
  }) => {
    const { slug, path } = setup();
    await page.goto(`/${slug}/merci`);
    await expect(page).toHaveURL(`/${slug}`);
    await page.goto(path);
    await fillAndSubmit(page, "Salma", uniquePhone().typed);
    await expect(page).toHaveURL(`/${slug}/merci`, AFTER_SUBMIT);
    const stranger = await browser.newContext();
    const strangerPage = await stranger.newPage();
    await strangerPage.goto(new URL(`/${slug}/merci`, page.url()).toString());
    await expect(strangerPage).toHaveURL(new RegExp(`/${slug}$`));
    await stranger.close();
  });

  test("témoin : HttpOnly, limité au lien, sans durée, rien du client ; page sans cache", async ({
    page,
    context,
    browserName,
  }) => {
    test.skip(browserName !== "chromium", "une fois suffit");
    const { slug, path } = setup();
    await page.goto(path);
    const number = uniquePhone();
    await ui.name(page).fill("Salma");
    await ui.phone(page).fill(number.typed);
    await ui.submit(page).click();
    await expect(page).toHaveURL(`/${slug}/merci`, AFTER_SUBMIT);
    // Même navigateur (mêmes témoins), sans suivre de redirection : la page elle-même, et ses en-têtes.
    const response = await page.request.get(`/${slug}/merci`, { maxRedirects: 0 });
    expect(response.status()).toBe(200);
    expect(response.headers()["cache-control"]).toMatch(/private/);
    expect(response.headers()["cache-control"]).toMatch(/no-store/);
    const cookie = (await context.cookies()).find((candidate) => candidate.name === "rdv_booking");
    expect(cookie).toMatchObject({ httpOnly: true, path: `/${slug}`, sameSite: "Lax" });
    // Une heure au plus, comme le dit « Confidentialité » (ticket 027-x, recette PO, R3).
    const minutesLeft = (cookie!.expires * 1000 - Date.now()) / 60_000;
    expect(minutesLeft).toBeGreaterThan(50);
    expect(minutesLeft).toBeLessThanOrEqual(60.1);
    // BUG-009 : la valeur est `{identifiant du rendez-vous}.{fin de validité en ms}.{signature}` ; on vérifie cette
    // forme, puis l'absence du numéro entier (pas d'un morceau, que l'identifiant aléatoire contient souvent).
    expect(cookie?.value).toMatch(
      /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.\d{13}\.[\w-]{43}$/,
    );
    expectNoClientData(cookie?.value ?? "", number, "témoin");
    expect(await page.evaluate(() => document.cookie)).not.toContain("rdv_booking");
  });

  test("navigateur réglé sur Paris : même jour et même heure qu'au Maroc (CA7 quater)", async ({
    browser,
    baseURL,
  }) => {
    const context = await browser.newContext({ timezoneId: "Europe/Paris", baseURL });
    const page = await context.newPage();
    await useOwnClientIp(page);
    const { slug, day, path } = setup();
    await page.goto(path);
    await expect(page.getByRole("region", { name: TEXT.fr.slotHeading })).toContainText(
      TEXT.fr.oneZone("9 h 00"),
    );
    await fillAndSubmit(page, "Salma", uniquePhone().typed);
    await expect(page).toHaveURL(`/${slug}/merci`, AFTER_SUBMIT);
    const summary = page.getByRole("region", { name: TEXT.fr.summaryLabel });
    await expect(summary).toContainText(day.title.fr);
    await expect(summary).toContainText(TEXT.fr.oneZone("9 h 00"));
    // La réservation est bien celle de 9 h au Maroc (GMT) (ticket 058).
    const [saved] = readAppointments(slug);
    expect(new Date(saved!.startsAt).toISOString()).toBe(`${day.iso}T09:00:00.000Z`);
    await context.close();
  });

  // Ticket 058, CA1 : page ouverte avant la mise en ligne, qui envoie encore le champ caché retiré.
  test("ancien champ caché « clientTimeZone » encore envoyé : réservation acceptée, valeur ignorée", async ({
    page,
    browserName,
  }) => {
    test.skip(browserName !== "chromium", "une fois suffit");
    const { slug, path } = setup();
    await page.goto(path);
    const form = page.locator("main form[data-hydrated]");
    await expect(form).toBeAttached();
    await expect(form.locator("[name=clientTimeZone]")).toHaveCount(0);
    await form.evaluate((element) => {
      const input = document.createElement("input");
      Object.assign(input, { type: "hidden", name: "clientTimeZone", value: "Europe/Paris" });
      element.append(input);
    });
    const [request] = await Promise.all([
      page.waitForRequest(
        (candidate) => candidate.method() === "POST" && candidate.url().includes("/reserver"),
      ),
      fillAndSubmit(page, "Salma", uniquePhone().typed),
    ]);
    expect(request.postData()).toContain("clientTimeZone");
    await expect(page).toHaveURL(`/${slug}/merci`, AFTER_SUBMIT);
    expect(readAppointments(slug)).toHaveLength(1);
  });
});

test.describe("trois thèmes, police agrandie, petit écran (CA10, CA12)", () => {
  const THEMES: { theme: ProfessionalTheme; dataTheme: string }[] = [
    { theme: "CLAY", dataTheme: "clay" },
    { theme: "NIGHT_SAFFRON", dataTheme: "night-saffron" },
    { theme: "INK", dataTheme: "ink" },
  ];
  for (const { theme, dataTheme } of THEMES) {
    for (const locale of LOCALES) {
      test(`${dataTheme}, ${locale} : axe (champs en erreur compris), 320 px à 200 %, C2 et C3`, async ({
        page,
        context,
        baseURL,
        browserName,
      }) => {
        test.skip(browserName !== "chromium", "axe et mise en page : Chromium suffit");
        const { slug, path } = setup({ theme, name: "Professeure Nadia Tazi-Bennani مع اسم طويل" });
        await useLocale(context, baseURL, locale);
        await page.goto(path);
        await expect(page.locator("[data-theme]")).toHaveAttribute("data-theme", dataTheme);
        expect(await blockingAxeViolations(page)).toEqual([]);
        await ui.submit(page, locale).click();
        await expect(ui.name(page, locale)).toHaveAttribute("aria-invalid", "true");
        expect(await blockingAxeViolations(page)).toEqual([]);

        // 320 px : le numéro le plus long (marocain groupé, canadien) visible en entier dans le champ.
        await page.setViewportSize({ width: 320, height: 640 });
        for (const longest of [uniquePhone().typed, "+1 514 555 0199"]) {
          await ui.phone(page, locale).fill(longest);
          expect(
            await ui.phone(page, locale).evaluate((input) => input.scrollWidth <= input.clientWidth + 1),
            longest,
          ).toBe(true);
        }
        // Police à 200 % : rien de coupé ni de superposé ; le champ défile si le numéro ne tient plus.
        await enlargeText(page);
        await page.evaluate(() => document.fonts.ready);
        // L'écran ne fait plus 30 em de haut : la barre de « Réserver » cesse d'être fixée en bas, mais seulement
        // après le rendu qui suit le changement de taille. Mesurer avant, c'est mesurer la barre encore fixée.
        await expect(ui.submit(page, locale).locator("xpath=..")).toHaveCSS("position", "static");
        expect(await layoutProblems(page)).toEqual([]);
        await ui.phone(page, locale).fill(uniquePhone().typed);
        await ui.name(page, locale).fill("Salma Bennani سلمى بناني");
        await ui.submit(page, locale).click();
        await expect(page).toHaveURL(`/${slug}/merci`, AFTER_SUBMIT);
        await enlargeText(page);
        await expect(page.locator("[data-theme]")).toHaveAttribute("data-theme", dataTheme);
        expect(await layoutProblems(page)).toEqual([]);
        // « Terminé » atteignable : en faisant défiler, il apparaît en entier.
        const finish = page.getByRole("link", { name: TEXT[locale].finish });
        await finish.scrollIntoViewIfNeeded();
        await expect(finish).toBeInViewport({ ratio: 1 });
        expect(await blockingAxeViolations(page)).toEqual([]);
      });
    }
  }

  // BUG-033 : « Nuit et safran » paraît avoir les chiffres les plus larges.
  for (const { theme, dataTheme } of THEMES.slice(0, 2)) {
    for (const locale of LOCALES) {
      test(`BUG-033 : ${dataTheme}, ${locale}, le numéro se lit en entier, police normale et à 200 %`, async ({
        page,
        context,
        baseURL,
      }) => {
        await useLocale(context, baseURL, locale);
        await page.goto(setup({ theme }).path);
        const field = ui.phone(page, locale);
        await waitForHydratedField(field);
        expect(await phoneFieldProblemsAtAllSizes(page, field, { hasPrefix: false })).toEqual([]);
        await expect(field).toHaveAccessibleDescription(TEXT[locale].phoneHelp);
      });
    }
  }

  test("zones à toucher d'au moins 48 × 48 px : « Changer », champs, « Réserver », « Terminé »", async ({
    page,
  }) => {
    const { path } = setup();
    await page.goto(path);
    for (const target of [
      page.getByRole("link", { name: TEXT.fr.changeLabel }),
      ui.name(page),
      ui.phone(page),
      ui.submit(page),
    ]) {
      const box = (await target.boundingBox())!;
      expect(box.width).toBeGreaterThanOrEqual(48);
      expect(box.height).toBeGreaterThanOrEqual(48);
    }
    await fillAndSubmit(page, "Salma", uniquePhone().typed);
    const finish = (await page.getByRole("link", { name: TEXT.fr.finish }).boundingBox())!;
    expect(finish.height).toBeGreaterThanOrEqual(48);
  });

  test("ordinateur : « Réserver » à la fin du formulaire, à la largeur de son texte", async ({
    page,
    isMobile,
  }) => {
    test.skip(isMobile, "ordinateur");
    const { path } = setup();
    await page.goto(path);
    const button = (await ui.submit(page).boundingBox())!;
    const field = (await ui.phone(page).boundingBox())!;
    expect(button.width).toBeLessThan(field.width);
    expect(button.y).toBeGreaterThan(field.y);
  });
});

test.describe("clavier (CA12)", () => {
  test("C1 → C2 → C3 au clavier seul, dans l'ordre de lecture, focus visible", async ({
    page,
    isMobile,
    browserName,
  }) => {
    test.skip(isMobile || browserName !== "chromium", "clavier : Chromium sur ordinateur");
    const { slug, day } = setup();
    await page.goto(`/${slug}?jour=${day.iso}`);
    await page.locator(`main a[href="/${slug}/reserver?creneau=${day.iso}T09:00Z"]`).focus();
    await page.keyboard.press("Enter");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(TEXT.fr.detailsTitle);
    await page.keyboard.press("Tab");
    await expect(page.getByRole("link", { name: TEXT.fr.changeLabel })).toBeFocused();
    await page.keyboard.press("Tab");
    await expect(ui.name(page)).toBeFocused();
    await page.keyboard.type("Salma");
    await page.keyboard.press("Tab");
    await expect(ui.phone(page)).toBeFocused();
    await page.keyboard.press("End");
    await page.keyboard.type(uniquePhone().typed.slice(5));
    // Lien « Confidentialité » à la fin de la mention, avant « Réserver » (ticket 037).
    await page.keyboard.press("Tab");
    await expect(
      page.locator("main").getByRole("link", { name: "Confidentialité", exact: true }),
    ).toBeFocused();
    await page.keyboard.press("Tab");
    await expect(ui.submit(page)).toBeFocused();
    const outline = await ui.submit(page).evaluate((element) => getComputedStyle(element).outlineStyle);
    expect(outline).not.toBe("none");
    await page.keyboard.press("Enter");
    await expect(page).toHaveURL(`/${slug}/merci`, AFTER_SUBMIT);
    await expect(page.getByRole("heading", { level: 1 })).toBeFocused();
    await page.keyboard.press("Tab");
    await expect(page.getByRole("link", { name: TEXT.fr.finish })).toBeFocused();
  });
});

// Revue + QA du 16/12/2026 : témoin rejoué ailleurs, falsifié ou visant un rendez-vous annulé ; champs piégés.
test.describe("témoin de C3 et champs piégés (revue + QA)", () => {
  test("témoin d'un professionnel rejoué chez un autre, signature changée, rendez-vous annulé : C1, sans message", async ({
    page,
    context,
    browserName,
  }) => {
    test.skip(browserName !== "chromium", "une fois suffit");
    const first = setup();
    const other = setup();
    await page.goto(first.path);
    await fillAndSubmit(page, "Salma", uniquePhone().typed);
    await expect(page).toHaveURL(`/${first.slug}/merci`, AFTER_SUBMIT);
    const cookie = (await context.cookies()).find((candidate) => candidate.name === "rdv_booking")!;

    // Même valeur, posée pour les pages de l'autre professionnel : la réservation n'est pas la sienne.
    await context.addCookies([{ ...cookie, path: `/${other.slug}` }]);
    await page.goto(`/${other.slug}/merci`);
    await expect(page).toHaveURL(`/${other.slug}`);
    await expect(page.locator("main").getByRole("alert")).toHaveCount(0);

    // Signature changée d'un caractère : refusée.
    const signature = cookie.value.split(".")[2]!;
    const forged = `${cookie.value.slice(0, -signature.length)}${signature.startsWith("A") ? "B" : "A"}${signature.slice(1)}`;
    await context.addCookies([{ ...cookie, value: forged }]);
    await page.goto(`/${first.slug}/merci`);
    await expect(page).toHaveURL(`/${first.slug}`);

    // Témoin juste, mais rendez-vous annulé depuis : plus rien à montrer.
    await context.addCookies([cookie]);
    await page.goto(`/${first.slug}/merci`);
    await expect(page).toHaveURL(`/${first.slug}/merci`);
    runSql(
      `UPDATE "Appointment" SET "status" = 'CANCELLED', "cancelledAt" = now(), "cancelledBy" = 'PROFESSIONAL' ` +
        `WHERE "professionalId" = (SELECT "id" FROM "Professional" WHERE "slug" = '${first.slug}');`,
    );
    await page.goto(`/${first.slug}/merci`);
    await expect(page).toHaveURL(`/${first.slug}`);
  });

  test("nom avec balises et guillemets : gardé tel quel, jamais interprété ; créneau piégé dans l'adresse : C1", async ({
    page,
    browserName,
  }) => {
    test.skip(browserName !== "chromium", "une fois suffit");
    const { slug, path } = setup();
    const dialogs: string[] = [];
    page.on("dialog", (dialog) => {
      dialogs.push(dialog.message());
      void dialog.dismiss();
    });
    const trapped = `<img src=x onerror=alert(1)>'"; DROP TABLE "Client";--`;
    await page.goto(path);
    // Fixe refusé par le serveur : la page revient avec la saisie, sans l'interpréter.
    await fillAndSubmit(page, trapped, "+212 5 22 12 34 56");
    await expect(ui.phone(page)).toHaveAttribute("aria-invalid", "true", AFTER_SUBMIT);
    await expect(ui.name(page)).toHaveValue(trapped);
    await expect(page.locator("main img")).toHaveCount(0);
    const number = uniquePhone();
    await ui.phone(page).fill(number.typed);
    await ui.submit(page).click();
    await expect(page).toHaveURL(`/${slug}/merci`, AFTER_SUBMIT);
    const [saved] = readAppointments(slug);
    expect(saved?.bookedName).toBe(trapped);
    expect(saved?.clientName).toBe(trapped);
    expect(dialogs).toEqual([]);

    for (const creneau of [`' OR 1=1--`, `2026-12-16T09:00Z<script>`, `2026-12-16T09:00Z&creneau=x`]) {
      await page.goto(`/${slug}/reserver?creneau=${encodeURIComponent(creneau)}`);
      await expect(page).toHaveURL(new RegExp(`/${slug}(\\?jour=[0-9-]+)?$`));
    }
  });
});
