import { randomUUID } from "node:crypto";
import { expect, type Page, test } from "@playwright/test";
import {
  addAppointments,
  addWeeklyAvailability,
  appointmentIdOf,
  createProfessionalProfile,
  type ProfessionalTheme,
  runSql,
  type TestAppointment,
} from "./helpers/database";
import { blockingAxeViolations, signIn, useOwnClientIp } from "./helpers/pro-login";
import { layoutProblems } from "./support/page-checks";

// Ticket 021-f : réponse du client et état des messages WhatsApp, sur P6 (carte « Messages WhatsApp ») et dans
// l'agenda P5 (étiquette « Message en échec ») ; maquette `p6-rendez-vous.md`, parties 2.4 à 2.6. Premier serveur :
// interrupteur `REMINDERS_VISIBLE` éteint (défaut) → ni carte ni étiquette. Tests `@reminders-on` : deuxième serveur,
// interrupteur allumé (et affichages de l'agenda éteints : l'agenda y est en « Jour » ; la grille de la semaine est
// vérifiée par `agenda-message-failed.test.tsx`). Le Maroc est à GMT : l'heure du Maroc est l'heure UTC.

const DAY_MS = 86_400_000;
const NB = " ";

type Locale = "fr" | "ar";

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
const hm = (hour: number, minute = 0) => `${hour}${NB}h${NB}${String(minute).padStart(2, "0")}`;

const CLIENT = "Youssef El Idrissi";

const TEXT = {
  fr: {
    title: "Messages WhatsApp",
    replyLabel: `Réponse du client${NB}:`,
    none: "Pas encore de réponse",
    dayBefore: "Rappel de la veille",
    hourBefore: "Rappel une heure avant",
    cancellation: "Message d'annulation",
    planned: "Prévu",
    read: "Lu",
    delivered: "Reçu",
    failed: "Échec",
    skipped: "Pas envoyé",
    plannedSoon: "Part dans quelques minutes",
    noWhatsApp: "Ce numéro n'a pas WhatsApp. Prévenez votre client vous-même.",
    other: "Le message n'a pas pu partir. Prévenez votre client vous-même.",
    skippedCancelled: "Le rendez-vous a été annulé avant.",
    skippedBookedLate: `Le rendez-vous a été réservé moins de 24${NB}heures avant.`,
    skippedLate: "Il n'a pas pu partir à temps.",
    messageFailed: "Message en échec",
    cancel: "Annuler le rendez-vous",
    yes: "Oui, annuler le rendez-vous",
  },
  ar: {
    title: "رسائل واتساب",
    replyLabel: "ردّ الزبون:",
    none: "لا ردّ بعد",
    dayBefore: "تذكير اليوم السابق",
    failed: "فشل الإرسال",
    noWhatsApp: "هذا الرقم لا يستعمل واتساب. أخبروا زبونكم بأنفسكم.",
    planned: "مبرمج",
    messageFailed: "فشل إرسال رسالة",
  },
} as const;

/** Nouveau compte prêt (thème donné) avec les rendez-vous donnés ; rend l'adresse e-mail. */
async function prepare(
  page: Page,
  appointments: TestAppointment[],
  options: { theme?: ProfessionalTheme; locale?: Locale; baseURL?: string } = {},
): Promise<string> {
  const email = await signIn(page);
  createProfessionalProfile(email, options.theme ?? "CLAY", `e2e-${randomUUID()}`);
  addWeeklyAvailability(email);
  addAppointments(email, appointments);
  if (options.locale === "ar") {
    await page.context().addCookies([{ name: "NEXT_LOCALE", value: "ar", url: options.baseURL! }]);
  }
  return email;
}

async function openAppointment(page: Page, email: string, name = CLIENT): Promise<string> {
  const id = appointmentIdOf(email, name);
  await page.goto(`/pro/rendez-vous/${id}`);
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  return id;
}

const ui = {
  card: (page: Page) => page.locator("[data-messages-card]"),
  reply: (page: Page) => page.locator("[data-client-reply]"),
  message: (page: Page, kind: string) => page.locator(`[data-message-kind="${kind}"]`),
  failedTag: (page: Page) => page.locator("[data-message-failed]"),
  row: (page: Page, id: string) => page.locator(`[data-appointment-id="${id}"]`),
};

/** Rendez-vous après-demain à 16 h, rappel de la veille en échec (numéro sans WhatsApp), l'autre prévu. */
const FAILED_APPOINTMENT: TestAppointment = {
  name: CLIENT,
  startsAt: at(2, 16),
  reminders: [
    { kind: "DAY_BEFORE", status: "FAILED", errorCode: "NOT_ON_WHATSAPP" },
    { kind: "HOUR_BEFORE" },
  ],
};

test.describe.configure({ timeout: 120_000 });

test.beforeEach(async ({ page }) => {
  await useOwnClientIp(page);
});

test.describe("interrupteur REMINDERS_VISIBLE éteint", () => {
  test("ni carte « Messages WhatsApp » ni étiquette « Message en échec », sur P6 et dans l'agenda", async ({
    page,
  }) => {
    const email = await prepare(page, [FAILED_APPOINTMENT]);
    await openAppointment(page, email);
    await expect(ui.card(page)).toHaveCount(0);
    await expect(ui.failedTag(page)).toHaveCount(0);
    await expect(page.locator("main")).not.toContainText(TEXT.fr.title);
    const date = dayStart(2).toISOString().slice(0, 10);
    for (const view of ["day", "week"]) {
      await page.goto(`/pro?view=${view}&date=${date}`);
      await expect(page.locator("a[data-appointment-id], [data-week-block]").first()).toBeAttached();
      await expect(ui.failedTag(page)).toHaveCount(0);
      await expect(page.locator("body")).not.toContainText(TEXT.fr.messageFailed);
    }
  });
});

test.describe("interrupteur REMINDERS_VISIBLE allumé", { tag: "@reminders-on" }, () => {
  test("fr : réponse « A confirmé », rappel lu puis rappel prévu, chaque ligne lue d'un seul tenant", async ({
    page,
  }) => {
    const email = await prepare(page, [
      {
        name: CLIENT,
        startsAt: at(2, 16),
        status: "CONFIRMED",
        confirmedAt: at(-1, 18, 7),
        reminders: [{ kind: "HOUR_BEFORE" }, { kind: "DAY_BEFORE", status: "READ", sentAt: at(-1, 18) }],
      },
    ]);
    await openAppointment(page, email);
    const t = TEXT.fr;
    await expect(page.getByRole("heading", { level: 2, name: t.title })).toBeVisible();
    await expect(ui.reply(page)).toHaveText(
      `${t.replyLabel}A confirmé le ${dayLabel(-1, "fr")} à ${hm(18, 7)}`,
    );
    // Ordre : la veille, puis une heure avant.
    await expect(ui.card(page).locator("li")).toHaveCount(2);
    await expect(ui.card(page).locator("li").first()).toHaveAttribute("data-message-kind", "DAY_BEFORE");
    const dayBefore = ui.message(page, "DAY_BEFORE");
    await expect(dayBefore.locator(".sr-only")).toHaveText(
      `${t.dayBefore}, lu, envoyé le ${dayLabel(-1, "fr")} à ${hm(18)}`,
    );
    await expect(dayBefore.locator("[aria-hidden]").nth(1)).toHaveText(t.read);
    await expect(ui.message(page, "HOUR_BEFORE").locator(".sr-only")).toHaveText(
      `${t.hourBefore}, prévu, ${dayLabel(2, "fr")} à ${hm(15)}`,
    );
    await expect(ui.message(page, "HOUR_BEFORE")).toContainText(
      `${capitalize(dayLabel(2, "fr"))} à ${hm(15)}`,
    );
    await expect(ui.failedTag(page)).toHaveCount(0);
    await expect(page.locator("body")).not.toContainText(/GMT|heure du Maroc/i);
    expect(await blockingAxeViolations(page)).toEqual([]);
  });

  test("fr : échec, phrase et étiquette sous le nom et sur la ligne de l'agenda ; rien pour un rendez-vous annulé", async ({
    page,
  }) => {
    const email = await prepare(page, [
      FAILED_APPOINTMENT,
      {
        name: "Autre échec",
        startsAt: at(2, 10),
        reminders: [{ kind: "DAY_BEFORE", status: "FAILED", errorCode: "OUTCOME_UNKNOWN" }],
      },
      {
        name: "Annulé avec échec",
        startsAt: at(2, 12),
        status: "CANCELLED",
        reminders: [{ kind: "DAY_BEFORE", status: "FAILED", errorCode: "NOT_ON_WHATSAPP" }],
      },
      { name: "Sans échec", startsAt: at(2, 14), reminders: [{ kind: "DAY_BEFORE", status: "DELIVERED" }] },
    ]);
    const t = TEXT.fr;
    const id = await openAppointment(page, email);
    await expect(ui.failedTag(page)).toHaveText(t.messageFailed);
    await expect(ui.reply(page)).toContainText(t.none);
    await expect(ui.message(page, "DAY_BEFORE")).toContainText(t.failed);
    await expect(ui.message(page, "DAY_BEFORE")).toContainText(t.noWhatsApp);
    await expect(ui.message(page, "DAY_BEFORE").locator(".sr-only")).toHaveText(
      `${t.dayBefore}, échec, ce numéro n'a pas WhatsApp. Prévenez votre client vous-même.`,
    );
    expect(await blockingAxeViolations(page)).toEqual([]);

    await openAppointment(page, email, "Autre échec");
    await expect(ui.message(page, "DAY_BEFORE")).toContainText(t.other);
    await openAppointment(page, email, "Sans échec");
    await expect(ui.message(page, "DAY_BEFORE")).toContainText(t.delivered);
    await expect(ui.failedTag(page)).toHaveCount(0);
    await openAppointment(page, email, "Annulé avec échec");
    await expect(ui.failedTag(page)).toHaveCount(0);

    // Agenda (deuxième serveur : affichage Jour) : l'étiquette sur les lignes à venir et non annulées seulement.
    await page.goto(`/pro?date=${dayStart(2).toISOString().slice(0, 10)}`);
    const row = ui.row(page, id);
    await expect(row.locator("[data-message-failed]")).toHaveText(t.messageFailed);
    await expect(row.locator(".sr-only")).toContainText(", message en échec");
    await expect(
      ui.row(page, appointmentIdOf(email, "Autre échec")).locator("[data-message-failed]"),
    ).toHaveCount(1);
    await expect(
      ui.row(page, appointmentIdOf(email, "Annulé avec échec")).locator("[data-message-failed]"),
    ).toHaveCount(0);
    await expect(
      ui.row(page, appointmentIdOf(email, "Sans échec")).locator("[data-message-failed]"),
    ).toHaveCount(0);
    expect(await blockingAxeViolations(page)).toEqual([]);
  });

  test("fr : le professionnel annule : message d'annulation prévu en tête, rappels « Pas envoyé »", async ({
    page,
  }) => {
    const email = await prepare(page, [
      { name: CLIENT, startsAt: at(2, 16), reminders: [{ kind: "DAY_BEFORE" }, { kind: "HOUR_BEFORE" }] },
    ]);
    await openAppointment(page, email);
    const t = TEXT.fr;
    const cancel = page.getByRole("link", { name: t.cancel, exact: true });
    await expect(cancel).toHaveAttribute("data-hydrated", "");
    await cancel.click();
    await page.getByRole("button", { name: t.yes, exact: true }).click();
    await expect(page).toHaveURL(/\?issue=done$/);
    await expect(ui.card(page).locator("li")).toHaveCount(3);
    const first = ui.card(page).locator("li").first();
    await expect(first).toHaveAttribute("data-message-kind", "CANCELLED_BY_PROFESSIONAL");
    await expect(first).toContainText(t.cancellation);
    await expect(first).toContainText(t.planned);
    await expect(first).toContainText(t.plannedSoon);
    for (const kind of ["DAY_BEFORE", "HOUR_BEFORE"]) {
      await expect(ui.message(page, kind)).toContainText(t.skipped);
      await expect(ui.message(page, kind)).toContainText(t.skippedCancelled);
    }
    await expect(ui.reply(page)).toContainText(t.none);
    await expect(ui.failedTag(page)).toHaveCount(0);
  });

  test("fr : annulé par le client ; réservé moins de 24 h avant ; parti trop tard", async ({ page }) => {
    const soon = new Date(Math.ceil((Date.now() + 3 * 3_600_000) / 3_600_000) * 3_600_000);
    const email = await prepare(page, [
      {
        name: CLIENT,
        startsAt: at(2, 16),
        status: "CANCELLED",
        cancelledBy: "CLIENT",
        reminders: [
          { kind: "DAY_BEFORE", status: "SKIPPED" },
          { kind: "HOUR_BEFORE", status: "SKIPPED" },
        ],
      },
      {
        name: "Réservé tard",
        startsAt: soon,
        reminders: [{ kind: "DAY_BEFORE", status: "SKIPPED" }, { kind: "HOUR_BEFORE" }],
      },
      { name: "Trop tard", startsAt: at(3, 16), reminders: [{ kind: "HOUR_BEFORE", status: "SKIPPED" }] },
    ]);
    const t = TEXT.fr;
    await openAppointment(page, email);
    await expect(ui.reply(page)).toContainText(/^Réponse du client\s:A annulé le .+ à /);
    await expect(ui.message(page, "DAY_BEFORE")).toContainText(t.skippedCancelled);
    await expect(ui.message(page, "HOUR_BEFORE")).toContainText(t.skippedCancelled);
    await openAppointment(page, email, "Réservé tard");
    await expect(ui.message(page, "DAY_BEFORE")).toContainText(t.skippedBookedLate);
    await openAppointment(page, email, "Trop tard");
    await expect(ui.card(page).locator("li")).toHaveCount(1);
    await expect(ui.message(page, "HOUR_BEFORE")).toContainText(t.skippedLate);
  });

  test("ar : textes arabes, de droite à gauche, et axe", async ({ page, baseURL }) => {
    const email = await prepare(page, [FAILED_APPOINTMENT], { locale: "ar", baseURL });
    await openAppointment(page, email);
    const t = TEXT.ar;
    await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
    await expect(page.getByRole("heading", { level: 2, name: t.title })).toBeVisible();
    await expect(ui.reply(page)).toHaveText(`${t.replyLabel}${t.none}`);
    await expect(ui.failedTag(page)).toHaveText(t.messageFailed);
    await expect(ui.message(page, "DAY_BEFORE").locator(".sr-only")).toHaveText(
      `${t.dayBefore}، ${t.failed}، ${t.noWhatsApp}`,
    );
    await expect(ui.message(page, "HOUR_BEFORE")).toContainText(t.planned);
    expect(await blockingAxeViolations(page)).toEqual([]);
  });

  for (const locale of ["fr", "ar"] as const) {
    test(`${locale} : 320 px et police à 200 % : rien de coupé`, async ({ page, baseURL, isMobile }) => {
      test.skip(!isMobile, "téléphone seulement");
      await page.setViewportSize({ width: 320, height: 640 });
      const email = await prepare(
        page,
        [{ ...FAILED_APPOINTMENT, name: "عبد الرحمان بن عبد الله الإدريسي الحسني (Abderrahmane)" }],
        { locale, baseURL },
      );
      await openAppointment(page, email, "عبد الرحمان بن عبد الله الإدريسي الحسني (Abderrahmane)");
      await page.addStyleTag({ content: "html { font-size: 200% !important; }" });
      expect(await layoutProblems(page)).toEqual([]);
      await page.goto(`/pro?date=${dayStart(2).toISOString().slice(0, 10)}`);
      await expect(ui.failedTag(page)).toHaveCount(1);
      await page.addStyleTag({ content: "html { font-size: 200% !important; }" });
      expect(await layoutProblems(page)).toEqual([]);
    });
  }

  // Ajouté par la passe revue + QA (18/12/2026) : mise à jour au retour sur l'onglet (maquette P6, partie 5).
  test("retour sur l'onglet : la réponse du client et l'état des messages se mettent à jour", async ({
    page,
  }) => {
    const email = await prepare(page, [
      { name: CLIENT, startsAt: at(2, 16), reminders: [{ kind: "DAY_BEFORE" }, { kind: "HOUR_BEFORE" }] },
    ]);
    const id = await openAppointment(page, email);
    await expect(ui.message(page, "DAY_BEFORE")).toHaveAttribute("data-message-status", "PLANNED");
    await expect(ui.reply(page)).toContainText(TEXT.fr.none);
    // Pendant que la page est cachée : le rappel part, il est lu, et le client confirme.
    runSql(
      `UPDATE "Reminder" SET status = 'READ', "sentAt" = now() WHERE "appointmentId" = '${id}' AND kind = 'DAY_BEFORE';` +
        `UPDATE "Appointment" SET status = 'CONFIRMED', "confirmedAt" = now() WHERE id = '${id}';`,
    );
    await page.evaluate(() => document.dispatchEvent(new Event("visibilitychange")));
    await expect(ui.message(page, "DAY_BEFORE")).toHaveAttribute("data-message-status", "READ");
    await expect(ui.message(page, "DAY_BEFORE")).toContainText(TEXT.fr.read);
    await expect(ui.reply(page)).toContainText("A confirmé le ");
  });

  // Ajouté par la passe revue + QA (18/12/2026) : disposition sur ordinateur (maquette P6, partie 2.1).
  for (const locale of ["fr", "ar"] as const) {
    test(`${locale} : ordinateur : « Rendez-vous » et « Client » d'un côté, « Messages WhatsApp » de l'autre`, async ({
      page,
      baseURL,
      isMobile,
    }) => {
      test.skip(isMobile, "ordinateur seulement");
      const email = await prepare(page, [FAILED_APPOINTMENT], { locale, baseURL });
      await openAppointment(page, email);
      const appointmentCard = (await page
        .locator('section[aria-labelledby="p6-appointment"]')
        .boundingBox())!;
      const clientCard = (await page.locator('section[aria-labelledby="p6-client"]').boundingBox())!;
      const messagesCard = (await ui.card(page).boundingBox())!;
      // « Client » sous « Rendez-vous », dans la même colonne.
      expect(clientCard.y).toBeGreaterThanOrEqual(appointmentCard.y + appointmentCard.height - 1);
      expect(Math.abs(clientCard.x - appointmentCard.x)).toBeLessThan(2);
      // « Messages WhatsApp » dans l'autre colonne, en haut (à droite en français, à gauche en arabe).
      expect(Math.abs(messagesCard.y - appointmentCard.y)).toBeLessThan(2);
      if (locale === "fr") {
        expect(messagesCard.x).toBeGreaterThanOrEqual(appointmentCard.x + appointmentCard.width);
      } else {
        expect(messagesCard.x + messagesCard.width).toBeLessThanOrEqual(appointmentCard.x);
      }
    });
  }

  test("axe dans les trois thèmes, fr et ar : P6 en échec et ligne de l'agenda", async ({
    page,
    baseURL,
  }) => {
    test.setTimeout(240_000);
    for (const theme of ["CLAY", "NIGHT_SAFFRON", "INK"] as const) {
      const email = await prepare(page, [FAILED_APPOINTMENT], { theme });
      const id = appointmentIdOf(email, CLIENT);
      for (const locale of ["fr", "ar"] as const) {
        await page.context().addCookies([{ name: "NEXT_LOCALE", value: locale, url: baseURL! }]);
        await page.goto(`/pro/rendez-vous/${id}`);
        await expect(ui.card(page)).toBeVisible();
        expect(await blockingAxeViolations(page)).toEqual([]);
        await page.goto(`/pro?date=${dayStart(2).toISOString().slice(0, 10)}`);
        await expect(ui.failedTag(page)).toHaveCount(1);
        expect(await blockingAxeViolations(page)).toEqual([]);
      }
      await page.context().clearCookies();
    }
  });
});
