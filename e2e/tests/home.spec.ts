import { expect, test } from "@playwright/test";
import { expectSecurityHeaders } from "./support/page-checks";

// En-têtes de sécurité et console propre (ticket 001, CA7 et CA9). Depuis le ticket 033, `/` est la page de
// présentation du produit (elle remplace le renvoi vers P1 du ticket 008).
test.describe("socle du site", () => {
  test("`/` est la page de présentation, en français", async ({ page }) => {
    const response = await page.goto("/");
    expect(response?.status()).toBe(200);
    await expect(page).toHaveURL(/\/$/);
    await expect(page.locator("html")).toHaveAttribute("lang", "fr");
  });

  for (const path of ["/", "/pro/connexion"]) {
    test(`reçoit les en-têtes de sécurité (${path})`, async ({ page }) => {
      const response = await page.goto(path);
      expectSecurityHeaders(response?.headers() ?? {});
    });
  }

  test("n'a aucune erreur dans la console du navigateur (CSP comprise)", async ({ page }) => {
    const errors: string[] = [];
    page.on("console", (message) => {
      if (message.type() === "error") errors.push(message.text());
    });
    page.on("pageerror", (error) => errors.push(error.message));
    await page.goto("/pro/connexion");
    await page.waitForLoadState("networkidle");
    expect(errors).toEqual([]);
  });
});
