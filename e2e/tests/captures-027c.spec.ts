import { randomUUID } from "node:crypto";
import { expect, type Page, test } from "@playwright/test";
import { signInAsClient } from "./helpers/client-login";
import { addAppointments, createBookableProfessional, uniqueMobile } from "./helpers/database";
import { useOwnClientIp } from "./helpers/pro-login";

// Ticket 027-c : captures de « Supprimer mon compte » sur C7 pour la validation du porteur (bouton, encadré, envoi en
// cours, erreur hors ligne, page « Votre compte est supprimé »), en français et en arabe, sur téléphone et sur
// ordinateur, puis 320 px avec la police à 200 %. Demandent C7 (ticket 027-b) avec le point d'entrée branché.
// Ne tournent que si `CAPTURES_DIR` est donné (dossier hors du dépôt Git) : `CAPTURES_DIR=… pnpm --filter @rdv/e2e
// exec playwright test captures-027c --project=chromium-phone-views-off --project=chromium-desktop-views-off`.
const capturesDir = process.env.CAPTURES_DIR;

async function shoot(page: Page, name: string) {
  await page.evaluate(() => document.fonts.ready);
  await page.screenshot({ path: `${capturesDir}/${name}.png`, fullPage: true });
}

const TRIGGER = { fr: "Supprimer mon compte", ar: "حذف حسابي" };
const YES = { fr: "Oui, supprimer mon compte", ar: "نعم، حذف حسابي" };

test.describe("captures du ticket 027-c @client-account-on", () => {
  test.skip(!capturesDir, "captures seulement sur demande (CAPTURES_DIR)");

  for (const locale of ["fr", "ar"] as const) {
    for (const large of [false, true]) {
      test(`${locale}${large ? ", 320 px à 200 %" : ""}`, async ({ page, baseURL }, testInfo) => {
        const device = testInfo.project.name.includes("phone") ? "telephone" : "ordinateur";
        test.skip(large && device === "ordinateur", "320 px : une seule série suffit");
        const prefix = `c7-suppression-${locale}-${large ? "320px-200pc" : device}`;
        await useOwnClientIp(page);

        const phone = uniqueMobile();
        for (const [index, name] of ["Nadia Tazi", "Karim Alaoui"].entries()) {
          const slug = `capture-027c-${randomUUID().slice(0, 8)}`;
          createBookableProfessional({ slug, displayName: name, ranges: [] });
          addAppointments(`${slug}@example.com`, [
            {
              name: "Salma Bennani",
              phone,
              startsAt: new Date(Date.UTC(2031, 2, 3 + index, 10)),
              mode: index === 0 ? "VIDEO" : "IN_PERSON",
            },
          ]);
        }
        await signInAsClient(page, phone);
        await page.context().addCookies([{ name: "NEXT_LOCALE", value: locale, url: baseURL ?? "" }]);
        if (large) await page.setViewportSize({ width: 320, height: 640 });
        const enlarge = () =>
          large ? page.addStyleTag({ content: "html { font-size: 200% !important; }" }) : Promise.resolve();

        await page.goto("/mes-rendez-vous");
        await enlarge();
        await shoot(page, `${prefix}-1-bouton`);

        await page.getByRole("link", { name: TRIGGER[locale] }).click();
        await expect(page.locator("[data-client-delete-confirm]")).toBeVisible();
        await shoot(page, `${prefix}-2-encadre`);

        await page.context().setOffline(true);
        await page.getByRole("button", { name: YES[locale] }).click();
        await expect(page.locator("[data-client-delete-confirm] [role=alert]")).toBeVisible();
        await shoot(page, `${prefix}-3-erreur-hors-ligne`);
        await page.context().setOffline(false);

        // Envoi retenu un instant, pour voir « Suppression… ».
        let release: () => void = () => {};
        const held = new Promise<void>((resolve) => (release = resolve));
        await page.route("**/mes-rendez-vous**", async (route) => {
          if (route.request().method() === "POST") await held;
          await route.continue();
        });
        await page.getByRole("button", { name: YES[locale] }).click();
        await expect(page.locator("[data-client-delete-confirm][aria-busy=true]")).toBeVisible();
        await shoot(page, `${prefix}-4-en-cours`);
        release();

        await expect(page).toHaveURL(/\/compte-supprime$/);
        await enlarge();
        await shoot(page, `${prefix}-5-compte-supprime`);
      });
    }
  }
});
