import { expect, type Page } from "@playwright/test";
import {
  ADMIN_CODE_PATH,
  ADMIN_PATH,
  appCode,
  forgetSentCodes,
  resetSecondFactor,
  setupServer,
  signInAsAdmin,
  wrongAppCode,
} from "./helpers/admin-login";
import { allOn, test } from "./helpers/all-on";
import { readJson } from "./helpers/database";
import { forgetLastEmail, readLoginCode, requestCode, LOGIN_PATH, useOwnClientIp } from "./helpers/pro-login";
import { blockingAxeViolations, enlargeText, layoutProblems, wideFontProblems } from "./support/page-checks";

// Ticket 059-k, écran A1 : mise en place du second facteur et saisie des codes, de bout en bout. Cinquième serveur, où la
// mise en place est permise. Un seul administrateur, et cinq essais par quart d'heure : tout tient dans un seul parcours,
// dans un seul projet, sans trace ni capture (elles garderaient la clé).
test.use({ trace: "off", screenshot: "off", video: "off" });
test.describe.configure({ timeout: 120_000 });

const codeField = (page: Page) => page.getByLabel("Code à 6 chiffres");
const submit = (page: Page) => page.locator("main").getByRole("button", { name: "Continuer" });
const hydrated = (page: Page) => expect(page.locator("main [data-hydrated]")).toBeVisible();

const countActions = (kind: string) =>
  readJson<number>(
    `SELECT count(*) FROM "AdminAction" a JOIN "User" u ON u."id" = a."actorUserId" ` +
      `WHERE u."email" = '${setupServer().email}' AND a."kind" = '${kind}'`,
  );

test(
  "connexion, mise en place, codes de secours montrés une fois, liste, puis code faux, code de secours et trop d'essais",
  allOn("chromium-phone"),
  async ({ page, context, baseURL }) => {
    await useOwnClientIp(page);
    const { email } = setupServer();
    resetSecondFactor(email);
    forgetSentCodes(setupServer());
    forgetLastEmail(email);
    const addresses: string[] = [];
    page.on("request", (request) => addresses.push(request.url()));
    const setUpBefore = countActions("SECOND_FACTOR_SET_UP");

    // Connexion habituelle.
    await page.goto(LOGIN_PATH);
    await requestCode(page, email);
    await codeField(page).fill(await readLoginCode(email));
    await page.getByRole("button", { name: "Continuer" }).click();
    await expect(page).toHaveURL(/\/pro\/profil$/);

    // Rien n'est montré avant l'appui ; un double appui ne tire qu'une clé.
    await page.goto(ADMIN_PATH);
    await expect(page).toHaveURL(new RegExp(`${ADMIN_CODE_PATH}$`));
    await expect(page.getByRole("heading", { level: 1, name: "Reliez votre application" })).toBeVisible();
    await expect(
      page
        .locator("main")
        .getByText(
          "Préparez votre téléphone, avec une application d'authentification installée, et de quoi noter vos codes de secours.",
        ),
    ).toBeVisible();
    await expect(page.getByText("Un second facteur est déjà en place.")).toHaveCount(0);
    await expect(page.locator("[data-setup-key]")).toHaveCount(0);
    await hydrated(page);
    expect(await wideFontProblems(page)).toEqual([]);
    let posts = 0;
    page.on("request", (request) => {
      if (request.method() === "POST") posts += 1;
    });
    await submit(page).evaluate((button: HTMLButtonElement) => {
      button.click();
      button.click();
    });
    const keyText = await page.locator("[data-setup-key]").innerText();
    expect(posts).toBe(1);
    expect(keyText).toMatch(/^([A-Z2-7]{4} )+[A-Z2-7]{1,4}$/);
    const key = keyText.replace(/ /g, "");
    await expect(page.getByRole("group", { name: "Clé à recopier" })).toBeVisible();
    const uri = await page
      .getByRole("link", { name: "Ouvrir l'application d'authentification" })
      .getAttribute("href");
    expect(uri).toMatch(/^otpauth:\/\/totp\//);
    expect(new URL(uri!).searchParams.get("secret")).toBe(key);
    expect(await blockingAxeViolations(page)).toEqual([]);

    expect(await wideFontProblems(page)).toEqual([]);

    // Champ vide : pas un essai. Puis premier code juste.
    await submit(page).click();
    await expect(page.getByText("Saisissez les 6 chiffres affichés par l'application.")).toBeVisible();
    await expect(codeField(page)).toBeFocused();
    await codeField(page).fill(appCode(key));
    await submit(page).click();
    await expect(page.getByRole("heading", { level: 1, name: "Vos codes de secours" })).toBeFocused();
    const backupCodes = await page.locator("main li").allInnerTexts();
    expect(backupCodes.length).toBeGreaterThanOrEqual(8);
    expect(new Set(backupCodes).size).toBe(backupCodes.length);
    expect(await blockingAxeViolations(page)).toEqual([]);
    expect(await layoutProblems(page)).toEqual([]);
    expect(await wideFontProblems(page)).toEqual([]);
    expect(countActions("SECOND_FACTOR_SET_UP")).toBe(setUpBefore + 1);

    // La liste.
    await page.locator("main").getByRole("link", { name: "Continuer" }).click();
    await expect(page).toHaveURL(new RegExp(`${ADMIN_PATH}$`));
    await expect(page.getByRole("heading", { level: 1, name: "Professionnels" })).toBeVisible();

    // Retour en arrière : ni clé ni codes de secours.
    await page.goBack();
    await expect(page.getByRole("heading", { level: 1, name: "Saisissez votre code" })).toBeVisible();
    const secrets = [key, keyText, ...backupCodes];
    const html = await page.content();
    for (const secret of secrets) expect(html.includes(secret)).toBe(false);

    // Une autre session : code faux gardé dans le champ, puis code de secours, utilisable une fois.
    await context.clearCookies();
    await signInAsAdmin(context, baseURL, setupServer(), null);
    await page.goto(ADMIN_PATH);
    await expect(page).toHaveURL(new RegExp(`${ADMIN_CODE_PATH}$`));
    await hydrated(page);
    const wrong = wrongAppCode(key);
    await codeField(page).fill(wrong);
    await submit(page).click();
    await expect(page.getByText("Ce code ne correspond pas. Vérifiez-le, puis réessayez.")).toBeVisible();
    await expect(codeField(page)).toBeFocused();
    await expect(codeField(page)).toHaveValue(wrong);
    expect(await wideFontProblems(page)).toEqual([]);
    expect(await blockingAxeViolations(page)).toEqual([]);

    const backupField = page.getByLabel("Code de secours", { exact: true });
    const openBackup = async () => {
      await page.getByRole("button", { name: "Utiliser un code de secours" }).click();
      await expect(backupField).toBeFocused();
    };
    await openBackup();
    await submit(page).click();
    await expect(page.getByText("Saisissez un code de secours.")).toBeVisible();
    expect(await wideFontProblems(page)).toEqual([]);
    await backupField.fill(backupCodes[0]!);
    await submit(page).click();
    await expect(page).toHaveURL(new RegExp(`${ADMIN_PATH}$`));

    // Quatrième et cinquième essais refusés, puis la limite.
    await page.goto(ADMIN_CODE_PATH);
    await hydrated(page);
    await openBackup();
    for (let attempt = 4; attempt <= 5; attempt += 1) {
      await backupField.fill(backupCodes[0]!);
      await submit(page).click();
      await expect(
        page.getByText("Ce code de secours ne correspond pas, ou il a déjà servi."),
        `essai ${attempt}`,
      ).toBeVisible();
      await expect(submit(page)).toBeEnabled();
      await expect(submit(page)).not.toHaveAttribute("aria-busy", "true");
    }
    await backupField.fill(backupCodes[1]!);
    await submit(page).click();
    await expect(page.getByText("Trop d'essais. Réessayez un peu plus tard.")).toBeVisible();
    await page.getByRole("button", { name: "Utiliser le code de l'application" }).click();
    await expect(codeField(page)).toHaveValue("");

    // Téléphone perdu : la mise en place est proposée, sans commencer d'elle-même.
    await page.getByRole("button", { name: "Reliez votre application" }).click();
    await expect(
      page.getByText(
        "Un second facteur est déjà en place. Dès que vous continuez, il ne marchera plus, ni ses codes de secours. Préparez votre téléphone et de quoi noter les nouveaux codes.",
      ),
    ).toBeVisible();
    await expect(page.getByText("avec une application d'authentification installée")).toHaveCount(0);
    expect(await wideFontProblems(page)).toEqual([]);
    expect(await blockingAxeViolations(page)).toEqual([]);
    await expect(page.locator("[data-setup-key]")).toHaveCount(0);
    await page.reload();
    await expect(page.getByRole("heading", { level: 1, name: "Saisissez votre code" })).toBeVisible();

    // 320 px, police à 200 % ; hors ligne : rien ne part.
    await page.setViewportSize({ width: 320, height: 740 });
    await enlargeText(page);
    expect(await layoutProblems(page)).toEqual([]);
    await hydrated(page);
    await context.setOffline(true);
    await expect(
      page.getByText("Vous semblez hors ligne. Vérifiez votre connexion, puis réessayez."),
    ).toBeVisible();
    const before = posts;
    await codeField(page).fill("123456");
    await submit(page).click();
    expect(posts).toBe(before);
    await context.setOffline(false);

    // Rien de secret dans aucune adresse demandée.
    const allAddresses = addresses.join("\n");
    for (const secret of [...secrets, wrong]) expect(allAddresses.includes(secret)).toBe(false);
  },
);
