import { randomUUID } from "node:crypto";
import { expect, type Page, test } from "@playwright/test";
import { signInAsClient } from "./helpers/client-login";
import { runSql, uniqueMobile } from "./helpers/database";
import { readLoginCode, useOwnClientIp } from "./helpers/pro-login";

// Ticket 027-e : captures de l'ajout de l'adresse e-mail depuis C7, pour la validation du porteur (français et arabe,
// téléphone et ordinateur, puis 320 px avec la police à 200 %). Ne tournent que si `CAPTURES_DIR` est donné (dossier
// hors du dépôt Git) : `CAPTURES_DIR=… pnpm --filter @rdv/e2e exec playwright test captures-027e
// --project=chromium-phone-views-off --project=chromium-desktop-views-off`.
const capturesDir = process.env.CAPTURES_DIR;

const LABELS = {
  fr: { send: "Recevoir un code par e-mail", submit: "Continuer" },
  ar: { send: "تلقي رمز عبر البريد الإلكتروني", submit: "متابعة" },
} as const;

async function shoot(page: Page, name: string, large: boolean) {
  if (large) await page.addStyleTag({ content: "html { font-size: 200% !important; }" });
  await page.evaluate(() => document.fonts.ready);
  await page.screenshot({ path: `${capturesDir}/${name}.png`, fullPage: true });
}

test.describe("captures du ticket 027-e @client-account-on", () => {
  test.skip(!capturesDir, "captures seulement sur demande (CAPTURES_DIR)");

  const series = [
    { locale: "fr", large: false },
    { locale: "ar", large: false },
    { locale: "fr", large: true },
    { locale: "ar", large: true },
  ] as const;

  for (const { locale, large } of series) {
    test(`${locale}${large ? ", 320 px à 200 %" : ""}`, async ({ page, baseURL }, testInfo) => {
      const device = testInfo.project.name.includes("phone") ? "telephone" : "ordinateur";
      test.skip(large && device === "ordinateur", "320 px : une seule série suffit");
      if (large) await page.setViewportSize({ width: 320, height: 720 });
      const prefix = `${locale}-${large ? "320px-200pc" : device}`;
      await useOwnClientIp(page);
      await signInAsClient(page, uniqueMobile());
      await page.context().addCookies([{ name: "NEXT_LOCALE", value: locale, url: baseURL ?? "" }]);

      await page.goto("/mes-rendez-vous");
      await shoot(page, `${prefix}-1-c7-ligne-ajouter`, large);

      await page.goto("/mes-rendez-vous/ajouter-adresse");
      await shoot(page, `${prefix}-2-adresse`, large);

      const taken = `pris-${randomUUID()}@example.com`;
      runSql(
        `INSERT INTO "User" ("id", "name", "email", "emailVerified", "createdAt", "updatedAt") ` +
          `VALUES (gen_random_uuid(), '', '${taken}', true, now(), now());`,
      );
      await page.getByRole("textbox").fill(taken);
      await page.getByRole("button", { name: LABELS[locale].send }).click();
      await expect(page.locator("[aria-invalid=true]")).toBeVisible();
      await shoot(page, `${prefix}-3-adresse-prise`, large);

      const email = `amine.chraibi-${randomUUID().slice(0, 8)}@example.com`;
      await page.getByRole("textbox").fill(email);
      await page.getByRole("button", { name: LABELS[locale].send }).click();
      await expect(page.locator("[data-sent-to]")).toBeVisible();
      await shoot(page, `${prefix}-4-code`, large);

      await page.getByRole("textbox").fill(await readLoginCode(email));
      await page.getByRole("button", { name: LABELS[locale].submit }).click();
      await expect(page).toHaveURL(/fait=adresse$/);
      await shoot(page, `${prefix}-5-retour-c7`, large);
    });
  }
});
