import { expect, type Page, test } from "@playwright/test";
import { readWhatsAppCode } from "./helpers/client-login";
import { fillCodesCap } from "./helpers/codes-cap";
import { createProfessionalProfile, uniqueMobile } from "./helpers/database";
import { signIn, useOwnClientIp } from "./helpers/pro-login";

// Ticket 040-a : captures de P2 avant (interrupteur éteint, premier serveur) et après (preuve du numéro allumée,
// troisième serveur ; codes suspendus, quatrième), en français et en arabe, téléphone et ordinateur, puis 320 px avec la
// police à 200 %. Ne tournent que si `CAPTURES_DIR` est donné (dossier hors du dépôt Git) :
// `CAPTURES_DIR=… pnpm --filter @rdv/e2e exec playwright test captures-040a --project=chromium-phone
// --project=chromium-desktop --project=chromium-phone-pro-whatsapp --project=chromium-desktop-pro-whatsapp
// --project=chromium-phone-codes-paused --project=chromium-desktop-codes-paused`.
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

/** Connexion, puis la langue et la taille de la série ; rend l'adresse du compte et le préfixe des fichiers. */
async function prepare(
  page: Page,
  baseURL: string | undefined,
  { locale, large }: (typeof series)[number],
  projectName: string,
) {
  const device = projectName.includes("phone") ? "telephone" : "ordinateur";
  await useOwnClientIp(page);
  const email = await signIn(page);
  if (large) await page.setViewportSize({ width: 320, height: 640 });
  await page.context().addCookies([{ name: "NEXT_LOCALE", value: locale, url: baseURL ?? "" }]);
  await page.reload();
  return { email, prefix: `${locale}-${large ? "320px-200pc" : device}` };
}

const continueButton = (page: Page) => page.locator("button[value=save], button[value=verify]").first();

for (const item of series) {
  const title = `${item.locale}${item.large ? ", 320 px à 200 %" : ""}`;

  test(`captures 040-a, avant : ${title}`, async ({ page, baseURL }, testInfo) => {
    test.skip(!capturesDir, "captures seulement sur demande (CAPTURES_DIR)");
    test.skip(item.large && !testInfo.project.name.includes("phone"), "320 px : une seule série");
    const { prefix } = await prepare(page, baseURL, item, testInfo.project.name);
    await shoot(page, `avant-${prefix}-p2`, item.large);
  });

  test(`captures 040-a, après : ${title} @pro-whatsapp-on`, async ({ page, baseURL }, testInfo) => {
    test.skip(!capturesDir, "captures seulement sur demande (CAPTURES_DIR)");
    test.skip(item.large && !testInfo.project.name.includes("phone"), "320 px : une seule série");
    const { prefix } = await prepare(page, baseURL, item, testInfo.project.name);
    await shoot(page, `apres-${prefix}-01-p2-premier-temps`, item.large);

    const phone = uniqueMobile();
    await page.locator("#pro-profile-name").fill(item.locale === "fr" ? "Nadia Tazi" : "نادية التازي");
    await page.locator("#pro-profile-phone").fill(`0${phone.slice(4)}`);
    await continueButton(page).click();
    await expect(page.locator("#pro-profile-code")).toBeVisible();
    await shoot(page, `apres-${prefix}-02-p2-code`, item.large);

    await page.locator("#pro-profile-code").fill(await readWhatsAppCode(phone));
    await continueButton(page).click();
    await expect(page).toHaveURL(/\/pro\/creneaux$/);
    await page.goto("/pro/profil?depuis=creneaux");
    await shoot(page, `apres-${prefix}-03-p2-numero-verifie`, item.large);
  });

  test(`captures 040-a, compte à numéro déclaré : ${title} @pro-whatsapp-on`, async ({
    page,
    baseURL,
  }, testInfo) => {
    test.skip(!capturesDir, "captures seulement sur demande (CAPTURES_DIR)");
    test.skip(item.large && !testInfo.project.name.includes("phone"), "320 px : une seule série");
    const { email, prefix } = await prepare(page, baseURL, item, testInfo.project.name);
    const phone = uniqueMobile();
    createProfessionalProfile(email, "INK", `e2e-${phone.slice(1)}`, phone, item.locale);
    await page.goto("/pro/clients");
    await expect(page).toHaveURL(/\/pro\/profil\?retour=/);
    await shoot(page, `apres-${prefix}-04-p2-une-seule-fois`, item.large);
  });

  test(`captures 040-a, codes suspendus : ${title} @pro-codes-paused`, async ({
    page,
    baseURL,
  }, testInfo) => {
    test.skip(!capturesDir, "captures seulement sur demande (CAPTURES_DIR)");
    test.skip(item.large && !testInfo.project.name.includes("phone"), "320 px : une seule série");
    fillCodesCap();
    const { prefix } = await prepare(page, baseURL, item, testInfo.project.name);
    await page.locator("#pro-profile-name").fill(item.locale === "fr" ? "Nadia Tazi" : "نادية التازي");
    await page.locator("#pro-profile-phone").fill(`0${uniqueMobile().slice(4)}`);
    await continueButton(page).click();
    await expect(page.locator("a[href='/pro/creneaux']")).toBeVisible();
    await shoot(page, `apres-${prefix}-05-p2-codes-suspendus`, item.large);
  });
}
