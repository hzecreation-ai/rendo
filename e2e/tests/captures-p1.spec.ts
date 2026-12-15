import path from "node:path";
import { expect, test } from "@playwright/test";
import { LOGIN_PATH, readLoginCode, requestCode, uniqueEmail, useOwnClientIp } from "./helpers/pro-login";

// Captures de l'écran P1 pour le porteur (ticket 008) : seulement si `CAPTURES_DIR` est posée, avec Chromium
// (téléphone et ordinateur), en français et en arabe. Les images restent hors du dépôt.
const capturesDirectory = process.env.CAPTURES_DIR;

for (const locale of ["fr", "ar"] as const) {
  test(`captures de P1 en ${locale}`, async ({ page, browserName }, testInfo) => {
    test.skip(
      !capturesDirectory || browserName !== "chromium",
      "captures demandées seulement avec CAPTURES_DIR",
    );
    const device = testInfo.project.name.endsWith("phone") ? "telephone" : "ordinateur";
    const shot = (name: string) =>
      page.screenshot({
        path: path.join(capturesDirectory ?? "", `p1-${locale}-${device}-${name}.png`),
        fullPage: true,
      });
    const labels =
      locale === "fr"
        ? { send: "Recevoir un code par e-mail", code: "Code à 6 chiffres", validate: "Continuer" }
        : { send: "تلقي رمز عبر البريد الإلكتروني", code: "الرمز المكوّن من 6 أرقام", validate: "متابعة" };

    await useOwnClientIp(page);
    await page.goto(`/langue?vers=${locale}&retour=${encodeURIComponent(LOGIN_PATH)}`);
    await expect(page.locator("html")).toHaveAttribute("lang", locale);
    await shot("1-adresse");

    await page.getByRole("button", { name: labels.send }).click();
    await expect(page.locator("main [aria-invalid=true]")).toBeVisible();
    await shot("2-adresse-vide");

    const email = `nadia.tazi.${uniqueEmail()}`;
    await requestCode(page, email, labels.send);
    const code = await readLoginCode(email);
    await expect(page.getByLabel(labels.code)).toBeFocused();
    await shot("3-code");

    await page.getByLabel(labels.code).fill(code === "000000" ? "111111" : "000000");
    await page.getByRole("button", { name: labels.validate }).click();
    await expect(page.locator("main [aria-invalid=true]")).toBeVisible();
    await shot("4-code-faux");
  });
}
