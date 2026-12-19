import { randomUUID } from "node:crypto";
import { mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { expect, type Page, test } from "@playwright/test";
import { readWhatsAppCode } from "./helpers/client-login";
import {
  createBookableProfessional,
  createClientAppointments,
  runSql,
  uniqueMobile,
} from "./helpers/database";
import { readLoginCode, useOwnClientIp } from "./helpers/pro-login";

// Ticket 027-d : captures de C6 par e-mail, de C7 sans numéro et du sous-écran « Ajouter votre numéro WhatsApp »,
// pour la validation du porteur (français et arabe, téléphone et ordinateur, puis 320 px avec la police à 200 %). Ne
// tournent que si `CAPTURES_DIR` est donné (dossier hors du dépôt Git) :
// `CAPTURES_DIR=… pnpm --filter @rdv/e2e exec playwright test captures-027d --project=chromium-phone-views-off
// --project=chromium-desktop-views-off`.
const capturesDir = process.env.CAPTURES_DIR;

async function shoot(page: Page, name: string, large: boolean) {
  if (large) await page.addStyleTag({ content: "html { font-size: 200% !important; }" });
  await page.evaluate(() => document.fonts.ready);
  await page.screenshot({ path: `${capturesDir}/${name}.png`, fullPage: true });
}

/** Le bouton plein visible du formulaire montré (« Recevoir un code… », « Continuer »). */
const visibleSubmit = (page: Page, intent: string) => page.locator(`button[value=${intent}]:visible`).first();

test.describe("captures du ticket 027-d @client-account-on", () => {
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
      const prefix = `${locale}-${large ? "320px-200pc" : device}`;
      if (large) await page.setViewportSize({ width: 320, height: 640 });
      await page.context().addCookies([{ name: "NEXT_LOCALE", value: locale, url: baseURL ?? "" }]);
      await useOwnClientIp(page);

      // C6 : arrivée (WhatsApp), puis bascule vers l'e-mail (1c).
      await page.goto("/connexion");
      await page.locator("#c6-phone").fill("+212 6 12 34 56 78");
      await page
        .getByRole("button", {
          name:
            locale === "fr"
              ? "Recevoir plutôt un code par e-mail"
              : "تلقي رمز عبر البريد الإلكتروني بدلًا من ذلك",
        })
        .click();
      await expect(page.locator("#c6-email")).toBeFocused();
      await shoot(page, `${prefix}-01-c6-email`, large);

      // C6, encadré « pas de WhatsApp » (4g) : le lien vers l'e-mail reste sous le bouton.
      const noWhatsApp = uniqueMobile();
      const directory = process.env.E2E_WHATSAPP_OUTBOX_DIR ?? "";
      mkdirSync(directory, { recursive: true });
      writeFileSync(path.join(directory, `${noWhatsApp.replace(/[^0-9]/g, "")}.fail`), "NOT_ON_WHATSAPP");
      await page.goto("/connexion");
      await page.locator("#c6-phone").fill(noWhatsApp);
      await visibleSubmit(page, "send").click();
      // L'encadré lui-même (texte du PO), et plus aucun « Envoi du code… » : la capture montre l'état final.
      await expect(
        page.getByRole("alert").filter({
          hasText:
            locale === "fr"
              ? "Ce numéro ne semble pas avoir WhatsApp."
              : "يبدو أن هذا الرقم لا يستعمل واتساب.",
        }),
      ).toBeVisible();
      await expect(page.locator("button[aria-busy=true], button[aria-disabled=true]:visible")).toHaveCount(0);
      await expect(visibleSubmit(page, "send")).toBeEnabled();
      await shoot(page, `${prefix}-02-c6-pas-de-whatsapp`, large);

      // C6, second temps par e-mail (1d), adresse longue.
      const email = `salma.idrissi.${randomUUID().slice(0, 8)}@example.com`;
      await page.goto("/connexion?moyen=email");
      await page.locator("#c6-email").fill(email);
      await visibleSubmit(page, "send").click();
      await expect(page.locator("#c6-email-code")).toBeVisible();
      await shoot(page, `${prefix}-03-c6-code-email`, large);

      // C7 sans numéro (1b, 7f).
      await page.locator("#c6-email-code").fill(await readLoginCode(email));
      await visibleSubmit(page, "verify").click();
      await expect(page).toHaveURL(/\/mes-rendez-vous$/);
      await shoot(page, `${prefix}-04-c7-sans-numero`, large);

      // Sous-écran : numéro pris (2d), saisie (2a), code (2b).
      const taken = uniqueMobile();
      runSql(
        `INSERT INTO "User" ("id", "name", "email", "emailVerified", "phoneNumber", "phoneNumberVerified", "createdAt", "updatedAt") ` +
          `VALUES (gen_random_uuid(), '', 'autre-${randomUUID()}@example.com', true, '${taken}', true, now(), now());`,
      );
      await page.goto("/mes-rendez-vous/ajouter-numero");
      await shoot(page, `${prefix}-05-ajouter-numero`, large);
      await page.locator("#c7-add-phone-phone").fill(taken);
      await visibleSubmit(page, "send").click();
      await expect(page.locator("#c7-add-phone-phone")).toHaveAttribute("aria-invalid", "true");
      await shoot(page, `${prefix}-06-numero-pris`, large);

      const phone = uniqueMobile();
      const slug = `c7d-${randomUUID().slice(0, 8)}`;
      createBookableProfessional({
        slug,
        displayName: "Nadia Tazi",
        profession: "Coach en prise de parole",
        theme: "CLAY",
        ranges: [],
      });
      createClientAppointments([
        { slug, phoneE164: phone, startsAt: new Date(Date.now() + 3 * 86_400_000), mode: "VIDEO" },
      ]);
      await page.locator("#c7-add-phone-phone").fill(phone);
      await visibleSubmit(page, "send").click();
      await expect(page.locator("#c7-add-phone-code")).toBeVisible();
      await shoot(page, `${prefix}-07-ajouter-numero-code`, large);

      // Retour à C7 avec le message vert (2c).
      await page.locator("#c7-add-phone-code").fill(await readWhatsAppCode(phone));
      await visibleSubmit(page, "verify").click();
      await expect(page).toHaveURL(/fait=numero/);
      await expect(page.getByRole("status").first()).toBeVisible();
      await shoot(page, `${prefix}-08-c7-numero-ajoute`, large);
    });
  }
});
