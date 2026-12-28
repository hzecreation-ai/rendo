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
  wrongAppCode,
} from "./helpers/admin-login";
import { createBookableProfessional, readJson } from "./helpers/database";
import { readLastEmail, uniqueEmail } from "./helpers/pro-login";
import { letTrialExpire } from "./helpers/subscription";
import {
  blockingAxeViolations,
  enlargeText,
  layoutProblems,
  wideFontProblems,
  withBarInFlow,
} from "./support/page-checks";

// Ticket 059-m : « Noter un paiement » et « Annuler cette ligne », de bout en bout. Quatrième serveur, où l'abonnement est
// ouvert (prix fictifs du fichier `playwright.config.ts`). Les règles de l'échéance sont vérifiées à la main dans
// `packages/domain` et `apps/web/src/admin/admin-actions.int.test.ts`. Pages cachées aux autres : `administration.spec.ts`.

const NO_BREAK = "\u00A0";
const TAG = { tag: "@pro-codes-paused" };
const SAVED = "Vos changements sont enregistrés.";
const CHANGED = "La situation de ce compte a changé. Rien n'a été enregistré. Vérifiez-la, puis recommencez.";
const VIDEO_CLOSES =
  "Dès l'enregistrement, ses clients ne pourront plus réserver en visio. Les visios déjà réservées auront lieu.";

const main = (page: Page) => page.locator("main");
const amountField = (page: Page) => page.getByLabel("Montant reçu (DH)");
const receivedOnField = (page: Page) => page.getByLabel("Reçu le", { exact: true });
const noteField = (page: Page) => page.getByLabel("Note (facultatif)");
const reasonField = (page: Page) => page.getByLabel("Motif (visible ici seulement)");
const preview = (page: Page) => page.locator("[data-preview]");
const save = (page: Page) => page.getByRole("button", { name: "Enregistrer le paiement" });
const confirmVoid = (page: Page) => page.getByRole("button", { name: "Oui, annuler la ligne" });
const historyRows = (page: Page) => page.getByRole("list", { name: "Historique" }).getByRole("listitem");
const choose = (page: Page, name: string) => page.getByRole("radio", { name, exact: true }).check();

const sentence = (before: string, after: string, status: string) =>
  `Échéance${NO_BREAK}: ${before} → ${after}. État${NO_BREAK}: ${status}.`;

function newPro(createdDaysAgo: number, name = "Studio Exemple", extra = {}): string {
  const email = uniqueEmail();
  createListedProfessional({ name, email, createdDaysAgo, ...extra });
  return email;
}

const entriesOf = (email: string) =>
  readJson<{ kind: string; amount: number | null; note: string | null; voided: boolean }[] | null>(
    `SELECT json_agg(json_build_object('kind', e."kind", 'amount', e."amountCentimes", 'note', e."note", ` +
      `'voided', e."voidedAt" IS NOT NULL) ORDER BY e."number") FROM "SubscriptionEntry" e ` +
      `JOIN "Professional" p ON p."id" = e."professionalId" JOIN "User" u ON u."id" = p."userId" WHERE u."email" = '${email}'`,
  ) ?? [];

async function openPayment(page: Page, email: string) {
  await page.goto(`${recordPathOf(email)}/paiement`);
  await expect(page.locator("form[data-hydrated]")).toBeVisible();
}

/** Tout est choisi ; attend l'aperçu. */
async function fillPayment(
  page: Page,
  { plan = "Avec visio", months = `1${NO_BREAK}mois`, method = "Espèces" } = {},
) {
  await choose(page, plan);
  await choose(page, months);
  await choose(page, method);
  await expect(preview(page).getByText(/^Échéance/)).toBeVisible();
}

async function expectAccessible(page: Page, label: string) {
  expect(await blockingAxeViolations(page), label).toEqual([]);
  expect(await withBarInFlow(page, layoutProblems), label).toEqual([]);
}

test(
  "exemple de US-A5 : « 1 an » par erreur, annulé avec un motif, puis « 1 mois » ; e-mail reçu",
  TAG,
  async ({ page, context, baseURL }) => {
    test.slow();
    const email = newPro(10);
    const [trialEnd, oneMonth, oneYear] = [
      formatDay(20),
      formatDayPlusMonths(20, 1),
      formatDayPlusMonths(20, 12),
    ];
    await signInAsAdmin(context, baseURL, listServer());
    await page.goto(recordPathOf(email));
    await page.getByRole("link", { name: "Noter un paiement" }).click();

    // À l'arrivée (CA1, CA17) : rien de coché, montant vide, aucun aperçu, reçu aujourd'hui.
    await expect(page).toHaveTitle("Noter un paiement · Studio Exemple");
    await expect(page.getByRole("heading", { level: 1, name: "Noter un paiement" })).toBeVisible();
    await expect(page.locator("form[data-hydrated]")).toBeVisible();
    for (const legend of ["Formule", "Durée", "Moyen"]) {
      await expect(page.getByRole("radiogroup", { name: legend }).getByRole("radio")).toHaveCount(2);
    }
    await expect(page.getByRole("radio", { checked: true })).toHaveCount(0);
    await expect(amountField(page)).toHaveValue("");
    await expect(receivedOnField(page)).toHaveValue(new Date().toISOString().slice(0, 10));
    await expect(noteField(page)).toHaveAccessibleDescription("N'écrivez pas de coordonnées bancaires ici.");
    await expect(preview(page)).toBeEmpty();
    await expectAccessible(page, "formulaire vide");

    await fillPayment(page, { months: `1${NO_BREAK}an` });
    await expect(amountField(page)).toHaveValue("20,00");
    await expect(
      preview(page).getByText(sentence(trialEnd, oneYear, "Actif"), { exact: true }),
    ).toBeVisible();
    await expect(preview(page).getByText(`Formule${NO_BREAK}: Avec visio`, { exact: true })).toBeVisible();
    await expectAccessible(page, "formulaire rempli");
    await save(page).click();

    // La fiche à jour ; le message est lu une fois.
    await expect(page.getByRole("status").filter({ hasText: SAVED })).toBeFocused();
    await expect(page).toHaveURL(new RegExp(`${recordPathOf(email)}$`));
    await expect(main(page).getByText(`Échéance${NO_BREAK}: ${oneYear}`, { exact: true })).toBeVisible();
    await expect(historyRows(page)).toHaveCount(1);
    await expectAccessible(page, "fiche");
    await page.reload();
    await expect(page.getByText(SAVED)).toHaveCount(0);

    // L'erreur est annulée : effet montré d'abord, motif obligatoire.
    await historyRows(page).first().getByRole("link", { name: "Annuler cette ligne" }).click();
    await expect(page).toHaveTitle("Annuler cette ligne · Studio Exemple");
    await expect(page.locator("form[data-hydrated]")).toBeVisible();
    await expect(page.locator("[data-entry]")).toContainText(`Paiement · 1${NO_BREAK}an · avec visio`);
    await expect(
      preview(page).getByText(`L'échéance reviendra au ${trialEnd}. État${NO_BREAK}: Essai.`),
    ).toBeVisible();
    await expect(page.getByText("Ce compte sera suspendu aussitôt.")).toHaveCount(0);
    await expect(page.getByText(/^Un e-mail sur cette situation/)).toHaveCount(0);
    await confirmVoid(page).click();
    await expect(reasonField(page)).toBeFocused();
    await expect(reasonField(page)).toHaveAccessibleDescription("Indiquez un motif.");
    await expectAccessible(page, "annulation, motif oublié");
    await reasonField(page).fill("Durée fausse");
    await confirmVoid(page).click();
    await expect(page.getByRole("status").filter({ hasText: SAVED })).toBeVisible();
    await expect(main(page).getByText(`Échéance${NO_BREAK}: ${trialEnd}`, { exact: true })).toBeVisible();
    await expect(historyRows(page).first()).toContainText("Durée fausse");
    await expect(page.getByRole("link", { name: "Annuler cette ligne" })).toHaveCount(0);

    // La bonne ligne.
    await page.getByRole("link", { name: "Noter un paiement" }).click();
    await expect(page.locator("form[data-hydrated]")).toBeVisible();
    await fillPayment(page);
    await expect(
      preview(page).getByText(sentence(trialEnd, oneMonth, "Actif"), { exact: true }),
    ).toBeVisible();
    await noteField(page).fill("Remis en main propre");
    await save(page).click();
    await expect(page.getByRole("status").filter({ hasText: SAVED })).toBeVisible();
    await expect(main(page).getByText(`Échéance${NO_BREAK}: ${oneMonth}`, { exact: true })).toBeVisible();
    expect(entriesOf(email)).toEqual([
      { kind: "PAYMENT", amount: 2000, note: null, voided: true },
      { kind: "PAYMENT", amount: 200, note: "Remis en main propre", voided: false },
    ]);

    // Deux paiements, deux e-mails ; l'annulation n'en envoie aucun. Le dernier dit la bonne échéance.
    const { text } = readLastEmail(email);
    expect(text).toContain(oneMonth);
    expect(text).not.toContain("Remis en main propre");
    expect(
      readJson<string[]>(
        `SELECT json_agg(n."kind" || ' ' || n."status") FROM "SubscriptionNotice" n JOIN "Professional" p ON p."id" = n."professionalId" ` +
          `JOIN "User" u ON u."id" = p."userId" WHERE u."email" = '${email}'`,
      ),
    ).toEqual(["PAYMENT_RECEIVED SENT", "PAYMENT_RECEIVED SENT"]);
  },
);

test(
  "montant : prérempli par la formule et la durée, jamais écrasé une fois corrigé ; erreurs à côté des champs",
  TAG,
  async ({ page, context, baseURL }) => {
    const email = newPro(10);
    await signInAsAdmin(context, baseURL, listServer());
    await openPayment(page, email);

    // Tout oublié (CA4, CA17).
    await receivedOnField(page).fill("");
    await noteField(page).fill("é".repeat(501));
    await save(page).click();
    const errorOf = (legend: string) => page.getByRole("radiogroup", { name: legend });
    await expect(page.getByRole("radio", { name: "Sans visio" })).toBeFocused();
    await expect(errorOf("Formule")).toHaveAccessibleDescription("Choisissez la formule.");
    await expect(errorOf("Durée")).toHaveAccessibleDescription("Choisissez la durée.");
    await expect(errorOf("Moyen")).toHaveAccessibleDescription("Choisissez le moyen de paiement.");
    await expect(amountField(page)).toHaveAccessibleDescription("Indiquez un montant supérieur à 0.");
    await expect(receivedOnField(page)).toHaveAccessibleDescription("Indiquez la date de réception.");
    await expect(noteField(page)).toHaveAccessibleDescription(
      `Raccourcissez ce texte${NO_BREAK}: 500 caractères au plus. N'écrivez pas de coordonnées bancaires ici.`,
    );
    await expect(noteField(page)).toHaveValue("é".repeat(501));
    await expectAccessible(page, "toutes les erreurs");
    expect(await withBarInFlow(page, wideFontProblems)).toEqual([]);
    await noteField(page).fill("");

    // Le prix suit les choix (CA2, CA13).
    await choose(page, "Sans visio");
    await expect(amountField(page)).toHaveValue("");
    await choose(page, `1${NO_BREAK}mois`);
    await expect(amountField(page)).toHaveValue("1,00");
    await choose(page, "Avec visio");
    await expect(amountField(page)).toHaveValue("2,00");
    await amountField(page).fill("1,50");
    await choose(page, `1${NO_BREAK}an`);
    await choose(page, "Sans visio");
    await expect(amountField(page)).toHaveValue("1,50");
    await choose(page, "Virement");

    // Dates et montants refusés : la saisie reste, l'aperçu disparaît.
    const isoDay = (offset: number) => new Date(Date.now() + offset * 86_400_000).toISOString().slice(0, 10);
    for (const [field, value, text] of [
      [receivedOnField(page), isoDay(1), "La date de réception ne peut pas être dans le futur."],
      [receivedOnField(page), isoDay(-11), "La date de réception est antérieure à la création du compte."],
    ] as const) {
      await field.fill(value);
      await expect(preview(page)).toBeEmpty();
      await save(page).click();
      await expect(field).toHaveAccessibleDescription(text);
      await expect(field).toBeFocused();
      await expect(field).toHaveValue(value);
      await expect(amountField(page)).toHaveValue("1,50");
    }
    await receivedOnField(page).fill(isoDay(0));
    await expect(preview(page)).not.toBeEmpty();
    // Deux réponses qui se suivent ne disent jamais la même chose : chaque attente voit bien la sienne.
    for (const [value, text] of [
      ["", "Indiquez un montant supérieur à 0."],
      ["douze", "Écrivez le montant en chiffres, avec deux décimales au plus."],
      ["100000,01", `Indiquez un montant de 100\u202F000${NO_BREAK}DH au plus.`],
      ["0", "Indiquez un montant supérieur à 0."],
      ["9".repeat(40), `Indiquez un montant de 100\u202F000${NO_BREAK}DH au plus.`],
    ] as const) {
      await amountField(page).fill(value);
      await save(page).click();
      await expect(amountField(page), value).toHaveAccessibleDescription(text);
      await expect(amountField(page), value).toHaveValue(value);
    }
    expect(entriesOf(email)).toEqual([]);

    // Montant avec virgule, au clavier : Entrée envoie.
    await amountField(page).fill("12,5");
    await expect(preview(page)).not.toBeEmpty();
    await amountField(page).press("Enter");
    await expect(page.getByRole("status").filter({ hasText: SAVED })).toBeVisible();
    expect(entriesOf(email)).toEqual([{ kind: "PAYMENT", amount: 1250, note: null, voided: false }]);
  },
);

test(
  "réservations rouvertes aussitôt après la suspension pour impayé, puis refermées par l'annulation (CA6, CA8)",
  TAG,
  async ({ page, context, baseURL }) => {
    test.slow();
    const slug = `paye-${randomBytes(5).toString("hex")}`;
    const email = `${slug}@example.com`;
    createBookableProfessional({
      slug,
      displayName: "Impayé Exemple",
      ranges: [0, 1, 2, 3, 4, 5, 6].map((weekday) => ({
        weekday,
        start: "09:00",
        end: "18:00",
        mode: "IN_PERSON" as const,
      })),
    });
    letTrialExpire(slug);
    const closed = page.getByRole("heading", { name: "Pas de nouveau rendez-vous en ligne" });
    const slots = page.locator(`a[href^="/${slug}/reserver"]`);
    await context.addCookies([{ name: "NEXT_LOCALE", value: "fr", url: baseURL! }]);
    await page.goto(`/${slug}`);
    await expect(closed).toBeVisible();

    await signInAsAdmin(context, baseURL, listServer());
    await openPayment(page, email);
    await fillPayment(page, { plan: "Sans visio" });
    await expect(
      preview(page).getByText(sentence(formatDay(-30), formatDayPlusMonths(0, 1), "Actif"), { exact: true }),
    ).toBeVisible();
    // La visio était déjà fermée avec le reste : rien ne ferme.
    await expect(page.getByText(VIDEO_CLOSES)).toHaveCount(0);
    await save(page).click();
    await expect(page.getByRole("status").filter({ hasText: SAVED })).toBeVisible();
    await page.goto(`/${slug}`);
    await expect(slots.first()).toBeVisible();
    await expect(closed).toHaveCount(0);

    await page.goto(recordPathOf(email));
    await page.getByRole("link", { name: "Annuler cette ligne" }).click();
    await expect(page.locator("form[data-hydrated]")).toBeVisible();
    await expect(preview(page)).toContainText(`État${NO_BREAK}: Suspendu (impayé).`);
    await expect(preview(page)).toContainText("Ce compte sera suspendu aussitôt.");
    await expect(preview(page)).toContainText("Un e-mail sur cette situation peut partir au professionnel");
    await expectAccessible(page, "annulation qui suspend");
    await reasonField(page).fill("Virement rejeté");
    await reasonField(page).press("Enter");
    await expect(page.getByRole("status").filter({ hasText: SAVED })).toBeVisible();
    await page.goto(`/${slug}`);
    await expect(closed).toBeVisible();
  },
);

test(
  "pendant la grâce, « Sans visio » ferme la visio ; suspendu à la main, le paiement ne rouvre rien",
  TAG,
  async ({ page, context, baseURL }) => {
    await signInAsAdmin(context, baseURL, listServer());
    const inGrace = newPro(33);
    await openPayment(page, inGrace);
    await fillPayment(page);
    await expect(page.getByText(VIDEO_CLOSES)).toHaveCount(0);
    await choose(page, "Sans visio");
    await expect(preview(page).getByText(VIDEO_CLOSES)).toBeVisible();
    await expect(preview(page)).toContainText(sentence(formatDay(-3), formatDayPlusMonths(-3, 1), "Actif"));
    await expectAccessible(page, "la visio ferme");

    const suspended = newPro(45, "Suspendu Exemple");
    addSuspension(suspended, { daysAgo: 1, reason: "Litige", due: -15, state: "SUSPENDED_UNPAID" });
    await openPayment(page, suspended);
    const warning = "Ce compte est suspendu à la main. Le paiement ne rouvrira pas les réservations.";
    await expect(page.getByText(warning)).toBeVisible();
    await fillPayment(page);
    await expect(preview(page)).toContainText(`État${NO_BREAK}: Suspendu à la main.`);
    await save(page).click();
    await expect(page.getByRole("status").filter({ hasText: SAVED })).toBeVisible();
    await expect(main(page).getByText("Suspendu à la main", { exact: true })).toBeVisible();
    expect(entriesOf(suspended)).toHaveLength(1);
  },
);

test(
  "visio activée : l'annuler dit que l'échéance ne change pas et que la visio ferme (CA16)",
  TAG,
  async ({ page, context, baseURL }) => {
    const email = newPro(45);
    addEntries(email, [
      {
        recordedDaysAgo: 16,
        effect: { due: [-15, 350], status: ["TRIAL", "ACTIVE"] },
        payment: { plan: "WITHOUT_VIDEO", months: 12, amountCentimes: 100, method: "CASH" },
      },
      {
        recordedDaysAgo: 1,
        effect: { due: [350, 350], status: ["ACTIVE", "ACTIVE"] },
        videoReason: "Complément",
      },
    ]);
    await signInAsAdmin(context, baseURL, listServer());
    await page.goto(recordPathOf(email));
    await expect(page.getByRole("link", { name: "Annuler cette ligne" })).toHaveCount(1);
    await historyRows(page).first().getByRole("link", { name: "Annuler cette ligne" }).click();
    await expect(page.locator("form[data-hydrated]")).toBeVisible();
    for (const text of [
      `L'échéance ne change pas. État${NO_BREAK}: Actif.`,
      `Formule${NO_BREAK}: Sans visio`,
      "Dès l'annulation, ses clients ne pourront plus réserver en visio. Les visios déjà réservées auront lieu.",
    ]) {
      await expect(preview(page).getByText(text, { exact: true })).toBeVisible();
    }
    await reasonField(page).fill("Erreur");
    await confirmVoid(page).click();
    await expect(page.getByRole("status").filter({ hasText: SAVED })).toBeVisible();
    await expect(main(page).getByText(`Formule${NO_BREAK}: Sans visio`, { exact: true })).toBeVisible();
  },
);

test(
  "double appui : un paiement, un e-mail ; revenir en arrière et noter le même : un second paiement (CA5)",
  TAG,
  async ({ page, context, baseURL }) => {
    const email = newPro(10);
    await signInAsAdmin(context, baseURL, listServer());
    await openPayment(page, email);
    await fillPayment(page);
    await save(page).evaluate((button: HTMLButtonElement) => {
      button.click();
      button.click();
    });
    await expect(page.getByRole("status").filter({ hasText: SAVED })).toBeVisible();
    expect(entriesOf(email)).toHaveLength(1);

    await page.goBack();
    await expect(page.getByRole("heading", { level: 1, name: "Noter un paiement" })).toBeVisible();
    await expect(page.locator("form[data-hydrated]")).toBeVisible();
    await fillPayment(page);
    await expect(preview(page)).toContainText(
      sentence(formatDayPlusMonths(20, 1), formatDayPlusMonths(20, 2), "Actif"),
    );
    await save(page).click();
    await expect(page.getByRole("status").filter({ hasText: SAVED })).toBeVisible();
    expect(entriesOf(email)).toHaveLength(2);
  },
);

test(
  "situation changée depuis l'affichage : rien d'enregistré, nouvel effet montré, puis enregistré (CA9)",
  TAG,
  async ({ page, context, baseURL }) => {
    const email = newPro(10);
    await signInAsAdmin(context, baseURL, listServer());
    await openPayment(page, email);
    await fillPayment(page);
    await noteField(page).fill("Note gardée");
    addSuspension(email, { daysAgo: 0, reason: "Autre onglet", due: 20, state: "TRIAL" });
    await save(page).click();
    await expect(page.getByRole("alert").filter({ hasText: CHANGED })).toBeFocused();
    await expect(preview(page)).toContainText(`État${NO_BREAK}: Suspendu à la main.`);
    await expect(page.getByText(/^Ce compte est suspendu à la main/)).toBeVisible();
    await expect(noteField(page)).toHaveValue("Note gardée");
    await expect(page.getByRole("radio", { name: "Avec visio" })).toBeChecked();
    expect(entriesOf(email)).toEqual([]);
    await expectAccessible(page, "situation changée");
    await save(page).click();
    await expect(page.getByRole("status").filter({ hasText: SAVED })).toBeVisible();

    // Annulation : une autre ligne a été notée entre-temps. Retour à la fiche, qui le dit.
    await page.getByRole("link", { name: "Annuler cette ligne" }).click();
    await expect(page.locator("form[data-hydrated]")).toBeVisible();
    await reasonField(page).fill("Trop tard");
    addEntries(email, [
      {
        recordedDaysAgo: 0,
        effect: { due: [50, 57], status: ["SUSPENDED_MANUALLY", "SUSPENDED_MANUALLY"] },
        extension: { days: 7, reason: "Autre onglet" },
      },
    ]);
    await confirmVoid(page).click();
    await expect(page.getByRole("alert").filter({ hasText: CHANGED })).toBeFocused();
    await expect(page).toHaveURL(new RegExp(`${recordPathOf(email)}$`));
    expect(entriesOf(email).filter(({ voided }) => voided)).toEqual([]);
  },
);

test(
  "annulation déjà faite dans un autre onglet : la fiche à jour, sans erreur (CA5)",
  TAG,
  async ({ page, context, baseURL }) => {
    const email = newPro(10);
    addEntries(email, [
      {
        recordedDaysAgo: 1,
        effect: { due: [20, 27], status: ["TRIAL", "TRIAL"] },
        extension: { days: 7, reason: "Geste" },
      },
    ]);
    await signInAsAdmin(context, baseURL, listServer());
    const other = await context.newPage();
    for (const tab of [page, other]) {
      await tab.goto(recordPathOf(email));
      await tab.getByRole("link", { name: "Annuler cette ligne" }).click();
      await expect(tab.locator("form[data-hydrated]")).toBeVisible();
      await reasonField(tab).fill("Erreur");
    }
    await confirmVoid(page).click();
    await expect(page.getByRole("status").filter({ hasText: SAVED })).toBeVisible();
    await confirmVoid(other).click();
    await expect(other).toHaveURL(new RegExp(`${recordPathOf(email)}$`));
    await expect(historyRows(other).first()).toContainText("Annulé le");
    await expect(other.getByText(CHANGED)).toHaveCount(0);
  },
);

test(
  "envoi qui n'aboutit pas : saisie et aperçu gardés ; renvoyé, un seul paiement",
  TAG,
  async ({ page, context, baseURL }) => {
    const email = newPro(10);
    await signInAsAdmin(context, baseURL, listServer());
    await openPayment(page, email);
    await fillPayment(page);
    // La demande arrive au serveur, la réponse se perd : le paiement est noté sans que l'écran le sache.
    await page.route("**/paiement", async (route) => {
      if (route.request().method() !== "POST") return route.fallback();
      await route.fetch({ maxRedirects: 0 }).catch(() => undefined);
      return route.abort();
    });
    await save(page).click();
    const failure = "Vos changements n'ont pas pu être enregistrés. Réessayez dans un instant.";
    await expect(page.getByRole("alert").filter({ hasText: failure })).toBeFocused();
    await expect(amountField(page)).toHaveValue("2,00");
    await expect(preview(page)).not.toBeEmpty();
    expect(entriesOf(email)).toHaveLength(1);
    // Une seule clé dans le formulaire : le renvoi est reconnu comme une répétition.
    await expect(page.locator('main input[name="submissionKey"]')).toHaveCount(1);
    await page.unroute("**/paiement");
    await save(page).click();
    await expect(page.getByRole("status").filter({ hasText: SAVED })).toBeVisible();
    expect(entriesOf(email)).toHaveLength(1);
  },
);

test(
  "code de plus de 15 minutes : nouveau code sans quitter l'écran, puis la saisie et l'aperçu reviennent (CA10)",
  TAG,
  async ({ page, context, baseURL, browserName, isMobile }) => {
    // Un seul administrateur et un code valable une fois : un seul projet.
    test.skip(browserName !== "chromium" || !isMobile, "un seul code par demi-minute pour tout le serveur");
    const key = await setUsableSecondFactor(listServer());
    const email = newPro(10);
    await signInAsAdmin(context, baseURL, listServer(), 16);
    await openPayment(page, email);
    await fillPayment(page);
    await amountField(page).fill("7,77");
    await noteField(page).fill("Note gardée");
    await save(page).click();

    const codeField = page.getByLabel("Code à 6 chiffres");
    await expect(
      page.getByText("Pour enregistrer, saisissez un nouveau code. Votre saisie est gardée."),
    ).toBeVisible();
    await expect(codeField).toBeFocused();
    await expect(amountField(page)).toBeHidden();
    await expectAccessible(page, "code redemandé");
    expect(entriesOf(email)).toEqual([]);
    const submitCode = page.locator("main").getByRole("button", { name: "Continuer" });
    await codeField.fill(wrongAppCode(key));
    await submitCode.click();
    await expect(page.getByText("Ce code ne correspond pas. Vérifiez-le, puis réessayez.")).toBeVisible();
    await codeField.fill(appCode(key));
    await submitCode.click();

    await expect(save(page)).toBeFocused();
    await expect(amountField(page)).toHaveValue("7,77");
    await expect(noteField(page)).toHaveValue("Note gardée");
    await expect(preview(page)).toContainText(sentence(formatDay(20), formatDayPlusMonths(20, 1), "Actif"));
    // Rien n'est parti tout seul.
    expect(entriesOf(email)).toEqual([]);
    await save(page).click();
    await expect(page.getByRole("status").filter({ hasText: SAVED })).toBeVisible();
    expect(entriesOf(email)).toEqual([{ kind: "PAYMENT", amount: 777, note: "Note gardée", voided: false }]);
  },
);

test(
  "compte en suppression, ligne inconnue ou plus annulable : aucune action, adresse directe comprise (CA8, CA11)",
  TAG,
  async ({ page, context, baseURL }) => {
    await signInAsAdmin(context, baseURL, listServer());
    const deleting = newPro(10, "En suppression", { isDeleting: true });
    addEntries(deleting, [
      {
        recordedDaysAgo: 1,
        effect: { due: [20, 27], status: ["TRIAL", "TRIAL"] },
        extension: { days: 7, reason: "Geste" },
      },
    ]);
    const path = recordPathOf(deleting);
    await page.goto(path);
    await expect(main(page).getByRole("link")).toHaveCount(1);
    const entryId = readJson<string>(
      `SELECT e."id" FROM "SubscriptionEntry" e WHERE e."professionalId" = '${path.split("/").at(-1)!}'`,
    );
    for (const action of [`${path}/paiement`, `${path}/annuler?ligne=${entryId}`]) {
      await page.goto(action);
      await expect(page).toHaveURL(new RegExp(`${path}$`));
      await expect(page.getByRole("alert").filter({ hasText: CHANGED })).toBeVisible();
      await page.reload();
      await expect(page.getByText(CHANGED)).toHaveCount(0);
    }
    const active = recordPathOf(newPro(10));
    for (const query of ["", "?ligne=1", `?ligne=${entryId}`]) {
      await page.goto(`${active}/annuler${query}`);
      await expect(page).toHaveURL(new RegExp(`${active}$`));
    }
    const unknown = "/admin/professionnels/00000000-0000-4000-8000-000000000000";
    for (const action of ["paiement", "annuler?ligne=1"]) {
      expect((await page.goto(`${unknown}/${action}`))?.status(), action).toBe(404);
    }
  },
);

test(
  "téléphone : le bouton suit l'aperçu et ses avertissements, jamais fixé ; la fiche garde sa barre fixée (US-A4)",
  TAG,
  async ({ page, context, baseURL, isMobile }) => {
    test.skip(!isMobile, "écran de téléphone seulement");
    // Un jour offert n'a pas suffi : toujours en grâce, « Sans visio » ferme la visio.
    const email = newPro(34);
    addEntries(email, [
      {
        recordedDaysAgo: 1,
        effect: { due: [-4, -3], status: ["TRIAL", "TRIAL"] },
        extension: { days: 1, reason: "Geste" },
      },
    ]);
    await signInAsAdmin(context, baseURL, listServer());
    await page.goto(recordPathOf(email));
    await expect(page.getByRole("link", { name: "Noter un paiement" }).locator("xpath=..")).toHaveCSS(
      "position",
      "sticky",
    );
    const voidPath = await page.getByRole("link", { name: "Annuler cette ligne" }).getAttribute("href");

    /** Rien entre l'effet montré et le bouton, qui défile avec la page au lieu de rester sur l'écran. */
    const expectButtonAfterPreview = async (button: Locator) => {
      const place = await button.evaluate((element) => {
        const shown = document.querySelector("[data-preview]")!;
        const fixed = [];
        for (let box: Element | null = element; box && box.tagName !== "MAIN"; box = box.parentElement) {
          if (["fixed", "sticky"].includes(getComputedStyle(box).position)) fixed.push(box.className);
        }
        const topBefore = element.getBoundingClientRect().top;
        const gap = topBefore - shown.getBoundingClientRect().bottom;
        window.scrollTo(0, 0);
        const topAtStart = element.getBoundingClientRect().top;
        window.scrollTo(0, document.documentElement.scrollHeight);
        const moved = topAtStart - element.getBoundingClientRect().top;
        const isAfter = Boolean(shown.compareDocumentPosition(element) & Node.DOCUMENT_POSITION_FOLLOWING);
        return { fixed, gap, isAfter, moved, scrollY: window.scrollY };
      });
      expect(place.fixed).toEqual([]);
      expect(place.isAfter).toBe(true);
      expect(place.gap).toBeGreaterThanOrEqual(0);
      expect(place.gap).toBeLessThan(40);
      expect(Math.abs(place.moved - place.scrollY)).toBeLessThan(2);
    };

    await openPayment(page, email);
    await fillPayment(page, { plan: "Sans visio" });
    await expect(preview(page).getByText(VIDEO_CLOSES)).toBeVisible();
    await expectButtonAfterPreview(save(page));
    // Page entière plus haute que l'écran : le bouton n'y est pas à l'arrivée.
    await page.evaluate(() => window.scrollTo(0, 0));
    await expect(save(page)).not.toBeInViewport({ ratio: 1 });
    await page.goto(voidPath!);
    await expect(page.locator("form[data-hydrated]")).toBeVisible();
    await expectButtonAfterPreview(confirmVoid(page));
  },
);

test(
  "avant l'ouverture : ni « Noter un paiement » ni son écran (CA11)",
  { tag: "@views-off" },
  async ({ page, context, baseURL }) => {
    const path = recordPathOf(newPro(10));
    await signInAsAdmin(context, baseURL, notOpenServer());
    await page.goto(path);
    // Retour et « Suspendre » (059-n).
    await expect(main(page).getByRole("link")).toHaveCount(2);
    await page.goto(`${path}/paiement`);
    await expect(page).toHaveURL(new RegExp(`${path}$`));
  },
);

test(
  "320 px, police à 200 % et police large : rien de coupé, choix l'un sous l'autre",
  TAG,
  async ({ page, context, baseURL }) => {
    test.slow();
    const name = "Cabinet Exemple de traduction juridique et assermentée, Fès";
    const email = newPro(33, name);
    addEntries(email, [
      {
        recordedDaysAgo: 5,
        effect: { due: [-3, -3], status: ["TRIAL", "TRIAL"] },
        extension: { days: 1, reason: "Très".repeat(125) },
      },
    ]);
    await signInAsAdmin(context, baseURL, listServer());
    await page.setViewportSize({ width: 320, height: 740 });
    const record = recordPathOf(email);
    await page.goto(record);
    const voidPath = await page.getByRole("link", { name: "Annuler cette ligne" }).getAttribute("href");
    for (const path of [record, `${record}/paiement`, voidPath!]) {
      await page.goto(path);
      if (path !== record) await expect(page.locator("form[data-hydrated]")).toBeVisible();
      if (path.endsWith("/paiement")) await fillPayment(page, { plan: "Sans visio" });
      await expectAccessible(page, `${path}, 320 px`);
      await enlargeText(page);
      await expectAccessible(page, `${path}, 320 px à 200 %`);
      if (path.endsWith("/paiement")) {
        const [first, second] = await Promise.all(
          ["Sans visio", "Avec visio"].map((text) =>
            page.locator("label").filter({ hasText: text }).boundingBox(),
          ),
        );
        expect(second!.y).toBeGreaterThanOrEqual(first!.y + first!.height);
      }
      await page.goto(path);
      if (path !== record) await expect(page.locator("form[data-hydrated]")).toBeVisible();
      if (path.endsWith("/paiement")) await fillPayment(page, { plan: "Sans visio" });
      expect(await withBarInFlow(page, wideFontProblems), `${path}, police large`).toEqual([]);
    }
  },
);
