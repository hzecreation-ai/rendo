import { expect, type Page, test } from "@playwright/test";
import { addEntries, addSuspension, recordPathOf } from "./helpers/admin-history";
import { createListedProfessional, listServer, signInAsAdmin } from "./helpers/admin-login";
import { runSql } from "./helpers/database";
import { enlargeText } from "./support/page-checks";

// Ticket 059-m : captures pour la validation du porteur (« Noter un paiement », « Annuler cette ligne »). Ne tournent que si
// `CAPTURES_DIR` est donné (dossier hors du dépôt Git), avec une base à part et un seul test à la fois :
// `CAPTURES_DIR=… E2E_DATABASE_URL=…/rdv_e2e_captures_059m pnpm test:e2e captures-059m --workers=1`.
// Avant chaque image, les montants deviennent « [prix] », dans les textes comme dans le champ.
const capturesDir = process.env.CAPTURES_DIR;

// Chromium écrit les champs de date dans sa propre langue, pas dans celle de la page : jj/mm/aaaa comme chez le porteur.
if (capturesDir) {
  const env = Object.entries(process.env).filter(
    (entry): entry is [string, string] => entry[1] !== undefined,
  );
  test.use({
    locale: "fr-FR",
    launchOptions: { env: { ...Object.fromEntries(env), LANGUAGE: "fr_FR", LANG: "fr_FR.UTF-8" } },
  });
}

const DOMAIN = "captures-059m.example";
const emailOf = (name: string) => `${name}@${DOMAIN}`;

function createPeople() {
  if (!process.env.E2E_RESOLVED_DATABASE_URL?.includes("captures")) {
    throw new Error("Captures : donner une base à part dans E2E_DATABASE_URL (voir en tête du fichier).");
  }
  runSql(
    `DELETE FROM "AdminAction"; DELETE FROM "SubscriptionEntry"; DELETE FROM "User" WHERE "email" LIKE '%@${DOMAIN}';`,
  );
  let phone = 30;
  const create = (name: string, displayName: string, createdDaysAgo: number) =>
    createListedProfessional({
      name: displayName,
      email: emailOf(name),
      phoneE164: `+2126000000${String((phone += 1))}`,
      createdDaysAgo,
    });
  create("yasmine", "Yasmine Exemple", 25);
  create("nadia", "Nadia Exemple", 33);
  create("karim", "Karim Exemple", 45);
  create("studio", "Studio Exemple", 45);
  addSuspension(emailOf("studio"), {
    daysAgo: 1,
    reason: "Page trompeuse",
    due: -15,
    state: "SUSPENDED_UNPAID",
  });
  // Paiement noté hier, 15 jours après la fin de l'essai : l'annuler suspend le compte.
  create("salma", "Salma Exemple", 46);
  addEntries(emailOf("salma"), [
    {
      recordedDaysAgo: 1,
      effect: { due: [-16, 30], status: ["SUSPENDED_UNPAID", "ACTIVE"] },
      payment: {
        plan: "WITH_VIDEO",
        months: 1,
        amountCentimes: 200,
        method: "CASH",
        note: "Remis en main propre",
      },
    },
  ]);
  create("omar", "Omar Exemple", 45);
  addEntries(emailOf("omar"), [
    {
      recordedDaysAgo: 16,
      effect: { due: [-15, 350], status: ["TRIAL", "ACTIVE"] },
      payment: { plan: "WITHOUT_VIDEO", months: 12, amountCentimes: 100, method: "BANK_TRANSFER" },
    },
    {
      recordedDaysAgo: 1,
      effect: { due: [350, 350], status: ["ACTIVE", "ACTIVE"] },
      videoReason: "Complément réglé en espèces",
    },
  ]);
}

/** Page entière, barre du bas à la fin : fixée, elle cacherait un champ au milieu de l'image. `isScreen` : ce que montre l'écran. */
async function capture(page: Page, name: string, isMobile: boolean, isScreen = false) {
  await page.mouse.move(0, 0);
  await page.evaluate(async () => {
    await document.fonts.ready;
    const walker = document.createTreeWalker(document.querySelector("main")!, NodeFilter.SHOW_TEXT);
    while (walker.nextNode()) {
      const { currentNode } = walker;
      currentNode.textContent = currentNode.textContent!.replace(/\d[\d\u202F]*,\d\d\u00A0DH/g, "[prix]");
    }
    const amount = document.querySelector<HTMLInputElement>("#payment-amount");
    if (amount && /\d/.test(amount.value)) amount.value = "[prix]";
  });
  if (!isScreen) await page.addStyleTag({ content: "main .sticky { position: static !important; }" });
  await page.screenshot({
    path: `${capturesDir}/${name}-${isMobile ? "telephone" : "ordinateur"}.png`,
    fullPage: !isScreen,
  });
}

const choose = (page: Page, name: string) => page.getByRole("radio", { name, exact: true }).check();
const ready = (page: Page) => expect(page.locator("form[data-hydrated]")).toBeVisible();

async function openPayment(page: Page, name: string) {
  await page.goto(`${recordPathOf(emailOf(name))}/paiement`);
  await ready(page);
}

async function fill(page: Page, plan: string, months: string, method: string) {
  await choose(page, plan);
  await choose(page, months);
  await choose(page, method);
  await expect(page.locator("[data-preview]")).not.toBeEmpty();
}

async function openVoid(page: Page, name: string) {
  await page.goto(recordPathOf(emailOf(name)));
  await page.getByRole("link", { name: "Annuler cette ligne" }).click();
  await ready(page);
}

test.describe("captures du ticket 059-m", () => {
  test.skip(!capturesDir, "captures seulement sur demande (CAPTURES_DIR)");
  test.skip(({ browserName }) => browserName !== "chromium", "captures avec Chromium seulement");

  test(
    "paiement et annulation",
    { tag: "@pro-codes-paused" },
    async ({ page, context, baseURL, isMobile }) => {
      test.slow();
      const [month, year] = ["1\u00A0mois", "1\u00A0an"];
      createPeople();
      await signInAsAdmin(context, baseURL, listServer());
      await page.goto(recordPathOf(emailOf("yasmine")));
      if (isMobile) await capture(page, "01-fiche-ecran-barre-fixee", isMobile, true);
      await capture(page, "01-fiche-noter-un-paiement", isMobile);

      await openPayment(page, "yasmine");
      await capture(page, "02-paiement-vide", isMobile);
      const save = page.getByRole("button", { name: "Enregistrer le paiement" });
      await save.click();
      await expect(page.getByText("Choisissez la formule.")).toBeVisible();
      await capture(page, "03-paiement-oublis", isMobile);
      await openPayment(page, "yasmine");
      await fill(page, "Avec visio", year, "Virement");
      await capture(page, "04-paiement-rempli-essai", isMobile);
      await openPayment(page, "yasmine");
      await fill(page, "Sans visio", month, "Espèces");
      await expect(page.getByText(/jusqu'au .*, puis Sans visio$/)).toBeVisible();
      await capture(page, "04b-paiement-puis-sans-visio-essai", isMobile);
      await page.getByLabel("Montant reçu (DH)").fill("douze");
      await save.click();
      await expect(page.getByText(/^Écrivez le montant en chiffres/)).toBeVisible();
      // Le montant refusé reste lisible sur cette image : ce n'est pas un prix.
      await capture(page, "04c-paiement-montant-illisible", isMobile);

      await openPayment(page, "nadia");
      await fill(page, "Sans visio", month, "Espèces");
      await capture(page, "05-paiement-grace-visio-ferme", isMobile);
      await openPayment(page, "karim");
      await fill(page, "Avec visio", month, "Espèces");
      await capture(page, "06-paiement-apres-suspension", isMobile);
      await openPayment(page, "studio");
      await fill(page, "Avec visio", month, "Espèces");
      await capture(page, "07-paiement-suspendu-a-la-main", isMobile);

      // La situation change dans un autre onglet.
      await openPayment(page, "karim");
      await fill(page, "Avec visio", month, "Espèces");
      addSuspension(emailOf("karim"), {
        daysAgo: 0,
        reason: "Autre onglet",
        due: -15,
        state: "SUSPENDED_UNPAID",
      });
      await save.click();
      await expect(page.getByText(/^La situation de ce compte a changé/)).toBeVisible();
      await capture(page, "08-situation-changee", isMobile);

      await openVoid(page, "salma");
      await capture(page, "09-annuler-suspend", isMobile);
      await openVoid(page, "omar");
      await page.getByRole("button", { name: "Oui, annuler la ligne" }).click();
      await expect(page.getByText("Indiquez un motif.")).toBeVisible();
      await capture(page, "10-annuler-visio-motif-oublie", isMobile);

      await openPayment(page, "yasmine");
      await fill(page, "Avec visio", month, "Espèces");
      await save.click();
      await expect(page.getByText("Vos changements sont enregistrés.")).toBeVisible();
      await capture(page, "11-fiche-enregistre", isMobile);

      await signInAsAdmin(context, baseURL, listServer(), 16);
      await openPayment(page, "nadia");
      await fill(page, "Avec visio", month, "Espèces");
      await save.click();
      await expect(page.getByLabel("Code à 6 chiffres")).toBeVisible();
      await capture(page, "12-code-redemande", isMobile);

      if (!isMobile) return;
      await signInAsAdmin(context, baseURL, listServer());
      await page.setViewportSize({ width: 320, height: 740 });
      await openPayment(page, "nadia");
      await fill(page, "Sans visio", month, "Espèces");
      await enlargeText(page);
      await capture(page, "13-paiement-320-police-200", isMobile);
      await openVoid(page, "salma");
      await enlargeText(page);
      await capture(page, "14-annuler-320-police-200", isMobile);
    },
  );
});
