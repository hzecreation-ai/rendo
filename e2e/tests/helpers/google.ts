import { expect, type Page } from "@playwright/test";

// Aides des tests de « Continuer avec Google » (P1 au ticket 013, C6 au ticket 027-g), avec les clés Google factices
// de `playwright.config.ts` : la page de Google est interceptée (`page.route`), rien ne part chez Google. Si une demande
// échappe à l'interception, le réseau fermé des tests l'arrête (`playwright.config.ts`, BUG-045).

export const GOOGLE_PAGE = "https://accounts.google.com/**";

/** Intercepte la page de Google : rend une page vide et garde l'adresse demandée et le nombre de demandes. */
export async function interceptGoogle(page: Page): Promise<() => URL | null> {
  const requests = await interceptGoogleCounting(page);
  return () => requests().at(-1) ?? null;
}

/** Même interception, qui rend toutes les adresses demandées (double appui : une seule demande attendue). */
export async function interceptGoogleCounting(page: Page): Promise<() => URL[]> {
  const requested: URL[] = [];
  await page.route(GOOGLE_PAGE, async (route) => {
    requested.push(new URL(route.request().url()));
    await route.fulfill({
      status: 200,
      contentType: "text/html; charset=utf-8",
      body: "<title>Google simulé</title>",
    });
  });
  return () => [...requested];
}

/**
 * Sans JavaScript, Google est atteint par la **redirection** de l'envoi du formulaire, que `page.route` ne voit pas
 * toujours sous WebKit (BUG-045). Ici, c'est l'envoi lui-même qui est intercepté : le site répond vraiment, sa
 * redirection est lue sans être suivie, et le navigateur reçoit la page simulée. Rend l'adresse demandée chez Google.
 */
export async function submitGoogleFormWithoutScripts(
  page: Page,
  formPath: string,
  buttonName: string,
): Promise<URL> {
  let answer: { status: number; location: string | undefined } | undefined;
  await page.route(
    (url) => url.pathname === formPath,
    async (route) => {
      if (route.request().method() !== "POST") return route.fallback();
      const response = await route.fetch({ maxRedirects: 0 });
      answer = { status: response.status(), location: response.headers().location };
      await route.fulfill({
        status: 200,
        contentType: "text/html; charset=utf-8",
        body: "<title>Google simulé</title>",
      });
    },
  );
  await page.getByRole("button", { name: buttonName, exact: true }).click();
  await expect(page).toHaveTitle("Google simulé");
  expect(answer?.status).toBe(303);
  const google = new URL(answer?.location ?? "");
  expect(google.origin).toBe("https://accounts.google.com");
  return google;
}

/**
 * Attend que la page simulée de Google soit **chargée** (navigation terminée), puis rend l'adresse demandée. Sans
 * cette attente, un `page.goto` lancé pendant la navigation vers Google la coupe en vol : WebKit échoue alors avec
 * « Cannot find web frame for the frame id » (CI de la PR #110, 2026-12-23).
 */
export async function landOnGoogle(page: Page, requestedGoogle: () => URL | null): Promise<URL> {
  await expect.poll(requestedGoogle).not.toBeNull();
  await page.waitForURL(GOOGLE_PAGE);
  await expect(page).toHaveTitle("Google simulé");
  return requestedGoogle()!;
}
