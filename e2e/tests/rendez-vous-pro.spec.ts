import { randomUUID } from "node:crypto";
import { expect, type Page, test } from "@playwright/test";
import {
  addAppointments,
  addWeeklyAvailability,
  appointmentIdOf,
  bookAppointment,
  createBookableProfessional,
  createProfessionalProfile,
  type ProfessionalTheme,
  readAppointment,
  readJson,
  runSql,
  type TestAppointment,
} from "./helpers/database";
import { captureAction } from "./helpers/action-replay";
import { blockingAxeViolations, signIn, useOwnClientIp } from "./helpers/pro-login";
import { enlargeText, layoutProblems } from "./support/page-checks";

// Ticket 018 : écran P6 « Rendez-vous » du professionnel et annulation (maquette p6-rendez-vous, validée le
// 2026-12-16). Premier serveur : interrupteur `REMINDERS_VISIBLE` éteint (défaut) → « Pensez à prévenir {client}
// vous-même. », sans aperçu. Tests `@reminders-on` : deuxième serveur, interrupteur allumé → aperçu du message exact.
// Le Maroc est à GMT toute l'année : l'heure du Maroc est l'heure UTC.

const DAY_MS = 86_400_000;
const NB = " ";
const NN = " ";

const TEXT = {
  fr: {
    back: "Votre agenda",
    backLabel: "Retour à l'agenda",
    cancel: "Annuler le rendez-vous",
    question: `Annuler ce rendez-vous${NN}?`,
    yes: "Oui, annuler le rendez-vous",
    no: "Non, garder le rendez-vous",
    openClient: "Voir la fiche du client",
    previewLabel: "Message WhatsApp, envoyé par Rendo",
    booked: "Réservé",
    confirmed: "Confirmé",
    cancelledByPro: "Annulé par vous",
    cancelledByClient: "Annulé par le client",
    past: "Passé",
    inPerson: "Sur place",
    video: "Visio",
    started: `Ce rendez-vous a commencé${NB}: il ne peut plus être annulé ici. Pour prévenir votre client, utilisez son numéro.`,
    cancelFailed: "Le rendez-vous n'a pas pu être annulé. Vérifiez votre connexion, puis réessayez.",
    alreadyCancelled: "Ce rendez-vous vient d'être annulé par le client. Aucun message ne lui sera envoyé.",
    errorStarted: `Ce rendez-vous vient de commencer${NB}: il ne peut plus être annulé ici.`,
    notFoundTitle: "Ce rendez-vous est introuvable",
    notFoundText: "Il a peut-être été supprimé avec la fiche du client.",
    notFoundAction: "Retour à l'agenda",
    failedWarning: `Les rappels n'ont pas pu être envoyés à ce numéro. Ce message risque de ne pas arriver${NB}: prévenez aussi votre client vous-même.`,
  },
  ar: {
    back: "جدول مواعيدكم",
    backLabel: "العودة إلى جدول المواعيد",
    cancel: "إلغاء الموعد",
    question: "إلغاء هذا الموعد؟",
    yes: "نعم، إلغاء الموعد",
    no: "لا، الإبقاء على الموعد",
    openClient: "عرض بطاقة الزبون",
    previewLabel: "رسالة واتساب، يرسلها روندو",
    booked: "محجوز",
    confirmed: "مؤكَّد",
    cancelledByPro: "ألغيتموه",
    cancelledByClient: "ألغاه الزبون",
    past: "انتهى",
    inPerson: "حضوريًا",
    video: "فيديو",
    started: "بدأ هذا الموعد: لم يعد ممكنًا إلغاؤه هنا. لإخبار زبونكم، استعملوا رقمه.",
    cancelFailed: "تعذّر إلغاء الموعد. تحقّقوا من الاتصال ثم أعيدوا المحاولة.",
    alreadyCancelled: "ألغى الزبون هذا الموعد للتو. لن تُرسل إليه أي رسالة.",
    errorStarted: "بدأ هذا الموعد للتو: لم يعد ممكنًا إلغاؤه هنا.",
    notFoundTitle: "هذا الموعد غير موجود",
    notFoundText: "ربما حُذف مع بطاقة الزبون.",
    notFoundAction: "العودة إلى جدول المواعيد",
    failedWarning: "تعذّر إرسال التذكيرات إلى هذا الرقم. قد لا تصل هذه الرسالة: أخبروا زبونكم بأنفسكم أيضًا.",
  },
} as const;

type Locale = keyof typeof TEXT;

/** Minuit (UTC = Maroc) du jour `offset` à partir d'aujourd'hui. */
function dayStart(offset: number): Date {
  return new Date(Math.floor(Date.now() / DAY_MS) * DAY_MS + offset * DAY_MS);
}

/** Instant du jour `offset` à l'heure donnée (heure du Maroc = UTC). */
function at(offset: number, hour: number, minute = 0): Date {
  return new Date(dayStart(offset).getTime() + (hour * 60 + minute) * 60_000);
}

/** « jeudi 17 décembre » / « الخميس 17 دجنبر », comme l'écrit l'écran. */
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

const capitalize = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);
/** Heure écrite en français, espaces insécables. */
const hm = (hour: number) => `${hour}${NB}h${NB}00`;

const CLIENT = "Youssef El Idrissi";
const PHONE = "+212661234567";
const PHONE_SHOWN = "+212 6 61 23 45 67";

interface ScreenOptions {
  baseURL?: string;
  locale?: Locale;
  theme?: ProfessionalTheme;
  appointment?: Partial<TestAppointment>;
  /** Ouvrir l'écran ; sinon seulement préparer le compte. */
  isOpened?: boolean;
}

/** Nouveau compte prêt avec un rendez-vous (après-demain, 16 h, visio, deux rappels prévus en arabe), puis P6. */
async function openAppointment(
  page: Page,
  options: ScreenOptions = {},
): Promise<{ email: string; id: string }> {
  const email = await signIn(page);
  createProfessionalProfile(email, options.theme ?? "CLAY", `e2e-${randomUUID()}`);
  addWeeklyAvailability(email);
  addAppointments(email, [
    {
      name: CLIENT,
      startsAt: at(2, 16),
      phone: PHONE,
      reminders: [
        { kind: "DAY_BEFORE", locale: "ar" },
        { kind: "HOUR_BEFORE", locale: "ar" },
      ],
      ...options.appointment,
    },
  ]);
  const id = appointmentIdOf(email, options.appointment?.name ?? CLIENT);
  if (options.locale === "ar") {
    await page.context().addCookies([{ name: "NEXT_LOCALE", value: "ar", url: options.baseURL! }]);
  }
  if (options.isOpened !== false) {
    await page.goto(`/pro/rendez-vous/${id}`);
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  }
  return { email, id };
}

const ui = {
  cancel: (page: Page, locale: Locale = "fr") =>
    page.getByRole("link", { name: TEXT[locale].cancel, exact: true }),
  confirm: (page: Page) => page.locator("[data-cancel-confirm]"),
  yes: (page: Page, locale: Locale = "fr") =>
    page.getByRole("button", { name: TEXT[locale].yes, exact: true }),
  no: (page: Page, locale: Locale = "fr") => page.getByRole("link", { name: TEXT[locale].no, exact: true }),
  preview: (page: Page) => page.locator("[data-message-preview]"),
};

/** Ouvre la confirmation sur place (avec JavaScript, une fois la page prise en main par React). */
async function openConfirm(page: Page, locale: Locale = "fr") {
  await expect(ui.cancel(page, locale)).toHaveAttribute("data-hydrated", "");
  await ui.cancel(page, locale).click();
  await expect(ui.confirm(page)).toBeVisible();
}

test.describe.configure({ timeout: 120_000 });

test.beforeEach(async ({ page }) => {
  await useOwnClientIp(page);
});

test.describe("écran P6, messages pas encore branchés (REMINDERS_VISIBLE éteint)", () => {
  test("fr : contenu de l'écran, numéro entier, fiche du client, titre de l'onglet, aucune mention de fuseau", async ({
    page,
    isMobile,
  }) => {
    await openAppointment(page);
    const t = TEXT.fr;
    await expect(page).toHaveTitle(`Rendez-vous · ${CLIENT} · Rendo`);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(CLIENT);
    const main = page.locator("main");
    await expect(main).toContainText(t.booked);
    await expect(main).toContainText(capitalize(dayLabel(2, "fr")));
    await expect(main).toContainText(`${hm(16)} – ${hm(17)}`);
    await expect(main).toContainText(t.video);
    await expect(main).toContainText(/Réservé le .+ à /);
    await expect(page.locator("[data-client-phone]")).toHaveText(PHONE_SHOWN);
    await expect(page.locator("body")).not.toContainText(/GMT|heure du Maroc|fuseau/i);
    // Annuler : à contour framboise, jamais plein ; aucun bouton plein sur l'écran.
    await expect(ui.cancel(page)).toHaveClass(/border-danger/);
    await expect(ui.cancel(page)).not.toHaveClass(/(^|\s)bg-danger(\s|$)/);
    await expect(page.locator("main .bg-primary, main .bg-danger")).toHaveCount(0);
    // Écran secondaire : sur téléphone, flèche retour et pas de menu du bas ; sur ordinateur, « Votre agenda ».
    const back = page.getByRole("link", { name: isMobile ? t.backLabel : t.back, exact: true });
    await expect(back).toHaveAttribute("href", `/pro?date=${dayStart(2).toISOString().slice(0, 10)}`);
    if (isMobile) await expect(page.getByRole("navigation", { name: "Menu principal" })).toHaveCount(0);
    // La fiche du client (écran P8, ticket 019).
    await page.getByRole("link", { name: t.openClient }).click();
    await expect(page).toHaveURL(/\/pro\/clients\/[0-9a-f-]{36}$/);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(CLIENT);
    await expect(page.locator("main")).toContainText(PHONE_SHOWN);
  });

  test("ouvert depuis l'agenda, retour sur la même période", async ({ page }) => {
    const { id } = await openAppointment(page, { isOpened: false });
    const date = dayStart(2).toISOString().slice(0, 10);
    await page.goto(`/pro?view=day&date=${date}`);
    await page.locator(`a[data-appointment-id="${id}"]`).click();
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(CLIENT);
    await page.getByRole("link", { name: /^(Votre agenda|Retour à l'agenda)$/ }).click();
    // Même période ; l'affichage est celui retenu par l'appareil (cookie `agendaView`), sinon celui par défaut.
    await expect(page).toHaveURL(new RegExp(`/pro\\?date=${date}$`));
    await expect(page.locator(`a[data-appointment-id="${id}"]`).first()).toBeAttached();
  });

  test("annuler en deux temps : Échap et « Non » referment, « Oui » annule ; aucune promesse d'envoi", async ({
    page,
  }) => {
    const { id } = await openAppointment(page);
    const t = TEXT.fr;
    await openConfirm(page);
    await expect(page.getByRole("heading", { level: 2, name: t.question })).toBeFocused();
    await expect(ui.confirm(page)).toContainText(
      `${capitalize(dayLabel(2, "fr"))}, ${hm(16)} – ${hm(17)}. Le créneau redeviendra libre pour vos clients. ` +
        `Pensez à prévenir ${CLIENT} vous-même.`,
    );
    await expect(ui.confirm(page)).not.toContainText(/WhatsApp|envoy/);
    await expect(ui.preview(page)).toHaveCount(0);
    // Un seul bouton plein : « Oui » (framboise).
    await expect(page.locator("main .bg-danger")).toHaveCount(1);
    await expect(ui.cancel(page)).toHaveCount(0);

    await page.keyboard.press("Escape");
    await expect(ui.confirm(page)).toHaveCount(0);
    await expect(ui.cancel(page)).toBeFocused();
    await ui.cancel(page).click();
    await ui.no(page).click();
    await expect(ui.confirm(page)).toHaveCount(0);
    await expect(ui.cancel(page)).toBeFocused();
    expect(readAppointment(id).status).toBe("BOOKED");

    await ui.cancel(page).click();
    await ui.yes(page).click();
    await expect(page).toHaveURL(new RegExp(`/pro/rendez-vous/${id}\\?issue=done$`));
    const done = page.getByRole("status").filter({ hasText: "Rendez-vous annulé." });
    await expect(done).toHaveText(`Rendez-vous annulé. Pensez à prévenir ${CLIENT} vous-même.`);
    await expect(done).toBeFocused();
    await expect(page.locator("main")).toContainText(t.cancelledByPro);
    await expect(page.locator("main")).toContainText(/Annulé par vous le .+ à /);
    await expect(ui.cancel(page)).toHaveCount(0);

    // Une seule transaction : annulé par le professionnel, rappels sautés, message préparé dans la langue du
    // rendez-vous (CA3), même interrupteur éteint.
    const stored = readAppointment(id);
    expect(stored).toMatchObject({ status: "CANCELLED", cancelledBy: "PROFESSIONAL" });
    expect([...stored.reminders].sort((x, y) => x.kind.localeCompare(y.kind))).toEqual([
      { kind: "CANCELLED_BY_PROFESSIONAL", status: "PLANNED", locale: "ar" },
      { kind: "DAY_BEFORE", status: "SKIPPED", locale: "ar" },
      { kind: "HOUR_BEFORE", status: "SKIPPED", locale: "ar" },
    ]);

    // Recharger l'adresse ne refait rien : un seul message d'annulation.
    await page.reload();
    await expect(page.locator("main")).toContainText(t.cancelledByPro);
    expect(readAppointment(id).reminders.filter((r) => r.kind === "CANCELLED_BY_PROFESSIONAL")).toHaveLength(
      1,
    );
  });

  test("envoi rejoué sans session, puis par un autre professionnel : rien n'est annulé ; le vrai envoi passe (ticket 029-d)", async ({
    page,
    browser,
    baseURL,
  }) => {
    const { id } = await openAppointment(page);
    await openConfirm(page);
    const action = await captureAction(page, `/pro/rendez-vous/${id}`, () => ui.yes(page).click());

    expect(await action.replayAs(null)).toContain("/pro/connexion");
    expect(readAppointment(id).status).toBe("BOOKED");

    const other = await browser.newContext({ baseURL });
    const otherPage = await other.newPage();
    await useOwnClientIp(otherPage);
    const { id: otherId } = await openAppointment(otherPage, { isOpened: false });
    await action.replayAs(other);
    expect(readAppointment(id).status).toBe("BOOKED");
    expect(readAppointment(otherId).status).toBe("BOOKED");
    await other.close();

    await action.replayAs(page.context());
    expect(readAppointment(id)).toMatchObject({ status: "CANCELLED", cancelledBy: "PROFESSIONAL" });
  });

  test("sans JavaScript : ?annuler ouvre la confirmation, « Oui » annule, « Non » revient", async ({
    browser,
    page: signedInPage,
    baseURL,
  }) => {
    // Connexion avec JavaScript (le formulaire du code en a besoin), puis la même session sans JavaScript.
    const { id } = await openAppointment(signedInPage, { isOpened: false });
    const context = await browser.newContext({
      baseURL,
      javaScriptEnabled: false,
      storageState: await signedInPage.context().storageState(),
    });
    const page = await context.newPage();
    try {
      await useOwnClientIp(page);
      await page.goto(`/pro/rendez-vous/${id}`);
      await ui.cancel(page).click();
      await expect(page).toHaveURL(new RegExp(`/pro/rendez-vous/${id}\\?annuler$`));
      await expect(ui.confirm(page)).toBeVisible();
      await ui.no(page).click();
      await expect(page).toHaveURL(new RegExp(`/pro/rendez-vous/${id}$`));
      await expect(ui.confirm(page)).toHaveCount(0);
      await ui.cancel(page).click();
      await ui.yes(page).click();
      await expect(page).toHaveURL(new RegExp(`/pro/rendez-vous/${id}\\?issue=done$`));
      await expect(page.locator("main")).toContainText(
        `Rendez-vous annulé. Pensez à prévenir ${CLIENT} vous-même.`,
      );
      expect(readAppointment(id)).toMatchObject({ status: "CANCELLED", cancelledBy: "PROFESSIONAL" });
    } finally {
      await context.close();
    }
  });

  test("hors ligne : erreur dans la confirmation, qui reste ouverte ; au retour du réseau, « Oui » annule", async ({
    page,
    context,
  }) => {
    const { id } = await openAppointment(page);
    await openConfirm(page);
    await context.setOffline(true);
    await ui.yes(page).click();
    await expect(page.getByRole("alert").filter({ hasText: TEXT.fr.cancelFailed })).toBeVisible();
    await expect(ui.confirm(page)).toBeVisible();
    expect(readAppointment(id).status).toBe("BOOKED");
    await context.setOffline(false);
    await ui.yes(page).click();
    await expect(page).toHaveURL(/\?issue=done$/);
    expect(readAppointment(id)).toMatchObject({ status: "CANCELLED", cancelledBy: "PROFESSIONAL" });
  });

  // BUG-011 : réseau coupé pendant l'envoi alors que le navigateur se croit en ligne (réseau mobile faible). Avant la
  // correction : page d'erreur générique de Next.js, en anglais, au lieu de `error.cancelFailed` dans la confirmation.
  test("BUG-011 : coupure pendant l'envoi (en ligne) : erreur dans la confirmation, qui reste ouverte", async ({
    page,
  }) => {
    const { id } = await openAppointment(page);
    await openConfirm(page);
    await page.route("**/*", (route) =>
      route.request().method() === "POST" ? route.abort("internetdisconnected") : route.continue(),
    );
    await ui.yes(page).click();
    await expect(page.getByRole("alert").filter({ hasText: TEXT.fr.cancelFailed })).toBeVisible();
    await expect(ui.confirm(page)).toBeVisible();
    expect(readAppointment(id).status).toBe("BOOKED");
    await page.unroute("**/*");
    await ui.yes(page).click();
    await expect(page).toHaveURL(/\?issue=done$/);
  });

  test("le client annule pendant la confirmation : message, aucun message WhatsApp, écran mis à jour", async ({
    page,
  }) => {
    const { id } = await openAppointment(page);
    await openConfirm(page);
    runSql(
      `UPDATE "Appointment" SET "status" = 'CANCELLED', "cancelledBy" = 'CLIENT', "cancelledAt" = now() ` +
        `WHERE "id" = '${id}';`,
    );
    await ui.yes(page).click();
    await expect(page).toHaveURL(/\?issue=alreadyCancelled$/);
    await expect(page.getByRole("status").filter({ hasText: TEXT.fr.alreadyCancelled })).toBeFocused();
    await expect(page.locator("main")).toContainText(TEXT.fr.cancelledByClient);
    await expect(ui.cancel(page)).toHaveCount(0);
    expect(readAppointment(id).reminders.map((r) => r.kind)).not.toContain("CANCELLED_BY_PROFESSIONAL");
  });

  test("le rendez-vous commence pendant la confirmation : refus, numéro toujours visible", async ({
    page,
  }) => {
    const { id } = await openAppointment(page);
    await openConfirm(page);
    runSql(
      `UPDATE "Appointment" SET "startsAt" = now() - interval '1 minute', ` +
        `"endsAt" = now() + interval '59 minutes' WHERE "id" = '${id}';`,
    );
    await ui.yes(page).click();
    await expect(page).toHaveURL(/\?issue=started$/);
    await expect(page.getByRole("status").filter({ hasText: TEXT.fr.errorStarted })).toBeFocused();
    await expect(ui.cancel(page)).toHaveCount(0);
    await expect(page.locator("[data-client-phone]")).toHaveText(PHONE_SHOWN);
    expect(readAppointment(id).status).toBe("BOOKED");
  });

  test("bouton présent juste avant le début, absent une fois commencé ; passé : étiquette « Passé »", async ({
    page,
  }) => {
    const soon = new Date(Date.now() + 3 * 60_000);
    const { email } = await openAppointment(page, { appointment: { startsAt: soon } });
    await expect(ui.cancel(page)).toBeVisible();

    addAppointments(email, [
      // Commencé il y a une minute, fini dans deux minutes : ne chevauche pas le rendez-vous « bientôt ».
      { name: "Commencé", startsAt: new Date(Date.now() - 60_000), durationMin: 3, status: "CONFIRMED" },
      { name: "Fini", startsAt: at(-1, 10), status: "CONFIRMED" },
    ]);
    await page.goto(`/pro/rendez-vous/${appointmentIdOf(email, "Commencé")}`);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Commencé");
    await expect(page.locator("main")).toContainText(TEXT.fr.started);
    await expect(ui.cancel(page)).toHaveCount(0);
    await expect(page.locator("[data-client-phone]")).toBeVisible();
    // Même adresse sans JavaScript : pas de confirmation pour un rendez-vous commencé.
    await page.goto(`/pro/rendez-vous/${appointmentIdOf(email, "Commencé")}?annuler`);
    await expect(ui.confirm(page)).toHaveCount(0);

    await page.goto(`/pro/rendez-vous/${appointmentIdOf(email, "Fini")}`);
    await expect(page.locator("main")).toContainText(TEXT.fr.past);
    await expect(page.locator("main")).toContainText(TEXT.fr.confirmed);
    await expect(page.locator("main")).not.toContainText(TEXT.fr.started);
    await expect(ui.cancel(page)).toHaveCount(0);
  });

  test("introuvable : identifiant inconnu, mal formé, ou rendez-vous d'un autre professionnel (CA4)", async ({
    page,
  }) => {
    await openAppointment(page, { isOpened: false });
    const otherSlug = `autre-${randomUUID().slice(0, 8)}`;
    createBookableProfessional({ slug: otherSlug, ranges: [] });
    bookAppointment(otherSlug, at(3, 10).toISOString());
    const theirs = readJson<string>(
      `SELECT a."id" FROM "Appointment" a JOIN "Professional" p ON p."id" = a."professionalId" ` +
        `WHERE p."slug" = '${otherSlug}' LIMIT 1`,
    );
    for (const target of [theirs, randomUUID(), "pas-un-identifiant"]) {
      const response = await page.goto(`/pro/rendez-vous/${target}`);
      expect(response?.status()).toBe(404);
      await expect(page.getByRole("heading", { level: 1 })).toHaveText(TEXT.fr.notFoundTitle);
      await expect(page.locator("main")).toContainText(TEXT.fr.notFoundText);
      await expect(page.locator("main")).not.toContainText("Client e2e");
      await expect(
        page.getByRole("link", { name: TEXT.fr.notFoundAction, exact: true }).last(),
      ).toHaveAttribute("href", "/pro");
    }
    // Pas d'annulation possible non plus : la page de B reste intacte.
    expect(readAppointment(theirs).status).toBe("BOOKED");
  });

  test("ar : de droite à gauche, numéro de gauche à droite, textes arabes, confirmation sans promesse", async ({
    page,
    baseURL,
  }) => {
    await openAppointment(page, { locale: "ar", baseURL });
    const t = TEXT.ar;
    await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
    const phone = page.locator("[data-client-phone]");
    await expect(phone).toHaveText(PHONE_SHOWN);
    await expect(phone).toHaveAttribute("dir", "ltr");
    await expect(page.locator("main")).toContainText(t.booked);
    await expect(page.locator("main")).toContainText(dayLabel(2, "ar"));
    await expect(page.locator("main")).toContainText("16:00 – 17:00");
    await openConfirm(page, "ar");
    await expect(page.getByRole("heading", { level: 2, name: t.question })).toBeFocused();
    await expect(ui.confirm(page)).toContainText(`لا تنسوا إخبار ${CLIENT} بأنفسكم.`);
    await expect(ui.preview(page)).toHaveCount(0);
    await ui.yes(page, "ar").click();
    await expect(page.getByRole("status").filter({ hasText: "تم إلغاء الموعد." })).toHaveText(
      `تم إلغاء الموعد. لا تنسوا إخبار ${CLIENT} بأنفسكم.`,
    );
    await expect(page.locator("main")).toContainText(t.cancelledByPro);
  });

  for (const locale of ["fr", "ar"] as const) {
    test(`${locale} : 320 px et police à 200 % : rien de coupé, bouton atteignable`, async ({
      page,
      baseURL,
      isMobile,
    }) => {
      test.skip(!isMobile, "téléphone seulement");
      await page.setViewportSize({ width: 320, height: 640 });
      await openAppointment(page, {
        locale,
        baseURL,
        appointment: {
          name: "عبد الرحمان بن عبد الله الإدريسي الحسني (Abderrahmane)",
          phone: "+33645129870",
        },
      });
      await enlargeText(page);
      expect(await layoutProblems(page)).toEqual([]);
      await ui.cancel(page, locale).scrollIntoViewIfNeeded();
      await expect(ui.cancel(page, locale)).toBeInViewport();
      await openConfirm(page, locale);
      expect(await layoutProblems(page)).toEqual([]);
    });
  }
});

test.describe("écran P6 : axe dans les trois thèmes", () => {
  for (const theme of ["CLAY", "NIGHT_SAFFRON", "INK"] as const) {
    test(`${theme} : réservé, confirmation ouverte, annulé ; fr et ar`, async ({ page, baseURL }) => {
      const { id } = await openAppointment(page, { theme });
      for (const locale of ["fr", "ar"] as const) {
        await page.context().addCookies([{ name: "NEXT_LOCALE", value: locale, url: baseURL! }]);
        await page.goto(`/pro/rendez-vous/${id}`);
        expect(await blockingAxeViolations(page)).toEqual([]);
        await page.goto(`/pro/rendez-vous/${id}?annuler`);
        await expect(ui.confirm(page)).toBeVisible();
        expect(await blockingAxeViolations(page)).toEqual([]);
      }
      await ui.yes(page, "ar").click();
      await expect(page).toHaveURL(/\?issue=done$/);
      // BUG-012 : après l'envoi, Next.js remplace la page (adresse `?issue=done`) et remet son titre un rendu
      // plus tard (métadonnées en flux, Next 16). Attendre le titre exact avant axe.
      await expect(page).toHaveTitle(`موعد · ${CLIENT} · روندو`);
      expect(await blockingAxeViolations(page)).toEqual([]);
    });
  }
});

test.describe("écran P6, messages branchés (REMINDERS_VISIBLE allumé)", { tag: "@reminders-on" }, () => {
  test("fr, client qui a réservé en arabe : phrase d'envoi, message exact en arabe, avertissement d'échec", async ({
    page,
  }) => {
    await openAppointment(page, {
      appointment: {
        reminders: [
          { kind: "DAY_BEFORE", status: "FAILED", locale: "ar" },
          { kind: "HOUR_BEFORE", locale: "ar" },
        ],
      },
    });
    await openConfirm(page);
    await expect(ui.confirm(page)).toContainText(
      `${capitalize(dayLabel(2, "fr"))}, ${hm(16)} – ${hm(17)}. Le créneau redeviendra libre pour vos clients. ` +
        `Ce message sera envoyé à ${CLIENT} sur WhatsApp${NB}:`,
    );
    await expect(ui.confirm(page)).toContainText(TEXT.fr.failedWarning);
    await expect(ui.confirm(page)).toContainText(
      "Message WhatsApp, envoyé par Rendo (en arabe, la langue du client)",
    );
    const preview = ui.preview(page);
    await expect(preview).toHaveAttribute("lang", "ar");
    await expect(preview).toHaveAttribute("dir", "rtl");
    expect(await preview.evaluate((element) => (element as HTMLElement).innerText)).toBe(
      "مرحبًا،\n" +
        `تم إلغاء موعدكم المقرر يوم ${dayLabel(2, "ar")} على الساعة 16:00 (بتوقيت المغرب، GMT) من طرف Professionnel e2e.\n` +
        "لموعد آخر، تواصلوا مباشرة مع من حجزتم عنده.\n" +
        "هذا الرقم لا يقرأ الرسائل.",
    );
    await ui.yes(page).click();
    await expect(page.getByRole("status").filter({ hasText: "Rendez-vous annulé." })).toHaveText(
      `Rendez-vous annulé. Le message WhatsApp sera envoyé à ${CLIENT} dans quelques minutes.`,
    );
  });

  test("fr, client qui a réservé en français : message exact en français, sans avertissement", async ({
    page,
  }) => {
    await openAppointment(page, {
      appointment: { reminders: [{ kind: "DAY_BEFORE", locale: "fr" }] },
    });
    await openConfirm(page);
    await expect(ui.confirm(page)).toContainText(TEXT.fr.previewLabel);
    await expect(ui.confirm(page)).not.toContainText("la langue du client");
    await expect(ui.confirm(page)).not.toContainText(TEXT.fr.failedWarning);
    expect(await ui.preview(page).evaluate((element) => (element as HTMLElement).innerText)).toBe(
      "Bonjour,\n" +
        `Professionnel e2e a annulé votre rendez-vous du ${dayLabel(2, "fr")} à ${hm(16)} (heure du Maroc, GMT).\n` +
        "Pour un autre rendez-vous, contactez directement votre professionnel.\n" +
        "Ce numéro ne lit pas les messages.",
    );
  });

  test("ar : phrase d'envoi en arabe et axe, confirmation ouverte", async ({ page, baseURL }) => {
    await openAppointment(page, { locale: "ar", baseURL });
    await openConfirm(page, "ar");
    await expect(ui.confirm(page)).toContainText(`وستُرسل هذه الرسالة إلى ${CLIENT} على واتساب:`);
    await expect(ui.confirm(page)).toContainText(TEXT.ar.previewLabel);
    expect(await blockingAxeViolations(page)).toEqual([]);
    await ui.yes(page, "ar").click();
    await expect(page.getByRole("status").filter({ hasText: "تم إلغاء الموعد." })).toHaveText(
      `تم إلغاء الموعد. ستُرسل رسالة واتساب إلى ${CLIENT} خلال دقائق.`,
    );
  });
});
