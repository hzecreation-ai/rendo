import { randomUUID } from "node:crypto";
import { expect, type Page, test } from "@playwright/test";
import { signInAsClient } from "./helpers/client-login";
import { createBookableProfessional, createClientAppointments, uniqueMobile } from "./helpers/database";
import { useOwnClientIp } from "./helpers/pro-login";

// Ticket 027-b : captures de l'écran C7 « Mes rendez-vous » et de C4 ouvert depuis C7, pour la validation du porteur
// (français et arabe, téléphone et ordinateur, puis 320 px avec la police à 200 % ; rendez-vous chez les trois
// professionnels de démonstration A, B, C). Ne tournent que si `CAPTURES_DIR` est donné (dossier hors du dépôt Git) :
// `CAPTURES_DIR=… pnpm --filter @rdv/e2e exec playwright test captures-027b --project=chromium-phone-views-off
// --project=chromium-desktop-views-off`.
const capturesDir = process.env.CAPTURES_DIR;

async function shoot(page: Page, name: string) {
  await page.evaluate(() => document.fonts.ready);
  await page.screenshot({ path: `${capturesDir}/${name}.png`, fullPage: true });
}

const HOUR_MS = 3_600_000;
const DAY_MS = 24 * HOUR_MS;

/** Minuit (heure du Maroc, GMT) dans `days` jours, plus `hours` heures. */
function dayAt(days: number, hours: number): Date {
  return new Date(Math.floor(Date.now() / DAY_MS) * DAY_MS + days * DAY_MS + hours * HOUR_MS);
}

test.describe("captures du ticket 027-b @client-account-on", () => {
  test.skip(!capturesDir, "captures seulement sur demande (CAPTURES_DIR)");

  const series = [
    { locale: "fr", large: false },
    { locale: "ar", large: false },
    { locale: "fr", large: true },
    { locale: "ar", large: true },
  ] as const;

  for (const [index, { locale, large }] of series.entries()) {
    test(`${locale}${large ? ", 320 px à 200 %" : ""}`, async ({ page, baseURL }, testInfo) => {
      const device = testInfo.project.name.includes("phone") ? "telephone" : "ordinateur";
      test.skip(large && device === "ordinateur", "320 px : une seule série suffit");
      const prefix = `${locale}-${large ? "320px-200pc" : device}`;
      // Jours propres à chaque série (les professionnels de démonstration n'acceptent pas deux rendez-vous à la même
      // heure), heures libres dans leur agenda de démonstration.
      const base = 10 + index * 7 + (device === "ordinateur" ? 3 : 0);
      const nadia = `c7-${randomUUID().slice(0, 8)}`;
      createBookableProfessional({
        slug: nadia,
        displayName: "Nadia Tazi",
        profession: "Coach en prise de parole",
        theme: "CLAY",
        ranges: [],
      });
      await useOwnClientIp(page);
      const phone = uniqueMobile();
      const [, karimId, yasmineId, salmaId] = createClientAppointments([
        { slug: nadia, phoneE164: phone, startsAt: new Date(Date.now() - 10 * 60_000), mode: "VIDEO" },
        {
          slug: "demo-karim",
          phoneE164: phone,
          startsAt: dayAt(base, 8),
          mode: "IN_PERSON",
          status: "CONFIRMED",
        },
        { slug: "demo-yasmine", phoneE164: phone, startsAt: dayAt(base + 1, 16.5), mode: "VIDEO" },
        { slug: "demo-salma", phoneE164: phone, startsAt: dayAt(base + 2, 12), mode: "VIDEO" },
        {
          slug: "demo-karim",
          phoneE164: phone,
          startsAt: dayAt(base + 3, 20.25),
          mode: "IN_PERSON",
          status: "CANCELLED",
          cancelledBy: "PROFESSIONAL",
        },
        {
          slug: "demo-salma",
          phoneE164: phone,
          startsAt: dayAt(-base, 16),
          mode: "VIDEO",
          status: "CONFIRMED",
        },
        {
          slug: "demo-yasmine",
          phoneE164: phone,
          startsAt: dayAt(-base - 4, 8),
          mode: "IN_PERSON",
          status: "CANCELLED",
          cancelledBy: "CLIENT",
        },
      ]);
      await signInAsClient(page, phone);
      await page.context().addCookies([{ name: "NEXT_LOCALE", value: locale, url: baseURL ?? "" }]);
      if (large) await page.setViewportSize({ width: 320, height: 640 });
      const enlarge = () =>
        large ? page.addStyleTag({ content: "html { font-size: 200% !important; }" }) : Promise.resolve();

      await page.goto("/mes-rendez-vous");
      await enlarge();
      await shoot(page, `c7-${prefix}-1-liste`);

      // C4 ouvert depuis la liste, dans le thème de chaque professionnel de démonstration (A, B, C).
      for (const [name, id] of [
        ["argile", salmaId],
        ["nuit-et-safran", karimId],
        ["encre", yasmineId],
      ] as const) {
        if (large && name !== "nuit-et-safran") continue;
        await page.locator(`[data-appointment-id="${id}"]`).click();
        await expect(page).toHaveURL(`/mes-rendez-vous/${id}`);
        await enlarge();
        await shoot(page, `c7-${prefix}-2-c4-${name}`);
        await page.goto("/mes-rendez-vous");
      }

      if (!large) {
        // État vide : un autre compte, sans aucun rendez-vous.
        await page.context().clearCookies();
        await signInAsClient(page, uniqueMobile());
        await page.context().addCookies([{ name: "NEXT_LOCALE", value: locale, url: baseURL ?? "" }]);
        await page.goto("/mes-rendez-vous");
        await shoot(page, `c7-${prefix}-3-vide`);
      }
    });
  }
});
