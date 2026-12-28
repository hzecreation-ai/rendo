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
import { changeOnLine, fakeOnLine, startStoppableSite } from "./support/offline-page";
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
    auto: "ستُفتح تلقائيًا عند عودة الاتصال.",
    retry: "إعادة المحاولة",
    retrying: "محاولة جديدة…",
    stillOffline: "لا يزال الاتصال مقطوعًا. أعيدوا المحاولة بعد قليل.",
  },
} as const;

/** BUG-052 : textes quand le navigateur se dit connecté alors que Rendo n'a pas répondu. */
const UNREACHABLE = {
  pageTitle: "Page indisponible · الصفحة غير متاحة — Rendo",
  fr: {
    title: "Rendo ne répond pas pour le moment",
    body: "Cette page n'a pas pu s'afficher. Réessayez dans un instant. Si d'autres sites ne s'ouvrent pas non plus, vérifiez votre connexion.",
    still: "Toujours pas de réponse. Réessayez dans un instant.",
  },
  ar: {
    title: "لا يستجيب Rendo حاليًا",
    body: "تعذّر عرض هذه الصفحة. أعيدوا المحاولة بعد قليل. إذا كانت مواقع أخرى لا تُفتح أيضًا، فتحقّقوا من الاتصال بالإنترنت.",
    still: "لا توجد استجابة بعد. أعيدوا المحاولة بعد قليل.",
  },
} as const;

/** Tracé du Wi-Fi barré et cercle de l'icône d'information (`InfoIcon`), pour reconnaître l'icône de l'encadré. */
const CROSSED_WIFI = 'path[d^="M3 3l18 18"]';
const INFO_CIRCLE = 'circle[r="9"]';

/**
 * Vérifie que la page entière est dans un seul des deux cas : titre d'onglet, titres (visibles et lus par le lecteur
 * d'écran, comme nom du bloc), corps et phrase « Elle s'ouvrira toute seule… », dans les deux langues.
 */
async function expectPageState(page: Page, state: "offline" | "unreachable") {
  const expected = state === "offline" ? OFFLINE : UNREACHABLE;
  await expect(page).toHaveTitle(expected.pageTitle);
  for (const [locale, level] of [
    ["fr", 1],
    ["ar", 2],
  ] as const) {
    const block = page.getByRole("region", { name: expected[locale].title, exact: true });
    await expect(block).toHaveAttribute("lang", locale);
    const heading = block.getByRole("heading");
    await expect(heading).toHaveCount(1);
    await expect(
      block.getByRole("heading", { level, name: expected[locale].title, exact: true }),
    ).toBeVisible();
    await expect(heading).toHaveText(expected[locale].title, { useInnerText: true });
    // Paragraphes affichés, hors encadré gris : le corps, et la phrase seulement hors connexion.
    expect(await block.locator("> p").filter({ visible: true }).allInnerTexts()).toEqual(
      state === "offline" ? [OFFLINE[locale].body, OFFLINE[locale].auto] : [UNREACHABLE[locale].body],
    );
    if (state === "unreachable") {
      expect(await block.ariaSnapshot()).not.toContain(OFFLINE[locale].auto);
    }
  }
}

/** « Réessayer » raté dans un bloc : l'encadré gris du bon cas, dans ce bloc seulement ; le focus reste. */
async function expectFailedRetry(page: Page, locale: "fr" | "ar", state: "offline" | "unreachable") {
  const button = page.getByRole("button", { name: OFFLINE[locale].retry, exact: true });
  if (page.context().browser()?.browserType().name() === "webkit") {
    // Safari ne donne pas le focus à un bouton cliqué : appui au clavier, pour vérifier que le focus reste.
    await button.focus();
    await page.keyboard.press("Enter");
  } else {
    await button.click();
  }
  await expect(page.locator(`section[lang="${locale}"] button`)).toHaveText(OFFLINE[locale].retrying);
  const status = page.locator(`#offline-status-${locale}`);
  await expect(status).toHaveText(
    state === "offline" ? OFFLINE[locale].stillOffline : UNREACHABLE[locale].still,
  );
  await expect(status.locator(CROSSED_WIFI)).toHaveCount(state === "offline" ? 1 : 0);
  await expect(status.locator(INFO_CIRCLE)).toHaveCount(state === "offline" ? 0 : 1);
  await expect(page.locator(`#offline-status-${locale === "fr" ? "ar" : "fr"}`)).toBeEmpty();
  await expect(button).toBeFocused();
  await expectPageState(page, state);
}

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
      "/conditions",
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
    expect(source).toContain(UNREACHABLE.fr.title);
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
    await expectPageState(page, "offline");
    expect(await singleThemeOf(page)).toBe("brand");
    expect(await page.evaluate(() => caches.keys())).toEqual([]);

    // « Réessayer » sans réseau : « Nouvel essai… », puis l'encadré gris ; pas de rechargement, le focus reste.
    await expectFailedRetry(page, "fr", "offline");
    expect(new URL(page.url()).pathname).toBe("/pro");

    // Retour du réseau : la page demandée s'ouvre seule (sans session : P1).
    await context.setOffline(false);
    await page.waitForURL("**/pro/connexion");
    await expect(page.locator("#offline-title-fr")).toHaveCount(0);
  });

  test("« Réessayer » quand le réseau répond : la page se recharge, à la même adresse", async ({ page }) => {
    // Sur `/hors-ligne`, le réseau est là : le bouton arabe vérifie, puis recharge la page (même adresse), même si
    // `navigator.onLine` dit le contraire (BUG-052).
    await fakeOnLine(page, false);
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
    await fakeOnLine(page, false);
    const response = await page.goto("/hors-ligne");
    expect(response?.status()).toBe(200);
    expect(response?.headers()["x-robots-tag"]).toBe("noindex, nofollow");
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", "noindex, nofollow");
    await expectPageState(page, "offline");
    expect(await singleThemeOf(page)).toBe("brand");
    const fr = page.locator('section[lang="fr"]');
    const ar = page.locator('section[lang="ar"][dir="rtl"]');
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

  for (const [state, isOnline] of [
    ["offline", false],
    ["unreachable", true],
  ] as const) {
    test(`/hors-ligne à 320 px et police à 200 % : rien de coupé, dessin masqué, boutons d'au moins 48 px (${state})`, async ({
      page,
    }) => {
      await fakeOnLine(page, isOnline);
      await page.route("**/hors-ligne", (route) =>
        route.request().method() === "HEAD" ? route.abort() : route.continue(),
      );
      await page.setViewportSize({ width: 320, height: 640 });
      await page.goto("/hors-ligne");
      await page.addStyleTag({ content: "html { font-size: 200% !important; }" });
      await expect(page.locator("svg.drawing")).toBeHidden();
      await expectPageState(page, state);
      expect(await layoutProblems(page)).toEqual([]);
      // Encadré gris compris, dans chaque langue.
      for (const locale of ["fr", "ar"] as const) {
        await expectFailedRetry(page, locale, state);
        expect(await layoutProblems(page)).toEqual([]);
        expect(await blockingAxeViolations(page)).toEqual([]);
      }
      for (const button of await page.getByRole("button").all()) {
        expect((await button.boundingBox())!.height).toBeGreaterThanOrEqual(48);
      }
    });

    test(`/hors-ligne sur ordinateur : les deux langues côte à côte (${state})`, async ({ page }) => {
      await fakeOnLine(page, isOnline);
      await page.setViewportSize({ width: 1280, height: 800 });
      await page.goto("/hors-ligne");
      await expectPageState(page, state);
      const frBox = (await page.locator('section[lang="fr"]').boundingBox())!;
      const arBox = (await page.locator('section[lang="ar"]').boundingBox())!;
      expect(Math.abs(frBox.y - arBox.y)).toBeLessThan(2);
      expect(arBox.x).toBeGreaterThan(frBox.x + frBox.width - 2);
      expect(await layoutProblems(page)).toEqual([]);
    });
  }
});

test.describe("BUG-052 : Rendo ne répond pas alors que le téléphone se dit connecté", () => {
  test("serveur injoignable, service worker réel : textes « injoignable », puis « connexion coupée », puis retour", async ({
    page,
    context,
    baseURL,
    browserName,
  }) => {
    test.skip(browserName !== "chromium", "service worker vérifié sous Chromium");
    const site = await startStoppableSite(baseURL!);
    let isStopped = false;
    try {
      await page.goto(`${site.baseURL}/`);
      await waitForServiceWorker(page);
      await site.stop();
      isStopped = true;

      const response = await page.goto(`${site.baseURL}/confidentialite`);
      expect(response?.status()).toBe(503);
      expect(await page.evaluate(() => navigator.onLine)).toBe(true);
      await expectPageState(page, "unreachable");
      expect(await blockingAxeViolations(page)).toEqual([]);
      await expectFailedRetry(page, "fr", "unreachable");
      await expectFailedRetry(page, "ar", "unreachable");

      // La connexion se coupe : rien ne bouge avant le « Réessayer » suivant.
      await context.setOffline(true);
      expect(await page.evaluate(() => navigator.onLine)).toBe(false);
      await expectPageState(page, "unreachable");
      await expectFailedRetry(page, "fr", "offline");

      // La connexion revient, Rendo toujours pas : la page se recharge et revient avec les textes « injoignable ».
      const reloaded = page.waitForEvent("load");
      await context.setOffline(false);
      await reloaded;
      await expectPageState(page, "unreachable");
      await expect(page.locator("#offline-status-fr")).toBeEmpty();
      expect(await page.evaluate(() => caches.keys())).toEqual([]);

      // Rendo répond de nouveau : « Réessayer » ouvre la page demandée.
      await site.restart();
      isStopped = false;
      await page.getByRole("button", { name: OFFLINE.fr.retry, exact: true }).click();
      await expect(page.locator("#offline-title-fr")).toHaveCount(0);
      await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
      expect(new URL(page.url()).pathname).toBe("/confidentialite");
      expect(site.navigations.filter((path) => path === "/confidentialite")).toHaveLength(1);
    } finally {
      if (!isStopped) await site.stop();
    }
  });

  test("l'état change sans événement : un « Réessayer » raté met tout à jour, dans les deux sens et les deux langues", async ({
    page,
  }) => {
    await fakeOnLine(page, true);
    await page.route("**/hors-ligne", (route) =>
      route.request().method() === "HEAD" ? route.abort() : route.continue(),
    );
    await page.goto("/hors-ligne");
    await expectPageState(page, "unreachable");
    await changeOnLine(page, false);
    await expectPageState(page, "unreachable");
    await expectFailedRetry(page, "ar", "offline");
    await changeOnLine(page, true);
    await expectPageState(page, "offline");
    await expectFailedRetry(page, "fr", "unreachable");
    // « Rendo » et « Wi-Fi » restent isolés dans les textes arabes après le changement.
    await expect(page.locator("#offline-title-ar bdi:visible")).toHaveText("Rendo");
  });

  test("`navigator.onLine` est lu après l'échec, pas à l'appui", async ({ page }) => {
    await fakeOnLine(page, true);
    await page.route("**/hors-ligne", async (route) => {
      if (route.request().method() !== "HEAD") return route.continue();
      await changeOnLine(page, false);
      await route.abort();
    });
    await page.goto("/hors-ligne");
    await expectFailedRetry(page, "fr", "offline");
  });

  test("aucun nouvel essai automatique ; l'événement `online` recharge une seule fois", async ({ page }) => {
    await fakeOnLine(page, true);
    await page.clock.install();
    const requests: string[] = [];
    page.on("request", (request) => requests.push(`${request.method()} ${new URL(request.url()).pathname}`));
    await page.goto("/hors-ligne");
    await expectPageState(page, "unreachable");
    expect(requests).toEqual(["GET /hors-ligne"]);
    await page.clock.runFor(10 * 60_000);
    expect(requests).toEqual(["GET /hors-ligne"]);

    const reloaded = page.waitForEvent("load");
    await page.evaluate(() => {
      window.dispatchEvent(new Event("online"));
      window.dispatchEvent(new Event("online"));
    });
    await reloaded;
    await page.clock.runFor(10 * 60_000);
    await expectPageState(page, "unreachable");
    expect(requests).toEqual(["GET /hors-ligne", "GET /hors-ligne"]);
  });
});

test.describe("BUG-052 : sans JavaScript", () => {
  test.use({ javaScriptEnabled: false });

  test("/hors-ligne reste lisible : un seul cas affiché, dans les deux langues", async ({ page }) => {
    await page.goto("/hors-ligne");
    await expectPageState(page, "offline");
  });
});
