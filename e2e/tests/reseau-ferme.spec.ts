import { expect, test } from "@playwright/test";

// BUG-045 : aucun test ne peut sortir vers un vrai service (`proxy` de `playwright.config.ts`). Sans ce réglage, ces
// adresses répondraient : le test échouerait. Même contrôle dans un contexte ouvert par le test lui-même.

const OUTSIDE = "https://example.com/";

test("réseau fermé : la page du test et un contexte ouvert à la main n'atteignent que le site", async ({
  page,
  browser,
  baseURL,
}) => {
  expect((await page.goto("/"))?.status()).toBe(200);
  await expect(page.goto(OUTSIDE)).rejects.toThrow();

  const context = await browser.newContext({ baseURL, javaScriptEnabled: false });
  try {
    const other = await context.newPage();
    expect((await other.goto("/"))?.status()).toBe(200);
    await expect(other.goto(OUTSIDE)).rejects.toThrow();
    await expect(context.request.get(OUTSIDE)).rejects.toThrow();
  } finally {
    await context.close();
  }
});
