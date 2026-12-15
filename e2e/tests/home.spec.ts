import { expect, test } from "@playwright/test";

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
      const headers = response?.headers() ?? {};
      expect(headers["content-security-policy"]).toContain("frame-ancestors 'none'");
      expect(headers["content-security-policy"]).toContain("default-src 'self'");
      expect(headers["x-content-type-options"]).toBe("nosniff");
      expect(headers["referrer-policy"]).toBe("strict-origin-when-cross-origin");
      expect(headers["strict-transport-security"]).toBe("max-age=63072000");
      expect(headers["x-powered-by"]).toBeUndefined();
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
