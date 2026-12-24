import { type Page, test } from "@playwright/test";

// Ticket 058 : captures pour la validation du porteur (page « Confidentialité », la ligne du fuseau horaire retirée).
// Ne tournent que si `CAPTURES_DIR` est donné (dossier hors du dépôt Git) ; `CAPTURES_PHASE=avant` nomme les captures
// faites avant le ticket : `CAPTURES_DIR=… pnpm --filter @rdv/e2e exec playwright test captures-058
// --project=chromium-phone --project=chromium-desktop`.
const capturesDir = process.env.CAPTURES_DIR;
const phase = process.env.CAPTURES_PHASE === "avant" ? "avant" : "apres";

const PAGES = {
  fr: { path: "/confidentialite", clientTitle: "Si vous prenez rendez-vous" },
  ar: { path: "/ar/confidentialite", clientTitle: "إذا كنتم تحجزون موعدًا" },
} as const;

async function prepare(page: Page) {
  await page.mouse.move(0, 0);
  await page.evaluate(() => document.fonts.ready);
}

test.describe("captures du ticket 058", () => {
  test.skip(!capturesDir, "captures seulement sur demande (CAPTURES_DIR)");
  test.skip(({ browserName }) => browserName !== "chromium", "captures avec Chromium seulement");

  for (const locale of ["fr", "ar"] as const) {
    test(`page « Confidentialité », ${locale}`, async ({ page, isMobile }) => {
      const { path, clientTitle } = PAGES[locale];
      const name = `${capturesDir}/confidentialite-${locale}-${isMobile ? "telephone" : "ordinateur"}`;
      await page.goto(path);
      await prepare(page);
      await page.screenshot({ path: `${name}-entiere-${phase}.png`, fullPage: true });
      // Le passage qui change : la liste des données du client.
      const list = page.getByRole("heading", { name: clientTitle }).locator("xpath=..");
      await list.screenshot({ path: `${name}-liste-${phase}.png` });
    });
  }
});
