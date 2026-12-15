import { expect, test } from "@playwright/test";
import { runSql } from "./helpers/database";
import { signIn, useOwnClientIp } from "./helpers/pro-login";

// Ticket 008, CA1 : session de 60 jours GLISSANTS. Une session ouverte il y a plus d'un jour est prolongée
// à la visite suivante d'une page de l'espace (relais `src/proxy.ts`) : nouveau cookie, nouvelle échéance.

test("une session de plus d'un jour est prolongée de 60 jours à la visite suivante", async ({ page }) => {
  await useOwnClientIp(page);
  const email = await signIn(page);

  // Session toute neuve : rien à prolonger, aucun nouveau cookie.
  const fresh = await page.goto("/pro/profil");
  expect((await fresh?.allHeaders())?.["set-cookie"] ?? "").not.toContain("session_token");

  // Session ouverte il y a deux jours (échéance à 58 jours).
  runSql(
    `UPDATE "Session" SET "expiresAt" = now() + interval '58 days' ` +
      `WHERE "userId" = (SELECT "id" FROM "User" WHERE "email" = '${email}');`,
  );
  const response = await page.goto("/pro/profil");
  const setCookie = (await response?.allHeaders())?.["set-cookie"] ?? "";
  expect(setCookie).toContain("rendo.session_token=");
  expect(setCookie).toContain(`Max-Age=${60 * 24 * 3600}`);
  await expect(page.getByRole("heading", { level: 1, name: "Votre profil" })).toBeVisible();
});
