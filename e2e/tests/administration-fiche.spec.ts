import { randomInt, randomUUID } from "node:crypto";
import { expect, type Page, test } from "@playwright/test";
import {
  type TestEffect,
  type TestEntry,
  addAccessActions,
  addEntries,
  addOldActions,
  addSuspension,
  addUnsentNotice,
  addUsage,
  eraseAccount,
  formatDay,
  recordPathOf,
} from "./helpers/admin-history";
import {
  ADMIN_CODE_PATH,
  ADMIN_PATH,
  createListedProfessional,
  listServer,
  notOpenServer,
  openSession,
  signInAsAdmin,
} from "./helpers/admin-login";
import { addClientWithAppointments, uniqueMobile } from "./helpers/database";
import { uniqueEmail } from "./helpers/pro-login";
import {
  blockingAxeViolations,
  enlargeText,
  layoutProblems,
  wideFontProblems,
  withBarInFlow,
} from "./support/page-checks";

// Ticket 059-l : fiche d'un professionnel (A3) et journal (A4). Ses actions : `administration-paiements.spec.ts`. Page
// cachée aux autres : `administration.spec.ts`. Le journal est commun à tous les tests : chacun n'y cherche que ses lignes.

const NO_BREAK = "\u00A0";
const JOURNAL_PATH = "/admin/journal";
const UNKNOWN_ID = "00000000-0000-4000-8000-000000000000";
const LONG_WORD = "Très".repeat(125);
const LONG_NAME = "Cabinet Exemple de traduction juridique et assermentée, Fès";

const due = (...days: number[]) => `Échéance${NO_BREAK}: ${days.map(formatDay).join(" → ")}`;
const historyRows = (page: Page) => page.getByRole("list", { name: "Historique" }).getByRole("listitem");
const journalRows = (page: Page, name: string) =>
  page.getByRole("list", { name: "Journal" }).getByRole("listitem").filter({ hasText: name });
const linesOf = (text: string) => text.split(/\n+/).filter(Boolean);

async function expectNotFound(page: Page, path: string) {
  const response = await page.goto(path);
  expect(response?.status(), path).toBe(404);
  await expect(page.getByRole("heading", { level: 1, name: "Cette page est introuvable" })).toBeVisible();
}

// --- Fiche (CA1 à CA6, CA8) -----------------------------------------------------------------------------------------

test(
  "de la liste à la fiche : situation, coordonnées, compteurs, puis retour ; un seul bouton",
  { tag: "@pro-codes-paused" },
  async ({ page, context, baseURL }) => {
    const mark = randomUUID().slice(0, 8);
    const email = uniqueEmail();
    const phoneE164 = uniqueMobile();
    createListedProfessional({ name: `Nadia ${mark}`, email, phoneE164, createdDaysAgo: 33 });
    addUnsentNotice(email, { kind: "GRACE", status: "FAILED", daysAgo: 2 });
    addUnsentNotice(email, { kind: "REMINDER_1", status: "PLANNED", daysAgo: 4 });
    addUsage(email, [
      { kind: "WA_UTILITY", quantity: 1, daysAgo: 0 },
      { kind: "WA_AUTH", quantity: 1, daysAgo: 0 },
      { kind: "VIDEO_PARTICIPANT_MINUTES", quantity: 60, daysAgo: 0 },
      { kind: "VIDEO_PARTICIPANT_MINUTES", quantity: 2_700, daysAgo: 32 },
    ]);
    await signInAsAdmin(context, baseURL, listServer());
    await page.goto(ADMIN_PATH);
    const search = page.getByRole("searchbox");
    await expect(search).toHaveAttribute("data-hydrated", "");
    await search.fill(mark);
    // Un seul lien par ligne : son nom dit le nom, l'état et l'échéance.
    const link = page.getByRole("listitem").getByRole("link", { name: `Nadia ${mark} En grâce Échéance` });
    await link.click();

    await expect(page).toHaveTitle(`Nadia ${mark} · Rendo`);
    await expect(page.getByRole("heading", { level: 1, name: `Nadia ${mark}` })).toBeVisible();
    const main = page.locator("main");
    for (const text of [
      "En grâce",
      due(-3),
      `Suspension le ${formatDay(5)} à 0${NO_BREAK}h`,
      `E-mail non envoyé le ${formatDay(-2)}${NO_BREAK}: début de la grâce.`,
      `Envoi d'e-mail non confirmé le ${formatDay(-4)}${NO_BREAK}: relance la veille de l'échéance. Il est peut-être parti.`,
      "Aucune action pour le moment.",
    ]) {
      await expect(main.getByText(text, { exact: true }), text).toBeVisible();
    }
    const national = phoneE164.slice(5).match(/../g)!.join(" ");
    expect(linesOf(await main.locator("dl").innerText())).toEqual([
      "Métier",
      "Coach",
      "Adresse e-mail",
      email,
      "Numéro WhatsApp",
      `+212 ${phoneE164[4]!} ${national} Pas encore vérifié`,
      "Langue",
      "Français",
      "Compte créé le",
      formatDay(-33),
    ]);
    const table = page.getByRole("table", { name: "Messages WhatsApp, minutes de visio (par participant)" });
    await expect(table.getByRole("row", { name: "Messages WhatsApp 2 2" })).toBeVisible();
    await expect(
      table.getByRole("row", { name: /^Minutes de visio \(par participant\) 60 2\s760$/ }),
    ).toBeVisible();

    // Retour, « Noter un paiement » (059-m), « Prolonger » et « Suspendre » (059-n) : aucun autre lien, donc aucun vers l'espace du professionnel.
    await expect(main.getByRole("button")).toHaveCount(0);
    await expect(main.getByRole("link")).toHaveCount(4);
    await expect(main.getByRole("link", { name: "Noter un paiement" })).toHaveAttribute(
      "href",
      `${recordPathOf(email)}/paiement`,
    );
    await main.getByRole("link", { name: "Professionnels" }).click();
    await expect(page).toHaveURL(new RegExp(`${ADMIN_PATH}$`));
  },
);

test(
  "historique : ce qui a été fait, le plus récent d'abord, ligne annulée barrée",
  { tag: "@pro-codes-paused" },
  async ({ page, context, baseURL }) => {
    const email = uniqueEmail();
    createListedProfessional({ name: "Historique", email, createdDaysAgo: 60 });
    addEntries(email, [
      {
        recordedDaysAgo: 34,
        effect: { due: [-30, -23], status: ["TRIAL", "TRIAL"] },
        extension: { days: 7, reason: "Virement annoncé" },
      },
      {
        recordedDaysAgo: 25,
        effect: { due: [-23, 342], status: ["TRIAL", "ACTIVE"] },
        payment: { plan: "WITHOUT_VIDEO", months: 12, amountCentimes: 123_400, method: "BANK_TRANSFER" },
        voided: {
          daysAgo: 24,
          reason: "Durée fausse",
          effect: { due: [342, -23], status: ["ACTIVE", "TRIAL"] },
        },
      },
      {
        recordedDaysAgo: 20,
        effect: { due: [-23, 8], status: ["GRACE", "ACTIVE"] },
        payment: {
          plan: "WITHOUT_VIDEO",
          months: 1,
          amountCentimes: 5_050,
          method: "CASH",
          note: "Remis en main propre",
        },
      },
      {
        recordedDaysAgo: 3,
        effect: { due: [8, 8], status: ["ACTIVE", "ACTIVE"] },
        videoReason: "Complément",
      },
    ]);
    addSuspension(email, {
      daysAgo: 10,
      liftedDaysAgo: 9,
      reason: "Page trompeuse",
      due: 8,
      state: "ACTIVE",
    });
    await signInAsAdmin(context, baseURL, listServer());
    await page.goto(recordPathOf(email));

    const rows = (await historyRows(page).allInnerTexts()).map(linesOf);
    expect(rows).toEqual([
      [
        formatDay(-3),
        "Visio activée",
        "Sans visio → Avec visio",
        due(8),
        `«${NO_BREAK}Complément${NO_BREAK}»`,
        // La seule ligne annulable : la dernière qui ne l'est pas encore (059-m).
        "Annuler cette ligne",
      ],
      [formatDay(-9), "Réactivation", due(8)],
      [formatDay(-10), "Suspension", due(8), `«${NO_BREAK}Page trompeuse${NO_BREAK}»`],
      [
        formatDay(-20),
        `Paiement · 1${NO_BREAK}mois · sans visio`,
        `50,50${NO_BREAK}DH · Espèces`,
        `Reçu le ${formatDay(-20)}`,
        due(-23, 8),
        `«${NO_BREAK}Remis en main propre${NO_BREAK}»`,
      ],
      [
        `Noté le ${formatDay(-25)}`,
        `Annulé le ${formatDay(-24)}`,
        `Paiement · 1${NO_BREAK}an · sans visio`,
        `1\u202F234,00${NO_BREAK}DH · Virement`,
        `Reçu le ${formatDay(-25)}`,
        due(-23, 342),
        due(342, -23),
        `«${NO_BREAK}Durée fausse${NO_BREAK}»`,
      ],
      [
        formatDay(-34),
        `Prolongation · 7${NO_BREAK}jours`,
        due(-30, -23),
        `«${NO_BREAK}Virement annoncé${NO_BREAK}»`,
      ],
    ]);
    // Barré : la ligne, pas le mot « Annulé », ni l'effet et le motif de l'annulation.
    const struck = await historyRows(page)
      .nth(4)
      .locator("p")
      .evaluateAll((all) => all.map((line) => getComputedStyle(line).textDecorationLine === "line-through"));
    expect(struck).toEqual([false, true, true, true, true, false, false]);
    await expect(historyRows(page).nth(3).locator(".line-through")).toHaveCount(0);
  },
);

test(
  "chaque autre état : essai, impayé, suspendu à la main, en suppression",
  { tag: "@pro-codes-paused" },
  async ({ page, context, baseURL }) => {
    await signInAsAdmin(context, baseURL, listServer());
    const main = page.locator("main");
    for (const { state, dueOn, notice, ...options } of [
      { state: "Essai", dueOn: 10, createdDaysAgo: 20 },
      { state: "Suspendu (impayé)", dueOn: -10, createdDaysAgo: 40 },
      { state: "Suspendu à la main", dueOn: 27, createdDaysAgo: 3, isSuspendedManually: true },
      {
        state: "En suppression",
        dueOn: null,
        createdDaysAgo: 5,
        isDeleting: true,
        notice: `Compte en cours de suppression${NO_BREAK}: aucune action possible.`,
      },
    ]) {
      const email = uniqueEmail();
      createListedProfessional({ name: "سلمى مثال", email, ...options });
      await page.goto(recordPathOf(email));
      await expect(main.getByText(state, { exact: true })).toBeVisible();
      if (dueOn === null) await expect(main.getByText("Échéance")).toHaveCount(0);
      else await expect(main.getByText(due(dueOn), { exact: true }).first()).toBeVisible();
      await expect(main.getByText("à 0")).toHaveCount(0);
      if (notice) await expect(main.getByText(notice)).toBeVisible();
    }
  },
);

test(
  "formule du jour et changement à venir, dans chaque cas ; numéro prouvé sans mention (CA10)",
  { tag: "@pro-codes-paused" },
  async ({ page, context, baseURL }) => {
    test.slow(); // Neuf comptes et deux passages d'axe.
    await signInAsAdmin(context, baseURL, listServer());
    const situation = page.locator("main").getByText(/^(Formule|Visio comprise)/);
    const effect = { status: ["TRIAL", "ACTIVE"] } satisfies TestEffect;
    const pay = (recordedDaysAgo: number, plan: "WITHOUT_VIDEO" | "WITH_VIDEO"): TestEntry => ({
      recordedDaysAgo,
      effect,
      payment: { plan, months: 12, amountCentimes: 100, method: "CASH" },
    });
    const activate = (recordedDaysAgo: number): TestEntry => ({
      recordedDaysAgo,
      effect,
      videoReason: "Complément",
    });
    const formula = (text: string) => `Formule${NO_BREAK}: ${text}`;
    for (const { label, entries, expected, ...options } of [
      { label: "essai", createdDaysAgo: 20, entries: [], expected: "Visio comprise pendant l'essai" },
      { label: "grâce après l'essai", createdDaysAgo: 33, entries: [], expected: null },
      {
        label: "essai déjà payé sans visio",
        createdDaysAgo: 20,
        entries: [pay(1, "WITHOUT_VIDEO")],
        expected: formula(`Avec visio jusqu'au ${formatDay(10)}, puis Sans visio`),
      },
      {
        label: "essai déjà payé avec visio",
        createdDaysAgo: 20,
        entries: [pay(1, "WITH_VIDEO")],
        expected: formula("Avec visio"),
      },
      {
        label: "sans visio",
        createdDaysAgo: 40,
        entries: [pay(15, "WITHOUT_VIDEO")],
        expected: formula("Sans visio"),
      },
      {
        label: "visio activée",
        createdDaysAgo: 40,
        entries: [pay(15, "WITHOUT_VIDEO"), activate(2)],
        expected: formula("Avec visio"),
      },
      {
        label: "activation annulée",
        createdDaysAgo: 40,
        entries: [
          pay(15, "WITHOUT_VIDEO"),
          { ...activate(2), voided: { daysAgo: 1, reason: "Erreur", effect } },
        ],
        expected: formula("Sans visio"),
      },
      {
        label: "suspendu à la main, payé",
        createdDaysAgo: 40,
        entries: [pay(15, "WITH_VIDEO")],
        isSuspendedManually: true,
        expected: formula("Avec visio"),
      },
      {
        label: "en suppression, payé",
        createdDaysAgo: 40,
        entries: [pay(15, "WITH_VIDEO")],
        isDeleting: true,
        expected: null,
      },
    ]) {
      const email = uniqueEmail();
      createListedProfessional({
        name: "Leïla Exemple",
        email,
        phoneE164: uniqueMobile(),
        isPhoneProven: true,
        ...options,
      });
      if (entries.length > 0) addEntries(email, entries);
      await page.goto(recordPathOf(email));
      await expect(page.getByRole("heading", { level: 1, name: "Leïla Exemple" })).toBeVisible();
      expect(await situation.allInnerTexts(), label).toEqual(expected === null ? [] : [expected]);
      await expect(page.getByText("Numéro WhatsApp", { exact: true })).toBeVisible();
      await expect(page.getByText("Pas encore vérifié"), label).toHaveCount(0);
      if (label === "essai déjà payé sans visio" || label === "activation annulée") {
        // La phrase la plus longue, puis l'effet et le motif d'une activation, sur le plus petit écran.
        const size = page.viewportSize()!;
        await page.setViewportSize({ width: 320, height: 740 });
        expect(await withBarInFlow(page, layoutProblems), `${label}, 320 px`).toEqual([]);
        expect(await withBarInFlow(page, wideFontProblems), `${label}, police large`).toEqual([]);
        await enlargeText(page);
        expect(await withBarInFlow(page, layoutProblems), `${label}, 320 px, police à 200 %`).toEqual([]);
        expect(await blockingAxeViolations(page), label).toEqual([]);
        await page.setViewportSize(size);
      }
      if (label === "activation annulée") {
        expect(linesOf(await historyRows(page).first().innerText())).toEqual([
          `Noté le ${formatDay(-2)}`,
          `Annulé le ${formatDay(-1)}`,
          "Visio activée",
          "Sans visio → Avec visio",
          `«${NO_BREAK}Complément${NO_BREAK}»`,
          "Avec visio → Sans visio",
          `«${NO_BREAK}Erreur${NO_BREAK}»`,
        ]);
      }
    }
  },
);

test(
  "abonnement pas ouvert : la phrase, sans échéance",
  { tag: "@views-off" },
  async ({ page, context, baseURL }) => {
    const email = uniqueEmail();
    createListedProfessional({ name: "Avant l'ouverture", email, createdDaysAgo: 40 });
    await signInAsAdmin(context, baseURL, notOpenServer());
    await page.goto(recordPathOf(email));
    const main = page.locator("main");
    await expect(main.getByText("Pas encore ouvert", { exact: true })).toBeVisible();
    await expect(
      main.getByText(`L'abonnement n'est pas encore ouvert${NO_BREAK}: aucun essai ne court.`),
    ).toBeVisible();
    await expect(main.getByText("Échéance")).toHaveCount(0);
    await expect(main.getByText(/Formule|Visio comprise/)).toHaveCount(0);
  },
);

test(
  "introuvable : identifiant inconnu, mal formé, compte effacé après l'ouverture de la liste",
  { tag: "@pro-codes-paused" },
  async ({ page, context, baseURL }) => {
    const mark = randomUUID().slice(0, 8);
    const email = uniqueEmail();
    createListedProfessional({ name: `Effacé ${mark}`, email, createdDaysAgo: 3 });
    await signInAsAdmin(context, baseURL, listServer());
    for (const id of [UNKNOWN_ID, "1", "pas-un-identifiant", `${UNKNOWN_ID}0`, "%27"]) {
      await expectNotFound(page, `/admin/professionnels/${id}`);
    }

    await page.goto(ADMIN_PATH);
    await expect(page.getByRole("searchbox")).toHaveAttribute("data-hydrated", "");
    const link = page.getByRole("listitem").filter({ hasText: mark }).getByRole("link");
    await expect(link).toBeVisible();
    eraseAccount(email);
    await link.click();
    await expect(page.getByRole("heading", { level: 1, name: "Cette page est introuvable" })).toBeVisible();
    await expect(page.getByText(mark)).toHaveCount(0);
  },
);

// --- Journal (CA7) --------------------------------------------------------------------------------------------------

test(
  "journal : actions et accès, valeurs avant et après, motif, compte effacé sans lien ni motif",
  { tag: "@pro-codes-paused" },
  async ({ page, context, baseURL }) => {
    const mark = randomUUID().slice(0, 8);
    const [email, erased] = [uniqueEmail(), uniqueEmail()];
    createListedProfessional({ name: `Journal ${mark}`, email, createdDaysAgo: 60 });
    createListedProfessional({ name: `Parti ${mark}`, email: erased, createdDaysAgo: 60 });
    addEntries(email, [
      {
        recordedDaysAgo: 0,
        effect: { due: [-30, 335], status: ["SUSPENDED_UNPAID", "ACTIVE"] },
        payment: { months: 12, amountCentimes: 100, method: "CASH" },
        voided: {
          daysAgo: 0,
          reason: `Erreur ${mark}`,
          effect: { due: [335, -30], status: ["ACTIVE", "SUSPENDED_UNPAID"] },
        },
      },
      {
        recordedDaysAgo: 0,
        effect: { due: [-30, 5], status: ["SUSPENDED_UNPAID", "ACTIVE"] },
        extension: { days: 5, reason: `Geste ${mark}` },
      },
      {
        recordedDaysAgo: 0,
        effect: { due: [5, 5], status: ["ACTIVE", "ACTIVE"] },
        videoReason: "Complément",
      },
    ]);
    addSuspension(email, { daysAgo: 0, liftedDaysAgo: 0, reason: `Litige ${mark}`, due: 5, state: "ACTIVE" });
    addEntries(erased, [
      {
        recordedDaysAgo: 0,
        effect: { due: [-30, 5], status: ["SUSPENDED_UNPAID", "ACTIVE"] },
        extension: { days: 9, reason: `Motif effacé ${mark}` },
      },
    ]);
    eraseAccount(erased);
    addAccessActions(["ACCESS_GRANTED", "CODE_REFUSED", "SECOND_FACTOR_SET_UP"]);
    await signInAsAdmin(context, baseURL, listServer());
    await page.goto(ADMIN_PATH);
    await page.getByRole("navigation").getByRole("link", { name: "Journal" }).click();
    await expect(page).toHaveTitle("Journal · Rendo");
    await expect(page.getByRole("navigation").getByRole("link", { name: "Journal" })).toHaveAttribute(
      "aria-current",
      "page",
    );

    const texts = await journalRows(page, `Journal ${mark}`).allInnerTexts();
    const byTitle = new Map(
      texts.map((text) => {
        const [moment, title, ...rest] = linesOf(text);
        expect(moment).toMatch(new RegExp(`^${formatDay(0)}, \\d{1,2}${NO_BREAK}h${NO_BREAK}\\d{2}$`));
        return [title!, rest];
      }),
    );
    const name = `Journal ${mark}`;
    expect(Object.fromEntries(byTitle)).toEqual({
      [`Paiement · 1${NO_BREAK}an · avec visio`]: [name, due(-30, 335), "Suspendu (impayé) → Actif"],
      "Ligne annulée": [
        name,
        due(335, -30),
        "Actif → Suspendu (impayé)",
        `«${NO_BREAK}Erreur ${mark}${NO_BREAK}»`,
      ],
      [`Prolongation · 5${NO_BREAK}jours`]: [
        name,
        due(-30, 5),
        "Suspendu (impayé) → Actif",
        `«${NO_BREAK}Geste ${mark}${NO_BREAK}»`,
      ],
      "Visio activée": [name, "Sans visio → Avec visio", `«${NO_BREAK}Complément${NO_BREAK}»`],
      Suspension: [name, "Actif → Suspendu à la main", `«${NO_BREAK}Litige ${mark}${NO_BREAK}»`],
      Réactivation: [name, "Suspendu à la main → Actif"],
    });
    for (const title of ["Accès ouvert", "Code refusé", "Second facteur mis en place"]) {
      const row = journalRows(page, title).first();
      await expect(row).toBeVisible();
      expect(linesOf(await row.innerText()), title).toHaveLength(2);
    }

    const gone = journalRows(page, "Compte effacé").first();
    await expect(gone).toContainText("Prolongation");
    await expect(gone.getByRole("link")).toHaveCount(0);
    const html = await page.content();
    expect(html).not.toContain(`Parti ${mark}`);
    expect(html).not.toContain(`Motif effacé ${mark}`);

    await journalRows(page, name).first().getByRole("link", { name }).click();
    await expect(page.getByRole("heading", { level: 1, name })).toBeVisible();
  },
);

test(
  "journal par pages : rien de sauté ni de répété si des actions s'ajoutent entre deux pages",
  { tag: "@pro-codes-paused" },
  async ({ page, context, baseURL }) => {
    const email = uniqueEmail();
    createListedProfessional({ name: "Pages", email, createdDaysAgo: 3 });
    const start = new Date(Date.UTC(2001, 0, 1) + randomInt(200_000_000) * 1_000);
    const ids = addOldActions(email, 121, start);
    await signInAsAdmin(context, baseURL, listServer());
    const older = page.getByRole("link", { name: "Plus anciennes" });
    const newer = page.getByRole("link", { name: "Plus récentes" });
    const lastIdOf = async () =>
      new URL((await older.getAttribute("href"))!, baseURL).searchParams.get("avant");

    await page.goto(`${JOURNAL_PATH}?avant=${ids[0]!}`);
    await expect(journalRows(page, "Pages")).toHaveCount(50);
    expect(await lastIdOf()).toBe(ids[50]);
    // Juste au-dessus de la page affichée, et tout en haut du journal.
    addOldActions(email, 3, new Date(start.getTime() + 500));
    addAccessActions(["ACCESS_GRANTED"]);
    await older.click();
    await expect(page).toHaveURL(new RegExp(`avant=${ids[50]!}$`));
    expect(await lastIdOf()).toBe(ids[100]);
    await newer.click();
    await expect(page).toHaveURL(new RegExp(`apres=${ids[51]!}$`));
    expect(await lastIdOf()).toBe(ids[50]);

    // Repère illisible : la première page.
    await page.goto(`${JOURNAL_PATH}?avant=illisible`);
    await expect(newer).toHaveCount(0);
    await expect(older).toBeVisible();
  },
);

// --- Vie privée, accès, présentation --------------------------------------------------------------------------------

test(
  "aucune donnée de client ni de rendez-vous dans la réponse de la fiche et du journal (CA8)",
  { tag: "@pro-codes-paused" },
  async ({ page, context, baseURL }) => {
    const mark = randomUUID().slice(0, 8);
    const email = uniqueEmail();
    const phone = uniqueMobile();
    const refId = randomUUID();
    createListedProfessional({ name: `Avec clients ${mark}`, email, createdDaysAgo: 2 });
    addClientWithAppointments(email, { name: `Cliente-${mark}`, phone }, [
      { startsAt: new Date(Date.now() + 86_400_000), name: `Réservé-${mark}` },
    ]);
    addUsage(email, [{ kind: "WA_UTILITY", quantity: 1, daysAgo: 0 }], refId);
    addSuspension(email, { daysAgo: 0, reason: `Litige ${mark}`, due: 28, state: "TRIAL" });
    await signInAsAdmin(context, baseURL, listServer());
    for (const path of [recordPathOf(email), JOURNAL_PATH]) {
      const html = await (await page.goto(path))!.text();
      expect(html, path).toContain(`Avec clients ${mark}`);
      expect(html, path).toContain(`Litige ${mark}`);
      for (const secret of [`Cliente-${mark}`, `Réservé-${mark}`, phone.slice(1), phone.slice(4), refId]) {
        expect(html, path).not.toContain(secret);
      }
      expect(html, path).not.toMatch(/href="[^"]*\/pro(\/|")/);
    }
  },
);

test(
  "accès expiré : la fiche et le journal mènent à l'écran du code ; réponses `private, no-store`, `noindex`",
  { tag: "@pro-codes-paused" },
  async ({ page, context, baseURL }) => {
    const email = uniqueEmail();
    createListedProfessional({ name: "Accès", email, createdDaysAgo: 2 });
    const paths = [recordPathOf(email), JOURNAL_PATH];
    await signInAsAdmin(context, baseURL, listServer(), 119);
    for (const path of paths) {
      const response = await page.goto(path);
      expect(response?.status(), path).toBe(200);
      expect(response?.headers()["cache-control"], path).toMatch(/private.*no-store/);
      await expect(page.locator('meta[name="robots"]').first()).toHaveAttribute("content", /noindex/);
    }
    await signInAsAdmin(context, baseURL, listServer(), 121);
    for (const path of paths) {
      await page.goto(path);
      await expect(page).toHaveURL(new RegExp(`${ADMIN_CODE_PATH}$`));
    }
  },
);

test(
  "données de navigation (RSC) : rien pour une autre personne ni après 2 heures, fiche existante ou non",
  { tag: "@pro-codes-paused" },
  async ({ request, context, baseURL }) => {
    const mark = randomUUID().slice(0, 8);
    const email = uniqueEmail();
    createListedProfessional({ name: `Navigation ${mark}`, email, createdDaysAgo: 2 });
    addSuspension(email, { daysAgo: 0, reason: `Litige ${mark}`, due: 28, state: "TRIAL" });
    const record = recordPathOf(email);
    const { secret, email: adminEmail } = listServer();
    const cookieOf = ({ name, value }: { name: string; value: string }) => `${name}=${value}`;
    /** Réponse aux en-têtes d'une navigation dans le site, puis d'un préchargement. */
    const read = async (path: string, cookie: string, headers: Record<string, string>) => {
      const options = { headers: { cookie, RSC: "1", ...headers }, maxRedirects: 0 };
      let response = await request.get(`${path}?_rsc=e2e`, options);
      // Next.js renvoie vers la même adresse au paramètre `_rsc` corrigé, la garde vers l'écran du code. Suivi à la main :
      // Playwright ne renvoie pas le cookie donné ici.
      for (let hop = 0; hop < 3 && response.headers()["location"]; hop += 1) {
        response = await request.get(response.headers()["location"]!, options);
      }
      const body = (await response.text())
        .replace(/admin|zdmqn/g, "[1]")
        .replace(/journa[lx]|professionnel[sx]/g, "[2]")
        // L'ordre des lignes varie d'une demande à l'autre.
        .split("\n")
        .sort()
        .join("\n");
      return { status: response.status(), type: response.headers()["content-type"], body };
    };

    await signInAsAdmin(context, baseURL, listServer());
    const visitor = "";
    const professional = cookieOf(openSession(email, secret));
    const expired = cookieOf(openSession(adminEmail, secret, 121));
    const valid = cookieOf(openSession(adminEmail, secret, 0));
    for (const headers of [{}, { "Next-Router-Prefetch": "1" }] as Record<string, string>[]) {
      for (const [path, unknown] of [
        [record, record.replace("/admin/professionnels", "/zdmqn/professionnelx")],
        [`/admin/professionnels/${UNKNOWN_ID}`, `/zdmqn/professionnelx/${UNKNOWN_ID}`],
        ["/admin/professionnels/mal-forme", "/zdmqn/professionnelx/mal-forme"],
        [JOURNAL_PATH, "/zdmqn/journax"],
      ] as const) {
        for (const cookie of [visitor, professional]) {
          expect(await read(path, cookie, headers), path).toEqual(await read(unknown, cookie, headers));
        }
        for (const cookie of [visitor, professional, expired]) {
          expect((await read(path, cookie, headers)).body, path).not.toContain(mark);
        }
      }
    }
    // Témoins : ces demandes sont bien des navigations ; avec un code récent, elles rendent la fiche et le journal.
    for (const [path, text] of [
      [record, `Navigation ${mark}`],
      [JOURNAL_PATH, `Litige ${mark}`],
    ] as const) {
      const shown = await read(path, valid, {});
      expect(shown.status, path).toBe(200);
      expect(shown.type, path).toContain("text/x-component");
      expect(shown.body).toContain(text);
      expect((await read(path, expired, {})).body, path).toMatch(/NEXT_REDIRECT;\w+;\/\[1\]\/verification;/);
    }
  },
);

test(
  "nom, note et motif écrits comme du HTML ou un lien : montrés tels quels, sans élément créé",
  { tag: "@pro-codes-paused" },
  async ({ page, context, baseURL }) => {
    const mark = randomUUID().slice(0, 8);
    const email = uniqueEmail();
    const html = (part: string) =>
      `<img src=x onerror="window.injected=1"><a href="https://example.com">${part}</a></script><script>window.injected=1</script> https://example.com ${mark}`;
    createListedProfessional({ name: `<b>Nom</b> ${mark}`, email, createdDaysAgo: 40 });
    const effect = { due: [-10, 20], status: ["GRACE", "ACTIVE"] } satisfies Parameters<
      typeof addEntries
    >[1][number]["effect"];
    addEntries(email, [
      {
        recordedDaysAgo: 0,
        effect,
        payment: { months: 1, amountCentimes: 1, method: "CASH", note: html("note") },
      },
      {
        recordedDaysAgo: 0,
        effect,
        extension: { days: 1, reason: html("motif") },
        voided: { daysAgo: 0, reason: html("annulation"), effect },
      },
    ]);
    addSuspension(email, { daysAgo: 0, reason: html("suspension"), due: 20, state: "ACTIVE" });
    await signInAsAdmin(context, baseURL, listServer());
    for (const [path, parts] of [
      [recordPathOf(email), ["note", "motif", "annulation", "suspension"]],
      [JOURNAL_PATH, ["motif", "annulation", "suspension"]],
    ] as const) {
      await page.goto(path);
      const main = page.locator("main");
      for (const part of parts) await expect(main.getByText(html(part)).first(), part).toBeVisible();
      await expect(main.locator("img, script, b")).toHaveCount(0);
      await expect(page.locator('a[href*="example.com"]')).toHaveCount(0);
      expect(await page.evaluate(() => "injected" in window), path).toBe(false);
    }
    await expect(
      page
        .locator("main")
        .getByRole("link", { name: `<b>Nom</b> ${mark}` })
        .first(),
    ).toBeVisible();
  },
);

test(
  "320 px, police à 200 %, motif et note de 500 caractères sans espace, nom long, long historique ; axe ; clavier",
  { tag: "@pro-codes-paused" },
  async ({ page, context, baseURL, browserName }) => {
    test.slow(); // Beaucoup de largeurs et trois passages d'axe : 25 s sur ce poste avec WebKit.
    const mark = randomUUID().slice(0, 8);
    const email = `adresse-tres-longue-${"x".repeat(30)}-${mark}@example.com`;
    createListedProfessional({
      name: `${LONG_NAME} ${mark}`,
      email,
      phoneE164: uniqueMobile(),
      createdDaysAgo: 33,
    });
    addUnsentNotice(email, { kind: "REMINDER_7", status: "FAILED", daysAgo: 10 });
    addUnsentNotice(email, { kind: "REMINDER_1", status: "PLANNED", daysAgo: 4 });
    addUsage(email, [{ kind: "VIDEO_PARTICIPANT_MINUTES", quantity: 1_234_567, daysAgo: 0 }]);
    const effect = { due: [-3, 28], status: ["GRACE", "ACTIVE"] } satisfies Parameters<
      typeof addEntries
    >[1][number]["effect"];
    addEntries(email, [
      ...Array.from({ length: 30 }, () => ({
        recordedDaysAgo: 1,
        effect,
        extension: { days: 1, reason: "Geste" },
        voided: { daysAgo: 1, reason: "Erreur", effect },
      })),
      {
        recordedDaysAgo: 0,
        effect,
        payment: { months: 1, amountCentimes: 9_999_999, method: "CASH", note: LONG_WORD },
        voided: { daysAgo: 0, reason: LONG_WORD, effect },
      },
    ]);
    await signInAsAdmin(context, baseURL, listServer());
    for (const path of [recordPathOf(email), JOURNAL_PATH]) {
      await page.setViewportSize({ width: 1280, height: 800 });
      await page.goto(path);
      await expect(page.getByText(LONG_WORD).first()).toBeVisible();
      expect(await blockingAxeViolations(page)).toEqual([]);
      if (browserName !== "webkit") {
        // Safari ne donne pas le focus aux liens par Tab sans réglage.
        const names = ["Rendo", "Professionnels", "Journal", "Se déconnecter"];
        for (const name of path === JOURNAL_PATH ? names : [...names, "Professionnels"]) {
          await page.keyboard.press("Tab");
          expect(await page.evaluate(() => document.activeElement?.textContent?.trim())).toBe(name);
        }
      }
      for (const width of [1280, 768, 375, 320]) {
        await page.setViewportSize({ width, height: 740 });
        expect(await withBarInFlow(page, layoutProblems), `${path}, ${String(width)} px`).toEqual([]);
      }
      expect(await withBarInFlow(page, wideFontProblems), `${path}, police large`).toEqual([]);
      await enlargeText(page);
      for (const width of [1280, 375, 320]) {
        await page.setViewportSize({ width, height: 740 });
        expect(
          await withBarInFlow(page, layoutProblems),
          `${path}, ${String(width)} px, police à 200 %`,
        ).toEqual([]);
        const overflowing = await page
          .locator("main :is(th, td, dd, dt, li, span)")
          .evaluateAll((all) =>
            all
              .filter((element) => element.getBoundingClientRect().right > window.innerWidth + 1)
              .map((element) => element.textContent),
          );
        expect(overflowing, `${path}, ${String(width)} px, police à 200 %`).toEqual([]);
      }
      expect(await blockingAxeViolations(page)).toEqual([]);
    }
  },
);

test(
  "hors ligne : le message, la fiche reste",
  { tag: "@pro-codes-paused" },
  async ({ page, context, baseURL }) => {
    const email = uniqueEmail();
    createListedProfessional({ name: "Hors ligne", email, createdDaysAgo: 2 });
    await signInAsAdmin(context, baseURL, listServer());
    for (const path of [recordPathOf(email), JOURNAL_PATH]) {
      await page.goto(path, { waitUntil: "networkidle" });
      await context.setOffline(true);
      await expect(
        page.getByText("Vous semblez hors ligne. Vérifiez votre connexion, puis réessayez."),
      ).toBeVisible();
      await expect(page.locator("main").getByRole("heading", { level: 1 })).toBeVisible();
      await context.setOffline(false);
    }
  },
);
