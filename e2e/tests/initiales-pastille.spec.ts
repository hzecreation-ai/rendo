import { randomUUID } from "node:crypto";
import { expect, type Locator, type Page, test } from "@playwright/test";
import { createBookableProfessional } from "./helpers/database";

// BUG-006 (S-039) : la pastille de C1 applique la règle unique des initiales (même fonction que P2 et l'aperçu du
// lien) : article arabe « ال » sauté, « عبد » + mot suivant = un seul prénom, aucune particule latine sautée.
const EXAMPLES: Array<[displayName: string, initials: string]> = [
  ["نادية التازي", "ن ت"],
  ["عبد الله بنعلي", "ع ب"],
  ["Salma El Idrissi", "SE"],
];

function openProfessional(displayName: string): string {
  const slug = `initiales-${randomUUID().slice(0, 8)}`;
  createBookableProfessional({ slug, displayName, ranges: [] });
  return slug;
}

const avatar = (page: Page) => page.locator("header span[aria-hidden='true']").first();

for (const [displayName, initials] of EXAMPLES) {
  test(`C1 : pastille de « ${displayName} » → « ${initials} »`, async ({ page }) => {
    await page.goto(`/${openProfessional(displayName)}`);
    await expect(avatar(page)).toHaveText(initials);
  });
}

/** Centre horizontal de chaque lettre de la pastille, mesuré dans la page. */
async function letterCenters(locator: Locator): Promise<Record<string, number>> {
  return locator.evaluate((element) => {
    const text = element.firstChild;
    const centers: Record<string, number> = {};
    if (!text || text.nodeType !== Node.TEXT_NODE) return centers;
    const value = text.textContent ?? "";
    for (let index = 0; index < value.length; index += 1) {
      if (value[index]!.trim() === "") continue;
      const range = document.createRange();
      range.setStart(text, index);
      range.setEnd(text, index + 1);
      const rect = range.getBoundingClientRect();
      centers[value[index]!] = rect.left + rect.width / 2;
    }
    return centers;
  });
}

// Revue + QA de BUG-006 : l'ordre visuel des deux lettres suit le sens du nom (première initiale arabe : à droite ;
// latine : à gauche), sur la page française comme sur la page arabe, comme dans l'image d'aperçu.
const ORDERS: Array<[displayName: string, left: string, right: string]> = [
  ["نادية التازي", "ت", "ن"],
  ["Coach كريم", "C", "ك"],
  ["كريم Coach", "C", "ك"],
];

for (const locale of ["fr", "ar"] as const) {
  for (const [displayName, left, right] of ORDERS) {
    test(`C1 (${locale}) : « ${displayName} », « ${left} » à gauche de « ${right} » dans la pastille`, async ({
      page,
      baseURL,
    }) => {
      await page.context().addCookies([{ name: "NEXT_LOCALE", value: locale, url: baseURL! }]);
      await page.goto(`/${openProfessional(displayName)}`);
      await expect(avatar(page)).toBeVisible();
      const centers = await letterCenters(avatar(page));
      expect(centers[left], JSON.stringify(centers)).toBeLessThan(centers[right]!);
    });
  }
}
