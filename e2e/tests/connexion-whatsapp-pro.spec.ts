import { expect, type Page, test } from "@playwright/test";
import {
  CLIENT_LOGIN_PATH,
  readWhatsAppCode,
  sendWhatsAppStatus,
  signInAsClient,
  waitForCodeStep,
  waitForHydratedField,
  whatsAppMessagesTo,
} from "./helpers/client-login";
import { readJson, runSql, uniqueMobile } from "./helpers/database";
import {
  LOGIN_PATH,
  blockingAxeViolations,
  horizontalOverflow,
  readLoginCode,
  uniqueEmail,
  useOwnClientIp,
} from "./helpers/pro-login";
import { enlargeText, layoutProblems, phoneFieldProblemsAtAllSizes } from "./support/page-checks";

// Ticket 040-b : le professionnel entre par un code WhatsApp sur P1 (interrupteur `PRO_WHATSAPP_LOGIN_VISIBLE` allumé :
// troisième serveur, tests `@pro-whatsapp-on`), puis P2 lui demande son adresse e-mail, prouvée par un code e-mail.
// Faux WhatsApp et faux service d'e-mail : les codes sont lus dans leurs dossiers, aucun réseau.

const TEXTS = {
  fr: {
    title: "Votre espace professionnel",
    useWhatsApp: "Recevoir plutôt un code sur WhatsApp",
    useEmail: "Recevoir plutôt un code par e-mail",
    switchedToWhatsApp: "Code sur WhatsApp",
    sendEmail: "Recevoir un code par e-mail",
    sendWhatsApp: "Recevoir un code sur WhatsApp",
    phone: "Votre numéro WhatsApp",
    phoneHint: "Un mobile marocain, qui commence par 06 ou 07.",
    email: "Votre adresse e-mail",
    codeTitle: "Saisissez votre code",
    code: "Code à 6 chiffres",
    continue: "Continuer",
    notReceived: "Le code n'arrive pas\u202F? Recevez-le par e-mail",
    profileTitle: "Votre profil",
    name: "Votre nom",
    emailHint: "Elle sert à vous connecter. Vos clients ne la voient pas.",
    verified: "Vérifié",
    confirmEmail: "Confirmez votre adresse e-mail",
    emailTaken:
      "Cette adresse est déjà utilisée par un autre compte. Connectez-vous avec elle, ou indiquez-en une autre.",
  },
  ar: {
    title: "فضاؤكم المهني",
    useWhatsApp: "تلقي رمز على واتساب بدلًا من ذلك",
    useEmail: "تلقي رمز عبر البريد الإلكتروني بدلًا من ذلك",
    switchedToWhatsApp: "رمز على واتساب",
    sendEmail: "تلقي رمز عبر البريد الإلكتروني",
    sendWhatsApp: "تلقي رمز على واتساب",
    phone: "رقمكم على واتساب",
    phoneHint: "رقم هاتف محمول مغربي يبدأ بـ 06 أو 07.",
    email: "بريدكم الإلكتروني",
    codeTitle: "أدخلوا الرمز",
    code: "الرمز المكوّن من 6 أرقام",
    continue: "متابعة",
    notReceived: "لم يصلكم الرمز؟ تلقوه عبر البريد الإلكتروني",
    profileTitle: "ملفكم الشخصي",
    name: "اسمكم",
    emailHint: "يُستعمل لتسجيل دخولكم. لا يراه زبائنكم.",
    verified: "تم التحقق منه",
    confirmEmail: "أكّدوا بريدكم الإلكتروني",
    emailTaken: "هذا البريد الإلكتروني مستعمل في حساب آخر. ادخلوا به أو أدخلوا بريدًا آخر.",
  },
} as const;

type Locale = keyof typeof TEXTS;

/** Numéro au format international → forme tapée « 06 12 34 56 78 ». */
function typed(e164: string): string {
  return `0${e164.slice(4)}`.replace(/^(\d{2})(\d{2})(\d{2})(\d{2})(\d{2})$/, "$1 $2 $3 $4 $5");
}

/** Numéro par paires à la sortie du champ, sans le « +212 » (« 6 12 34 56 78 », ticket 040-y). */
const groupedNational = (e164: string) => typed(e164).slice(1);

async function openP1(page: Page, locale: Locale, query = "") {
  await page.goto(`/langue?vers=${locale}&retour=${encodeURIComponent(`${LOGIN_PATH}${query}`)}`);
  await expect(page.locator("html")).toHaveAttribute("lang", locale);
}

/** P1 par WhatsApp jusqu'à la page d'arrivée : bascule, numéro, code. */
async function signInByWhatsApp(page: Page, locale: Locale, phone: string) {
  const texts = TEXTS[locale];
  await openP1(page, locale);
  await page.getByRole("button", { name: texts.useWhatsApp }).click();
  // Ticket 040-y, CA1 : tapé d'un trait, par paires à la sortie du champ ; c'est ce numéro groupé qui part.
  const field = page.getByLabel(texts.phone);
  await field.fill(`0${phone.slice(4)}`);
  await field.blur();
  await expect(field).toHaveValue(groupedNational(phone));
  await page.getByRole("button", { name: texts.sendWhatsApp }).click();
  await waitForCodeStep(page, texts.codeTitle);
  await page.getByLabel(texts.code).fill(await readWhatsAppCode(phone));
  await page.getByRole("button", { name: texts.continue, exact: true }).click();
}

test.beforeEach(async ({ page }) => {
  await useOwnClientIp(page);
});

test.describe("P1, code sur WhatsApp @pro-whatsapp-on", () => {
  for (const locale of ["fr", "ar"] as const) {
    test(`${locale} : e-mail par défaut, bascule sans recharger vers le numéro, saisie gardée, un seul formulaire`, async ({
      page,
    }) => {
      const texts = TEXTS[locale];
      const errors: string[] = [];
      page.on("pageerror", (error) => errors.push(error.message));
      await openP1(page, locale);
      await expect(page.locator("[data-theme]")).toHaveAttribute("data-theme", "brand");
      await expect(page.getByRole("heading", { level: 1, name: texts.title })).toBeVisible();
      const email = page.getByLabel(texts.email);
      await expect(email).toBeVisible();
      await expect(page.getByLabel(texts.phone)).toBeHidden();
      // Jamais deux boutons de code côte à côte (nom exact : en arabe, il est le début du texte du lien de bascule).
      await expect(page.getByRole("button", { name: texts.sendWhatsApp, exact: true })).toHaveCount(0);
      await email.fill("nadia@example.com");
      expect(await blockingAxeViolations(page)).toEqual([]);

      await page.getByRole("button", { name: texts.useWhatsApp }).click();
      const phone = page.getByLabel(texts.phone);
      await expect(phone).toBeFocused();
      await expect(page).toHaveURL(/\/pro\/connexion\?moyen=whatsapp$/);
      // Bascule annoncée au lecteur d'écran.
      await expect(page.locator("p.sr-only[aria-live=polite]")).toHaveText(texts.switchedToWhatsApp);
      await expect(page.getByRole("button", { name: texts.sendEmail, exact: true })).toHaveCount(0);
      await expect(phone).toHaveAttribute("type", "tel");
      await expect(phone).toHaveAttribute("inputmode", "tel");
      // Formulaire commun du 040-c (préfixe « +212 ») : numéro national, comme la maquette.
      await expect(phone).toHaveAttribute("autocomplete", "tel-national");
      await expect(phone).toHaveAttribute("dir", "ltr");
      await expect(page.getByText("+212", { exact: true })).toBeVisible();
      await expect(page.getByText(texts.phoneHint)).toBeVisible();
      await expect(page.locator("body")).not.toContainText(/thème|Argile|السمة/i);
      expect(await blockingAxeViolations(page)).toEqual([]);
      expect(await horizontalOverflow(page)).toBeLessThanOrEqual(1);

      await page.getByRole("button", { name: texts.useEmail }).click();
      await expect(page.getByLabel(texts.email)).toBeFocused();
      await expect(page.getByLabel(texts.email)).toHaveValue("nadia@example.com");
      await expect(page).toHaveURL(/\/pro\/connexion$/);
      expect(errors).toEqual([]);
    });
  }

  test("numéro vide, incomplet, fixe ou étranger : message sous le champ, aucun code envoyé", async ({
    page,
  }) => {
    const texts = TEXTS.fr;
    await openP1(page, "fr", "?moyen=whatsapp");
    const phone = page.getByLabel(texts.phone);
    const send = page.getByRole("button", { name: texts.sendWhatsApp });
    await send.click();
    await expect(page.getByText("Indiquez votre numéro WhatsApp.")).toBeVisible();
    await expect(phone).toBeFocused();
    await expect(phone).toHaveAttribute("aria-invalid", "true");
    const invalid = "Un numéro de mobile compte 10 chiffres, par exemple 06 12 34 56 78. Vérifiez-le.";
    const notMoroccan = "Indiquez un numéro de mobile marocain, qui commence par 06 ou 07.";
    for (const [value, message] of [
      ["06 12 34", invalid],
      ["05 22 12 34 56", notMoroccan],
      ["+33 6 12 34 56 78", notMoroccan],
    ] as const) {
      await phone.fill(value);
      await send.click();
      await expect(page.locator("#pro-login-phone-error")).toHaveText(message);
      await expect(phone).toHaveValue(value);
    }
    expect(whatsAppMessagesTo("+212522123456")).toEqual([]);
    expect(whatsAppMessagesTo("+33612345678")).toEqual([]);
  });

  test("040-y : sur C6 (client, sans « +212 » fixe), aucun numéro n'est modifié à la sortie du champ", async ({
    page,
  }) => {
    await page.goto(CLIENT_LOGIN_PATH);
    const phone = page.getByLabel(TEXTS.fr.phone);
    await waitForHydratedField(phone);
    for (const value of ["+33612345678", "+212612345678", "0612345678"]) {
      await phone.fill(value);
      await phone.blur();
      await expect(phone).toHaveValue(value);
    }
  });

  test("le code n'arrive pas : « Recevez-le par e-mail » montre le formulaire de l'adresse", async ({
    page,
  }) => {
    const texts = TEXTS.fr;
    const phone = uniqueMobile();
    await openP1(page, "fr", "?moyen=whatsapp");
    await page.getByLabel(texts.phone).fill(typed(phone));
    await page.getByRole("button", { name: texts.sendWhatsApp }).click();
    await expect(page.getByRole("heading", { level: 1, name: texts.codeTitle })).toBeFocused();
    await expect(page.locator("#pro-login-sent-to bdi")).toHaveAttribute("dir", "ltr");
    await page.getByRole("button", { name: texts.notReceived }).click();
    await expect(page.getByLabel(texts.email)).toBeFocused();
    await expect(page.getByRole("button", { name: texts.sendEmail })).toBeVisible();
  });

  test("027-f : numéro sans WhatsApp signalé après l'envoi ; le lien vers l'e-mail reste la sortie", async ({
    page,
  }) => {
    const texts = TEXTS.fr;
    const phone = uniqueMobile();
    await openP1(page, "fr", "?moyen=whatsapp");
    await page.getByLabel(texts.phone).fill(typed(phone));
    await page.getByRole("button", { name: texts.sendWhatsApp }).click();
    await expect(page.getByRole("heading", { level: 1, name: texts.codeTitle })).toBeFocused();
    await expect(page.locator("main").getByRole("alert")).toHaveCount(0);

    await sendWhatsAppStatus(page.request, phone, "failed", 131026);
    const box = page
      .locator("main")
      .getByRole("alert")
      .filter({ hasText: "Ce numéro ne semble pas avoir WhatsApp." });
    // L'écran du code demande l'état toutes les 3 s.
    await expect(box).toBeVisible({ timeout: 8_000 });
    await expect(page.locator("main")).not.toContainText("131026");
    await page.getByRole("button", { name: texts.notReceived }).click();
    await expect(page.getByLabel(texts.email)).toBeFocused();
  });

  test("à 320 px avec la police à 200 % : « +212 » et le champ tiennent, rien ne déborde", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 320, height: 640 });
    await openP1(page, "ar", "?moyen=whatsapp");
    await page.addStyleTag({ content: "html { font-size: 200% !important; }" });
    await expect(page.getByLabel(TEXTS.ar.phone)).toBeVisible();
    expect(await horizontalOverflow(page)).toBeLessThanOrEqual(1);
  });

  for (const locale of ["fr", "ar"] as const) {
    test(`BUG-033 : ${locale}, le numéro se lit en entier, police normale et à 200 %`, async ({ page }) => {
      await openP1(page, locale, "?moyen=whatsapp");
      const field = page.getByLabel(TEXTS[locale].phone);
      await waitForHydratedField(field);
      expect(await phoneFieldProblemsAtAllSizes(page, field, { hasPrefix: true })).toEqual([]);
    });
  }

  test("BUG-033 : police à 200 %, bord d'erreur et contour de focus autour de « +212 » et du numéro", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 320, height: 740 });
    await openP1(page, "fr", "?moyen=whatsapp");
    const field = page.getByLabel(TEXTS.fr.phone);
    await page.getByRole("button", { name: TEXTS.fr.sendWhatsApp }).click();
    await expect(field).toHaveAttribute("aria-invalid", "true");
    await expect(field).toBeFocused();
    await enlargeText(page);
    // Le cadre entoure les deux lignes : bord d'erreur, contour de focus ; le champ n'a ni l'un ni l'autre.
    const frame = field.locator("xpath=..");
    await expect(frame).toContainText("+212");
    await expect(frame).toHaveCSS("border-top-width", "2px");
    await expect(frame).toHaveCSS("outline-width", "3px");
    await expect(frame).toHaveCSS("outline-style", "solid");
    await expect(field).toHaveCSS("outline-style", "none");
    await expect(field).toHaveCSS("border-top-width", "0px");
    // Champ vide : la ligne de saisie garde une zone à toucher suffisante.
    expect((await field.boundingBox())!.height).toBeGreaterThanOrEqual(48);
    await expect(field).toHaveAccessibleDescription(`Indiquez votre numéro WhatsApp. ${TEXTS.fr.phoneHint}`);
    expect(await layoutProblems(page)).toEqual([]);
  });
});

test.describe("compte seulement client, interrupteur allumé @pro-whatsapp-on", () => {
  // Décision de l'architecte du 2026-12-19 (fiche 040-b, point 1) : un compte ouvert sur C6 par son numéro n'atteint
  // que P2 (pages : renvoi sur P2 ; `/api/pro/…` : 403), et rien n'est créé côté professionnel avant le bon code
  // e-mail. Interrupteur éteint, la règle du 027-a (CA4 : P1 et 401) est vérifiée par `compte-client-connexion`.
  test("session C6 : l'agenda (/pro) mène à P2, /api/pro/agenda répond 403 ; abandon après « Continuer » : aucun Professional", async ({
    page,
  }) => {
    const texts = TEXTS.fr;
    const phone = await signInAsClient(page, uniqueMobile());

    // L'agenda (`/pro`) et une autre page de l'espace : renvoi sur P2.
    for (const path of ["/pro", "/pro/reglages"]) {
      await page.goto(path);
      await expect(page, path).toHaveURL(/\/pro\/profil$/);
    }
    await expect(page.getByRole("heading", { level: 1, name: texts.profileTitle })).toBeVisible();
    await expect(page.getByLabel(texts.email)).toBeVisible();
    const api = await page.request.get("/api/pro/agenda");
    expect(api.status()).toBe(403);

    await page.getByLabel(texts.name, { exact: true }).fill("Omar Kettani");
    await page.getByLabel(texts.email).fill(uniqueEmail());
    await page.getByRole("button", { name: texts.continue }).click();
    await expect(page.getByRole("heading", { level: 1, name: texts.confirmEmail })).toBeVisible();

    // Abandon ici : retour à C7. Aucun `Professional`, donc « Supprimer mon compte » (027-c) reste possible.
    await page.goto("/mes-rendez-vous");
    await expect(page).toHaveURL(/\/mes-rendez-vous$/);
    expect(
      readJson<number>(
        `SELECT count(*)::int FROM "Professional" p JOIN "User" u ON u."id" = p."userId" ` +
          `WHERE u."phoneNumber" = '${phone}'`,
      ),
    ).toBe(0);
    expect((await page.request.get("/api/pro/agenda")).status()).toBe(403);
  });
});

test.describe("P1 par WhatsApp, puis l'adresse sur P2 @pro-whatsapp-on", () => {
  for (const locale of ["fr", "ar"] as const) {
    test(`${locale} : numéro inconnu → compte neuf → P2 demande l'adresse, prouvée par un code e-mail`, async ({
      page,
    }) => {
      const texts = TEXTS[locale];
      const errors: string[] = [];
      page.on("pageerror", (error) => errors.push(error.message));
      const phone = uniqueMobile();
      await signInByWhatsApp(page, locale, phone);
      await expect(page).toHaveURL(/\/pro\/profil$/);
      await expect(page.getByRole("heading", { level: 1, name: texts.profileTitle })).toBeVisible();
      // L'adresse remplace le numéro ; le numéro prouvé est rappelé en lecture seule, « Vérifié » écrit en mot.
      const emailField = page.getByLabel(texts.email);
      await expect(emailField).toHaveAttribute("dir", "ltr");
      await expect(page.getByText(texts.emailHint)).toBeVisible();
      // Ticket 040-y, CA3 : icône « œil barré » muette devant l'aide, qui reste reliée au champ.
      await expect(emailField).toHaveAccessibleDescription(texts.emailHint);
      await expect(page.locator("#pro-profile-email-hint svg")).toBeVisible();
      await expect(page.locator("#pro-profile-email-hint svg")).toHaveAttribute("aria-hidden", "true");
      await expect(page.getByText(texts.verified, { exact: true })).toBeVisible();
      await expect(page.getByLabel(texts.phone)).toHaveCount(0);
      await expect(page.locator("body")).not.toContainText("rendo.invalid");
      expect(await blockingAxeViolations(page)).toEqual([]);
      expect(await horizontalOverflow(page)).toBeLessThanOrEqual(1);

      // Déjà connecté : P1 mène dans l'espace (ici P2), quel que soit le chemin (CA7).
      await page.goto(LOGIN_PATH);
      await expect(page).toHaveURL(/\/pro\/profil$/);

      const email = uniqueEmail();
      await page.getByLabel(texts.name, { exact: true }).fill("Omar Kettani");
      await page.getByLabel(texts.email).fill(email.toUpperCase());
      await page.getByRole("button", { name: texts.continue }).click();
      await expect(page.getByRole("heading", { level: 1, name: texts.confirmEmail })).toBeFocused();
      await expect(page.locator("#pro-profile-email-sent-to bdi")).toHaveText(email.toUpperCase());
      await expect(page.locator("body")).not.toContainText("rendo.invalid");
      // Toujours « Étape 1 sur 2 » (même écran).
      await expect(page.locator("header ol li")).toHaveCount(2);
      expect(await blockingAxeViolations(page)).toEqual([]);

      await page.getByLabel(texts.code).fill(await readLoginCode(email));
      await page.getByRole("button", { name: texts.continue }).click();
      await expect(page).toHaveURL(/\/pro\/creneaux$/);
      expect(
        readJson<{ email: string; emailVerified: boolean; phoneNumber: string }>(
          `SELECT json_build_object('email', "email", 'emailVerified', "emailVerified", 'phoneNumber', "phoneNumber") ` +
            `FROM "User" WHERE "phoneNumber" = '${phone}'`,
        ),
      ).toEqual({ email, emailVerified: true, phoneNumber: phone });
      expect(errors).toEqual([]);
    });
  }

  test("adresse déjà prise : message sous le champ, aucun code envoyé ; puis l'adresse ouvre ce même compte", async ({
    page,
  }) => {
    const texts = TEXTS.fr;
    const taken = uniqueEmail();
    runSql(
      `INSERT INTO "User" ("id", "name", "email", "emailVerified", "createdAt", "updatedAt") ` +
        `VALUES (gen_random_uuid(), '', '${taken}', true, now(), now());`,
    );
    const phone = uniqueMobile();
    await signInByWhatsApp(page, "fr", phone);
    await expect(page).toHaveURL(/\/pro\/profil$/);
    await page.getByLabel(texts.name, { exact: true }).fill("Omar Kettani");
    await page.getByLabel(texts.email).fill(taken);
    await page.getByRole("button", { name: texts.continue }).click();
    await expect(page.getByText(texts.emailTaken)).toBeVisible();
    await expect(page.getByLabel(texts.email)).toBeFocused();
    await expect(page.getByLabel(texts.email)).toHaveAttribute("aria-invalid", "true");

    // Une autre adresse, prouvée : ensuite, le code par e-mail sur P1 ouvre ce même compte.
    const email = uniqueEmail();
    await page.getByLabel(texts.email).fill(email);
    await page.getByRole("button", { name: texts.continue }).click();
    // Attendre le second temps (titre focalisé) avant de saisir le code.
    await expect(page.getByRole("heading", { level: 1, name: texts.confirmEmail })).toBeFocused();
    await page.getByLabel(texts.code).fill(await readLoginCode(email));
    await page.getByRole("button", { name: texts.continue }).click();
    await expect(page).toHaveURL(/\/pro\/creneaux$/);
    await page.context().clearCookies();
    await page.goto(LOGIN_PATH);
    const firstCode = await readLoginCode(email);
    await page.getByLabel(texts.email).fill(email);
    await page.getByRole("button", { name: texts.sendEmail }).click();
    await page.getByLabel(texts.code).fill(await readLoginCode(email, firstCode));
    await page.getByRole("button", { name: texts.continue }).click();
    await expect(page).not.toHaveURL(/\/pro\/connexion/);
    expect(
      readJson<number>(
        `SELECT count(*)::int FROM "User" WHERE "email" = '${email}' AND "phoneNumber" = '${phone}'`,
      ),
    ).toBe(1);
  });
});

test.describe("P1 par WhatsApp sans JavaScript @pro-whatsapp-on", () => {
  test.use({ javaScriptEnabled: false });

  test("le lien mène au formulaire du numéro ; numéro, code, puis P2", async ({ page }) => {
    const texts = TEXTS.fr;
    const phone = uniqueMobile();
    await page.goto(LOGIN_PATH);
    await page.getByRole("link", { name: texts.useWhatsApp }).click();
    await expect(page).toHaveURL(/\?moyen=whatsapp$/);
    await page.getByLabel(texts.phone).fill(typed(phone));
    await page.getByRole("button", { name: texts.sendWhatsApp }).click();
    await page.getByLabel(texts.code).fill(await readWhatsAppCode(phone));
    await page.getByRole("button", { name: texts.continue }).click();
    await expect(page).toHaveURL(/\/pro\/profil$/);
  });
});

test.describe("P1, interrupteur éteint (comme aux tickets 008 et 013)", () => {
  test("aucune mention de WhatsApp ; `?moyen=whatsapp` garde le formulaire de l'adresse", async ({
    page,
  }) => {
    await page.goto(`${LOGIN_PATH}?moyen=whatsapp`);
    await expect(page.getByLabel("Votre adresse e-mail")).toBeVisible();
    await expect(page.getByText(/WhatsApp/)).toHaveCount(0);
    await expect(page.getByRole("button", { name: "Recevoir un code par e-mail" })).toBeVisible();
  });
});
