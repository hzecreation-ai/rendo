import { randomUUID } from "node:crypto";
import { expect, test } from "@playwright/test";
import { createBookableProfessional, runSql, uniqueMobile } from "./helpers/database";
import { useOwnClientIp } from "./helpers/pro-login";
import { enlargeText } from "./support/page-checks";

// BUG-035 : captures avant/après pour la validation du porteur : la phrase des rappels de C3, en cadrage serré, en
// français et en arabe. Ne tournent que si `CAPTURES_DIR` est donné (dossier hors du dépôt) : `CAPTURES_DIR=… pnpm
// --filter @rdv/e2e exec playwright test captures-bug035 --project=chromium-phone --project=webkit-phone
// --project=chromium-desktop`. Numéro fixe : deux séries se comparent au pixel près.
const capturesDir = process.env.CAPTURES_DIR;

test.describe("captures du BUG-035", () => {
  test.skip(!capturesDir, "captures seulement sur demande (CAPTURES_DIR)");
  test.describe.configure({ timeout: 120_000 });

  for (const locale of ["fr", "ar"] as const) {
    test(locale, async ({ page, baseURL, isMobile, browserName }) => {
      await useOwnClientIp(page);
      await page.context().addCookies([{ name: "NEXT_LOCALE", value: locale, url: baseURL! }]);
      const slug = `e2e-bug035-${randomUUID().slice(0, 8)}`;
      createBookableProfessional({
        slug,
        displayName: "Nadia Tazi",
        ranges: [0, 1, 2, 3, 4, 5, 6].map((weekday) => ({
          weekday,
          start: "09:00",
          end: "12:00",
          mode: "VIDEO" as const,
        })),
      });
      const day = new Date(Date.now() + 3 * 86_400_000).toISOString().slice(0, 10);
      await page.goto(`/${slug}/reserver?creneau=${day}T09:00Z`);
      await expect(page.locator("main form[data-hydrated]")).toBeAttached();
      await page.locator('main input[autocomplete="name"]').fill("Salma");
      await page.locator('main input[type="tel"]').fill(uniqueMobile());
      await page.locator("main button[type=submit]").click();
      await expect(page).toHaveURL(`/${slug}/merci`, { timeout: 15_000 });
      const professional = `(SELECT "id" FROM "Professional" WHERE "slug" = '${slug}')`;
      runSql(`UPDATE "Client" SET "phoneE164" = '+212612345678' WHERE "professionalId" = ${professional};`);
      const reminder = page.locator("main p", { has: page.locator("bdi[dir=ltr]") });
      const shoot = async (name: string) => {
        await page.evaluate(() => document.fonts.ready);
        await reminder.screenshot({ path: `${capturesDir}/c3-${locale}-${browserName}-${name}.png` });
      };
      if (isMobile) {
        await page.setViewportSize({ width: 320, height: 1200 });
        await page.reload();
        await shoot("320");
        await enlargeText(page);
        await shoot("320-200pc");
        return;
      }
      // Ordinateur : l'endroit où la ligne se coupe dépend de la police du thème et de la phrase (un ou deux rappels).
      for (const theme of ["CLAY", "NIGHT_SAFFRON", "INK"]) {
        runSql(`UPDATE "Professional" SET "theme" = '${theme}' WHERE "slug" = '${slug}';`);
        for (const status of ["PLANNED", "SKIPPED"]) {
          runSql(
            `UPDATE "Reminder" SET "status" = '${status}' WHERE "kind" = 'DAY_BEFORE' AND "appointmentId" IN ` +
              `(SELECT "id" FROM "Appointment" WHERE "professionalId" = ${professional});`,
          );
          await page.reload();
          await shoot(`ordinateur-${theme}-${status === "PLANNED" ? "deux-rappels" : "un-rappel"}`);
        }
      }
    });
  }
});
