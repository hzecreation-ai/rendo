import { randomBytes } from "node:crypto";
import { expect, type Locator, type Page, test } from "@playwright/test";
import {
  addEntries,
  addSuspension,
  formatDay,
  formatDayPlusMonths,
  recordPathOf,
} from "./helpers/admin-history";
import {
  appCode,
  createListedProfessional,
  listServer,
  notOpenServer,
  setUsableSecondFactor,
  signInAsAdmin,
} from "./helpers/admin-login";
import { book, dayIn, EVERY_DAY, fillBooking, newClientPhone, textOf } from "./helpers/all-on";
import { createBookableProfessional, readAppointments, readJson } from "./helpers/database";
import { readLastEmail, uniqueEmail, useOwnClientIp } from "./helpers/pro-login";
import { letTrialExpire } from "./helpers/subscription";
import {
  blockingAxeViolations,
  enlargeText,
  layoutProblems,
  wideFontProblems,
  withBarInFlow,
} from "./support/page-checks";

// Ticket 059-n : « Prolonger », « Suspendre », « Réactiver » et « Activer la visio », de bout en bout. Quatrième serveur, où
// l'abonnement est ouvert. Dates calculées à la main, minuit et deux envois simultanés :
// `apps/web/src/admin/secondary-actions.int.test.ts`. Demandes envoyées directement : `administration-actions-directes`.
// Rappel déjà prévu d'un compte suspendu : la tâche planifiée est vérifiée dans `apps/jobs/src/send-due-reminders.int.test.ts`.

const NO_BREAK = "\u00A0";
const TAG = { tag: "@pro-codes-paused" };
const SAVED = "Vos changements sont enregistrés.";
const CHANGED = "La situation de ce compte a changé. Rien n'a été enregistré. Vérifiez-la, puis recommencez.";
const SUSPEND_EFFECT =
  "Plus de nouvelles réservations. Les rendez-vous déjà pris et leurs rappels sont maintenus. Le professionnel est prévenu par e-mail, sans le motif.";
const REACTIVATE_EFFECT = "Les réservations rouvriront aussitôt. Aucun e-mail ne part au professionnel.";
const REOPENS = "Les réservations rouvriront aussitôt.";
const EMAIL_MAY_FOLLOW =
  "Rendo n'annonce pas la réactivation au professionnel. Un e-mail sur son échéance peut partir dans les minutes qui suivent.";
const STILL_UNPAID = "Ce compte restera suspendu pour impayé. Notez un paiement ou prolongez-le.";

const main = (page: Page) => page.locator("main");
const daysField = (page: Page) => page.getByLabel("Nombre de jours (1 à 365)");
const reasonField = (page: Page) => page.getByLabel("Motif (visible ici seulement)");
const preview = (page: Page) => page.locator("[data-preview]");
const button = (page: Page, name: string | RegExp) => main(page).getByRole("button", { name, exact: true });
const historyRows = (page: Page) => page.getByRole("list", { name: "Historique" }).getByRole("listitem");
const saved = (page: Page) => page.getByRole("status").filter({ hasText: SAVED });
const changed = (page: Page) => page.getByRole("alert").filter({ hasText: CHANGED });

/** L'échéance de la fiche : la première, avant celles de l'historique. */
const dueDate = (page: Page, date: string) =>
  main(page).getByText(`Échéance${NO_BREAK}: ${date}`, { exact: true }).first();

/** Liens d'action de la fiche, dans l'ordre de la page, sans le retour ni « Annuler cette ligne ». */
const actionLinks = async (page: Page) =>
  (await main(page).getByRole("link").allInnerTexts())
    .map((text) => text.trim())
    .filter((text) => !["Professionnels", "Annuler cette ligne"].includes(text));

function newPro(createdDaysAgo: number, name = "Studio Exemple", extra = {}): string {
  const email = uniqueEmail();
  createListedProfessional({ name, email, createdDaysAgo, ...extra });
  return email;
}

/** Un an « Sans visio » payé il y a 16 jours, à la fin de l'essai. */
function newProWithoutVideo(name?: string): string {
  const email = newPro(45, name);
  addEntries(email, [
    {
      recordedDaysAgo: 16,
      effect: { due: [-15, 350], status: ["TRIAL", "ACTIVE"] },
      payment: { plan: "WITHOUT_VIDEO", months: 12, amountCentimes: 100, method: "CASH" },
    },
  ]);
  return email;
}

const countOf = (email: string) =>
  readJson<{ entries: number; suspensions: number; actions: number; notices: string[] | null }>(
    `SELECT json_build_object(` +
      `'entries', (SELECT count(*) FROM "SubscriptionEntry" WHERE "professionalId" = p."id"), ` +
      `'suspensions', (SELECT count(*) FROM "SubscriptionSuspension" WHERE "professionalId" = p."id"), ` +
      `'actions', (SELECT count(*) FROM "AdminAction" WHERE "professionalId" = p."id"), ` +
      `'notices', (SELECT json_agg("kind" || ' ' || "status") FROM "SubscriptionNotice" WHERE "professionalId" = p."id")) ` +
      `FROM "Professional" p JOIN "User" u ON u."id" = p."userId" WHERE u."email" = '${email}'`,
  );

async function open(page: Page, email: string, screen: string) {
  await page.goto(`${recordPathOf(email)}/${screen}`);
  await expect(page.locator("form[data-hydrated]")).toBeVisible();
}

/** Lien de la fiche, puis écran prêt. */
async function follow(page: Page, email: string, name: string) {
  await page.goto(recordPathOf(email));
  await main(page).getByRole("link", { name, exact: true }).click();
  await expect(page.getByRole("heading", { level: 1, name, exact: true })).toBeVisible();
  await expect(page.locator("form[data-hydrated]")).toBeVisible();
}

async function fillExtension(page: Page, days: string, reason = "Geste commercial") {
  await daysField(page).fill(days);
  await expect(preview(page).getByText(/^Échéance/)).toBeVisible();
  await reasonField(page).fill(reason);
}

async function expectAccessible(page: Page, label: string) {
  expect(await blockingAxeViolations(page), label).toEqual([]);
  expect(await withBarInFlow(page, layoutProblems), label).toEqual([]);
}

test(
  "suspendre : réservation refusée aussitôt, rendez-vous pris gardé, e-mail sans le motif ; réactiver : tout rouvre",
  TAG,
  async ({ page, context, baseURL }) => {
    test.setTimeout(150_000);
    await useOwnClientIp(page);
    const slug = `suspendu-${randomBytes(5).toString("hex")}`;
    const email = `${slug}@example.com`;
    createBookableProfessional({ slug, displayName: "Nadia Exemple", ranges: EVERY_DAY });
    await context.addCookies([{ name: "NEXT_LOCALE", value: "fr", url: baseURL! }]);
    const day = dayIn(3);
    const client = { slug, day, name: "Salma", phone: newClientPhone(), locale: "fr" as const };
    await book(page, { ...client, time: "09:00" });
    const kept = readAppointments(slug);
    const reminders = () =>
      readJson<string[]>(
        `SELECT json_agg(r."kind" || ' ' || r."status" ORDER BY r."kind"::text) FROM "Reminder" r JOIN "Appointment" a ON a."id" = r."appointmentId" ` +
          `JOIN "Professional" p ON p."id" = a."professionalId" WHERE p."slug" = '${slug}'`,
      );
    const planned = reminders();
    expect(planned).toHaveLength(2);

    // Une cliente remplit le formulaire pendant que l'administrateur suspend.
    await fillBooking(page, { ...client, time: "11:00" });
    await signInAsAdmin(context, baseURL, listServer());
    const admin = await context.newPage();
    await follow(admin, email, "Suspendre");
    await expect(admin).toHaveTitle("Suspendre · Nadia Exemple");
    await expect(admin.getByText(SUSPEND_EFFECT, { exact: true })).toBeVisible();
    await expectAccessible(admin, "suspendre");
    await button(admin, "Oui, suspendre").click();
    await expect(reasonField(admin)).toBeFocused();
    await expect(reasonField(admin)).toHaveAccessibleDescription("Indiquez un motif.");
    await expectAccessible(admin, "suspendre, motif oublié");
    await reasonField(admin).fill("Motif très privé");
    await button(admin, "Oui, suspendre").click();
    await expect(saved(admin)).toBeFocused();
    await expect(admin).toHaveURL(new RegExp(`${recordPathOf(email)}$`));
    await expect(main(admin).getByText("Suspendu à la main", { exact: true })).toBeVisible();
    await expect(dueDate(admin, formatDay(30))).toBeVisible();
    await expect(main(admin)).toContainText("Motif très privé");
    expect(await actionLinks(admin)).toEqual(["Noter un paiement", "Réactiver"]);
    await expectAccessible(admin, "fiche suspendue");

    const submitBooking = page.getByRole("button", {
      name: textOf("fr")("booking", "details.submit"),
      exact: true,
    });
    await submitBooking.click();
    const closed = page.getByRole("heading", { name: "Pas de nouveau rendez-vous en ligne" });
    await expect(closed).toBeVisible({ timeout: 20_000 });
    expect(await page.content()).not.toContain("Motif très privé");
    expect(readAppointments(slug)).toEqual(kept);
    expect(reminders()).toEqual(planned);
    const mail = readLastEmail(email);
    expect(`${mail.subject}\n${mail.text}`).toContain("réservations");
    expect(JSON.stringify(mail)).not.toContain("Motif très privé");
    expect(countOf(email)).toEqual({
      entries: 0,
      suspensions: 1,
      actions: 1,
      notices: ["SUSPENDED_MANUALLY SENT"],
    });

    await admin.getByRole("link", { name: "Réactiver", exact: true }).click();
    await expect(admin.locator("form[data-hydrated]")).toBeVisible();
    await expect(admin).toHaveTitle("Réactiver · Nadia Exemple");
    await expect(dueDate(admin, formatDay(30))).toBeVisible();
    await expect(main(admin).getByText(REACTIVATE_EFFECT, { exact: true })).toBeVisible();
    await expect(main(admin).getByText(STILL_UNPAID)).toHaveCount(0);
    await expect(main(admin).locator("input:not([type=hidden]), textarea")).toHaveCount(0);
    await expectAccessible(admin, "réactiver");
    await button(admin, "Réactiver").click();
    await expect(saved(admin)).toBeVisible();
    expect(await actionLinks(admin)).toEqual(["Noter un paiement", "Prolonger", "Suspendre"]);
    expect(countOf(email)).toMatchObject({ actions: 2, notices: ["SUSPENDED_MANUALLY SENT"] });
    await book(page, { ...client, time: "11:00" });
    expect(readAppointments(slug)).toHaveLength(2);
  },
);

test(
  "prolonger un compte suspendu pour impayé : à partir d'aujourd'hui, réservations rouvertes ; puis annulé (CA1, CA7)",
  TAG,
  async ({ page, context, baseURL }) => {
    test.slow();
    const slug = `prolonge-${randomBytes(5).toString("hex")}`;
    const email = `${slug}@example.com`;
    createBookableProfessional({ slug, displayName: "Impayé Exemple", ranges: EVERY_DAY });
    letTrialExpire(slug);
    const closed = page.getByRole("heading", { name: "Pas de nouveau rendez-vous en ligne" });
    await context.addCookies([{ name: "NEXT_LOCALE", value: "fr", url: baseURL! }]);
    await page.goto(`/${slug}`);
    await expect(closed).toBeVisible();

    await signInAsAdmin(context, baseURL, listServer());
    await follow(page, email, "Prolonger");
    await expect(page).toHaveTitle("Prolonger · Impayé Exemple");
    await expect(daysField(page)).toHaveValue("");
    await expect(preview(page)).toBeEmpty();
    await expect(button(page, "Prolonger")).toBeVisible();
    await expectAccessible(page, "prolonger, vide");

    // Tout oublié, puis des nombres refusés : la saisie reste.
    await button(page, "Prolonger").click();
    await expect(daysField(page)).toBeFocused();
    await expect(reasonField(page)).toHaveAccessibleDescription("Indiquez un motif.");
    await reasonField(page).fill("é".repeat(501));
    for (const days of ["0", "366", "1,5", "dix"]) {
      await daysField(page).fill(days);
      await button(page, "Prolonger").click();
      await expect(reasonField(page)).toHaveAccessibleDescription(
        `Raccourcissez ce texte${NO_BREAK}: 500 caractères au plus.`,
      );
      await expect(daysField(page), days).toBeFocused();
      await expect(daysField(page), days).toHaveAccessibleDescription(
        "Indiquez un nombre de jours entre 1 et 365.",
      );
      await expect(daysField(page), days).toHaveValue(days);
      await expect(preview(page)).toBeEmpty();
    }
    await expectAccessible(page, "prolonger, erreurs");
    expect(await withBarInFlow(page, wideFontProblems)).toEqual([]);
    expect(countOf(email).entries).toBe(0);

    // L'effet suit la saisie ; le bouton porte la nouvelle échéance. Entrée envoie.
    await fillExtension(page, "7");
    await expect(button(page, `Prolonger jusqu'au ${formatDay(7)}`)).toBeVisible();
    await daysField(page).fill("10");
    await expect(
      preview(page).getByText(
        `Échéance${NO_BREAK}: ${formatDay(-30)} → ${formatDay(10)}. État${NO_BREAK}: Essai.`,
        { exact: true },
      ),
    ).toBeVisible();
    await expect(preview(page).getByText("Visio comprise pendant l'essai", { exact: true })).toBeVisible();
    await expect(button(page, `Prolonger jusqu'au ${formatDay(10)}`)).toBeVisible();
    await expectAccessible(page, "prolonger, rempli");
    await reasonField(page).press("Enter");
    await expect(saved(page)).toBeFocused();
    await expect(dueDate(page, formatDay(10))).toBeVisible();
    await expect(historyRows(page).first()).toContainText("Geste commercial");
    await page.goto(`/${slug}`);
    await expect(page.locator(`a[href^="/${slug}/reserver"]`).first()).toBeVisible();

    await page.goto(recordPathOf(email));
    await historyRows(page).first().getByRole("link", { name: "Annuler cette ligne" }).click();
    await expect(page.locator("form[data-hydrated]")).toBeVisible();
    await expect(preview(page)).toContainText(`L'échéance reviendra au ${formatDay(-30)}.`);
    await reasonField(page).fill("Erreur");
    await button(page, "Oui, annuler la ligne").click();
    await expect(saved(page)).toBeVisible();
    await page.goto(`/${slug}`);
    await expect(closed).toBeVisible();
    expect(countOf(email)).toEqual({ entries: 1, suspensions: 0, actions: 2, notices: null });
  },
);

test(
  "activer la visio : l'effet, l'aide du motif, l'échéance gardée ; déjà ouverte pendant un essai déjà payé (CA9)",
  TAG,
  async ({ page, context, baseURL }) => {
    const email = newProWithoutVideo();
    const dueOn = formatDayPlusMonths(-15, 12);
    await signInAsAdmin(context, baseURL, listServer());
    await page.goto(recordPathOf(email));
    expect(await actionLinks(page)).toEqual([
      "Noter un paiement",
      "Activer la visio",
      "Prolonger",
      "Suspendre",
    ]);
    await follow(page, email, "Activer la visio");
    await expect(page).toHaveTitle("Activer la visio · Studio Exemple");
    await expect(
      main(page).getByText(
        `La visio s'ouvre dès aujourd'hui, jusqu'au ${dueOn}. L'échéance ne change pas. Aucun e-mail ne part au professionnel.`,
        { exact: true },
      ),
    ).toBeVisible();
    const help = `Par exemple${NO_BREAK}: complément réglé en espèces, avec le montant et la date. N'écrivez pas de coordonnées bancaires ici.`;
    await expect(reasonField(page)).toHaveAccessibleDescription(help);
    await expect(main(page).locator("input:not([type=hidden]), textarea")).toHaveCount(1);
    await expectAccessible(page, "activer la visio");
    await button(page, `Activer la visio jusqu'au ${dueOn}`).click();
    await expect(reasonField(page)).toHaveAccessibleDescription(`Indiquez un motif. ${help}`);
    await reasonField(page).fill("Complément réglé");
    await button(page, `Activer la visio jusqu'au ${dueOn}`).click();
    await expect(saved(page)).toBeVisible();
    await expect(main(page).getByText(`Formule${NO_BREAK}: Avec visio`, { exact: true })).toBeVisible();
    await expect(dueDate(page, dueOn)).toBeVisible();
    expect(await actionLinks(page)).toEqual(["Noter un paiement", "Prolonger", "Suspendre"]);
    expect(countOf(email)).toMatchObject({ entries: 2, notices: null });

    // Essai en cours, suivi d'un mois « Sans visio » déjà payé.
    const inTrial = newPro(10);
    addEntries(inTrial, [
      {
        recordedDaysAgo: 1,
        effect: { due: [20, 50], status: ["TRIAL", "ACTIVE"] },
        payment: { plan: "WITHOUT_VIDEO", months: 1, amountCentimes: 100, method: "CASH" },
      },
    ]);
    await follow(page, inTrial, "Activer la visio");
    await expect(
      main(page).getByText(
        `La visio est déjà ouverte${NO_BREAK}: elle le restera jusqu'au ${formatDayPlusMonths(20, 1)}. L'échéance ne change pas. Aucun e-mail ne part au professionnel.`,
        { exact: true },
      ),
    ).toBeVisible();
    await expect(main(page).getByText(/^La visio s'ouvre/)).toHaveCount(0);
  },
);

test(
  "réactiver après la fin de la grâce : l'écran dit que le compte reste impayé, et la fiche aussi (CA4)",
  TAG,
  async ({ page, context, baseURL }) => {
    const email = newPro(45);
    addSuspension(email, { daysAgo: 1, reason: "Litige", due: -15, state: "SUSPENDED_UNPAID" });
    await signInAsAdmin(context, baseURL, listServer());
    await follow(page, email, "Réactiver");
    await expect(main(page).getByText(STILL_UNPAID, { exact: true })).toBeVisible();
    await expect(main(page).getByText(EMAIL_MAY_FOLLOW, { exact: true })).toBeVisible();
    await expect(main(page).getByText(REOPENS)).toHaveCount(0);
    await expectAccessible(page, "réactiver, impayé");
    await button(page, "Réactiver").click();
    await expect(saved(page)).toBeVisible();
    await expect(main(page).getByText("Suspendu (impayé)", { exact: true })).toBeVisible();
    expect(await actionLinks(page)).toEqual(["Noter un paiement", "Prolonger", "Suspendre"]);
  },
);

test(
  "réactiver à 7 jours ou moins de l'échéance, ou en grâce : un e-mail sur l'échéance peut partir",
  TAG,
  async ({ page, context, baseURL }) => {
    await signInAsAdmin(context, baseURL, listServer());
    for (const [createdDaysAgo, due, state] of [
      [25, 5, "TRIAL"],
      [33, -3, "GRACE"],
    ] as const) {
      const email = newPro(createdDaysAgo);
      addSuspension(email, { daysAgo: 0, reason: "Litige", due, state });
      await open(page, email, "reactiver");
      await expect(main(page).getByText(REOPENS, { exact: true })).toBeVisible();
      await expect(main(page).getByText(EMAIL_MAY_FOLLOW, { exact: true })).toBeVisible();
      await expect(main(page).getByText("Aucun e-mail ne part au professionnel.")).toHaveCount(0);
      await expectAccessible(page, `réactiver, ${state}`);
    }
    await button(page, "Réactiver").click();
    await expect(saved(page)).toBeVisible();
  },
);

test(
  "double appui : un seul effet, une ligne au journal, un e-mail ; déjà fait ailleurs : la fiche à jour (CA6)",
  TAG,
  async ({ page, context, baseURL }) => {
    test.slow();
    const email = newPro(10);
    await signInAsAdmin(context, baseURL, listServer());
    const pressTwice = (target: Locator) =>
      target.evaluate((element: HTMLButtonElement) => {
        element.click();
        element.click();
      });
    await open(page, email, "prolonger");
    await fillExtension(page, "5");
    await pressTwice(button(page, /^Prolonger jusqu'au/));
    await expect(saved(page)).toBeVisible();
    expect(countOf(email)).toEqual({ entries: 1, suspensions: 0, actions: 1, notices: null });

    const other = await context.newPage();
    for (const tab of [page, other]) {
      await open(tab, email, "suspendre");
      await reasonField(tab).fill("Litige");
    }
    await pressTwice(button(page, "Oui, suspendre"));
    await expect(saved(page)).toBeVisible();
    await button(other, "Oui, suspendre").click();
    await expect(other).toHaveURL(new RegExp(`${recordPathOf(email)}$`));
    await expect(main(other).getByText("Suspendu à la main", { exact: true })).toBeVisible();
    await expect(changed(other)).toHaveCount(0);
    expect(countOf(email)).toEqual({
      entries: 1,
      suspensions: 1,
      actions: 2,
      notices: ["SUSPENDED_MANUALLY SENT"],
    });

    for (const tab of [page, other]) await open(tab, email, "reactiver");
    await pressTwice(button(page, "Réactiver"));
    await expect(saved(page)).toBeVisible();
    await button(other, "Réactiver").click();
    await expect(other).toHaveURL(new RegExp(`${recordPathOf(email)}$`));
    await expect(main(other).getByText("Essai", { exact: true })).toBeVisible();
    await expect(changed(other)).toHaveCount(0);
    expect(countOf(email).actions).toBe(3);
  },
);

test(
  "situation changée depuis l'affichage : rien d'enregistré, nouvel effet ou retour à la fiche",
  TAG,
  async ({ page, context, baseURL }) => {
    test.slow();
    await signInAsAdmin(context, baseURL, listServer());
    const otherTab = {
      recordedDaysAgo: 0,
      effect: { due: [20, 27], status: ["TRIAL", "TRIAL"] },
      extension: { days: 7, reason: "Autre onglet" },
    } satisfies Parameters<typeof addEntries>[1][number];

    // Prolonger : l'écran reste, avec le nouvel effet et la saisie.
    const extended = newPro(10);
    await open(page, extended, "prolonger");
    await fillExtension(page, "10");
    addEntries(extended, [otherTab]);
    await button(page, `Prolonger jusqu'au ${formatDay(30)}`).click();
    await expect(changed(page)).toBeFocused();
    await expect(daysField(page)).toHaveValue("10");
    await expect(reasonField(page)).toHaveValue("Geste commercial");
    await expect(preview(page)).toContainText(`${formatDay(27)} → ${formatDay(37)}`);
    expect(countOf(extended).entries).toBe(1);
    await expectAccessible(page, "prolonger, situation changée");
    await button(page, `Prolonger jusqu'au ${formatDay(37)}`).click();
    await expect(saved(page)).toBeVisible();

    // Prolonger un compte suspendu entre-temps, suspendre après un changement : la fiche, qui le montre.
    const suspendedSince = newPro(10);
    await open(page, suspendedSince, "prolonger");
    await fillExtension(page, "10");
    addSuspension(suspendedSince, { daysAgo: 0, reason: "Autre onglet", due: 20, state: "TRIAL" });
    await button(page, /^Prolonger jusqu'au/).click();
    await expect(changed(page)).toBeFocused();
    await expect(page).toHaveURL(new RegExp(`${recordPathOf(suspendedSince)}$`));
    expect(countOf(suspendedSince).entries).toBe(0);

    const toSuspend = newPro(10);
    await open(page, toSuspend, "suspendre");
    await reasonField(page).fill("Litige");
    addEntries(toSuspend, [otherTab]);
    await button(page, "Oui, suspendre").click();
    await expect(changed(page)).toBeFocused();
    expect(countOf(toSuspend)).toMatchObject({ suspensions: 0, notices: null });
  },
);

test(
  "réponse perdue : saisie gardée ; renvoyée, une seule prolongation",
  TAG,
  async ({ page, context, baseURL }) => {
    const email = newPro(10);
    await signInAsAdmin(context, baseURL, listServer());
    await open(page, email, "prolonger");
    await fillExtension(page, "10");
    await page.route("**/prolonger", async (route) => {
      if (route.request().method() !== "POST") return route.fallback();
      await route.fetch({ maxRedirects: 0 }).catch(() => undefined);
      return route.abort();
    });
    await button(page, /^Prolonger jusqu'au/).click();
    await expect(page.getByRole("alert").filter({ hasText: "n'ont pas pu être enregistrés" })).toBeFocused();
    await expect(daysField(page)).toHaveValue("10");
    expect(countOf(email).entries).toBe(1);
    await page.unroute("**/prolonger");
    await button(page, `Prolonger jusqu'au ${formatDay(30)}`).click();
    await expect(saved(page)).toBeVisible();
    expect(countOf(email)).toMatchObject({ entries: 1, actions: 1 });
  },
);

test(
  "code de plus de 15 minutes : redemandé sans quitter l'écran, motif gardé",
  TAG,
  async ({ page, context, baseURL, browserName, isMobile }) => {
    // Un seul administrateur et un code valable une fois : un seul projet, différent de celui du 059-m.
    test.skip(browserName !== "chromium" || isMobile, "un seul code par demi-minute pour tout le serveur");
    const key = await setUsableSecondFactor(listServer());
    const email = newPro(10);
    await signInAsAdmin(context, baseURL, listServer(), 16);
    await open(page, email, "suspendre");
    await reasonField(page).fill("Motif gardé");
    await button(page, "Oui, suspendre").click();
    await expect(
      page.getByText("Pour enregistrer, saisissez un nouveau code. Votre saisie est gardée."),
    ).toBeVisible();
    expect(countOf(email)).toMatchObject({ suspensions: 0, notices: null });
    await page.getByLabel("Code à 6 chiffres").fill(appCode(key));
    await button(page, "Continuer").click();
    await expect(button(page, "Oui, suspendre")).toBeFocused();
    await expect(reasonField(page)).toHaveValue("Motif gardé");
    expect(countOf(email).suspensions).toBe(0);
    await button(page, "Oui, suspendre").click();
    await expect(saved(page)).toBeVisible();
  },
);

test(
  "actions selon la situation : adresse directe d'une action impossible, retour à la fiche (CA1, CA4, CA5, CA9)",
  TAG,
  async ({ page, context, baseURL }) => {
    test.slow();
    await signInAsAdmin(context, baseURL, listServer());
    const suspended = newProWithoutVideo();
    addSuspension(suspended, { daysAgo: 1, reason: "Litige", due: 350, state: "ACTIVE" });
    for (const [email, links, impossible] of [
      [newPro(10), ["Noter un paiement", "Prolonger", "Suspendre"], ["reactiver", "activer-la-visio"]],
      [newPro(33), ["Noter un paiement", "Prolonger", "Suspendre"], ["reactiver", "activer-la-visio"]],
      [suspended, ["Noter un paiement", "Réactiver"], ["prolonger", "suspendre", "activer-la-visio"]],
      [
        newPro(10, "En suppression", { isDeleting: true }),
        [],
        ["prolonger", "suspendre", "reactiver", "activer-la-visio"],
      ],
    ] as const) {
      const path = recordPathOf(email);
      await page.goto(path);
      expect(await actionLinks(page)).toEqual(links);
      for (const action of impossible) {
        await page.goto(`${path}/${action}`);
        await expect(page, action).toHaveURL(new RegExp(`${path}$`));
        await expect(changed(page)).toBeVisible();
      }
    }
    for (const action of ["prolonger", "suspendre", "reactiver", "activer-la-visio"]) {
      const unknown = `/admin/professionnels/00000000-0000-4000-8000-000000000000/${action}`;
      expect((await page.goto(unknown))?.status(), action).toBe(404);
    }
  },
);

test(
  "avant l'ouverture : « Suspendre » puis « Réactiver » seulement, avec leur e-mail (CA3)",
  { tag: "@views-off" },
  async ({ page, context, baseURL }) => {
    const email = newPro(10);
    const path = recordPathOf(email);
    await signInAsAdmin(context, baseURL, notOpenServer());
    await page.goto(path);
    expect(await actionLinks(page)).toEqual(["Suspendre"]);
    for (const action of ["prolonger", "activer-la-visio"]) {
      await page.goto(`${path}/${action}`);
      await expect(page).toHaveURL(new RegExp(`${path}$`));
    }
    await follow(page, email, "Suspendre");
    await reasonField(page).fill("Page trompeuse");
    await button(page, "Oui, suspendre").click();
    await expect(saved(page)).toBeVisible();
    await expect(main(page).getByText("Suspendu à la main", { exact: true })).toBeVisible();
    expect(await actionLinks(page)).toEqual(["Réactiver"]);
    expect(countOf(email).notices).toEqual(["SUSPENDED_MANUALLY SENT"]);
    await follow(page, email, "Réactiver");
    await expect(main(page).getByText(REACTIVATE_EFFECT, { exact: true })).toBeVisible();
    await expect(main(page).getByText(/Échéance/)).toHaveCount(0);
    await button(page, "Réactiver").click();
    await expect(saved(page)).toBeVisible();
    await expect(main(page).getByText("Pas encore ouvert", { exact: true })).toBeVisible();
  },
);

test(
  "clavier seul, et boutons jamais fixés sur les écrans d'action",
  TAG,
  async ({ page, context, baseURL, browserName }) => {
    const email = newProWithoutVideo();
    await signInAsAdmin(context, baseURL, listServer());
    const forward = browserName === "webkit" ? "Alt+Tab" : "Tab";
    for (const screen of ["prolonger", "suspendre", "activer-la-visio"]) {
      await open(page, email, screen);
      const submit = main(page).getByRole("button");
      const fixed = await submit.evaluate((element) => {
        const found: string[] = [];
        for (let box: Element | null = element; box && box.tagName !== "MAIN"; box = box.parentElement) {
          if (["fixed", "sticky"].includes(getComputedStyle(box).position)) found.push(box.className);
        }
        return found;
      });
      expect(fixed, screen).toEqual([]);
      if (screen === "prolonger") {
        await daysField(page).focus();
        await page.keyboard.type("10");
        await page.keyboard.press(forward);
      } else await reasonField(page).focus();
      await expect(reasonField(page)).toBeFocused();
      await page.keyboard.type("Clavier");
      if (screen === "prolonger") await expect(preview(page)).not.toBeEmpty();
      await page.keyboard.press(forward);
      await expect(submit).toBeFocused();
    }
    await page.keyboard.press("Enter");
    await expect(saved(page)).toBeFocused();
  },
);

test(
  "320 px, police à 200 % et police large : rien de coupé, fiche et quatre écrans",
  TAG,
  async ({ page, context, baseURL }) => {
    test.setTimeout(150_000);
    const name = "Cabinet Exemple de traduction juridique et assermentée, Fès";
    const active = newProWithoutVideo(name);
    const suspended = newPro(45, name);
    addSuspension(suspended, { daysAgo: 1, reason: "Litige", due: -15, state: "SUSPENDED_UNPAID" });
    await signInAsAdmin(context, baseURL, listServer());
    await page.setViewportSize({ width: 320, height: 740 });
    for (const [email, screen] of [
      [active, ""],
      [active, "prolonger"],
      [active, "suspendre"],
      [active, "activer-la-visio"],
      [suspended, ""],
      [suspended, "reactiver"],
    ] as const) {
      const show = async () => {
        if (screen === "") await page.goto(recordPathOf(email));
        else await open(page, email, screen);
        if (screen === "prolonger") await fillExtension(page, "10", "Très".repeat(100));
        else if (screen === "suspendre" || screen === "activer-la-visio") {
          await main(page).getByRole("button").click();
          await expect(reasonField(page)).toBeFocused();
        }
      };
      await show();
      await expectAccessible(page, `${screen}, 320 px`);
      await enlargeText(page);
      await expectAccessible(page, `${screen}, 320 px à 200 %`);
      await show();
      expect(await withBarInFlow(page, wideFontProblems), `${screen}, police large`).toEqual([]);
    }
  },
);
