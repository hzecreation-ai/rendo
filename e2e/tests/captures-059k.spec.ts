import { expect, type Page, test as base } from "@playwright/test";
import {
  ADMIN_CODE_PATH,
  ADMIN_PATH,
  appCode,
  closedSetupServer,
  createListedProfessional,
  listServer,
  notOpenServer,
  resetSecondFactor,
  setupServer,
  signInAsAdmin,
  wrongAppCode,
} from "./helpers/admin-login";
import { allOn, test as allOnTest } from "./helpers/all-on";
import { runSql } from "./helpers/database";

// Ticket 059-k : captures pour la validation du porteur (administration, A1 et A2). Ne tournent que si `CAPTURES_DIR` est
// donné (dossier hors du dépôt Git), avec une base à part pour que la liste n'ait que les comptes fictifs, et un seul
// test à la fois (un administrateur par serveur) :
// `CAPTURES_DIR=… E2E_DATABASE_URL=…/rdv_e2e_captures_059k pnpm test:e2e captures-059k --workers=1`.
// Avant chaque image, les prix deviennent « [prix] », la clé « [clé] » et les codes de secours « [code] ».
const capturesDir = process.env.CAPTURES_DIR;
const DOMAIN = "captures-059k.example";

// Ni trace ni image en cas d'échec : elles garderaient la clé.
allOnTest.use({ trace: "off", screenshot: "off", video: "off" });

const PEOPLE = [
  { name: "Youssef Exemple", createdDaysAgo: 33, phoneE164: "+212600000011" },
  { name: "Cabinet Exemple de traduction juridique et assermentée, Fès", createdDaysAgo: 34 },
  { name: "Salma Exemple", createdDaysAgo: 12, phoneE164: "+212600000013" },
  { name: "سلمى مثال", createdDaysAgo: 4 },
  { name: "Karim Exemple", createdDaysAgo: 40, hasPaid: true },
  { name: "Nadia Exemple", createdDaysAgo: 45 },
  { name: "Omar Exemple", createdDaysAgo: 8, isSuspendedManually: true },
  { name: "Leïla Exemple", createdDaysAgo: 20, isDeleting: true },
];

function createPeople() {
  runSql(`DELETE FROM "User" WHERE "email" LIKE '%@${DOMAIN}';`);
  PEOPLE.forEach((person, index) =>
    createListedProfessional({ ...person, email: `compte-${String(index + 1)}@${DOMAIN}` }),
  );
}

async function capture(page: Page, name: string, isMobile: boolean) {
  await page.mouse.move(0, 0);
  await page.evaluate(async () => {
    await document.fonts.ready;
    const walker = document.createTreeWalker(document.querySelector("main")!, NodeFilter.SHOW_TEXT);
    while (walker.nextNode()) {
      const { currentNode } = walker;
      currentNode.textContent = currentNode.textContent!.replace(/\d[\d\u202F]*,\d\d\u00A0DH/g, "[prix]");
    }
  });
  await page.screenshot({
    path: `${capturesDir}/${name}-${isMobile ? "telephone" : "ordinateur"}.png`,
    fullPage: true,
  });
}

/** Remplace ce qui est secret avant toute image. */
async function hideSecrets(page: Page) {
  await page.evaluate(() => {
    for (const key of document.querySelectorAll("[data-setup-key]")) key.textContent = "[clé]";
    for (const code of document.querySelectorAll("main li")) code.textContent = "[code]";
  });
}

base.describe("captures du ticket 059-k", () => {
  base.skip(!capturesDir, "captures seulement sur demande (CAPTURES_DIR)");
  base.skip(({ browserName }) => browserName !== "chromium", "captures avec Chromium seulement");

  base("liste et code", { tag: "@pro-codes-paused" }, async ({ page, context, baseURL, isMobile }) => {
    createPeople();
    await signInAsAdmin(context, baseURL, listServer());
    await page.goto(ADMIN_PATH);
    const field = page.getByRole("searchbox");
    await expect(field).toHaveAttribute("data-hydrated", "");
    await capture(page, "a2-liste", isMobile);
    await field.fill("salma");
    await capture(page, "a2-recherche", isMobile);
    await field.fill("inconnu");
    await capture(page, "a2-aucun-resultat", isMobile);
    await page.goto(ADMIN_CODE_PATH);
    await capture(page, "a1-code", isMobile);
    await page.getByRole("button", { name: "Utiliser un code de secours" }).click();
    await capture(page, "a1-code-de-secours", isMobile);
  });

  base("liste avant l'ouverture", { tag: "@views-off" }, async ({ page, context, baseURL, isMobile }) => {
    createPeople();
    await signInAsAdmin(context, baseURL, notOpenServer());
    await page.goto(ADMIN_PATH);
    await capture(page, "a2-avant-ouverture", isMobile);
  });

  base(
    "mise en place non permise",
    { tag: "@pro-whatsapp-on" },
    async ({ page, context, baseURL, isMobile }) => {
      await signInAsAdmin(context, baseURL, closedSetupServer(), null);
      await page.goto(ADMIN_CODE_PATH);
      await capture(page, "a1-mise-en-place-non-permise", isMobile);
    },
  );
});

allOnTest.describe("captures du ticket 059-k, mise en place", () => {
  allOnTest.skip(!capturesDir, "captures seulement sur demande (CAPTURES_DIR)");

  allOnTest(
    "mise en place et liste vide",
    allOn("chromium-phone", "chromium-desktop"),
    async ({ page, context, baseURL, isMobile }) => {
      const { email } = setupServer();
      runSql(`DELETE FROM "User" WHERE "email" LIKE '%@${DOMAIN}';`);
      await signInAsAdmin(context, baseURL, setupServer(), null);
      resetSecondFactor(email);
      await page.goto(ADMIN_CODE_PATH);
      const submit = page.locator("main").getByRole("button", { name: "Continuer" });
      await expect(page.locator("main [data-hydrated]")).toBeVisible();
      await capture(page, "a1-mise-en-place-debut", isMobile);
      await submit.click();
      const key = (await page.locator("[data-setup-key]").innerText()).replace(/ /g, "");
      await hideSecrets(page);
      await capture(page, "a1-mise-en-place-cle", isMobile);
      const code = page.getByLabel("Code à 6 chiffres");
      await code.fill(wrongAppCode(key));
      await submit.click();
      await expect(page.getByText("Ce code ne correspond pas.")).toBeVisible();
      await hideSecrets(page);
      await capture(page, "a1-code-faux", isMobile);
      await code.fill(appCode(key));
      await submit.click();
      await expect(page.getByRole("heading", { name: "Vos codes de secours" })).toBeVisible();
      await hideSecrets(page);
      await capture(page, "a1-codes-de-secours", isMobile);
      await page.goto(ADMIN_PATH);
      await capture(page, "a2-vide", isMobile);
      await page.goto(ADMIN_CODE_PATH);
      await page.getByRole("button", { name: "Reliez votre application" }).click();
      await capture(page, "a1-mise-en-place-debut-remplacement", isMobile);
    },
  );
});
