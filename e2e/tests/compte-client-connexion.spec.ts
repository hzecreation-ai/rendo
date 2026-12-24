import { expect, type Page, test } from "@playwright/test";
import { uniqueMobile } from "./helpers/database";
import {
  CLIENT_LOGIN_PATH,
  readWhatsAppCode,
  requestWhatsAppCode,
  signInAsClient,
  waitForCodeStep,
  waitForHydratedField,
  whatsAppMessagesTo,
} from "./helpers/client-login";
import { useOwnClientIp } from "./helpers/pro-login";
import {
  blockingAxeViolations,
  layoutProblems,
  phoneFieldProblemsAtAllSizes,
  singleThemeOf,
} from "./support/page-checks";

// Ticket 027-a : écran C6, connexion et création du compte client par un code reçu sur WhatsApp (faux WhatsApp,
// aucun envoi réel). Le compte client est caché par défaut (`CLIENT_ACCOUNT_VISIBLE`) : les parcours tournent sur le
// deuxième serveur (`@client-account-on`), le premier vérifie que la page reste introuvable.

/** « +212 6 12 34 56 78 » pour « +212612345678 » (règle de `formatClientPhone`). */
function grouped(e164: string): string {
  const [, a, b, c, d, e] = /^\+212(\d)(\d{2})(\d{2})(\d{2})(\d{2})$/.exec(e164) ?? [];
  return `+212 ${a} ${b} ${c} ${d} ${e}`;
}

/** Champs dont le texte dépasse la largeur visible (il défile : début ou fin coupés). */
async function scrolledFields(page: Page): Promise<string[]> {
  return page
    .locator("input:visible")
    .evaluateAll((inputs) =>
      inputs
        .filter((input) => input.scrollWidth > input.clientWidth + 1)
        .map((input) => `#${input.id} : ${input.scrollWidth} > ${input.clientWidth}`),
    );
}

/** Le dernier caractère du rappel « …au {numéro}. » est sur la même ligne que la fin du numéro. */
async function isFinalPunctuationWithNumber(page: Page): Promise<boolean> {
  return page.locator("#c6-sent-to").evaluate((paragraph) => {
    const bdi = paragraph.querySelector("bdi");
    const last = paragraph.lastChild?.lastChild;
    if (!bdi || !last || last.nodeType !== Node.TEXT_NODE) return false;
    const range = document.createRange();
    range.setStart(last, Math.max(0, (last.textContent ?? "").length - 1));
    range.setEnd(last, (last.textContent ?? "").length);
    const lines = [...bdi.getClientRects()];
    const numberEnd = lines[lines.length - 1];
    const point = range.getBoundingClientRect();
    return numberEnd !== undefined && Math.abs(point.top - numberEnd.top) < numberEnd.height / 2;
  });
}

async function useArabic(page: Page, baseURL: string | undefined) {
  await page.context().addCookies([{ name: "NEXT_LOCALE", value: "ar", url: baseURL ?? "" }]);
}

test.describe("compte client caché (interrupteur éteint, CA8)", () => {
  test("/connexion répond « introuvable »", async ({ page }) => {
    const response = await page.goto(CLIENT_LOGIN_PATH);
    expect(response?.status()).toBe(404);
  });
});

test.describe("écran C6 @client-account-on", () => {
  test.beforeEach(async ({ page }) => {
    await useOwnClientIp(page);
  });

  test("CA2 : identité du produit, « +212 » déjà écrit, un seul bouton plein, liens du pied de page", async ({
    page,
  }) => {
    // Venir de la page d'un professionnel en thème « Encre » ne change rien (ADR 007).
    await page.goto("/demo-yasmine");
    await page.goto(CLIENT_LOGIN_PATH);
    await expect(page).toHaveTitle("Connexion · Rendo");
    expect(await singleThemeOf(page)).toBe("brand");
    await expect(
      page.getByRole("heading", { level: 1, name: "Retrouvez tous vos rendez-vous" }),
    ).toBeVisible();
    const phone = page.getByLabel("Votre numéro WhatsApp");
    await expect(phone).toHaveValue("+212 ");
    await expect(phone).toHaveAttribute("type", "tel");
    await expect(phone).toHaveAttribute("autocomplete", "tel");
    await expect(phone).toHaveAttribute("dir", "ltr");
    await expect(page.getByRole("button", { name: "Recevoir un code sur WhatsApp" })).toBeVisible();
    await expect(page.getByRole("link", { name: "Confidentialité" })).toBeVisible();
    await expect(page.getByRole("link", { name: "Espace professionnel" })).toHaveAttribute(
      "href",
      "/pro/connexion",
    );
  });

  test("CA1, CA3 : numéro → code sur WhatsApp → C7 ; la session reste, C6 renvoie sur C7", async ({
    page,
  }) => {
    const phone = uniqueMobile();
    await page.goto(CLIENT_LOGIN_PATH);
    await requestWhatsAppCode(page, phone);
    const title = page.getByRole("heading", { level: 1, name: "Saisissez votre code" });
    await expect(title).toBeVisible();
    // Le focus va sur le titre du second temps (maquette C6, critère 4).
    await expect(title).toBeFocused();
    await expect(
      page.getByText(`Nous avons envoyé un code à 6 chiffres sur WhatsApp, au ${grouped(phone)}.`),
    ).toBeVisible();
    await expect(
      page.getByText("Il est valable 5 minutes. Il arrive dans WhatsApp, de la part de Rendo."),
    ).toBeVisible();
    const codeField = page.getByLabel("Code à 6 chiffres");
    await expect(codeField).toHaveAttribute("autocomplete", "one-time-code");
    await expect(codeField).toHaveAttribute("inputmode", "numeric");

    const code = await readWhatsAppCode(phone);
    const wrong = code === "000000" ? "111111" : "000000";
    await codeField.fill(wrong);
    await page.getByRole("button", { name: "Continuer", exact: true }).click();
    await expect(page.getByText("Ce code ne correspond pas. Vérifiez-le, puis réessayez.")).toBeVisible();
    await expect(page.getByLabel("Code à 6 chiffres")).toHaveValue(wrong);

    await page.getByLabel("Code à 6 chiffres").fill(code);
    await page.getByRole("button", { name: "Continuer", exact: true }).click();
    await expect(page).toHaveURL(/\/mes-rendez-vous$/);

    // Client déjà connecté : C6 l'envoie sur C7, et la page « retour » acceptée est respectée.
    await page.goto(CLIENT_LOGIN_PATH);
    await expect(page).toHaveURL(/\/mes-rendez-vous$/);
    await page.goto(`${CLIENT_LOGIN_PATH}?retour=${encodeURIComponent("https://exemple.com")}`);
    await expect(page).toHaveURL(/\/mes-rendez-vous$/);
  });

  test("CA4 : un client connecté n'entre dans aucune page du professionnel", async ({ page }) => {
    await signInAsClient(page, uniqueMobile());
    for (const path of ["/pro", "/pro/profil", "/pro/reglages"]) {
      await page.goto(path);
      await expect(page, path).toHaveURL(/\/pro\/connexion$/);
      await expect(page.getByLabel("Votre adresse e-mail")).toBeVisible();
    }
    // Routes de l'espace : refus « pas de session de professionnel » (401), jamais ses données.
    const api = await page.request.get("/api/pro/agenda");
    expect(api.status()).toBe(401);
  });

  test("CA6 : numéro vide, numéro invalide ; la saisie est gardée", async ({ page }) => {
    await page.goto(CLIENT_LOGIN_PATH);
    await page.getByRole("button", { name: "Recevoir un code sur WhatsApp" }).click();
    await expect(page.getByText("Indiquez votre numéro WhatsApp.")).toBeVisible();
    await expect(page.getByLabel("Votre numéro WhatsApp")).toBeFocused();

    await requestWhatsAppCode(page, "+212 512 34 56 78");
    await expect(
      page.getByText("Vérifiez ce numéro\u00A0: il faut un numéro de mobile, avec l'indicatif du pays."),
    ).toBeVisible();
    await expect(page.getByLabel("Votre numéro WhatsApp")).toHaveValue("+212 512 34 56 78");
    await expect(page.getByLabel("Votre numéro WhatsApp")).toHaveAttribute("aria-invalid", "true");
  });

  test("« Changer de numéro » et « Recevoir un nouveau code »", async ({ page }) => {
    const phone = uniqueMobile();
    await page.goto(CLIENT_LOGIN_PATH);
    await requestWhatsAppCode(page, phone);
    await readWhatsAppCode(phone);
    await page.getByRole("button", { name: "Recevoir un nouveau code" }).click();
    await expect(
      page.getByText("Nous vous avons envoyé un nouveau code. Utilisez le dernier reçu."),
    ).toBeVisible();
    expect(await readWhatsAppCode(phone, 2)).toMatch(/^\d{6}$/);
    // Retour au premier temps, numéro gardé ; aucun code de plus ne part.
    await page.getByRole("button", { name: "Changer de numéro" }).click();
    await expect(page.getByLabel("Votre numéro WhatsApp")).toHaveValue(phone);
    expect(whatsAppMessagesTo(phone)).toHaveLength(2);
  });

  test("CA8 : double appui sur l'envoi, un seul code part", async ({ page }) => {
    const phone = uniqueMobile();
    await page.goto(CLIENT_LOGIN_PATH);
    await page.getByLabel("Votre numéro WhatsApp").fill(phone);
    await page.getByRole("button", { name: "Recevoir un code sur WhatsApp" }).dblclick();
    await expect(page.getByRole("heading", { level: 1, name: "Saisissez votre code" })).toBeVisible();
    await readWhatsAppCode(phone);
    expect(whatsAppMessagesTo(phone)).toHaveLength(1);
  });

  test("au clavier seul : numéro → code → C7", async ({ page }) => {
    const phone = uniqueMobile();
    await page.goto(CLIENT_LOGIN_PATH);
    await page.getByLabel("Votre numéro WhatsApp").focus();
    await page.keyboard.press("ControlOrMeta+a");
    await page.keyboard.type(phone);
    await page.keyboard.press("Enter");
    await expect(page.getByRole("heading", { level: 1, name: "Saisissez votre code" })).toBeFocused();
    await page.keyboard.press("Tab");
    await expect(page.getByLabel("Code à 6 chiffres")).toBeFocused();
    await page.keyboard.type(await readWhatsAppCode(phone));
    await page.keyboard.press("Enter");
    await expect(page).toHaveURL(/\/mes-rendez-vous$/);
  });

  test("hors ligne : encadré gris, rien ne part, la saisie reste", async ({ page, context }) => {
    const phone = uniqueMobile();
    await page.goto(CLIENT_LOGIN_PATH);
    await page.getByLabel("Votre numéro WhatsApp").fill(phone);
    await context.setOffline(true);
    await expect(
      page.getByText("Vous semblez hors ligne. Vérifiez votre connexion, puis réessayez."),
    ).toBeVisible();
    await page.getByRole("button", { name: "Recevoir un code sur WhatsApp" }).click();
    await expect(page.getByLabel("Votre numéro WhatsApp")).toHaveValue(phone);
    expect(whatsAppMessagesTo(phone)).toHaveLength(0);
    await context.setOffline(false);
    await expect(
      page.getByText("Vous semblez hors ligne. Vérifiez votre connexion, puis réessayez."),
    ).toHaveCount(0);
  });

  test("arabe, numéro étranger : accepté, rappelé de gauche à droite", async ({
    page,
    baseURL,
  }, testInfo) => {
    // Un seul projet : chaque passage consomme la part « étranger » du plafond (10 par jour, compteur commun).
    test.skip(
      testInfo.project.name !== "chromium-desktop-views-off",
      "un seul envoi vers l'étranger par lancement",
    );
    await useArabic(page, baseURL);
    // Mobile français fictif dans une tranche attribuée (0645…), différent à chaque lancement.
    const phone = `+33645${String(Date.now()).slice(-6)}`;
    await page.goto(CLIENT_LOGIN_PATH);
    await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
    await expect(page.getByRole("heading", { level: 1, name: "اطّلعوا على جميع مواعيدكم" })).toBeVisible();
    await requestWhatsAppCode(page, phone, "تلقي رمز على واتساب");
    await expect(page.getByRole("heading", { level: 1, name: "أدخلوا الرمز" })).toBeVisible();
    await waitForCodeStep(page, "أدخلوا الرمز");
    const sentTo = page.locator("#c6-sent-to bdi");
    await expect(sentTo).toHaveAttribute("dir", "ltr");
    await expect(sentTo).toHaveText(/^\+33 6 /);
    await page.getByLabel("الرمز المكوّن من 6 أرقام").fill(await readWhatsAppCode(phone));
    await page.getByRole("button", { name: "متابعة", exact: true }).click();
    await expect(page).toHaveURL(/\/mes-rendez-vous$/);
  });

  for (const locale of ["fr", "ar"] as const) {
    test(`${locale} : axe sans violation critique ou sérieuse, aux deux temps`, async ({ page, baseURL }) => {
      if (locale === "ar") await useArabic(page, baseURL);
      await page.goto(CLIENT_LOGIN_PATH);
      expect(await blockingAxeViolations(page)).toEqual([]);
      const phone = uniqueMobile();
      await requestWhatsAppCode(
        page,
        phone,
        locale === "fr" ? "Recevoir un code sur WhatsApp" : "تلقي رمز على واتساب",
      );
      await expect(page.locator("#c6-code")).toBeVisible();
      expect(await blockingAxeViolations(page)).toEqual([]);
    });

    test(`BUG-033 : ${locale}, le numéro se lit en entier, police normale et à 200 %`, async ({
      page,
      baseURL,
    }) => {
      if (locale === "ar") await useArabic(page, baseURL);
      await page.goto(CLIENT_LOGIN_PATH);
      const field = page.locator("#c6-phone");
      await waitForHydratedField(field);
      expect(await phoneFieldProblemsAtAllSizes(page, field, { hasPrefix: false })).toEqual([]);
    });

    test(`${locale} : 320 px et police à 200 %, rien de coupé, aux deux temps`, async ({ page, baseURL }) => {
      if (locale === "ar") await useArabic(page, baseURL);
      await page.setViewportSize({ width: 320, height: 640 });
      await page.goto(CLIENT_LOGIN_PATH);
      await page.addStyleTag({ content: "html { font-size: 200% !important; }" });
      expect(await layoutProblems(page)).toEqual([]);
      const phone = uniqueMobile();
      await requestWhatsAppCode(
        page,
        phone,
        locale === "fr" ? "Recevoir un code sur WhatsApp" : "تلقي رمز على واتساب",
      );
      await expect(page.locator("#c6-code")).toBeVisible();
      await page.addStyleTag({ content: "html { font-size: 200% !important; }" });
      expect(await layoutProblems(page)).toEqual([]);
      // Revue + QA 027-a : les 6 chiffres (les plus larges) tiennent dans le champ, sans défiler ni être coupés.
      await page.locator("#c6-code").fill("888888");
      expect(await scrolledFields(page)).toEqual([]);
      // Le point final reste sur la ligne de la fin du numéro.
      expect(await isFinalPunctuationWithNumber(page)).toBe(true);
    });
  }
});
