import { type BrowserContext, expect, type Page, test } from "@playwright/test";
import { interceptGoogle, landOnGoogle } from "./helpers/google";
import { LOGIN_PATH, useOwnClientIp } from "./helpers/pro-login";

// BUG-026 : écran de départ d'une connexion Google perdu par Better Auth (ligne d'état absente : ici un état qu'il ne
// connaît pas). Le cookie d'origine `rdv_google_origin`, posé au départ, ramène sur l'écran d'où l'on est parti (C6
// ou P1) ; la route de retour n'y touche jamais (il expire seul après une heure) : un retour rejoué revient encore sur
// le même écran. BUG-029 : un seul encadré d'erreur de Google sur P1, avec le formulaire d'arrivée.
// Clés Google factices (playwright.config.ts) : la page de Google est interceptée, rien ne part chez Google.

const ORIGIN_COOKIE = "rdv_google_origin";
const LOST_STATE_CALLBACK = "/api/auth/callback/google?code=x&state=etat-inconnu";
const TEXT = {
  google: "Continuer avec Google",
  proCancelled: "La connexion avec Google n'a pas abouti. Réessayez, ou recevez un code par e-mail.",
  clientCancelled: "La connexion avec Google n'a pas abouti. Réessayez, ou recevez un code sur WhatsApp.",
  useWhatsApp: "Recevoir plutôt un code sur WhatsApp",
  useEmail: "Recevoir plutôt un code par e-mail",
};

async function originCookie(context: BrowserContext) {
  return (await context.cookies()).find((cookie) => cookie.name === ORIGIN_COOKIE);
}

/** Appui sur « Continuer avec Google » depuis l'écran ouvert ; attend la page de Google simulée. */
async function startGoogle(page: Page) {
  const requestedGoogle = await interceptGoogle(page);
  await page.getByRole("button", { name: TEXT.google, exact: true }).click();
  await landOnGoogle(page, requestedGoogle);
}

test.describe("BUG-026 : retour de Google sans état, départ depuis C6 @client-account-on", () => {
  test("C6 pose le cookie d'origine `client` ; le retour sans état ramène sur C6, et encore après une nouvelle visite", async ({
    page,
    context,
  }) => {
    await useOwnClientIp(page);
    await page.goto("/connexion");
    await startGoogle(page);
    const cookie = await originCookie(context);
    expect(cookie).toMatchObject({
      value: "client",
      path: "/api/auth/callback/google",
      httpOnly: true,
      sameSite: "Lax",
    });
    expect(cookie?.expires).toBeGreaterThan(Date.now() / 1000 + 3500);
    expect(cookie?.expires).toBeLessThanOrEqual(Date.now() / 1000 + 3600 + 5);

    await page.goto(LOST_STATE_CALLBACK);
    await expect(page).toHaveURL(/\/connexion\?error=[a-z0-9_]+$/);
    await expect(page.locator("main").getByRole("alert")).toHaveText(TEXT.clientCancelled);
    expect((await originCookie(context))?.value).toBe("client");

    // Retour rejoué (« précédent » puis rechargement) : même adresse de retour visitée à nouveau → encore C6.
    await page.goto(LOST_STATE_CALLBACK);
    await expect(page).toHaveURL(/\/connexion\?error=[a-z0-9_]+$/);
    await expect(page.locator("main").getByRole("alert")).toHaveText(TEXT.clientCancelled);
    expect((await originCookie(context))?.value).toBe("client");
  });

  test("départ depuis P1 (cookie `pro`), même compte client ouvert : retour sans état sur P1, et encore après une nouvelle visite", async ({
    page,
    context,
  }) => {
    await useOwnClientIp(page);
    await page.goto(LOGIN_PATH);
    await startGoogle(page);
    expect((await originCookie(context))?.value).toBe("pro");

    await page.goto(LOST_STATE_CALLBACK);
    await expect(page).toHaveURL(new RegExp(`${LOGIN_PATH}\\?error=[a-z0-9_]+$`));
    await expect(page.locator("main").getByRole("alert")).toHaveText(TEXT.proCancelled);
    expect((await originCookie(context))?.value).toBe("pro");

    await page.goto(LOST_STATE_CALLBACK);
    await expect(page).toHaveURL(new RegExp(`${LOGIN_PATH}\\?error=[a-z0-9_]+$`));
    await expect(page.locator("main").getByRole("alert")).toHaveText(TEXT.proCancelled);
    expect((await originCookie(context))?.value).toBe("pro");
  });
});

test.describe("BUG-026 : compte client caché", () => {
  test("cookie `client` resté d'avant : retour sans état sur P1, jamais sur C6", async ({
    page,
    baseURL,
  }) => {
    await useOwnClientIp(page);
    await page
      .context()
      .addCookies([{ name: ORIGIN_COOKIE, value: "client", url: `${baseURL}/api/auth/callback/google` }]);
    await page.goto(LOST_STATE_CALLBACK);
    await expect(page).toHaveURL(new RegExp(`${LOGIN_PATH}\\?error=[a-z0-9_]+$`));
    await expect(page.locator("main").getByRole("alert")).toHaveText(TEXT.proCancelled);
  });
});

test.describe("BUG-029 : un seul encadré Google sur P1 avec le code sur WhatsApp @pro-whatsapp-on", () => {
  test("arrivée sur l'e-mail : un encadré ; WhatsApp n'en a pas ; retour à l'e-mail : l'encadré", async ({
    page,
  }) => {
    await useOwnClientIp(page);
    await page.goto(`${LOGIN_PATH}?error=access_denied`);
    const alerts = page.locator('main [role="alert"]');
    await expect(alerts).toHaveCount(1);
    await expect(alerts).toHaveText(TEXT.proCancelled);
    await expect(alerts).toBeVisible();

    await page.getByRole("button", { name: TEXT.useWhatsApp }).click();
    await expect(page.getByLabel("Votre numéro WhatsApp")).toBeFocused();
    await expect(page.locator('main [role="alert"]:visible')).toHaveCount(0);
    await expect(page.getByRole("button", { name: TEXT.google, exact: true })).toBeVisible();

    await page.getByRole("button", { name: TEXT.useEmail }).click();
    await expect(page.locator('main [role="alert"]:visible')).toHaveText(TEXT.proCancelled);
  });

  test("arrivée sur WhatsApp (`?moyen=whatsapp`) : un seul encadré, au-dessus du bouton Google", async ({
    page,
  }) => {
    await useOwnClientIp(page);
    await page.goto(`${LOGIN_PATH}?moyen=whatsapp&error=access_denied`);
    const alerts = page.locator('main [role="alert"]');
    await expect(alerts).toHaveCount(1);
    await expect(alerts).toBeVisible();
    const google = page.getByRole("button", { name: TEXT.google, exact: true });
    const isAlertFirst = await alerts.evaluate(
      (alert, button) => Boolean(alert.compareDocumentPosition(button!) & Node.DOCUMENT_POSITION_FOLLOWING),
      await google.elementHandle(),
    );
    expect(isAlertFirst).toBe(true);
  });
});
