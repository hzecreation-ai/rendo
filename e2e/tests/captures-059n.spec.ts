import { expect, type Page, test } from "@playwright/test";
import { addEntries, addSuspension, recordPathOf } from "./helpers/admin-history";
import { createListedProfessional, listServer, notOpenServer, signInAsAdmin } from "./helpers/admin-login";
import { runSql } from "./helpers/database";
import { enlargeText } from "./support/page-checks";

// Ticket 059-n : captures pour la validation du porteur (« Prolonger », « Suspendre », « Réactiver », « Activer la visio »).
// Ne tournent que si `CAPTURES_DIR` est donné (dossier hors du dépôt Git), avec une base à part et un seul test à la fois :
// `CAPTURES_DIR=… E2E_DATABASE_URL=…/rdv_e2e_captures_059n pnpm test:e2e captures-059n --workers=1`.
// Avant chaque image, les montants de l'historique deviennent « [prix] ».
const capturesDir = process.env.CAPTURES_DIR;

if (capturesDir) test.use({ locale: "fr-FR", deviceScaleFactor: 2 });

const DOMAIN = "captures-059n.example";
const emailOf = (name: string) => `${name}@${DOMAIN}`;

function clearPeople() {
  if (!process.env.E2E_RESOLVED_DATABASE_URL?.includes("captures")) {
    throw new Error("Captures : donner une base à part dans E2E_DATABASE_URL (voir en tête du fichier).");
  }
  runSql(
    `DELETE FROM "AdminAction"; DELETE FROM "SubscriptionEntry"; DELETE FROM "User" WHERE "email" LIKE '%@${DOMAIN}';`,
  );
}

let phone = 50;
const create = (name: string, displayName: string, createdDaysAgo: number) =>
  createListedProfessional({
    name: displayName,
    email: emailOf(name),
    phoneE164: `+2126000000${String((phone += 1))}`,
    createdDaysAgo,
  });

function createPeople() {
  clearPeople();
  create("yasmine", "Yasmine Exemple", 25);
  create("karim", "Karim Exemple", 45);
  create("studio", "Studio Exemple", 25);
  addSuspension(emailOf("studio"), { daysAgo: 1, reason: "Page trompeuse", due: 5, state: "TRIAL" });
  create("lina", "Lina Exemple", 10);
  addSuspension(emailOf("lina"), { daysAgo: 1, reason: "Page trompeuse", due: 20, state: "TRIAL" });
  create("atelier", "Atelier Exemple", 45);
  addSuspension(emailOf("atelier"), { daysAgo: 1, reason: "Litige", due: -15, state: "SUSPENDED_UNPAID" });
  create("omar", "Omar Exemple", 45);
  addEntries(emailOf("omar"), [
    {
      recordedDaysAgo: 16,
      effect: { due: [-15, 350], status: ["TRIAL", "ACTIVE"] },
      payment: { plan: "WITHOUT_VIDEO", months: 12, amountCentimes: 100, method: "BANK_TRANSFER" },
    },
  ]);
  create("salma", "Salma Exemple", 25);
  addEntries(emailOf("salma"), [
    {
      recordedDaysAgo: 1,
      effect: { due: [5, 36], status: ["TRIAL", "ACTIVE"] },
      payment: { plan: "WITHOUT_VIDEO", months: 1, amountCentimes: 100, method: "CASH" },
    },
  ]);
}

/** Page entière, barre du bas à la fin. `isScreen` : ce que montre l'écran, barre fixée. */
async function capture(page: Page, name: string, isMobile: boolean, isScreen = false) {
  await page.mouse.move(0, 0);
  await page.evaluate(async () => {
    await document.fonts.ready;
    const walker = document.createTreeWalker(document.querySelector("main")!, NodeFilter.SHOW_TEXT);
    while (walker.nextNode()) {
      const { currentNode } = walker;
      currentNode.textContent = currentNode.textContent!.replace(/\d[\d\u202F]*,\d\d\u00A0DH/g, "[prix]");
    }
  });
  if (!isScreen) await page.addStyleTag({ content: "main .sticky { position: static !important; }" });
  await page.screenshot({
    path: `${capturesDir}/${name}-${isMobile ? "telephone" : "ordinateur"}.png`,
    fullPage: !isScreen,
  });
}

async function open(page: Page, name: string, screen: string) {
  await page.goto(`${recordPathOf(emailOf(name))}/${screen}`);
  await expect(page.locator("form[data-hydrated]")).toBeVisible();
}

const reason = (page: Page) => page.getByLabel("Motif (visible ici seulement)");
const submit = (page: Page) => page.locator("main form").getByRole("button");

async function fillExtension(page: Page, days: string) {
  await page.getByLabel("Nombre de jours (1 à 365)").fill(days);
  await expect(page.locator("[data-preview]")).not.toBeEmpty();
  await reason(page).fill("Panne d'une journée, jours offerts");
}

test.describe("captures du ticket 059-n", () => {
  test.skip(!capturesDir, "captures seulement sur demande (CAPTURES_DIR)");
  test.skip(({ browserName }) => browserName !== "chromium", "captures avec Chromium seulement");

  test(
    "prolonger, suspendre, réactiver, activer la visio",
    { tag: "@pro-codes-paused" },
    async ({ page, context, baseURL, isMobile }) => {
      test.setTimeout(150_000);
      createPeople();
      await signInAsAdmin(context, baseURL, listServer());
      const record = (name: string) => page.goto(recordPathOf(emailOf(name)));
      await record("yasmine");
      if (isMobile) await capture(page, "01-fiche-ecran-barre-fixee", isMobile, true);
      await capture(page, "01-fiche-essai", isMobile);
      await record("omar");
      await capture(page, "02-fiche-sans-visio", isMobile);
      await record("studio");
      await capture(page, "03-fiche-suspendue-a-la-main", isMobile);

      await open(page, "yasmine", "prolonger");
      await capture(page, "04-prolonger-vide", isMobile);
      await submit(page).click();
      await expect(page.getByText("Indiquez un motif.")).toBeVisible();
      await capture(page, "05-prolonger-oublis", isMobile);
      await open(page, "yasmine", "prolonger");
      await fillExtension(page, "10");
      await capture(page, "06-prolonger-essai", isMobile);
      await open(page, "karim", "prolonger");
      await fillExtension(page, "10");
      await capture(page, "07-prolonger-impaye", isMobile);

      await open(page, "yasmine", "suspendre");
      await reason(page).fill("Page trompeuse, signalée par un client");
      await capture(page, "08-suspendre", isMobile);
      await open(page, "yasmine", "suspendre");
      await submit(page).click();
      await expect(reason(page)).toBeFocused();
      await expect(reason(page)).toHaveAccessibleDescription("Indiquez un motif.");
      await capture(page, "08-suspendre-motif-oublie", isMobile);
      await open(page, "lina", "reactiver");
      await capture(page, "09-reactiver", isMobile);
      await open(page, "studio", "reactiver");
      await capture(page, "09b-reactiver-email-possible", isMobile);
      await open(page, "atelier", "reactiver");
      await capture(page, "10-reactiver-reste-impaye", isMobile);
      await open(page, "omar", "activer-la-visio");
      await capture(page, "11-activer-la-visio", isMobile);
      await open(page, "salma", "activer-la-visio");
      await capture(page, "12-activer-la-visio-deja-ouverte", isMobile);

      // La situation change dans un autre onglet.
      await open(page, "yasmine", "prolonger");
      await fillExtension(page, "10");
      addEntries(emailOf("yasmine"), [
        {
          recordedDaysAgo: 0,
          effect: { due: [5, 12], status: ["TRIAL", "TRIAL"] },
          extension: { days: 7, reason: "Autre onglet" },
        },
      ]);
      await submit(page).click();
      await expect(page.getByText(/^La situation de ce compte a changé/)).toBeVisible();
      await capture(page, "13-situation-changee", isMobile);
      await open(page, "karim", "prolonger");
      await fillExtension(page, "10");
      await submit(page).click();
      await expect(page.getByText("Vos changements sont enregistrés.")).toBeVisible();
      await capture(page, "14-fiche-prolongee", isMobile);

      if (!isMobile) return;
      await page.setViewportSize({ width: 320, height: 740 });
      await open(page, "omar", "prolonger");
      await fillExtension(page, "10");
      await enlargeText(page);
      await capture(page, "15-prolonger-320-police-200", isMobile);
      await record("omar");
      await enlargeText(page);
      await capture(page, "16-fiche-320-police-200", isMobile);
    },
  );

  test("avant l'ouverture", { tag: "@views-off" }, async ({ page, context, baseURL, isMobile }) => {
    clearPeople();
    create("ines", "Inès Exemple", 10);
    await signInAsAdmin(context, baseURL, notOpenServer());
    await page.goto(recordPathOf(emailOf("ines")));
    await capture(page, "17-fiche-avant-ouverture", isMobile);
  });
});
