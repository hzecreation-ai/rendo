import path from "node:path";
import { expect, test } from "@playwright/test";
import { LOGIN_PATH, useOwnClientIp } from "./helpers/pro-login";

// Captures de P1 avec « Continuer avec Google » pour le porteur (ticket 013) : seulement si `CAPTURES_DIR` est posée,
// avec Chromium (téléphone et ordinateur), en français et en arabe. Les images restent hors du dépôt. La page de Google
// est interceptée : rien ne part chez Google (clés factices).
const capturesDirectory = process.env.CAPTURES_DIR;

for (const locale of ["fr", "ar"] as const) {
  test(`captures de P1 avec Google en ${locale}`, async ({ page, browserName }, testInfo) => {
    test.skip(
      !capturesDirectory || browserName !== "chromium",
      "captures demandées seulement avec CAPTURES_DIR",
    );
    const device = testInfo.project.name.endsWith("phone") ? "telephone" : "ordinateur";
    const shot = (name: string) =>
      page.screenshot({
        path: path.join(capturesDirectory ?? "", `013-p1-${locale}-${device}-${name}.png`),
        fullPage: true,
      });
    const google = locale === "fr" ? "Continuer avec Google" : "المتابعة باستخدام Google";

    let state: string | null = null;
    await page.route("https://accounts.google.com/**", async (route) => {
      state = new URL(route.request().url()).searchParams.get("state");
      await route.fulfill({ status: 200, contentType: "text/html", body: "<title>Google simulé</title>" });
    });

    await useOwnClientIp(page);
    await page.goto(`/langue?vers=${locale}&retour=${encodeURIComponent(LOGIN_PATH)}`);
    await expect(page.locator("html")).toHaveAttribute("lang", locale);
    await expect(page.getByRole("button", { name: google, exact: true })).toBeVisible();
    await shot("1-google");

    await page.getByRole("button", { name: google, exact: true }).click();
    await expect.poll(() => state).not.toBeNull();
    await page.goto(`/api/auth/callback/google?error=access_denied&state=${state}`);
    await expect(page.locator("main").getByRole("alert")).toBeVisible();
    await shot("2-refus-chez-google");
  });
}
