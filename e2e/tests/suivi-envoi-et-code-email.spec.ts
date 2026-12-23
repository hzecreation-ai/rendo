import { randomUUID } from "node:crypto";
import { expect, type Locator, type Page, test } from "@playwright/test";
import {
  CLIENT_LOGIN_PATH,
  readWhatsAppCode,
  sendWhatsAppStatus,
  signInAsClient,
  whatsAppMessagesTo,
} from "./helpers/client-login";
import { createProfessionalProfile, readJson, runSql, uniqueMobile } from "./helpers/database";
import { readLoginCode, signIn, uniqueEmail, useOwnClientIp } from "./helpers/pro-login";
import { blockingAxeViolations, layoutProblems } from "./support/page-checks";

// Ticket 056.
// A. « Numéro sans WhatsApp » signalé après coup sur P2 (preuve du numéro), P9 (« Connexion par WhatsApp », changer
//    de numéro) et C7 (« Ajouter votre numéro ») : Meta accepte l'envoi (faux WhatsApp), puis un faux webhook signé
//    apporte le statut « failed » ; l'écran du code, qui demande l'état toutes les 3 s, affiche l'encadré.
// B. Second temps « code e-mail » de P2 sur la vue commune (`EmailCodeFormView`) ; champ du code commun (`CodeField`) :
//    les 6 chiffres tiennent à 320 px avec la police à 200 % sur P2 « adresse », C6 e-mail et C7 « adresse ».
// P2 et P9 : troisième serveur (`@pro-whatsapp-on`, qui a aussi le compte client visible) ; C6 et C7 : deuxième
// serveur (`@client-account-on`).

const TEXTS = {
  fr: {
    noWhatsAppNoAlt: "Ce numéro ne semble pas avoir WhatsApp. Vérifiez-le, ou indiquez-en un autre.",
    sendFailed: "Le code n'a pas pu être envoyé. Réessayez dans un instant.",
    code: "Code à 6 chiffres",
    continue: "Continuer",
    resend: "Recevoir un nouveau code",
    resent: "Nous vous avons envoyé un nouveau code. Utilisez le dernier reçu.",
    wrongCode: "Ce code ne correspond pas. Vérifiez-le, puis réessayez.",
    changeEmail: "Changer d'adresse e-mail",
    // P2
    name: "Votre nom",
    proPhone: "Votre numéro WhatsApp",
    confirmPhone: "Confirmez votre numéro",
    email: "Votre adresse e-mail",
    confirmEmail: "Confirmez votre adresse e-mail",
    // P9
    change: "Changer de numéro",
    newPhone: "Votre nouveau numéro WhatsApp",
    sendWhatsApp: "Recevoir un code sur WhatsApp",
    // C6 / C7
    sendEmail: "Recevoir un code par e-mail",
    clientCodeTitle: "Saisissez votre code",
  },
  ar: {
    noWhatsAppNoAlt: "يبدو أن هذا الرقم لا يستعمل واتساب. تحققوا منه أو أدخلوا رقمًا آخر.",
    sendFailed: "تعذّر إرسال الرمز. أعيدوا المحاولة بعد قليل.",
    code: "الرمز المكوّن من 6 أرقام",
    continue: "متابعة",
    resend: "تلقي رمز جديد",
    resent: "أرسلنا إليكم رمزًا جديدًا. استعملوا آخر رمز وصلكم.",
    wrongCode: "هذا الرمز غير صحيح. تحققوا منه ثم أعيدوا المحاولة.",
    changeEmail: "تغيير البريد الإلكتروني",
    name: "اسمكم",
    proPhone: "رقمكم على واتساب",
    confirmPhone: "أكّدوا رقمكم",
    email: "بريدكم الإلكتروني",
    confirmEmail: "أكّدوا بريدكم الإلكتروني",
    change: "تغيير الرقم",
    newPhone: "رقمكم الجديد على واتساب",
    sendWhatsApp: "تلقي رمز على واتساب",
    sendEmail: "تلقي رمز عبر البريد الإلكتروني",
    clientCodeTitle: "أدخلوا الرمز",
  },
} as const;

type Locale = keyof typeof TEXTS;

/** L'interrogation part toutes les 3 s : l'encadré doit paraître dans les 3 s qui suivent le statut, plus la marge. */
const POLL_WAIT_MS = 8_000;

/** Numéro au format international → forme tapée « 06 12 34 56 78 ». */
function typed(e164: string): string {
  return `0${e164.slice(4)}`.replace(/^(\d{2})(\d{2})(\d{2})(\d{2})(\d{2})$/, "$1 $2 $3 $4 $5");
}

async function useLocale(page: Page, locale: Locale, baseURL: string | undefined) {
  if (locale === "ar")
    await page.context().addCookies([{ name: "NEXT_LOCALE", value: "ar", url: baseURL ?? "" }]);
}

function alertWith(page: Page, text: string): Locator {
  return page.locator("main").getByRole("alert").filter({ hasText: text });
}

/** Les 6 chiffres tapés tiennent dans le champ du code (il ne défile pas ; BUG-020). */
async function codeOverflow(field: Locator): Promise<number> {
  await field.fill("888888");
  return field.evaluate(
    (input) => (input as HTMLInputElement).scrollWidth - (input as HTMLInputElement).clientWidth,
  );
}

/** Espacement des chiffres du champ du code, en pixels (CA9). */
async function codeLetterSpacing(field: Locator): Promise<number> {
  return field.evaluate((input) => parseFloat(getComputedStyle(input).letterSpacing));
}

test.beforeEach(async ({ page }) => {
  await useOwnClientIp(page);
});

// ---------------------------------------------------------------------------------------------------------------
// A. P2 et P9
// ---------------------------------------------------------------------------------------------------------------

/** P2 jusqu'au second temps de la preuve du numéro ; rend le numéro. */
async function openP2PhoneCode(page: Page, locale: Locale, baseURL: string | undefined): Promise<string> {
  await signIn(page);
  await useLocale(page, locale, baseURL);
  await page.reload();
  const texts = TEXTS[locale];
  const phone = uniqueMobile();
  await page.getByLabel(texts.name, { exact: true }).fill("Nadia Tazi");
  await page.getByLabel(texts.proPhone).fill(typed(phone));
  await page.getByRole("button", { name: texts.continue }).click();
  await expect(page.getByRole("heading", { level: 1, name: texts.confirmPhone })).toBeFocused();
  await readWhatsAppCode(phone);
  return phone;
}

/** Professionnel prêt avec un numéro prouvé, sur le second temps de « Changer de numéro » de P9. */
async function openP9NewPhoneCode(
  page: Page,
  locale: Locale,
  baseURL: string | undefined,
): Promise<{ email: string; phone: string; newPhone: string }> {
  const email = await signIn(page);
  const phone = uniqueMobile();
  createProfessionalProfile(email, "INK", `e2e-${randomUUID()}`, null);
  runSql(
    `UPDATE "User" SET "phoneNumber" = '${phone}', "phoneNumberVerified" = true WHERE "email" = '${email}';`,
  );
  await useLocale(page, locale, baseURL);
  await page.goto("/pro/reglages/whatsapp");
  const texts = TEXTS[locale];
  const change = page.getByRole("link", { name: texts.change, exact: true });
  await expect(change).toHaveAttribute("data-hydrated", "");
  await change.click();
  const newPhone = uniqueMobile();
  await page.getByLabel(texts.newPhone).fill(`0${newPhone.slice(4)}`);
  await page.getByRole("button", { name: texts.sendWhatsApp }).click();
  await expect(page.getByLabel(texts.code)).toBeVisible();
  await readWhatsAppCode(newPhone);
  return { email, phone, newPhone };
}

test.describe("056, A : numéro sans WhatsApp signalé après coup, P2 et P9 @pro-whatsapp-on", () => {
  test.describe.configure({ timeout: 120_000 });

  for (const locale of ["fr", "ar"] as const) {
    test(`${locale} : P2, échec 131026 après coup → encadré « sans WhatsApp » dès le premier code`, async ({
      page,
      baseURL,
    }) => {
      const texts = TEXTS[locale];
      const phone = await openP2PhoneCode(page, locale, baseURL);
      await expect(page.locator("main").getByRole("alert")).toHaveCount(0);
      await sendWhatsAppStatus(page.request, phone, "failed", 131026);
      await expect(alertWith(page, texts.noWhatsAppNoAlt)).toBeVisible({ timeout: POLL_WAIT_MS });
      await expect(page.locator("main")).not.toContainText("131026");
      // Rien d'autre ne change : le champ du code et « Changer de numéro » restent (CA5).
      await expect(page.getByLabel(texts.code)).toBeVisible();
      expect(await blockingAxeViolations(page)).toEqual([]);
      // « Recevoir un nouveau code » : même encadré, aucun nouvel envoi (règle 027-f, CA4).
      await page.getByRole("button", { name: texts.resend }).click();
      await expect(alertWith(page, texts.noWhatsAppNoAlt)).toBeVisible();
      expect(whatsAppMessagesTo(phone)).toHaveLength(1);
    });

    test(`${locale} : P9, échec 131026 après coup → encadré ; le numéro du compte ne change pas`, async ({
      page,
      baseURL,
    }) => {
      const texts = TEXTS[locale];
      const { email, phone, newPhone } = await openP9NewPhoneCode(page, locale, baseURL);
      await sendWhatsAppStatus(page.request, newPhone, "failed", 131026);
      await expect(alertWith(page, texts.noWhatsAppNoAlt)).toBeVisible({ timeout: POLL_WAIT_MS });
      expect(await blockingAxeViolations(page)).toEqual([]);
      expect(readJson<string>(`SELECT "phoneNumber" FROM "User" WHERE "email" = '${email}'`)).toBe(phone);
    });
  }

  test("P2, autre échec après coup (131049) : encadré « envoi impossible »", async ({ page, baseURL }) => {
    const phone = await openP2PhoneCode(page, "fr", baseURL);
    await sendWhatsAppStatus(page.request, phone, "failed", 131049);
    await expect(alertWith(page, TEXTS.fr.sendFailed)).toBeVisible({ timeout: POLL_WAIT_MS });
  });

  test("P9, autre échec après coup (131049) : encadré « envoi impossible »", async ({ page, baseURL }) => {
    const { newPhone } = await openP9NewPhoneCode(page, "fr", baseURL);
    await sendWhatsAppStatus(page.request, newPhone, "failed", 131049);
    await expect(alertWith(page, TEXTS.fr.sendFailed)).toBeVisible({ timeout: POLL_WAIT_MS });
  });

  test("P2, réseau coupé : l'interrogation s'arrête sans message", async ({
    page,
    baseURL,
    context,
    request,
  }) => {
    const phone = await openP2PhoneCode(page, "fr", baseURL);
    await context.setOffline(true);
    // Le statut arrive pendant la coupure (requête faite hors du navigateur coupé).
    await sendWhatsAppStatus(request, phone, "failed", 131026);
    await page.waitForTimeout(POLL_WAIT_MS);
    await expect(page.locator("main").getByRole("alert")).toHaveCount(0);
    await context.setOffline(false);
  });

  test("P2, 320 px avec la police à 200 % : l'encadré après coup ne déborde pas (ar)", async ({
    page,
    baseURL,
  }) => {
    await page.setViewportSize({ width: 320, height: 640 });
    const phone = await openP2PhoneCode(page, "ar", baseURL);
    await page.addStyleTag({ content: "html { font-size: 200% !important; }" });
    await sendWhatsAppStatus(page.request, phone, "failed", 131026);
    await expect(alertWith(page, TEXTS.ar.noWhatsAppNoAlt)).toBeVisible({ timeout: POLL_WAIT_MS });
    expect(await layoutProblems(page)).toEqual([]);
  });
});

// ---------------------------------------------------------------------------------------------------------------
// A. C7 « Ajouter votre numéro »
// ---------------------------------------------------------------------------------------------------------------

/** Client entré par e-mail sur C6, puis second temps de « Ajouter votre numéro » ; rend le numéro. */
async function openC7AddPhoneCode(page: Page, locale: Locale, baseURL: string | undefined): Promise<string> {
  const email = `client-${randomUUID()}@example.com`;
  await page.goto(`${CLIENT_LOGIN_PATH}?moyen=email`);
  await page.getByLabel(TEXTS.fr.email).fill(email);
  await page.getByRole("button", { name: TEXTS.fr.sendEmail, exact: true }).click();
  await expect(page.getByRole("heading", { level: 1, name: TEXTS.fr.clientCodeTitle })).toBeVisible();
  await page.getByLabel(TEXTS.fr.code).fill(await readLoginCode(email));
  await page.getByRole("button", { name: TEXTS.fr.continue }).click();
  await expect(page).toHaveURL(/\/mes-rendez-vous$/);
  await useLocale(page, locale, baseURL);
  await page.goto("/mes-rendez-vous/ajouter-numero");
  const phone = uniqueMobile();
  const texts = TEXTS[locale];
  await page.getByLabel(texts.proPhone).fill(phone);
  await page.getByRole("button", { name: texts.sendWhatsApp }).click();
  await expect(page.getByRole("heading", { level: 2, name: texts.confirmPhone })).toBeFocused();
  await readWhatsAppCode(phone);
  return phone;
}

test.describe("056, A : numéro sans WhatsApp signalé après coup, C7 @client-account-on", () => {
  for (const locale of ["fr", "ar"] as const) {
    test(`${locale} : C7 « Ajouter votre numéro », échec 131026 après coup → encadré « sans WhatsApp »`, async ({
      page,
      baseURL,
    }) => {
      const texts = TEXTS[locale];
      const phone = await openC7AddPhoneCode(page, locale, baseURL);
      await expect(page.locator("main").getByRole("alert")).toHaveCount(0);
      await sendWhatsAppStatus(page.request, phone, "failed", 131026);
      await expect(alertWith(page, texts.noWhatsAppNoAlt)).toBeVisible({ timeout: POLL_WAIT_MS });
      expect(await blockingAxeViolations(page)).toEqual([]);
    });
  }

  test("C7, autre échec après coup (131049) : encadré « envoi impossible »", async ({ page, baseURL }) => {
    const phone = await openC7AddPhoneCode(page, "fr", baseURL);
    await sendWhatsAppStatus(page.request, phone, "failed", 131049);
    await expect(alertWith(page, TEXTS.fr.sendFailed)).toBeVisible({ timeout: POLL_WAIT_MS });
  });
});

// ---------------------------------------------------------------------------------------------------------------
// B. P2 « adresse » sur la vue commune du code e-mail
// ---------------------------------------------------------------------------------------------------------------

/** Compte ouvert par son numéro sur C6 : P2 lui demande son adresse ; rend le numéro. */
async function openP2Email(page: Page, locale: Locale, baseURL: string | undefined): Promise<string> {
  const phone = await signInAsClient(page, uniqueMobile());
  await useLocale(page, locale, baseURL);
  await page.goto("/pro/profil");
  await expect(page.getByLabel(TEXTS[locale].email)).toBeVisible();
  return phone;
}

/** Premier temps de P2 « adresse » : nom, adresse, « Continuer » ; attend le second temps. */
async function requestP2EmailCode(page: Page, locale: Locale, email: string) {
  const texts = TEXTS[locale];
  await page.getByLabel(texts.name, { exact: true }).fill("Omar Kettani");
  await page.getByLabel(texts.email).fill(email);
  await page.getByRole("button", { name: texts.continue }).click();
}

test.describe("056, B : P2 « adresse » sur la vue commune @pro-whatsapp-on", () => {
  test.describe.configure({ timeout: 120_000 });

  for (const locale of ["fr", "ar"] as const) {
    test(`${locale} : code faux, nouveau code, changer d'adresse, bon code → « Vos créneaux »`, async ({
      page,
      baseURL,
    }) => {
      const errors: string[] = [];
      page.on("pageerror", (error) => errors.push(error.message));
      const texts = TEXTS[locale];
      const phone = await openP2Email(page, locale, baseURL);
      const email = uniqueEmail();
      await requestP2EmailCode(page, locale, email);
      await expect(page.getByRole("heading", { level: 1, name: texts.confirmEmail })).toBeFocused();
      await expect(page.locator("#pro-profile-email-sent-to bdi")).toHaveText(email);
      await expect(page.locator("#pro-profile-email-sent-to bdi")).toHaveAttribute("dir", "ltr");
      // « Étape 1 sur 2 » reste affiché (même écran).
      await expect(page.locator("header ol li")).toHaveCount(2);
      expect(await blockingAxeViolations(page)).toEqual([]);

      // Code faux : message sous le champ, focus dans le champ, code gardé.
      const first = await readLoginCode(email);
      const wrong = first === "000000" ? "111111" : "000000";
      const field = page.getByLabel(texts.code);
      await field.fill(wrong);
      await page.getByRole("button", { name: texts.continue }).click();
      await expect(page.getByText(texts.wrongCode)).toBeVisible();
      await expect(page.getByLabel(texts.code)).toBeFocused();
      await expect(page.getByLabel(texts.code)).toHaveValue(wrong);

      // Nouveau code : message vert.
      await page.getByRole("button", { name: texts.resend }).click();
      await expect(page.getByText(texts.resent)).toBeVisible();
      const second = await readLoginCode(email, first);

      // Changer d'adresse : retour au premier temps de P2, adresse gardée et sélectionnée, nom gardé.
      await page.getByRole("button", { name: texts.changeEmail }).click();
      await expect(page.getByLabel(texts.email)).toBeFocused();
      await expect(page.getByLabel(texts.email)).toHaveValue(email);
      await expect(page.getByLabel(texts.name, { exact: true })).toHaveValue("Omar Kettani");

      // De nouveau « Continuer », puis le bon code : « Vos créneaux », adresse prouvée, nom enregistré.
      await page.getByRole("button", { name: texts.continue }).click();
      await expect(page.getByRole("heading", { level: 1, name: texts.confirmEmail })).toBeFocused();
      await page.getByLabel(texts.code).fill(await readLoginCode(email, second));
      await page.getByRole("button", { name: texts.continue }).click();
      await expect(page).toHaveURL(/\/pro\/creneaux$/);
      expect(
        readJson<{ email: string; emailVerified: boolean; displayName: string }>(
          `SELECT json_build_object('email', u."email", 'emailVerified', u."emailVerified", 'displayName', p."displayName") ` +
            `FROM "User" u JOIN "Professional" p ON p."userId" = u."id" WHERE u."phoneNumber" = '${phone}'`,
        ),
      ).toEqual({ email, emailVerified: true, displayName: "Omar Kettani" });
      expect(errors).toEqual([]);
    });
  }

  test("sans JavaScript : adresse, code faux, bon code → « Vos créneaux »", async ({
    page,
    browser,
    baseURL,
  }) => {
    const phone = await openP2Email(page, "fr", baseURL);
    const storageState = await page.context().storageState();
    const context = await browser.newContext({ storageState, javaScriptEnabled: false, baseURL });
    try {
      const noScript = await context.newPage();
      await useOwnClientIp(noScript);
      await noScript.goto("/pro/profil");
      const email = uniqueEmail();
      await requestP2EmailCode(noScript, "fr", email);
      await expect(noScript.getByRole("heading", { level: 1, name: TEXTS.fr.confirmEmail })).toBeVisible();
      const code = await readLoginCode(email);
      await noScript.getByLabel(TEXTS.fr.code).fill(code === "000000" ? "111111" : "000000");
      await noScript.getByRole("button", { name: TEXTS.fr.continue }).click();
      await expect(noScript.getByText(TEXTS.fr.wrongCode)).toBeVisible();
      await noScript.getByLabel(TEXTS.fr.code).fill(code);
      await noScript.getByRole("button", { name: TEXTS.fr.continue }).click();
      await expect(noScript).toHaveURL(/\/pro\/creneaux$/);
      expect(
        readJson<boolean>(
          `SELECT "emailVerified" FROM "User" WHERE "phoneNumber" = '${phone}' AND "email" = '${email}'`,
        ),
      ).toBe(true);
    } finally {
      await context.close();
    }
  });

  for (const locale of ["fr", "ar"] as const) {
    test(`${locale} : P2 « adresse », 320 px avec la police à 200 % : les 6 chiffres tiennent, rien ne déborde`, async ({
      page,
      baseURL,
    }) => {
      await page.setViewportSize({ width: 320, height: 640 });
      await openP2Email(page, locale, baseURL);
      await requestP2EmailCode(page, locale, uniqueEmail());
      await expect(page.getByRole("heading", { level: 1, name: TEXTS[locale].confirmEmail })).toBeVisible();
      await page.addStyleTag({ content: "html { font-size: 200% !important; }" });
      expect(await codeOverflow(page.getByLabel(TEXTS[locale].code))).toBeLessThanOrEqual(1);
      expect(await layoutProblems(page)).toEqual([]);
    });
  }
});

// ---------------------------------------------------------------------------------------------------------------
// B. C6 e-mail et C7 « adresse » : champ du code commun
// ---------------------------------------------------------------------------------------------------------------

test.describe("056, B : champ du code commun sur C6 e-mail et C7 « adresse » @client-account-on", () => {
  for (const locale of ["fr", "ar"] as const) {
    test(`${locale} : C6 e-mail, 320 px : espacement de la maquette à police normale, 6 chiffres entiers à 200 %`, async ({
      page,
      baseURL,
    }) => {
      await useLocale(page, locale, baseURL);
      await page.setViewportSize({ width: 320, height: 640 });
      await page.goto(`${CLIENT_LOGIN_PATH}?moyen=email`);
      await page.getByLabel(TEXTS[locale].email).fill(`client-${randomUUID()}@example.com`);
      await page.getByRole("button", { name: TEXTS[locale].sendEmail, exact: true }).click();
      const field = page.getByLabel(TEXTS[locale].code);
      await expect(field).toBeVisible();
      // CA9 : 0,3 em de la taille des chiffres (1,5 em de 16 px = 24 px) : 7,2 px, et non plus 4,8 px (1,5 vw).
      expect(await codeLetterSpacing(field)).toBeCloseTo(7.2, 1);
      await page.addStyleTag({ content: "html { font-size: 200% !important; }" });
      expect(await codeOverflow(field)).toBeLessThanOrEqual(1);
      expect(await layoutProblems(page)).toEqual([]);
      expect(await blockingAxeViolations(page)).toEqual([]);
    });

    test(`${locale} : C7 « adresse », 320 px : espacement de la maquette, 6 chiffres entiers à 200 %`, async ({
      page,
      baseURL,
    }) => {
      await page.setViewportSize({ width: 320, height: 640 });
      await signInAsClient(page, uniqueMobile());
      await useLocale(page, locale, baseURL);
      await page.goto("/mes-rendez-vous/ajouter-adresse");
      await page.getByLabel(TEXTS[locale].email).fill(`client-${randomUUID()}@example.com`);
      await page.getByRole("button", { name: TEXTS[locale].sendEmail }).click();
      const field = page.getByLabel(TEXTS[locale].code);
      await expect(field).toBeVisible();
      expect(await codeLetterSpacing(field)).toBeCloseTo(7.2, 1);
      await page.addStyleTag({ content: "html { font-size: 200% !important; }" });
      expect(await codeOverflow(field)).toBeLessThanOrEqual(1);
      expect(await layoutProblems(page)).toEqual([]);
      expect(await blockingAxeViolations(page)).toEqual([]);
    });
  }
});
