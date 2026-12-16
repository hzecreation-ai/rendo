import { randomUUID } from "node:crypto";
import { expect, test } from "@playwright/test";
import { createBookableProfessional } from "./helpers/database";

// BUG-006 (S-039) : la pastille de C1 applique la règle unique des initiales (même fonction que P2 et l'aperçu du
// lien) : article arabe « ال » sauté, « عبد » + mot suivant = un seul prénom, aucune particule latine sautée.
const EXAMPLES: Array<[displayName: string, initials: string]> = [
  ["نادية التازي", "ن ت"],
  ["عبد الله بنعلي", "ع ب"],
  ["Salma El Idrissi", "SE"],
];

for (const [displayName, initials] of EXAMPLES) {
  test(`C1 : pastille de « ${displayName} » → « ${initials} »`, async ({ page }) => {
    const slug = `initiales-${randomUUID().slice(0, 8)}`;
    createBookableProfessional({ slug, displayName, ranges: [] });
    await page.goto(`/${slug}`);
    await expect(page.locator("header span[aria-hidden='true']").first()).toHaveText(initials);
  });
}
