import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

// ESSAI JETABLE du ticket 006 : page cachée et adresses de l'essai, sans clés configurées (comme en CI).
test.describe("essai 006 (page cachée)", () => {
  test("s'affiche, non indexée, avec ses deux actions", async ({ page }) => {
    const response = await page.goto("/essai-006");
    expect(response?.status()).toBe(200);
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", /noindex/);
    await expect(page.getByText("Notifications non configurées")).toBeVisible();
    await expect(page.getByRole("button", { name: "Afficher la caméra et le micro" })).toBeVisible();
    await expect(page.getByText("Page ouverte dans : le navigateur")).toBeVisible();
  });

  test("n'a aucune violation d'accessibilité critique ou sérieuse", async ({ page }) => {
    await page.goto("/essai-006");
    const results = await new AxeBuilder({ page }).analyze();
    const blocking = results.violations.filter(
      (violation) => violation.impact === "critical" || violation.impact === "serious",
    );
    expect(blocking.map((violation) => violation.id)).toEqual([]);
  });

  test("n'a aucune erreur dans la console du navigateur", async ({ page }) => {
    const errors: string[] = [];
    page.on("console", (message) => {
      if (message.type() === "error") errors.push(message.text());
    });
    page.on("pageerror", (error) => errors.push(error.message));
    await page.goto("/essai-006");
    await page.waitForLoadState("networkidle");
    expect(errors).toEqual([]);
  });

  test("n'est liée depuis aucune page", async ({ page }) => {
    await page.goto("/");
    await expect(page.locator('a[href*="essai"]')).toHaveCount(0);
  });

  test("sans réglages, assetlinks.json et l'envoi de notification sont inactifs", async ({ request }) => {
    expect((await request.get("/.well-known/assetlinks.json")).status()).toBe(404);
    const push = await request.post("/api/essai-006/push", {
      data: { endpoint: "https://fcm.googleapis.com/fcm/send/x", delaySec: 0 },
    });
    expect(push.status()).toBe(503);
  });
});
