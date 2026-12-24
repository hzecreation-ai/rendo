import { type BrowserContext, expect, type Page } from "@playwright/test";

/** Envoi d'une action serveur, capturé dans le navigateur avant de partir (ticket 029-d). */
export interface CapturedAction {
  /**
   * Rejoue l'envoi hors du navigateur, avec les cookies de ce contexte, ou sans aucun cookie (`null`). Rend l'adresse
   * où l'action redirige (`null` sinon) ; une action inconnue du serveur (404) fait échouer le test.
   */
  replayAs: (context: BrowserContext | null) => Promise<string | null>;
}

interface CapturedRequest {
  url: string;
  headers: Record<string, string>;
  body: string | null;
}

/**
 * Lance `submit`, capture l'appel de l'action serveur envoyé à `path` et l'arrête : rien n'arrive au serveur tant que
 * le test ne le rejoue pas. Playwright ne sait pas changer les cookies d'une requête du navigateur.
 */
export async function captureAction(
  page: Page,
  path: string,
  submit: () => Promise<void>,
): Promise<CapturedAction> {
  const captured: CapturedRequest[] = [];
  const isActionPath = (url: URL) => url.pathname === path;
  await page.route(isActionPath, async (route) => {
    const request = route.request();
    if (request.method() !== "POST") return route.continue();
    captured.push({ url: request.url(), headers: request.headers(), body: request.postData() });
    await route.abort();
  });
  await submit();
  await expect.poll(() => captured.length).toBe(1);
  await page.unroute(isActionPath);
  const { url, headers, body } = captured[0]!;

  return {
    replayAs: async (context) => {
      const cookies = context ? await context.cookies() : [];
      const response = await fetch(url, {
        method: "POST",
        headers: {
          ...headers,
          cookie: cookies.map(({ name, value }) => `${name}=${value}`).join("; "),
          origin: new URL(url).origin,
        },
        body,
        redirect: "manual",
      });
      expect(response.status).not.toBe(404);
      return response.headers.get("x-action-redirect") ?? response.headers.get("location");
    },
  };
}
