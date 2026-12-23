import { randomUUID } from "node:crypto";
import { expect, type Page, test } from "@playwright/test";
import {
  CLIENT_LOGIN_PATH,
  readWhatsAppCode,
  sendWhatsAppStatus,
  signInAsClient,
} from "./helpers/client-login";
import { type ProfessionalTheme, createProfessionalProfile, runSql, uniqueMobile } from "./helpers/database";
import { readLoginCode, signIn, uniqueEmail, useOwnClientIp } from "./helpers/pro-login";

// Ticket 056, CA11 : captures pour la validation du porteur.
// A. Encadré « numéro sans WhatsApp » après coup sur P2, P9 et C7 (fr et ar, téléphone) : « avant » = l'écran du code
//    tel qu'il restait sur `develop` (aucun encadré, même après le statut de Meta), « après » = l'encadré.
// B. Second temps « code e-mail » de P2, C6 et C7 (fr et ar ; 320 px police normale, 320 px à 200 %, ordinateur),
//    6 chiffres tapés : « avant » = l'ancien espacement du formulaire commun (`min(0.3em,1.5vw)`) remis par une règle
//    injectée (C6, C7 ; P2 avait déjà celui de `CodeField`), « après » = l'espacement de `CodeField`.
// Ne tournent que si `CAPTURES_DIR` est donné (dossier hors du dépôt Git) :
// `CAPTURES_DIR=… pnpm --filter @rdv/e2e exec playwright test captures-056 --project=chromium-phone-pro-whatsapp
// --project=chromium-desktop-pro-whatsapp --project=chromium-phone-views-off --project=chromium-desktop-views-off`.
const capturesDir = process.env.CAPTURES_DIR;

const LOCALES = ["fr", "ar"] as const;
type Locale = (typeof LOCALES)[number];

const T = {
  fr: {
    name: "Votre nom",
    phone: "Votre numéro WhatsApp",
    continue: "Continuer",
    change: "Changer de numéro",
    newPhone: "Votre nouveau numéro WhatsApp",
    sendWhatsApp: "Recevoir un code sur WhatsApp",
    email: "Votre adresse e-mail",
    sendEmail: "Recevoir un code par e-mail",
    code: "Code à 6 chiffres",
  },
  ar: {
    name: "اسمكم",
    phone: "رقمكم على واتساب",
    continue: "متابعة",
    change: "تغيير الرقم",
    newPhone: "رقمكم الجديد على واتساب",
    sendWhatsApp: "تلقي رمز على واتساب",
    email: "بريدكم الإلكتروني",
    sendEmail: "تلقي رمز عبر البريد الإلكتروني",
    code: "الرمز المكوّن من 6 أرقام",
  },
} as const;

/** Ancien espacement des chiffres du formulaire commun (ticket 055), remis pour la capture « avant ». */
const OLD_SPACING = "input[autocomplete='one-time-code'] { letter-spacing: min(0.3em, 1.5vw) !important; }";

async function shoot(page: Page, name: string) {
  await page.evaluate(() => document.fonts.ready);
  await page.screenshot({ path: `${capturesDir}/${name}.png`, fullPage: true });
}

async function useLocale(page: Page, locale: Locale, baseURL: string | undefined) {
  await page.context().addCookies([{ name: "NEXT_LOCALE", value: locale, url: baseURL ?? "" }]);
}

const deviceOf = (projectName: string) => (projectName.includes("phone") ? "telephone" : "ordinateur");

/** « Avant » (sans encadré), statut 131026, puis « après » (encadré). */
async function shootDeliveryBox(page: Page, phone: string, name: string) {
  await shoot(page, `${name}-avant`);
  await sendWhatsAppStatus(page.request, phone, "failed", 131026);
  await expect(page.locator("main").getByRole("alert")).toBeVisible({ timeout: 8_000 });
  await shoot(page, `${name}-apres`);
}

test.describe("captures du ticket 056, A (P2 et P9) @pro-whatsapp-on", () => {
  test.skip(!capturesDir, "captures seulement sur demande (CAPTURES_DIR)");
  test.describe.configure({ timeout: 120_000 });

  for (const locale of LOCALES) {
    test(`P2, ${locale}`, async ({ page, baseURL }, testInfo) => {
      test.skip(deviceOf(testInfo.project.name) === "ordinateur", "téléphone seulement");
      await useOwnClientIp(page);
      await signIn(page);
      await useLocale(page, locale, baseURL);
      await page.reload();
      const phone = uniqueMobile();
      await page.getByLabel(T[locale].name, { exact: true }).fill("Nadia Tazi");
      await page.getByLabel(T[locale].phone).fill(`0${phone.slice(4)}`);
      await page.getByRole("button", { name: T[locale].continue }).click();
      await expect(page.getByLabel(T[locale].code)).toBeVisible();
      await readWhatsAppCode(phone);
      await shootDeliveryBox(page, phone, `p2-${locale}-telephone-argile-code-whatsapp`);
    });

    test(`P9, ${locale}`, async ({ page, baseURL }, testInfo) => {
      test.skip(deviceOf(testInfo.project.name) === "ordinateur", "téléphone seulement");
      await useOwnClientIp(page);
      const email = await signIn(page);
      const theme: ProfessionalTheme = locale === "fr" ? "INK" : "NIGHT_SAFFRON";
      createProfessionalProfile(email, theme, `e2e-${randomUUID()}`, null);
      runSql(
        `UPDATE "User" SET "phoneNumber" = '${uniqueMobile()}', "phoneNumberVerified" = true WHERE "email" = '${email}';`,
      );
      await useLocale(page, locale, baseURL);
      await page.goto("/pro/reglages/whatsapp");
      const change = page.getByRole("link", { name: T[locale].change, exact: true });
      await expect(change).toHaveAttribute("data-hydrated", "");
      await change.click();
      const phone = uniqueMobile();
      await page.getByLabel(T[locale].newPhone).fill(`0${phone.slice(4)}`);
      await page.getByRole("button", { name: T[locale].sendWhatsApp }).click();
      await expect(page.getByLabel(T[locale].code)).toBeVisible();
      await readWhatsAppCode(phone);
      const themeName = theme === "INK" ? "encre" : "nuit-et-safran";
      await shootDeliveryBox(page, phone, `p9-${locale}-telephone-${themeName}-code-whatsapp`);
    });
  }
});

/** Trois formats du second temps « code e-mail », 6 chiffres tapés, avant et après. */
async function shootEmailCode(
  page: Page,
  locale: Locale,
  name: string,
  device: string,
  hasOldSpacing: boolean,
) {
  const field = page.getByLabel(T[locale].code);
  await field.fill("482915");
  const formats = device === "ordinateur" ? (["ordinateur"] as const) : (["320px", "320px-200pc"] as const);
  for (const format of formats) {
    if (format !== "ordinateur") await page.setViewportSize({ width: 320, height: 640 });
    const large = format === "320px-200pc";
    const largeStyle = large
      ? await page.addStyleTag({ content: "html { font-size: 200% !important; }" })
      : null;
    if (hasOldSpacing) {
      const old = await page.addStyleTag({ content: OLD_SPACING });
      await shoot(page, `${name}-${locale}-${format}-avant`);
      await old.evaluate((element) => (element as Element).remove());
    }
    await shoot(page, `${name}-${locale}-${format}${hasOldSpacing ? "-apres" : ""}`);
    if (largeStyle) await largeStyle.evaluate((element) => (element as Element).remove());
  }
}

test.describe("captures du ticket 056, B (P2 « adresse ») @pro-whatsapp-on", () => {
  test.skip(!capturesDir, "captures seulement sur demande (CAPTURES_DIR)");
  test.describe.configure({ timeout: 120_000 });

  for (const locale of LOCALES) {
    test(`P2 code e-mail, ${locale}`, async ({ page, baseURL }, testInfo) => {
      await useOwnClientIp(page);
      await signInAsClient(page, uniqueMobile());
      await useLocale(page, locale, baseURL);
      await page.goto("/pro/profil");
      await page.getByLabel(T[locale].name, { exact: true }).fill("Omar Kettani");
      const email = uniqueEmail();
      await page.getByLabel(T[locale].email).fill(email);
      await page.getByRole("button", { name: T[locale].continue }).click();
      await expect(page.getByLabel(T[locale].code)).toBeVisible();
      await readLoginCode(email);
      // P2 avait déjà le champ de `CodeField` : une seule capture par format (rien ne doit changer).
      await shootEmailCode(page, locale, "p2-code-email", deviceOf(testInfo.project.name), false);
    });
  }
});

test.describe("captures du ticket 056, B (C6 et C7) @client-account-on", () => {
  test.skip(!capturesDir, "captures seulement sur demande (CAPTURES_DIR)");
  test.describe.configure({ timeout: 120_000 });

  for (const locale of LOCALES) {
    test(`C6 code e-mail, ${locale}`, async ({ page, baseURL }, testInfo) => {
      await useOwnClientIp(page);
      await useLocale(page, locale, baseURL);
      await page.goto(`${CLIENT_LOGIN_PATH}?moyen=email`);
      await page.getByLabel(T[locale].email).fill(`client-${randomUUID()}@example.com`);
      await page.getByRole("button", { name: T[locale].sendEmail, exact: true }).click();
      await expect(page.getByLabel(T[locale].code)).toBeVisible();
      await shootEmailCode(page, locale, "c6-code-email", deviceOf(testInfo.project.name), true);
    });

    test(`C7 code d'adresse, ${locale}`, async ({ page, baseURL }, testInfo) => {
      await useOwnClientIp(page);
      await signInAsClient(page, uniqueMobile());
      await useLocale(page, locale, baseURL);
      await page.goto("/mes-rendez-vous/ajouter-adresse");
      await page.getByLabel(T[locale].email).fill(`client-${randomUUID()}@example.com`);
      await page.getByRole("button", { name: T[locale].sendEmail }).click();
      await expect(page.getByLabel(T[locale].code)).toBeVisible();
      await shootEmailCode(page, locale, "c7-code-adresse", deviceOf(testInfo.project.name), true);
    });
  }

  for (const locale of LOCALES) {
    test(`C7 « Ajouter votre numéro », ${locale}`, async ({ page, baseURL }, testInfo) => {
      test.skip(deviceOf(testInfo.project.name) === "ordinateur", "téléphone seulement");
      await useOwnClientIp(page);
      const email = `client-${randomUUID()}@example.com`;
      await page.goto(`${CLIENT_LOGIN_PATH}?moyen=email`);
      await page.getByLabel(T.fr.email).fill(email);
      await page.getByRole("button", { name: T.fr.sendEmail, exact: true }).click();
      await page.getByLabel(T.fr.code).fill(await readLoginCode(email));
      await page.getByRole("button", { name: T.fr.continue }).click();
      await expect(page).toHaveURL(/\/mes-rendez-vous$/);
      await useLocale(page, locale, baseURL);
      await page.goto("/mes-rendez-vous/ajouter-numero");
      const phone = uniqueMobile();
      await page.getByLabel(T[locale].phone).fill(phone);
      await page.getByRole("button", { name: T[locale].sendWhatsApp }).click();
      await expect(page.getByLabel(T[locale].code)).toBeVisible();
      await readWhatsAppCode(phone);
      await shootDeliveryBox(page, phone, `c7-${locale}-telephone-ajouter-numero`);
    });
  }
});
