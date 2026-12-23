import { expect, type Page, test } from "@playwright/test";
import { LOGIN_PATH, blockingAxeViolations, horizontalOverflow, useOwnClientIp } from "./helpers/pro-login";

// Ticket 013 : « Continuer avec Google » sur P1, avec des clés Google **factices** (playwright.config.ts). La page de
// Google est interceptée (`page.route`) : rien ne part chez Google. Le retour de Google est simulé en ouvrant
// `/api/auth/callback/google?error=…&state=…` avec l'état intercepté (refus ou annulation, CA5). L'arrivée réussie
// est couverte par les tests d'intégration (`apps/web/src/auth/google.int.test.ts`) et par l'essai réel (CA7).

const GOOGLE_PAGE = "https://accounts.google.com/**";

const TEXTS = {
  fr: {
    google: "Continuer avec Google",
    or: "ou",
    send: "Recevoir un code par e-mail",
    email: "Votre adresse e-mail",
    cancelled: "La connexion avec Google n'a pas abouti. Réessayez, ou recevez un code par e-mail.",
    offline: "Vous semblez hors ligne",
  },
  ar: {
    google: "المتابعة باستخدام Google",
    or: "أو",
    send: "تلقي رمز عبر البريد الإلكتروني",
    email: "بريدكم الإلكتروني",
    cancelled: "لم يكتمل تسجيل الدخول عبر Google. أعيدوا المحاولة، أو تلقوا رمزًا عبر البريد الإلكتروني.",
    offline: "يبدو أنكم غير متصلين بالإنترنت",
  },
} as const;

/** Intercepte la page de Google : rend une page vide et garde l'adresse demandée (rien ne part). */
async function interceptGoogle(page: Page): Promise<() => URL | null> {
  let requested: URL | null = null;
  await page.route(GOOGLE_PAGE, async (route) => {
    requested = new URL(route.request().url());
    await route.fulfill({
      status: 200,
      contentType: "text/html; charset=utf-8",
      body: "<title>Google simulé</title>",
    });
  });
  return () => requested;
}

/**
 * Attend que la page simulée de Google soit **chargée** (navigation terminée), puis rend l'adresse demandée. Sans
 * cette attente, un `page.goto` lancé pendant la navigation vers Google la coupe en vol : WebKit échoue alors avec
 * « Cannot find web frame for the frame id » (CI de la PR #110, 2026-12-23).
 */
async function landOnGoogle(page: Page, requestedGoogle: () => URL | null): Promise<URL> {
  await expect.poll(requestedGoogle).not.toBeNull();
  await page.waitForURL(GOOGLE_PAGE);
  await expect(page).toHaveTitle("Google simulé");
  return requestedGoogle()!;
}

async function openP1(page: Page, locale: "fr" | "ar", path = LOGIN_PATH) {
  await useOwnClientIp(page);
  await page.goto(`/langue?vers=${locale}&retour=${encodeURIComponent(path)}`);
  await expect(page.locator("html")).toHaveAttribute("lang", locale);
}

for (const locale of ["fr", "ar"] as const) {
  const text = TEXTS[locale];

  test.describe(`P1 avec Google (${locale})`, () => {
    test("Google en premier, « ou », puis le code par e-mail en bouton à contour", async ({ page }) => {
      const errors: string[] = [];
      page.on("pageerror", (error) => errors.push(error.message));
      await openP1(page, locale);

      const google = page.getByRole("button", { name: text.google, exact: true });
      await expect(google).toBeVisible();
      // Logo décoratif : le bouton se lit seulement « Continuer avec Google ».
      await expect(google.locator("svg")).toHaveAttribute("aria-hidden", "true");
      await expect(page.locator("main").getByText(text.or, { exact: true })).toBeVisible();

      // Ordre : bouton Google, puis le champ de l'adresse, puis « Recevoir un code par e-mail ».
      const emailField = page.getByLabel(text.email);
      const isGoogleFirst = await google.evaluate(
        (button, field) => Boolean(button.compareDocumentPosition(field!) & Node.DOCUMENT_POSITION_FOLLOWING),
        await emailField.elementHandle(),
      );
      expect(isGoogleFirst).toBe(true);
      // Google n'est pas dans le formulaire du code (son propre formulaire).
      expect(
        await google.evaluate((button) =>
          (button as HTMLButtonElement).form?.contains(document.getElementById("pro-login-email")),
        ),
      ).toBe(false);

      // Un seul bouton mis en avant : « Recevoir un code par e-mail » est à contour, pas de la couleur du produit.
      const send = page.getByRole("button", { name: text.send });
      await expect(send).not.toHaveClass(/(^|\s)bg-primary(\s|$)/);
      await expect(send).toHaveClass(/\bbg-surface\b/);
      // Allure imposée par Google : fond blanc.
      expect(await google.evaluate((button) => getComputedStyle(button).backgroundColor)).toBe(
        "rgb(255, 255, 255)",
      );

      expect(await horizontalOverflow(page)).toBeLessThanOrEqual(0);
      expect(await blockingAxeViolations(page)).toEqual([]);
      expect(errors).toEqual([]);
    });

    test("le clic mène à Google (client, adresse de retour, état) ; un refus revient sur P1 avec un message", async ({
      page,
      baseURL,
    }) => {
      const requestedGoogle = await interceptGoogle(page);
      await openP1(page, locale);
      await page.getByRole("button", { name: text.google, exact: true }).click();
      const google = await landOnGoogle(page, requestedGoogle);
      expect(google.origin + google.pathname).toBe("https://accounts.google.com/o/oauth2/v2/auth");
      expect(google.searchParams.get("client_id")).toBe("e2e-not-a-real-client");
      expect(google.searchParams.get("redirect_uri")).toBe(`${baseURL}/api/auth/callback/google`);
      expect(google.searchParams.get("scope")?.split(" ").sort()).toEqual(["email", "openid", "profile"]);
      const state = google.searchParams.get("state");
      expect(state).toBeTruthy();

      // Refus chez Google : Google renverrait ici ; Better Auth renvoie sur P1 avec l'erreur.
      await page.goto(`/api/auth/callback/google?error=access_denied&state=${state}`);
      await expect(page).toHaveURL(/\/pro\/connexion\?error=access_denied/);
      const alert = page.locator("main").getByRole("alert");
      await expect(alert).toHaveText(text.cancelled);
      // Jamais le code brut à l'écran ; le formulaire du code reste prêt, Google aussi.
      await expect(page.locator("main")).not.toContainText("access_denied");
      await expect(page.getByLabel(text.email)).toBeEditable();
      await expect(page.getByRole("button", { name: text.google, exact: true })).toBeVisible();
      expect(await blockingAxeViolations(page)).toEqual([]);
    });
  });
}

test.describe("P1 avec Google : cas particuliers", () => {
  test("adresse de retour (`?retour=`) : gardée après un refus chez Google", async ({ page }) => {
    const requestedGoogle = await interceptGoogle(page);
    const returnPath = "/pro/rendez-vous/0b8f1c2e-1111-4222-8333-944455556666";
    await openP1(page, "fr", `${LOGIN_PATH}?retour=${encodeURIComponent(returnPath)}`);
    await page.getByRole("button", { name: TEXTS.fr.google, exact: true }).click();
    const state = (await landOnGoogle(page, requestedGoogle)).searchParams.get("state");

    await page.goto(`/api/auth/callback/google?error=access_denied&state=${state}`);
    const url = new URL(page.url());
    expect(url.pathname).toBe(LOGIN_PATH);
    expect(url.searchParams.get("retour")).toBe(returnPath);
    await expect(page.locator("main").getByRole("alert")).toHaveText(TEXTS.fr.cancelled);
  });

  test("hors ligne : le bouton Google n'envoie rien, l'encadré « hors ligne » est affiché", async ({
    page,
    context,
  }) => {
    const requestedGoogle = await interceptGoogle(page);
    await openP1(page, "fr");
    await context.setOffline(true);
    await expect(page.locator("main").getByText(TEXTS.fr.offline)).toBeVisible();
    await page.getByRole("button", { name: TEXTS.fr.google, exact: true }).click();
    await page.waitForTimeout(500);
    expect(requestedGoogle()).toBeNull();
    await expect(page).toHaveURL(new RegExp(`${LOGIN_PATH}$`));
    await context.setOffline(false);
  });

  test("état perdu (retour sans le cookie d'état) : P1 avec le message, aucun compte", async ({ page }) => {
    await useOwnClientIp(page);
    await page.goto("/api/auth/callback/google?code=x&state=etat-inconnu");
    await expect(page).toHaveURL(new RegExp(`${LOGIN_PATH}\\?error=`));
    await expect(page.locator("main").getByRole("alert")).toHaveText(TEXTS.fr.cancelled);
  });

  test("seul le retour de Google est ouvert : les autres routes de Better Auth répondent 404", async ({
    request,
  }) => {
    for (const path of ["/api/auth/get-session", "/api/auth/error", "/api/auth/callback/github"]) {
      expect((await request.get(path)).status(), path).toBe(404);
    }
    for (const path of [
      "/api/auth/email-otp/request-email-change",
      "/api/auth/email-otp/change-email",
      "/api/auth/sign-in/social",
      "/api/auth/sign-in/email-otp",
    ]) {
      expect((await request.post(path, { data: {} })).status(), path).toBe(404);
    }
  });
});

test.describe("P1 avec Google, sans JavaScript", () => {
  test.use({ javaScriptEnabled: false });

  test("le formulaire part au serveur, qui renvoie vers la page de Google", async ({ page }) => {
    const requestedGoogle = await interceptGoogle(page);
    await useOwnClientIp(page);
    await page.goto(LOGIN_PATH);
    await page.getByRole("button", { name: TEXTS.fr.google, exact: true }).click();
    expect((await landOnGoogle(page, requestedGoogle)).searchParams.get("client_id")).toBe(
      "e2e-not-a-real-client",
    );
  });
});

test.describe("P1 avec Google et le code sur WhatsApp @pro-whatsapp-on", () => {
  test("le bloc Google reste au-dessus du formulaire WhatsApp, dont le bouton passe à contour", async ({
    page,
  }) => {
    await openP1(page, "fr", `${LOGIN_PATH}?moyen=whatsapp`);
    const google = page.getByRole("button", { name: TEXTS.fr.google, exact: true });
    await expect(google).toBeVisible();
    await expect(page.getByRole("button", { name: TEXTS.fr.google })).toHaveCount(1);
    const send = page.getByRole("button", { name: "Recevoir un code sur WhatsApp" });
    await expect(send).toHaveClass(/\bbg-surface\b/);
    const phoneField = page.getByLabel("Votre numéro WhatsApp");
    const isGoogleFirst = await google.evaluate(
      (button, field) => Boolean(button.compareDocumentPosition(field!) & Node.DOCUMENT_POSITION_FOLLOWING),
      await phoneField.elementHandle(),
    );
    expect(isGoogleFirst).toBe(true);
    expect(await blockingAxeViolations(page)).toEqual([]);
  });
});
