import { expect, test } from "@playwright/test";

// Ticket 039, CA2 : sans mise en page racine commune (`app/layout.tsx` déplacée dans le groupe `(app)`),
// une adresse qui ne correspond à aucune page répond toujours « introuvable », avec une vraie page HTML
// (`app/global-not-found.tsx` : langue, thème, styles du site).
test.describe("adresse inconnue", () => {
  test("répond 404 avec une page complète, en français", async ({ page }) => {
    const errors: string[] = [];
    page.on("console", (message) => {
      if (message.type() === "error") errors.push(message.text());
    });
    page.on("pageerror", (error) => errors.push(error.message));

    const response = await page.goto("/une/adresse/inconnue");
    expect(response?.status()).toBe(404);
    expect(response?.headers()["content-type"]).toContain("text/html");
    expect(response?.headers()["content-security-policy"]).toContain("default-src 'self'");
    await expect(page.locator("html")).toHaveAttribute("lang", "fr");
    await expect(page.locator("html")).toHaveAttribute("dir", "ltr");
    await expect(page.locator("html")).toHaveAttribute("data-theme", "clay");
    await expect(page.getByRole("heading", { level: 1, name: "404" })).toBeVisible();
    await page.waitForLoadState("networkidle");
    // La console signale « 404 » pour le document lui-même : seule erreur attendue.
    expect(errors.filter((error) => !error.includes("404"))).toEqual([]);
  });

  test("répond 404 aussi pour une adresse d'un seul niveau", async ({ request }) => {
    const response = await request.get("/adresse-inconnue");
    expect(response.status()).toBe(404);
  });
});
