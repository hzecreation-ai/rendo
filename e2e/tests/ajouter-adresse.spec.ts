import { existsSync } from "node:fs";
import path from "node:path";
import { randomUUID } from "node:crypto";
import { expect, type Page, test } from "@playwright/test";
import { CLIENT_LOGIN_PATH, signInAsClient, waitForCodeStep } from "./helpers/client-login";
import { runSql, uniqueMobile } from "./helpers/database";
import { readLoginCode, useOwnClientIp } from "./helpers/pro-login";
import { blockingAxeViolations, layoutProblems } from "./support/page-checks";

// Ticket 027-e : le client entré par WhatsApp ajoute son adresse e-mail depuis C7 (maquette `c7-mes-rendez-vous.md`,
// partie 2.4, planches 1a et 3a à 3d). Compte client caché par défaut (`CLIENT_ACCOUNT_VISIBLE`) : les parcours
// tournent sur le deuxième serveur (`@client-account-on`), le premier vérifie que le sous-écran reste introuvable.
// Faux WhatsApp et faux service d'e-mail (codes lus dans leurs dossiers de dépôt).

const C7_PATH = "/mes-rendez-vous";
const ADD_EMAIL_PATH = "/mes-rendez-vous/ajouter-adresse";

/** Textes exacts de la fiche 027-e (`clientAccount.json`) et du jeu commun `authCode.*`. */
const TEXT = {
  fr: {
    action: "Ajouter mon adresse e-mail",
    hint: "Pour vous connecter aussi par e-mail.",
    pageTitle: "Ajouter votre adresse e-mail · Rendo",
    title: "Ajouter votre adresse e-mail",
    intro: "Vous pourrez ensuite vous connecter par e-mail ou par WhatsApp. Elle ne sert qu'à cela.",
    emailAdded: "Votre adresse e-mail est ajoutée. Vous pouvez maintenant vous connecter avec elle.",
    backLabel: "Retour à mes rendez-vous",
    emailLabel: "Votre adresse e-mail",
    send: "Recevoir un code par e-mail",
    confirmTitle: "Confirmez votre adresse e-mail",
    codeLabel: "Code à 6 chiffres",
    submit: "Continuer",
    resend: "Recevoir un nouveau code",
    changeEmail: "Changer d'adresse e-mail",
    both: "Vous pouvez vous connecter avec l'un ou l'autre.",
    account: "Votre compte",
    invalidEmail: "Cette adresse e-mail semble incomplète. Vérifiez-la.",
    emailTaken:
      "Cette adresse est déjà utilisée par un autre compte. Connectez-vous avec elle, ou indiquez-en une autre.",
    wrongCode: "Ce code ne correspond pas. Vérifiez-le, puis réessayez.",
  },
  ar: {
    action: "إضافة بريدي الإلكتروني",
    pageTitle: "إضافة بريدكم الإلكتروني · روندو",
    title: "إضافة بريدكم الإلكتروني",
    emailAdded: "تمت إضافة بريدكم الإلكتروني. يمكنكم الآن الدخول به.",
    backLabel: "العودة إلى مواعيدي",
    confirmTitle: "أكّدوا بريدكم الإلكتروني",
  },
} as const;

/** Adresse neuve, propre au test. */
const uniqueClientEmail = () => `client-${randomUUID()}@example.com`;

/** Un e-mail est-il parti vers cette adresse (dossier du faux service d'e-mail) ? */
function hasEmailTo(email: string): boolean {
  const directory = process.env.E2E_OUTBOX_DIR ?? "";
  return existsSync(path.join(directory, `${encodeURIComponent(email.toLowerCase())}.json`));
}

/** Premier temps du sous-écran : l'adresse, puis « Recevoir un code par e-mail ». */
async function requestEmailCode(page: Page, email: string) {
  await page.getByLabel(TEXT.fr.emailLabel).fill(email);
  await page.getByRole("button", { name: TEXT.fr.send }).click();
}

test.describe("compte client caché (interrupteur éteint)", () => {
  test("/mes-rendez-vous/ajouter-adresse répond « introuvable »", async ({ page }) => {
    expect((await page.goto(ADD_EMAIL_PATH))?.status()).toBe(404);
  });
});

test.describe("ajouter son adresse e-mail @client-account-on", () => {
  test.use({ locale: "fr-FR" });

  test.beforeEach(async ({ page }) => {
    await useOwnClientIp(page);
  });

  test("sans session : C6, puis retour au sous-écran", async ({ page }) => {
    await page.goto(ADD_EMAIL_PATH);
    await expect(page).toHaveURL(`${CLIENT_LOGIN_PATH}?retour=${encodeURIComponent(ADD_EMAIL_PATH)}`);
  });

  test("CA1 à CA4 : ligne secondaire, adresse, code faux puis bon, retour à C7 avec le message, ligne retirée", async ({
    page,
  }) => {
    await signInAsClient(page, uniqueMobile());

    // CA1 : action secondaire dans « Votre compte » ; la ligne ouvre le sous-écran.
    const account = page.getByRole("region", { name: TEXT.fr.account });
    const row = account.getByRole("link", { name: new RegExp(TEXT.fr.action) });
    await expect(row).toBeVisible();
    await expect(row).toContainText(TEXT.fr.hint);
    await expect(page.getByRole("button", { name: TEXT.fr.action })).toHaveCount(0);
    await row.click();

    await expect(page).toHaveURL(ADD_EMAIL_PATH);
    await expect(page).toHaveTitle(TEXT.fr.pageTitle);
    await expect(page.getByRole("heading", { level: 1, name: TEXT.fr.title })).toBeVisible();
    await expect(page.getByText(TEXT.fr.intro)).toBeVisible();
    await expect(page.getByRole("link", { name: TEXT.fr.backLabel })).toHaveAttribute("href", C7_PATH);
    await expect(page.getByLabel(TEXT.fr.emailLabel)).toHaveAttribute("dir", "ltr");
    expect(await blockingAxeViolations(page)).toEqual([]);

    // Adresse invalide : message sous le champ, focus dans le champ.
    await requestEmailCode(page, "amine@");
    await expect(page.getByText(TEXT.fr.invalidEmail)).toBeVisible();
    await expect(page.getByLabel(TEXT.fr.emailLabel)).toBeFocused();

    // Adresse avec majuscules et espaces : code envoyé à l'adresse en minuscules.
    const email = uniqueClientEmail();
    await requestEmailCode(page, `  ${email.toUpperCase()} `);
    const codeTitle = page.getByRole("heading", { level: 2, name: TEXT.fr.confirmTitle });
    await expect(codeTitle).toBeFocused();
    await expect(page.locator("[data-sent-to]")).toHaveText(email.toUpperCase());
    const code = await readLoginCode(email);
    expect(await blockingAxeViolations(page)).toEqual([]);

    const wrong = code === "000000" ? "111111" : "000000";
    await page.getByLabel(TEXT.fr.codeLabel).fill(wrong);
    await page.getByRole("button", { name: TEXT.fr.submit }).click();
    await expect(page.getByText(TEXT.fr.wrongCode)).toBeVisible();
    await expect(page.getByLabel(TEXT.fr.codeLabel)).toBeFocused();

    await page.getByLabel(TEXT.fr.codeLabel).fill(code);
    await page.getByRole("button", { name: TEXT.fr.submit }).click();

    // Retour à C7 : message vert qui reçoit le focus, adresse en minuscules, plus de ligne « Ajouter ».
    await expect(page).toHaveURL(`${C7_PATH}?fait=adresse`);
    const notice = page.getByRole("status").filter({ hasText: TEXT.fr.emailAdded });
    await expect(notice).toBeFocused();
    // Raccord avec 027-d : le message « numéro vérifié » (`?fait=numero`) ne s'affiche pas ici.
    await expect(page.getByText(/Votre numéro est vérifié/)).toHaveCount(0);
    await expect(account.locator("[data-account-email]")).toHaveText(email);
    await expect(account.locator("[data-account-email]")).toHaveAttribute("dir", "ltr");
    await expect(account.locator("[data-add-email]")).toHaveCount(0);
    await expect(page.getByText(TEXT.fr.both)).toBeVisible();
    expect(await blockingAxeViolations(page)).toEqual([]);

    // Adresse prouvée : le sous-écran ramène à C7 (changer d'adresse est hors de la première version) ; le message
    // ne s'affiche pas sans retour du sous-écran.
    await page.goto(ADD_EMAIL_PATH);
    await expect(page).toHaveURL(C7_PATH);
    await expect(page.getByText(TEXT.fr.emailAdded)).toHaveCount(0);
  });

  test("CA2 : adresse déjà prise (majuscules comprises) : message sous le champ, aucun code envoyé", async ({
    page,
  }) => {
    const taken = uniqueClientEmail();
    runSql(
      `INSERT INTO "User" ("id", "name", "email", "emailVerified", "createdAt", "updatedAt") ` +
        `VALUES (gen_random_uuid(), '', '${taken}', true, now(), now());`,
    );
    await signInAsClient(page, uniqueMobile());
    await page.goto(ADD_EMAIL_PATH);
    await requestEmailCode(page, taken.toUpperCase());
    await expect(page.getByText(TEXT.fr.emailTaken)).toBeVisible();
    await expect(page.getByLabel(TEXT.fr.emailLabel)).toBeFocused();
    await expect(page.getByLabel(TEXT.fr.emailLabel)).toHaveValue(taken.toUpperCase());
    expect(hasEmailTo(taken)).toBe(false);
    expect(await blockingAxeViolations(page)).toEqual([]);
  });

  test("« Changer d'adresse e-mail » ramène au premier temps, adresse gardée", async ({ page }) => {
    await signInAsClient(page, uniqueMobile());
    await page.goto(ADD_EMAIL_PATH);
    const email = uniqueClientEmail();
    await requestEmailCode(page, email);
    await expect(page.getByRole("heading", { level: 2, name: TEXT.fr.confirmTitle })).toBeVisible();
    await expect(page.getByRole("button", { name: TEXT.fr.resend })).toBeVisible();
    await page.getByRole("button", { name: TEXT.fr.changeEmail }).click();
    await expect(page.getByLabel(TEXT.fr.emailLabel)).toHaveValue(email);
  });

  // Revue + QA du 055 : C7 passe sur le formulaire commun de C6 ; les comportements communs restent les siens.
  test("revue + QA 055 : double appui sur l'envoi : une seule requête, second temps en h2 sous le seul h1 ; champ borné, pas sur C6", async ({
    page,
  }) => {
    // C6 : aucune longueur maximale sur l'adresse.
    await page.goto(`${CLIENT_LOGIN_PATH}?moyen=email`);
    await expect(page.getByLabel(TEXT.fr.emailLabel)).not.toHaveAttribute("maxlength");

    await signInAsClient(page, uniqueMobile());
    await page.goto(ADD_EMAIL_PATH);
    await expect(page.getByLabel(TEXT.fr.emailLabel)).toHaveAttribute("maxlength", "264");

    let posts = 0;
    page.on("request", (request) => {
      if (request.method() === "POST") posts += 1;
    });
    await page.getByLabel(TEXT.fr.emailLabel).fill(uniqueClientEmail());
    // Deux envois dans le même instant, avant que React n'ait pu rendre « envoi en cours » : seul le garde-fou du
    // formulaire (`isSubmittingRef`) arrête le second (un `dblclick` laisse React rendre entre les deux appuis).
    const send = page.getByRole("button", { name: TEXT.fr.send });
    await send.evaluate((button: HTMLButtonElement) => {
      button.form?.requestSubmit(button);
      button.form?.requestSubmit(button);
    });
    await expect(page.getByRole("heading", { level: 2, name: TEXT.fr.confirmTitle })).toBeFocused();
    await expect(page.getByRole("heading", { level: 1 })).toHaveCount(1);
    await expect(page.getByRole("heading", { level: 1, name: TEXT.fr.title })).toBeVisible();
    await page.waitForLoadState("networkidle");
    expect(posts).toBe(1);
  });

  test("revue + QA 055 : hors ligne : encadré gris, rien ne part, la saisie reste", async ({
    page,
    context,
  }) => {
    const offline = "Vous semblez hors ligne. Vérifiez votre connexion, puis réessayez.";
    await signInAsClient(page, uniqueMobile());
    await page.goto(ADD_EMAIL_PATH);
    const email = uniqueClientEmail();
    await page.getByLabel(TEXT.fr.emailLabel).fill(email);
    await context.setOffline(true);
    await expect(page.getByText(offline)).toBeVisible();
    await page.getByRole("button", { name: TEXT.fr.send }).click();
    await expect(page.getByLabel(TEXT.fr.emailLabel)).toHaveValue(email);
    expect(hasEmailTo(email)).toBe(false);
    await context.setOffline(false);
    await expect(page.getByText(offline)).toHaveCount(0);
  });

  test("revue + QA 055 : sans JavaScript : l'adresse, puis le code, retour à C7 avec le message", async ({
    page,
    browser,
    baseURL,
  }) => {
    await signInAsClient(page, uniqueMobile());
    const storageState = await page.context().storageState();
    const context = await browser.newContext({ javaScriptEnabled: false, baseURL, storageState });
    const noJs = await context.newPage();
    await useOwnClientIp(noJs);
    await noJs.goto(ADD_EMAIL_PATH);
    const email = uniqueClientEmail();
    await noJs.getByLabel(TEXT.fr.emailLabel).fill(email);
    await noJs.getByRole("button", { name: TEXT.fr.send }).click();
    await expect(noJs.getByRole("heading", { level: 2, name: TEXT.fr.confirmTitle })).toBeVisible();
    await noJs.getByLabel(TEXT.fr.codeLabel).fill(await readLoginCode(email));
    await noJs.getByRole("button", { name: TEXT.fr.submit }).click();
    await expect(noJs).toHaveURL(`${C7_PATH}?fait=adresse`);
    await expect(noJs.getByText(TEXT.fr.emailAdded)).toBeVisible();
    await context.close();
  });

  for (const width of [320, 1280]) {
    test(`arabe, ${width} px et police à 200 % : rien de coupé, adresse de gauche à droite`, async ({
      page,
      baseURL,
    }) => {
      await page.setViewportSize({ width, height: 800 });
      await signInAsClient(page, uniqueMobile());
      await page.context().addCookies([{ name: "NEXT_LOCALE", value: "ar", url: baseURL ?? "" }]);
      await page.goto(C7_PATH);
      await expect(page.locator("[data-add-email]")).toContainText(TEXT.ar.action);
      await page.addStyleTag({ content: "html { font-size: 200% !important; }" });
      expect(await layoutProblems(page)).toEqual([]);

      await page.goto(ADD_EMAIL_PATH);
      await expect(page).toHaveTitle(TEXT.ar.pageTitle);
      await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
      await expect(page.getByRole("heading", { level: 1, name: TEXT.ar.title })).toBeVisible();
      await expect(page.getByRole("link", { name: TEXT.ar.backLabel })).toBeVisible();
      expect(await blockingAxeViolations(page)).toEqual([]);
      await page.addStyleTag({ content: "html { font-size: 200% !important; }" });
      expect(await layoutProblems(page)).toEqual([]);

      // Adresse très longue : coupée à n'importe quel caractère au second temps, jamais de défilement de côté.
      const email = `${"tres-longue-adresse-".repeat(5)}${randomUUID()}@example.com`;
      await page.getByRole("textbox").fill(email);
      await page.getByRole("button", { name: "تلقي رمز عبر البريد الإلكتروني" }).click();
      await expect(page.locator("[data-sent-to]")).toHaveAttribute("dir", "ltr");
      await page.addStyleTag({ content: "html { font-size: 200% !important; }" });
      expect(await layoutProblems(page)).toEqual([]);
      expect(await blockingAxeViolations(page)).toEqual([]);

      await waitForCodeStep(page, TEXT.ar.confirmTitle, 2);
      await page.getByRole("textbox").fill(await readLoginCode(email));
      await page.getByRole("button", { name: "متابعة", exact: true }).click();
      await expect(page).toHaveURL(`${C7_PATH}?fait=adresse`);
      await expect(page.getByRole("status").filter({ hasText: TEXT.ar.emailAdded })).toBeFocused();
      await page.addStyleTag({ content: "html { font-size: 200% !important; }" });
      expect(await layoutProblems(page)).toEqual([]);
    });
  }
});
