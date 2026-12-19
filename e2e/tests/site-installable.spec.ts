import { randomInt, randomUUID } from "node:crypto";
import { type BrowserContext, expect, type Page, test } from "@playwright/test";
import {
  addWeeklyAvailability,
  createBookableProfessional,
  createManagedAppointment,
  createProfessionalProfile,
  readAppointments,
  runSql,
} from "./helpers/database";
import { signIn, useOwnClientIp } from "./helpers/pro-login";
import { blockingAxeViolations, layoutProblems, singleThemeOf } from "./support/page-checks";

// Ticket 023 : site installable (manifeste, icônes) et page « hors ligne » (ADR 009 ; maquette validée
// `site-installable.md`, décision 52). Le service worker, bloqué dans les autres tests (`playwright.config.ts`), est
// permis ici.
test.use({ serviceWorkers: "allow" });

const OFFLINE = {
  pageTitle: "Hors ligne · غير متصل — Rendo",
  fr: {
    title: "Pas de connexion internet",
    body: "Cette page a besoin d'internet pour s'afficher. Vérifiez votre Wi-Fi ou vos données mobiles.",
    auto: "Elle s'ouvrira toute seule quand la connexion reviendra.",
    retry: "Réessayer",
    retrying: "Nouvel essai…",
    stillOffline: "Toujours pas de connexion. Réessayez dans un instant.",
  },
  ar: {
    title: "لا يوجد اتصال بالإنترنت",
    body: "تحتاج هذه الصفحة إلى الإنترنت لتظهر. تحقّقوا من شبكة Wi-Fi أو من بيانات الهاتف.",
    retry: "إعادة المحاولة",
    stillOffline: "لا يزال الاتصال مقطوعًا. أعيدوا المحاولة بعد قليل.",
  },
} as const;

async function useLocale(context: BrowserContext, baseURL: string | undefined, locale: "fr" | "ar") {
  await context.addCookies([{ name: "NEXT_LOCALE", value: locale, url: baseURL! }]);
}

/** Adresses des liens `rel="manifest"` de la page. */
async function manifestLinks(page: Page): Promise<string[]> {
  return page
    .locator('link[rel="manifest"]')
    .evaluateAll((links) => links.map((link) => new URL((link as HTMLLinkElement).href).pathname));
}

/** Attend que le service worker soit actif et contrôle la page. */
async function waitForServiceWorker(page: Page) {
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready;
    if (navigator.serviceWorker.controller) return;
    await new Promise<void>((resolve) =>
      navigator.serviceWorker.addEventListener("controllerchange", () => resolve(), { once: true }),
    );
  });
}

test.describe("manifeste et icônes (CA1, CA4)", () => {
  test("/manifest.webmanifest : critères d'installation de Chrome, icônes servies", async ({ request }) => {
    const response = await request.get("/manifest.webmanifest");
    expect(response.status()).toBe(200);
    expect(response.headers()["content-type"]).toMatch(/^application\/manifest\+json/);
    const manifest = await response.json();
    expect(manifest).toMatchObject({
      id: "/pro",
      start_url: "/pro",
      scope: "/",
      name: "Rendo",
      short_name: "Rendo",
      description: "Vos rendez-vous clients en un seul endroit.",
      lang: "fr",
      dir: "ltr",
      display: "standalone",
      theme_color: "#f6f1e9",
      background_color: "#f6f1e9",
    });
    expect(manifest).not.toHaveProperty("prefer_related_applications");
    const purposes = manifest.icons.map(
      (icon: { sizes: string; purpose: string }) => `${icon.sizes} ${icon.purpose}`,
    );
    expect(purposes).toEqual(["192x192 any", "512x512 any", "512x512 maskable", "512x512 monochrome"]);
    for (const icon of manifest.icons as { src: string; sizes: string }[]) {
      const image = await request.get(icon.src);
      expect(image.status(), icon.src).toBe(200);
      expect(image.headers()["content-type"], icon.src).toMatch(/^image\/png/);
      const png = await image.body();
      expect(`${png.readUInt32BE(16)}x${png.readUInt32BE(20)}`, icon.src).toBe(icon.sizes);
    }
  });

  test("relié à la présentation et à P1, jamais aux pages des clients ni aux pages communes", async ({
    page,
    context,
    baseURL,
  }) => {
    for (const path of ["/", "/ar", "/pro/connexion"]) {
      await page.goto(path);
      expect(await manifestLinks(page), path).toEqual(["/manifest.webmanifest"]);
      await expect(page.locator('meta[name="apple-mobile-web-app-title"]'), path).toHaveAttribute(
        "content",
        "Rendo",
      );
    }
    await useLocale(context, baseURL, "fr");
    const slug = `installable-${randomUUID().slice(0, 8)}`;
    createBookableProfessional({ slug, theme: "CLAY", ranges: [] });
    const token = createManagedAppointment({
      slug,
      startsAt: new Date(Date.now() + 3 * 86_400_000),
      locale: "fr",
    });
    for (const path of [
      `/${slug}`,
      `/rdv/${token}`,
      "/confidentialite",
      "/suppression-compte",
      "/ar/suppression-compte",
      "/hors-ligne",
      `/adresse-inconnue-${randomUUID()}`,
    ]) {
      await page.goto(path);
      expect(await manifestLinks(page), path).toEqual([]);
      await expect(page.locator('meta[name="apple-mobile-web-app-title"]'), path).toHaveCount(0);
    }
  });

  test("espace du professionnel : chaque page est reliée au manifeste", async ({ page }) => {
    await useOwnClientIp(page);
    const email = await signIn(page);
    createProfessionalProfile(email, "INK", `installable-${randomUUID().slice(0, 8)}`);
    addWeeklyAvailability(email);
    for (const path of ["/pro", "/pro/clients", "/pro/lien", "/pro/reglages"]) {
      await page.goto(path);
      await expect(page.locator("[data-theme]").first(), path).toBeVisible();
      expect(await manifestLinks(page), path).toEqual(["/manifest.webmanifest"]);
    }
  });
});

test.describe("service worker sans cache (CA2)", () => {
  test("/sw.js : servi sans cache, n'appelle jamais le stockage de cache, page hors ligne écrite dedans", async ({
    request,
  }) => {
    const response = await request.get("/sw.js");
    expect(response.status()).toBe(200);
    expect(response.headers()["content-type"]).toMatch(/^text\/javascript/);
    expect(response.headers()["cache-control"]).toBe("no-cache");
    const source = await response.text();
    expect(source).not.toMatch(/\bcaches\b/);
    expect(source).toContain(OFFLINE.fr.title);
    expect(source).toContain(OFFLINE.ar.title);
  });

  test("inscrit aussi sur la page d'un client, sans rien garder ; les pages s'ouvrent normalement", async ({
    page,
    browserName,
  }) => {
    test.skip(
      browserName !== "chromium",
      "service worker vérifié sous Chromium (WebKit de Playwright : essai à la main)",
    );
    const slug = `installable-${randomUUID().slice(0, 8)}`;
    createBookableProfessional({ slug, theme: "NIGHT_SAFFRON", ranges: [] });
    await page.goto(`/${slug}`);
    await waitForServiceWorker(page);
    expect(await page.evaluate(() => navigator.serviceWorker.controller?.scriptURL)).toMatch(/\/sw\.js$/);
    // Navigations relayées par le service worker : la page demandée s'ouvre, une erreur du serveur passe telle quelle.
    await page.goto("/pro/connexion");
    await expect(page.locator("h1")).toBeVisible();
    expect(await manifestLinks(page)).toEqual(["/manifest.webmanifest"]);
    const unknown = await page.goto(`/une/adresse/inconnue-${randomUUID()}`);
    expect(unknown?.status()).toBe(404);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Cette page est introuvable");
    expect(await page.evaluate(() => caches.keys())).toEqual([]);
  });
});

test.describe("parcours principaux avec le service worker actif (CA2, revue + QA)", () => {
  // Le reste de la suite tourne sans service worker (`playwright.config.ts`) : ces deux parcours vérifient que les
  // navigations relayées par lui ne cassent ni la connexion, ni la session glissante, ni l'envoi d'un formulaire.
  test.skip(({ browserName }) => browserName !== "chromium", "service worker vérifié sous Chromium");

  test("connexion par code, espace du professionnel, session prolongée (cookie posé à travers lui)", async ({
    page,
    context,
  }) => {
    await useOwnClientIp(page);
    await page.goto("/pro/connexion");
    await waitForServiceWorker(page);
    const email = await signIn(page);
    expect(await page.evaluate(() => Boolean(navigator.serviceWorker.controller))).toBe(true);
    await page.goto("/pro/reglages");
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();

    // Session ouverte il y a deux jours : la visite suivante la prolonge. Le `Set-Cookie` d'une réponse relayée par
    // le service worker n'est pas visible de Playwright : on lit le cookie gardé par le navigateur.
    runSql(
      `UPDATE "Session" SET "expiresAt" = now() + interval '58 days' ` +
        `WHERE "userId" = (SELECT "id" FROM "User" WHERE "email" = '${email}');`,
    );
    const sessionCookie = (await context.cookies()).find((cookie) => cookie.name.endsWith("session_token"))!;
    await context.addCookies([{ ...sessionCookie, expires: Math.floor(Date.now() / 1000) + 58 * 86_400 }]);
    await page.goto("/pro/profil");
    await expect(page.getByRole("heading", { level: 1, name: "Votre profil" })).toBeVisible();
    const refreshed = (await context.cookies()).find((cookie) => cookie.name.endsWith("session_token"))!;
    expect((refreshed.expires * 1000 - Date.now()) / 86_400_000).toBeGreaterThan(59);
    expect(await page.evaluate(() => caches.keys())).toEqual([]);
  });

  test("réservation d'un client : C1 → C2 → C3, rendez-vous enregistré", async ({ page }) => {
    await useOwnClientIp(page);
    const slug = `installable-${randomUUID().slice(0, 8)}`;
    createBookableProfessional({
      slug,
      ranges: [0, 1, 2, 3, 4, 5, 6].map((weekday) => ({
        weekday,
        start: "09:00",
        end: "18:00",
        mode: "IN_PERSON" as const,
      })),
    });
    await page.goto(`/${slug}`);
    await waitForServiceWorker(page);
    await page.locator(`main a[href^="/${slug}/reserver?creneau="]`).first().click();
    await page.getByLabel("Votre nom", { exact: true }).fill("Client Essai");
    await page
      .getByLabel("Votre numéro WhatsApp", { exact: true })
      .fill(`+212 6${randomInt(10_000_000, 99_999_999)}`);
    await page.getByRole("button", { name: "Réserver" }).click();
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Votre rendez-vous est réservé");
    expect(readAppointments(slug)).toHaveLength(1);
    expect(await page.evaluate(() => Boolean(navigator.serviceWorker.controller))).toBe(true);
  });
});

test.describe("page « hors ligne » (CA2, CA5)", () => {
  test("sans réseau : la page hors ligne remplace la page demandée ; « Réessayer » ; retour du réseau", async ({
    page,
    context,
    browserName,
  }) => {
    test.skip(
      browserName !== "chromium",
      "service worker vérifié sous Chromium (WebKit de Playwright : essai à la main)",
    );
    await page.goto("/");
    await waitForServiceWorker(page);

    await context.setOffline(true);
    const response = await page.goto("/pro");
    expect(response?.status()).toBe(503);
    expect(new URL(page.url()).pathname).toBe("/pro");
    await expect(page).toHaveTitle(OFFLINE.pageTitle);
    expect(await singleThemeOf(page)).toBe("brand");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(OFFLINE.fr.title);
    await expect(page.getByRole("heading", { level: 2 })).toHaveText(OFFLINE.ar.title);
    expect(await page.evaluate(() => caches.keys())).toEqual([]);

    // « Réessayer » sans réseau : « Nouvel essai… », puis l'encadré gris ; pas de rechargement, le focus reste.
    const retry = page.getByRole("button", { name: OFFLINE.fr.retry, exact: true });
    await retry.click();
    await expect(page.locator('section[lang="fr"] button')).toHaveText(OFFLINE.fr.retrying);
    await expect(page.locator("#offline-status-fr")).toHaveText(OFFLINE.fr.stillOffline);
    await expect(retry).toHaveText(OFFLINE.fr.retry);
    await expect(retry).toBeFocused();
    await expect(page.locator("#offline-status-ar")).toBeEmpty();
    expect(new URL(page.url()).pathname).toBe("/pro");

    // Retour du réseau : la page demandée s'ouvre seule (sans session : P1).
    await context.setOffline(false);
    await page.waitForURL("**/pro/connexion");
    await expect(page.getByRole("heading", { level: 1 })).not.toHaveText(OFFLINE.fr.title);
  });

  test("« Réessayer » quand le réseau répond : la page se recharge, à la même adresse", async ({ page }) => {
    // Sur `/hors-ligne`, le réseau est là : le bouton arabe vérifie, puis recharge la page (même adresse).
    await page.goto("/hors-ligne");
    await page.evaluate(() => Object.assign(window, { avantRechargement: true }));
    const retry = page.getByRole("button", { name: OFFLINE.ar.retry });
    const reloaded = page.waitForEvent("load");
    await retry.click();
    await reloaded;
    expect(await page.evaluate(() => "avantRechargement" in window)).toBe(false);
    expect(new URL(page.url()).pathname).toBe("/hors-ligne");
    await expect(page.locator("#offline-status-ar")).toBeEmpty();
  });

  test("/hors-ligne : même page, visible, jamais indexée ; axe ; deux langues", async ({ page }) => {
    const response = await page.goto("/hors-ligne");
    expect(response?.status()).toBe(200);
    expect(response?.headers()["x-robots-tag"]).toBe("noindex, nofollow");
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", "noindex, nofollow");
    await expect(page).toHaveTitle(OFFLINE.pageTitle);
    expect(await singleThemeOf(page)).toBe("brand");
    const fr = page.locator('section[lang="fr"]');
    const ar = page.locator('section[lang="ar"][dir="rtl"]');
    await expect(fr.getByRole("heading", { level: 1 })).toHaveText(OFFLINE.fr.title);
    await expect(fr.getByText(OFFLINE.fr.body)).toBeVisible();
    await expect(fr.getByText(OFFLINE.fr.auto)).toBeVisible();
    await expect(ar.getByRole("heading", { level: 2 })).toHaveText(OFFLINE.ar.title);
    await expect(ar.locator("p").first()).toHaveText(OFFLINE.ar.body);
    await expect(page.getByRole("button")).toHaveCount(2);
    await expect(page.getByRole("link")).toHaveCount(0);
    await expect(page.getByRole("status")).toHaveCount(2);
    expect(await blockingAxeViolations(page)).toEqual([]);
    // Ordre au clavier : bouton français, puis bouton arabe.
    await page.keyboard.press("Tab");
    await expect(fr.getByRole("button")).toBeFocused();
    await page.keyboard.press("Tab");
    await expect(ar.getByRole("button")).toBeFocused();
  });

  test("/hors-ligne à 320 px et police à 200 % : rien de coupé, dessin masqué, boutons d'au moins 48 px", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 320, height: 640 });
    await page.goto("/hors-ligne");
    await page.addStyleTag({ content: "html { font-size: 200% !important; }" });
    await expect(page.locator("svg.drawing")).toBeHidden();
    expect(await layoutProblems(page)).toEqual([]);
    expect(await blockingAxeViolations(page)).toEqual([]);
    for (const button of await page.getByRole("button").all()) {
      expect((await button.boundingBox())!.height).toBeGreaterThanOrEqual(48);
    }
  });

  test("/hors-ligne sur ordinateur : les deux langues côte à côte", async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto("/hors-ligne");
    const frBox = (await page.locator('section[lang="fr"]').boundingBox())!;
    const arBox = (await page.locator('section[lang="ar"]').boundingBox())!;
    expect(Math.abs(frBox.y - arBox.y)).toBeLessThan(2);
    expect(arBox.x).toBeGreaterThan(frBox.x + frBox.width - 2);
    expect(await layoutProblems(page)).toEqual([]);
  });
});
