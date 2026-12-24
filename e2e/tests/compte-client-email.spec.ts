import { randomUUID } from "node:crypto";
import { writeFileSync, mkdirSync } from "node:fs";
import path from "node:path";
import { expect, type Page, test } from "@playwright/test";
import {
  CLIENT_LOGIN_PATH,
  readWhatsAppCode,
  requestWhatsAppCode,
  waitForCodeStep,
  waitForHydratedField,
  whatsAppMessagesTo,
} from "./helpers/client-login";
import {
  createBookableProfessional,
  createClientAppointments,
  runSql,
  uniqueMobile,
} from "./helpers/database";
import { readLoginCode, useOwnClientIp } from "./helpers/pro-login";
import { enlargeFont, messageLayout, narrowProblems } from "./support/message-layout";
import {
  blockingAxeViolations,
  layoutProblems,
  phoneFieldProblemsAtAllSizes,
  singleThemeOf,
} from "./support/page-checks";

// Ticket 027-d : C6 par e-mail (un seul formulaire visible, bascule sans rechargement, `?moyen=email`), C7 d'un compte
// sans numéro prouvé (une seule action), sous-écran « Ajouter votre numéro WhatsApp » (`attachProvenPhone`). Faux
// WhatsApp et faux service d'e-mail. Le compte client est caché par défaut : les parcours tournent sur le deuxième
// serveur (`@client-account-on`), le premier vérifie que le sous-écran reste introuvable.

const ADD_PHONE_PATH = "/mes-rendez-vous/ajouter-numero";

/** Textes exacts des fiches 027-a et 027-d (packages/i18n/src/messages/<langue>/…). */
const TEXT = {
  fr: {
    useEmail: "Recevoir plutôt un code par e-mail",
    useWhatsApp: "Recevoir plutôt un code sur WhatsApp",
    notReceivedUseEmail: "Le code n'arrive pas\u202F? Recevez-le par e-mail",
    switchedToEmail: "Code par e-mail",
    emailLabel: "Votre adresse e-mail",
    emailHint: "Vos rendez-vous s'afficheront quand vous aurez ajouté votre numéro WhatsApp.",
    sendEmail: "Recevoir un code par e-mail",
    sendWhatsApp: "Recevoir un code sur WhatsApp",
    phoneLabel: "Votre numéro WhatsApp",
    codeTitle: "Saisissez votre code",
    codeLabel: "Code à 6 chiffres",
    submit: "Continuer",
    noWhatsApp: "Ce numéro ne semble pas avoir WhatsApp. Vérifiez-le, ou recevez plutôt un code par e-mail.",
    codesPaused:
      "L'envoi des codes WhatsApp est suspendu pour le moment. Recevez plutôt un code par e-mail, ou réessayez un peu plus tard.",
    c7Title: "Vos rendez-vous",
    noPhoneTitle: "Ajoutez votre numéro WhatsApp",
    noPhoneText: "Vos rendez-vous sont liés au numéro donné en réservant. Ajoutez-le pour les voir ici.",
    addPhone: "Ajouter mon numéro WhatsApp",
    addPhoneTitle: "Ajouter votre numéro WhatsApp",
    addPhonePageTitle: "Ajouter votre numéro · Rendo",
    addPhoneIntro: "Indiquez le numéro donné en réservant. Nous y enverrons un code sur WhatsApp.",
    confirmPhoneTitle: "Confirmez votre numéro",
    backLabel: "Retour à mes rendez-vous",
    phoneAdded: "Votre numéro est vérifié. Voici vos rendez-vous.",
    phoneAddedEmpty: "Votre numéro est vérifié. Aucun rendez-vous n'est encore lié à ce numéro.",
    // Ticket 027-g, CA9 : sur le sous-écran « Ajouter votre numéro », le message qui renvoie vers WhatsApp.
    phoneHasAccount:
      "Ce numéro a déjà son compte. Déconnectez-vous, puis entrez avec un code sur WhatsApp\u00a0: vos rendez-vous y sont.",
    timeZoneNote: "Heures du Maroc (GMT)",
  },
  ar: {
    useEmail: "تلقي رمز عبر البريد الإلكتروني بدلًا من ذلك",
    useWhatsApp: "تلقي رمز على واتساب بدلًا من ذلك",
    notReceivedUseEmail: "لم يصلكم الرمز؟ تلقوه عبر البريد الإلكتروني",
    emailLabel: "بريدكم الإلكتروني",
    emailHint: "ستظهر مواعيدكم بعد أن تضيفوا رقمكم على واتساب.",
    sendEmail: "تلقي رمز عبر البريد الإلكتروني",
    sendWhatsApp: "تلقي رمز على واتساب",
    codeTitle: "أدخلوا الرمز",
    codeLabel: "الرمز المكوّن من 6 أرقام",
    submit: "متابعة",
    noWhatsApp: "يبدو أن هذا الرقم لا يستعمل واتساب. تحققوا منه، أو تلقوا رمزًا عبر البريد الإلكتروني.",
    codesPaused: "إرسال رموز واتساب متوقف حاليًا. تلقوا رمزًا عبر البريد الإلكتروني، أو أعيدوا المحاولة لاحقًا.",
    noPhoneTitle: "أضيفوا رقمكم على واتساب",
    addPhone: "إضافة رقمي على واتساب",
    addPhoneTitle: "إضافة رقمكم على واتساب",
  },
} as const;

const uniqueEmail = () => `client-${randomUUID()}@example.com`;

async function useArabic(page: Page, baseURL: string | undefined) {
  await page.context().addCookies([{ name: "NEXT_LOCALE", value: "ar", url: baseURL ?? "" }]);
}

/** Fait échouer chaque envoi WhatsApp à ce numéro (faux WhatsApp du serveur, fichier `.fail`). */
function failWhatsAppSendsTo(e164: string, kind: "NOT_ON_WHATSAPP" | "RATE_LIMITED") {
  const directory = process.env.E2E_WHATSAPP_OUTBOX_DIR;
  if (!directory) throw new Error("E2E_WHATSAPP_OUTBOX_DIR n'est pas posée (voir playwright.config.ts).");
  mkdirSync(directory, { recursive: true });
  writeFileSync(path.join(directory, `${e164.replace(/[^0-9]/g, "")}.fail`), kind);
}

/** C6 par e-mail jusqu'à C7 ; rend l'adresse. */
async function signInByEmail(page: Page, email = uniqueEmail()): Promise<string> {
  await page.goto(`${CLIENT_LOGIN_PATH}?moyen=email`);
  await page.getByLabel(TEXT.fr.emailLabel).fill(email);
  await page.getByRole("button", { name: TEXT.fr.sendEmail, exact: true }).click();
  await expect(page.getByRole("heading", { level: 1, name: TEXT.fr.codeTitle })).toBeVisible();
  await waitForCodeStep(page, TEXT.fr.codeTitle);
  await page.getByLabel(TEXT.fr.codeLabel).fill(await readLoginCode(email));
  await page.getByRole("button", { name: TEXT.fr.submit, exact: true }).click();
  await expect(page).toHaveURL(/\/mes-rendez-vous$/);
  return email;
}

/** Professionnel de test (Argile) ; renvoie son lien. */
function professional(displayName: string): string {
  const slug = `c7d-${randomUUID().slice(0, 8)}`;
  createBookableProfessional({ slug, displayName, profession: "Coach", theme: "CLAY", ranges: [] });
  return slug;
}

test.describe("compte client caché (interrupteur éteint, CA8)", () => {
  test("/mes-rendez-vous/ajouter-numero et /connexion?moyen=email répondent « introuvable »", async ({
    page,
  }) => {
    expect((await page.goto(ADD_PHONE_PATH))?.status()).toBe(404);
    expect((await page.goto(`${CLIENT_LOGIN_PATH}?moyen=email`))?.status()).toBe(404);
  });
});

test.describe("C6 par e-mail @client-account-on", () => {
  test.beforeEach(async ({ page }) => {
    await useOwnClientIp(page);
  });

  test("CA1 : un seul formulaire ; bascule sans rechargement, focus, annonce, saisie gardée au retour", async ({
    page,
  }) => {
    await page.goto(CLIENT_LOGIN_PATH);
    expect(await singleThemeOf(page)).toBe("brand");
    await expect(page.getByLabel(TEXT.fr.emailLabel)).toBeHidden();
    await page.getByLabel(TEXT.fr.phoneLabel).fill("+212 6 12 34 56 78");
    // Repère posé dans la page : il disparaîtrait si la page se rechargeait.
    await page.evaluate(() => Object.assign(window, { rdvNoReload: true }));

    await page.getByRole("button", { name: TEXT.fr.useEmail }).click();
    const email = page.getByLabel(TEXT.fr.emailLabel);
    await expect(email).toBeFocused();
    await expect(page).toHaveURL(`${CLIENT_LOGIN_PATH}?moyen=email`);
    await expect(page.getByLabel(TEXT.fr.phoneLabel)).toBeHidden();
    // Exact : l'aide du bloc Google (ticket 027-g, cachée avec le formulaire WhatsApp) dit presque la même chose.
    await expect(page.getByText(TEXT.fr.emailHint, { exact: true })).toBeVisible();
    await expect(page.locator("[aria-live=polite]").filter({ hasText: TEXT.fr.switchedToEmail })).toHaveCount(
      1,
    );
    // Jamais deux boutons de code à la fois.
    await expect(page.getByRole("button", { name: TEXT.fr.sendWhatsApp, exact: true })).toHaveCount(0);
    await expect(page.getByRole("button", { name: TEXT.fr.sendEmail, exact: true })).toHaveCount(1);
    await expect(email).toHaveAttribute("type", "email");
    await expect(email).toHaveAttribute("autocomplete", "email");
    await expect(email).toHaveAttribute("dir", "ltr");
    await email.fill("salma@example.com");

    await page.getByRole("button", { name: TEXT.fr.useWhatsApp }).click();
    await expect(page.getByLabel(TEXT.fr.phoneLabel)).toBeFocused();
    await expect(page.getByLabel(TEXT.fr.phoneLabel)).toHaveValue("+212 6 12 34 56 78");
    await page.getByRole("button", { name: TEXT.fr.useEmail }).click();
    await expect(page.getByLabel(TEXT.fr.emailLabel)).toHaveValue("salma@example.com");
    expect(await page.evaluate(() => "rdvNoReload" in window)).toBe(true);
  });

  test("CA2 : adresse avec majuscules → code par e-mail → C7 sans numéro ; la session reste", async ({
    page,
  }) => {
    const email = uniqueEmail();
    await page.goto(`${CLIENT_LOGIN_PATH}?moyen=email`);
    await page.getByLabel(TEXT.fr.emailLabel).fill(`  ${email.toUpperCase()}`);
    await page.getByRole("button", { name: TEXT.fr.sendEmail, exact: true }).click();
    await expect(page.getByRole("heading", { level: 1, name: TEXT.fr.codeTitle })).toBeFocused();
    await expect(page.locator("#c6-email-sent-to bdi")).toHaveAttribute("dir", "ltr");
    await page.getByLabel(TEXT.fr.codeLabel).fill(await readLoginCode(email));
    await page.getByRole("button", { name: TEXT.fr.submit, exact: true }).click();
    await expect(page).toHaveURL(/\/mes-rendez-vous$/);
    await expect(page.getByRole("heading", { level: 2, name: TEXT.fr.noPhoneTitle })).toBeVisible();
    await expect(page.locator("[data-account-email]")).toHaveText(email);
    await page.goto(CLIENT_LOGIN_PATH);
    await expect(page).toHaveURL(/\/mes-rendez-vous$/);
  });

  test("CA7 : adresse vide, adresse incomplète ; code faux ; la saisie est gardée", async ({ page }) => {
    await page.goto(`${CLIENT_LOGIN_PATH}?moyen=email`);
    const send = page.getByRole("button", { name: TEXT.fr.sendEmail, exact: true });
    await send.click();
    await expect(page.getByText("Saisissez votre adresse e-mail.")).toBeVisible();
    await page.getByLabel(TEXT.fr.emailLabel).fill("salma@exemple");
    await send.click();
    await expect(page.getByText("Cette adresse e-mail semble incomplète. Vérifiez-la.")).toBeVisible();
    await expect(page.getByLabel(TEXT.fr.emailLabel)).toHaveValue("salma@exemple");
    const email = uniqueEmail();
    await page.getByLabel(TEXT.fr.emailLabel).fill(email);
    await send.click();
    await waitForCodeStep(page, TEXT.fr.codeTitle);
    const code = await readLoginCode(email);
    await page.getByLabel(TEXT.fr.codeLabel).fill(code === "000000" ? "111111" : "000000");
    await page.getByRole("button", { name: TEXT.fr.submit, exact: true }).click();
    await expect(page.getByText("Ce code ne correspond pas. Vérifiez-le, puis réessayez.")).toBeVisible();
  });

  test("double appui sur l'envoi par e-mail : un seul envoi, l'écran passe au code", async ({ page }) => {
    const email = uniqueEmail();
    await page.goto(`${CLIENT_LOGIN_PATH}?moyen=email`);
    await page.getByLabel(TEXT.fr.emailLabel).fill(email);
    await page.getByRole("button", { name: TEXT.fr.sendEmail, exact: true }).dblclick();
    await expect(page.getByRole("heading", { level: 1, name: TEXT.fr.codeTitle })).toBeVisible();
    await expect(page.getByText("Nous vous avons envoyé un nouveau code.")).toHaveCount(0);
  });

  test("sans JavaScript : le lien mène à `?moyen=email`, retour gardé", async ({ browser, baseURL }) => {
    const context = await browser.newContext({ javaScriptEnabled: false, baseURL });
    const page = await context.newPage();
    await useOwnClientIp(page);
    await page.goto(`${CLIENT_LOGIN_PATH}?retour=${encodeURIComponent("/mes-rendez-vous")}`);
    await page.getByRole("link", { name: TEXT.fr.useEmail }).click();
    await expect(page).toHaveURL(
      `${CLIENT_LOGIN_PATH}?moyen=email&retour=${encodeURIComponent("/mes-rendez-vous")}`,
    );
    await expect(page.getByLabel(TEXT.fr.emailLabel)).toBeVisible();
    await expect(page.getByLabel(TEXT.fr.phoneLabel)).toBeHidden();
    await context.close();
  });

  for (const locale of ["fr", "ar"] as const) {
    const text = TEXT[locale];

    test(`${locale} : encadrés « pas de WhatsApp » et « envoi suspendu », et « Le code n'arrive pas ? » mènent à l'e-mail`, async ({
      page,
      baseURL,
    }) => {
      if (locale === "ar") await useArabic(page, baseURL);
      for (const [kind, message] of [
        ["NOT_ON_WHATSAPP", text.noWhatsApp],
        ["RATE_LIMITED", text.codesPaused],
      ] as const) {
        const phone = uniqueMobile();
        failWhatsAppSendsTo(phone, kind);
        await page.goto(CLIENT_LOGIN_PATH);
        await requestWhatsAppCode(page, phone, text.sendWhatsApp);
        await expect(page.getByRole("alert").filter({ hasText: message })).toBeVisible();
        await page.getByRole("button", { name: text.useEmail }).click();
        await expect(page.getByLabel(text.emailLabel)).toBeFocused();
        expect(whatsAppMessagesTo(phone)).toEqual([]);
      }

      const phone = uniqueMobile();
      await page.goto(CLIENT_LOGIN_PATH);
      await requestWhatsAppCode(page, phone, text.sendWhatsApp);
      await expect(page.getByRole("heading", { level: 1, name: text.codeTitle })).toBeVisible();
      await page.getByRole("button", { name: text.notReceivedUseEmail }).click();
      await expect(page.getByLabel(text.emailLabel)).toBeFocused();
      await expect(page.getByText(text.emailHint, { exact: true })).toBeVisible();
    });

    test(`${locale} : axe et 320 px à 200 % sur le formulaire e-mail, aux deux temps`, async ({
      page,
      baseURL,
    }) => {
      if (locale === "ar") await useArabic(page, baseURL);
      await page.goto(`${CLIENT_LOGIN_PATH}?moyen=email`);
      expect(await blockingAxeViolations(page)).toEqual([]);
      await page.setViewportSize({ width: 320, height: 640 });
      await page.addStyleTag({ content: "html { font-size: 200% !important; }" });
      expect(await layoutProblems(page)).toEqual([]);
      // Adresse très longue : passe à la ligne, jamais coupée par « … » (maquette C6, 4k).
      const email = `${"tres-longue-adresse-".repeat(5)}${randomUUID()}@example.com`;
      await page.getByLabel(text.emailLabel).fill(email);
      await page.getByRole("button", { name: text.sendEmail, exact: true }).click();
      await expect(page.getByRole("heading", { level: 1, name: text.codeTitle })).toBeVisible();
      await page.addStyleTag({ content: "html { font-size: 200% !important; }" });
      expect(await layoutProblems(page)).toEqual([]);
      await page.setViewportSize({ width: 1280, height: 800 });
      expect(await blockingAxeViolations(page)).toEqual([]);
    });
  }
});

// BUG-021 (règle du designer du 19/12/2026) : à 320 px avec la police à 200 %, l'encadré « envoi suspendu » de C6
// garde chaque mot sur une seule ligne (marges plafonnées en px, icône au-dessus du texte).
test.describe("BUG-021 : encadré « envoi suspendu » de C6 sur petit écran @client-account-on", () => {
  for (const locale of ["fr", "ar"] as const) {
    test(`${locale}, 320 px à 200 % : aucun mot coupé, icône au-dessus`, async ({ page, baseURL }) => {
      await useOwnClientIp(page);
      if (locale === "ar") await useArabic(page, baseURL);
      await page.setViewportSize({ width: 320, height: 640 });
      const phone = uniqueMobile();
      failWhatsAppSendsTo(phone, "RATE_LIMITED");
      await page.goto(CLIENT_LOGIN_PATH);
      await enlargeFont(page);
      await requestWhatsAppCode(page, phone, TEXT[locale].sendWhatsApp);
      const box = page.getByRole("alert").filter({ hasText: TEXT[locale].codesPaused });
      await expect(box).toBeVisible();
      expect(narrowProblems(await messageLayout(box))).toEqual([]);
      expect(await layoutProblems(page)).toEqual([]);
    });
  }
});

test.describe("C7 sans numéro et ajout du numéro @client-account-on", () => {
  test.use({ locale: "fr-FR" });

  test.beforeEach(async ({ page }) => {
    await useOwnClientIp(page);
  });

  test("CA4 : liste vide, une seule action pleine ; « Votre compte » et la déconnexion restent", async ({
    page,
  }) => {
    await signInByEmail(page);
    await expect(page.getByRole("heading", { level: 1, name: TEXT.fr.c7Title })).toBeVisible();
    const card = page.getByRole("region", { name: TEXT.fr.noPhoneTitle });
    await expect(card.getByText(TEXT.fr.noPhoneText)).toBeVisible();
    await expect(card.getByRole("link", { name: TEXT.fr.addPhone })).toHaveAttribute("href", ADD_PHONE_PATH);
    await expect(page.getByText(TEXT.fr.timeZoneNote)).toHaveCount(0);
    await expect(page.getByText("Aucun rendez-vous pour l'instant.")).toHaveCount(0);
    await expect(page.getByRole("heading", { level: 2, name: "À venir" })).toHaveCount(0);
    await expect(page.getByRole("button", { name: "Se déconnecter" })).toBeVisible();
    expect(await blockingAxeViolations(page)).toEqual([]);
  });

  test("CA3, CA5 : un rendez-vous du numéro reste invisible ; ajouté et prouvé, il apparaît avec le message vert", async ({
    page,
  }) => {
    const phone = uniqueMobile();
    const slug = professional("Nadia Tazi");
    createClientAppointments([{ slug, phoneE164: phone, startsAt: new Date(Date.now() + 3 * 86_400_000) }]);
    await signInByEmail(page);
    await expect(page.getByText("Nadia Tazi")).toHaveCount(0);

    await page.getByRole("link", { name: TEXT.fr.addPhone }).click();
    await expect(page).toHaveURL(ADD_PHONE_PATH);
    await expect(page).toHaveTitle(TEXT.fr.addPhonePageTitle);
    expect(await singleThemeOf(page)).toBe("brand");
    await expect(page.getByRole("heading", { level: 1, name: TEXT.fr.addPhoneTitle })).toBeVisible();
    await expect(page.getByText(TEXT.fr.addPhoneIntro)).toBeVisible();
    await expect(page.getByRole("link", { name: TEXT.fr.backLabel })).toHaveAttribute(
      "href",
      "/mes-rendez-vous",
    );
    await expect(page.getByLabel(TEXT.fr.phoneLabel)).toHaveValue("+212 ");
    // Aucun autre moyen proposé sur ce sous-écran (décision du PO du 2026-12-19).
    await expect(page.getByText(TEXT.fr.useEmail)).toHaveCount(0);

    await requestWhatsAppCode(page, phone);
    await expect(page.getByRole("heading", { level: 2, name: TEXT.fr.confirmPhoneTitle })).toBeFocused();
    await page.getByLabel(TEXT.fr.codeLabel).fill(await readWhatsAppCode(phone));
    await page.getByRole("button", { name: TEXT.fr.submit, exact: true }).click();

    await expect(page).toHaveURL(/\/mes-rendez-vous\?fait=numero$/);
    await expect(page.getByRole("status").filter({ hasText: TEXT.fr.phoneAdded })).toBeFocused();
    await expect(page.getByRole("link", { name: /^Nadia Tazi, Coach,/ })).toBeVisible();
    await expect(page.getByRole("region", { name: TEXT.fr.noPhoneTitle })).toHaveCount(0);
    // Le sous-écran n'a plus rien à faire : retour à C7.
    await page.goto(ADD_PHONE_PATH);
    await expect(page).toHaveURL(/\/mes-rendez-vous$/);
  });

  test("040-y, revue + QA : sur « Ajouter votre numéro » (C7), aucun numéro n'est modifié à la sortie du champ", async ({
    page,
  }) => {
    await signInByEmail(page);
    await page.goto(ADD_PHONE_PATH);
    const phone = page.getByLabel(TEXT.fr.phoneLabel);
    await waitForHydratedField(phone);
    for (const value of ["+33612345678", "+212612345678", "0612345678"]) {
      await phone.fill(value);
      await phone.blur();
      await expect(phone).toHaveValue(value);
    }
  });

  test("numéro sans rendez-vous : message « aucun rendez-vous n'est encore lié »", async ({ page }) => {
    const phone = uniqueMobile();
    await signInByEmail(page);
    await page.goto(ADD_PHONE_PATH);
    await requestWhatsAppCode(page, phone);
    await waitForCodeStep(page, TEXT.fr.confirmPhoneTitle, 2);
    await page.getByLabel(TEXT.fr.codeLabel).fill(await readWhatsAppCode(phone));
    await page.getByRole("button", { name: TEXT.fr.submit, exact: true }).click();
    await expect(page.getByRole("status").filter({ hasText: TEXT.fr.phoneAddedEmpty })).toBeFocused();
    await expect(page.getByText("Aucun rendez-vous pour l'instant.")).toBeVisible();
  });

  test("revue + QA 027-e : compte entré par e-mail, ni ligne « Ajouter mon adresse e-mail » ni sous-écran ; « ?fait=numero » sans message d'adresse", async ({
    page,
  }) => {
    const phone = uniqueMobile();
    await signInByEmail(page);
    await expect(page.locator("[data-add-email]")).toHaveCount(0);
    await expect(page.getByText("Ajouter mon adresse e-mail")).toHaveCount(0);
    await page.goto("/mes-rendez-vous/ajouter-adresse");
    await expect(page).toHaveURL(/\/mes-rendez-vous$/);

    await page.goto(ADD_PHONE_PATH);
    await requestWhatsAppCode(page, phone);
    await waitForCodeStep(page, TEXT.fr.confirmPhoneTitle, 2);
    await page.getByLabel(TEXT.fr.codeLabel).fill(await readWhatsAppCode(phone));
    await page.getByRole("button", { name: TEXT.fr.submit, exact: true }).click();
    await expect(page).toHaveURL(/\/mes-rendez-vous\?fait=numero$/);
    await expect(page.getByRole("status").filter({ hasText: TEXT.fr.phoneAddedEmpty })).toBeFocused();
    // Numéro et adresse prouvés : toujours pas de ligne d'ajout, et pas de message « adresse ajoutée ».
    await expect(page.locator("[data-email-added]")).toHaveCount(0);
    await expect(page.locator("[data-add-email]")).toHaveCount(0);
  });

  test("CA5, 027-g CA9 : numéro prouvé par un autre compte → « ce numéro a déjà son compte », aucun code envoyé", async ({
    page,
  }) => {
    const phone = uniqueMobile();
    runSql(
      `INSERT INTO "User" ("id", "name", "email", "emailVerified", "phoneNumber", "phoneNumberVerified", "createdAt", "updatedAt") ` +
        `VALUES (gen_random_uuid(), '', 'autre-${randomUUID()}@example.com', true, '${phone}', true, now(), now());`,
    );
    await signInByEmail(page);
    await page.goto(ADD_PHONE_PATH);
    await requestWhatsAppCode(page, phone);
    const field = page.getByLabel(TEXT.fr.phoneLabel);
    await expect(page.getByText(TEXT.fr.phoneHasAccount, { exact: true })).toBeVisible();
    await expect(
      page.getByText("Ce numéro est déjà utilisé par un autre compte", { exact: false }),
    ).toHaveCount(0);
    await expect(field).toHaveAttribute("aria-invalid", "true");
    await expect(field).toBeFocused();
    expect(whatsAppMessagesTo(phone)).toEqual([]);
  });

  // Revue + QA du 2026-12-19 : l'action du sous-écran refait le contrôle « numéro déjà prouvé » de la page ; sans
  // lui, un second onglet resté ouvert changeait le numéro prouvé du compte (hors V1, ADR 005).
  test("revue + QA 027-d : compte qui a déjà un numéro prouvé, onglet resté ouvert → aucun code envoyé", async ({
    page,
  }) => {
    const first = uniqueMobile();
    const second = uniqueMobile();
    await signInByEmail(page);
    const staleTab = await page.context().newPage();
    await useOwnClientIp(staleTab);
    await staleTab.goto(ADD_PHONE_PATH);

    await page.goto(ADD_PHONE_PATH);
    await requestWhatsAppCode(page, first);
    await waitForCodeStep(page, TEXT.fr.confirmPhoneTitle, 2);
    await page.getByLabel(TEXT.fr.codeLabel).fill(await readWhatsAppCode(first));
    await page.getByRole("button", { name: TEXT.fr.submit, exact: true }).click();
    await expect(page).toHaveURL(/\/mes-rendez-vous\?fait=numero$/);

    await requestWhatsAppCode(staleTab, second);
    await expect(staleTab).toHaveURL(/\/mes-rendez-vous$/);
    expect(whatsAppMessagesTo(second)).toEqual([]);
  });

  test("sans session : le sous-écran renvoie à C6, puis y revient", async ({ page }) => {
    await page.goto(ADD_PHONE_PATH);
    await expect(page).toHaveURL(`${CLIENT_LOGIN_PATH}?retour=${encodeURIComponent(ADD_PHONE_PATH)}`);
  });

  for (const locale of ["fr", "ar"] as const) {
    test(`BUG-033 : ${locale}, « Ajouter votre numéro » (C7), le numéro se lit en entier, police normale et à 200 %`, async ({
      page,
      baseURL,
    }) => {
      await signInByEmail(page);
      if (locale === "ar") await useArabic(page, baseURL);
      await page.goto(ADD_PHONE_PATH);
      const field = page.locator("input[name=phone]");
      await waitForHydratedField(field);
      expect(await phoneFieldProblemsAtAllSizes(page, field, { hasPrefix: false })).toEqual([]);
    });

    test(`${locale} : C7 sans numéro et sous-écran, 320 px à 200 % et axe`, async ({ page, baseURL }) => {
      await signInByEmail(page);
      if (locale === "ar") await useArabic(page, baseURL);
      await page.setViewportSize({ width: 320, height: 640 });
      await page.goto("/mes-rendez-vous");
      await expect(page.getByRole("heading", { level: 2, name: TEXT[locale].noPhoneTitle })).toBeVisible();
      await page.addStyleTag({ content: "html { font-size: 200% !important; }" });
      expect(await layoutProblems(page)).toEqual([]);
      await page.getByRole("link", { name: TEXT[locale].addPhone }).click();
      await expect(page.getByRole("heading", { level: 1, name: TEXT[locale].addPhoneTitle })).toBeVisible();
      await page.addStyleTag({ content: "html { font-size: 200% !important; }" });
      expect(await layoutProblems(page)).toEqual([]);
      await page.setViewportSize({ width: 1280, height: 800 });
      expect(await blockingAxeViolations(page)).toEqual([]);
    });
  }
});
