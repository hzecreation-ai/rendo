import { expect, type Page, test } from "@playwright/test";
import { readWhatsAppCode } from "./helpers/client-login";
import { runSql, uniqueMobile } from "./helpers/database";
import { LOGIN_PATH, readLoginCode, uniqueEmail, useOwnClientIp } from "./helpers/pro-login";

// Ticket 040-b : captures de P1 avant (interrupteur éteint, premier serveur) et après (connexion par WhatsApp allumée,
// troisième serveur), puis de P2 « adresse e-mail » (compte entré par WhatsApp), en français et en arabe, téléphone et
// ordinateur, puis 320 px avec la police à 200 %. Ne tournent que si `CAPTURES_DIR` est donné (dossier hors du dépôt
// Git) : `CAPTURES_DIR=… pnpm --filter @rdv/e2e exec playwright test captures-040b --project=chromium-phone
// --project=chromium-desktop --project=chromium-phone-pro-whatsapp --project=chromium-desktop-pro-whatsapp`.
const capturesDir = process.env.CAPTURES_DIR;

const series = [
  { locale: "fr", large: false },
  { locale: "ar", large: false },
  { locale: "fr", large: true },
  { locale: "ar", large: true },
] as const;

async function shoot(page: Page, name: string, large: boolean) {
  if (large) await page.addStyleTag({ content: "html { font-size: 200% !important; }" });
  await page.evaluate(() => document.fonts.ready);
  await page.screenshot({ path: `${capturesDir}/${name}.png`, fullPage: true });
}

/** P1 dans la langue et la taille de la série ; rend le préfixe des fichiers. */
async function openP1(
  page: Page,
  { locale, large }: (typeof series)[number],
  projectName: string,
  query = "",
) {
  const device = projectName.includes("phone") ? "telephone" : "ordinateur";
  await useOwnClientIp(page);
  if (large) await page.setViewportSize({ width: 320, height: 640 });
  await page.goto(`/langue?vers=${locale}&retour=${encodeURIComponent(`${LOGIN_PATH}${query}`)}`);
  await expect(page.locator("html")).toHaveAttribute("lang", locale);
  return `${locale}-${large ? "320px-200pc" : device}`;
}

const sendButton = (page: Page) => page.locator("form:visible button[value=send]");
const verifyButton = (page: Page) => page.locator("form:visible button[value=verify]");

for (const item of series) {
  const title = `${item.locale}${item.large ? ", 320 px à 200 %" : ""}`;

  test(`captures 040-b, avant : ${title}`, async ({ page }, testInfo) => {
    test.skip(!capturesDir, "captures seulement sur demande (CAPTURES_DIR)");
    test.skip(item.large && !testInfo.project.name.includes("phone"), "320 px : une seule série");
    const prefix = await openP1(page, item, testInfo.project.name);
    await shoot(page, `avant-${prefix}-p1`, item.large);
  });

  test(`captures 040-b, après : ${title} @pro-whatsapp-on`, async ({ page }, testInfo) => {
    test.skip(!capturesDir, "captures seulement sur demande (CAPTURES_DIR)");
    test.skip(item.large && !testInfo.project.name.includes("phone"), "320 px : une seule série");
    const prefix = await openP1(page, item, testInfo.project.name);
    await shoot(page, `apres-${prefix}-01-p1-email-par-defaut`, item.large);

    await page.goto(`${LOGIN_PATH}?moyen=whatsapp`);
    await expect(page.locator("#pro-login-phone")).toBeVisible();
    await shoot(page, `apres-${prefix}-02-p1-whatsapp`, item.large);

    await sendButton(page).click();
    await expect(page.locator("#pro-login-phone-error")).toBeVisible();
    await shoot(page, `apres-${prefix}-03-p1-numero-vide`, item.large);

    const phone = uniqueMobile();
    await page.locator("#pro-login-phone").fill(`0${phone.slice(4)}`);
    await sendButton(page).click();
    await expect(page.locator("#pro-login-code")).toBeVisible();
    await shoot(page, `apres-${prefix}-04-p1-code-whatsapp`, item.large);

    await page.locator("#pro-login-code").fill(await readWhatsAppCode(phone));
    await verifyButton(page).click();
    await expect(page).toHaveURL(/\/pro\/profil$/);
    await shoot(page, `apres-${prefix}-05-p2-adresse`, item.large);

    // Adresse déjà prise : message sous le champ, aucun code envoyé.
    const taken = uniqueEmail();
    runSql(
      `INSERT INTO "User" ("id", "name", "email", "emailVerified", "createdAt", "updatedAt") ` +
        `VALUES (gen_random_uuid(), '', '${taken}', true, now(), now());`,
    );
    await page.locator("#pro-profile-name").fill(item.locale === "fr" ? "Omar Kettani" : "عمر الكتاني");
    await page.locator("#pro-profile-email").fill(taken);
    await page.locator("button[value=save]").click();
    await expect(page.locator("#pro-profile-email-error")).toBeVisible();
    await shoot(page, `apres-${prefix}-06-p2-adresse-prise`, item.large);

    const email = uniqueEmail();
    await page.locator("#pro-profile-email").fill(email);
    await page.locator("button[value=save]").click();
    await expect(page.locator("#pro-profile-email-code")).toBeVisible();
    await shoot(page, `apres-${prefix}-07-p2-code-email`, item.large);

    await page.locator("#pro-profile-email-code").fill(await readLoginCode(email));
    await page.locator("button[value=verify]").click();
    await expect(page).toHaveURL(/\/pro\/creneaux$/);
  });
}
