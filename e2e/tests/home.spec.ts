import { expect, test } from "@playwright/test";

// En-têtes de sécurité et console propre (ticket 001, CA7 et CA9). Depuis le ticket 008, `/` mène à P1 :
// les vérifications portent sur P1 (`/pro/connexion`), première page d'un professionnel.
test.describe("socle du site", () => {
  test("`/` mène à P1", async ({ page }) => {
    const response = await page.goto("/");
    expect(response?.status()).toBe(200);
    await expect(page).toHaveURL(/\/pro\/connexion$/);
    await expect(page.locator("html")).toHaveAttribute("lang", "fr");
  });

  test("reçoit les en-têtes de sécurité", async ({ page }) => {
    const response = await page.goto("/pro/connexion");
    const headers = response?.headers() ?? {};
    expect(headers["content-security-policy"]).toContain("frame-ancestors 'none'");
    expect(headers["content-security-policy"]).toContain("default-src 'self'");
    expect(headers["x-content-type-options"]).toBe("nosniff");
    expect(headers["referrer-policy"]).toBe("strict-origin-when-cross-origin");
    expect(headers["strict-transport-security"]).toBe("max-age=63072000");
    expect(headers["x-powered-by"]).toBeUndefined();
  });

  test("n'a aucune erreur dans la console du navigateur (CSP comprise)", async ({ page }) => {
    const errors: string[] = [];
    page.on("console", (message) => {
      if (message.type() === "error") errors.push(message.text());
    });
    page.on("pageerror", (error) => errors.push(error.message));
    await page.goto("/");
    await page.waitForLoadState("networkidle");
    expect(errors).toEqual([]);
  });
});
