import { readFileSync } from "node:fs";
import path from "node:path";
import { expect, type Page, test } from "@playwright/test";
import { LOGIN_PATH, signIn, useOwnClientIp } from "./helpers/pro-login";
import { blockingAxeViolations, layoutProblems } from "./support/page-checks";

// Ticket 033 : page de présentation du produit, `/` en français et `/ar` en arabe (ADR 007).

const LOCALES = ["fr", "ar"] as const;
type Locale = (typeof LOCALES)[number];

const PAGE_PATHS: Record<Locale, string> = { fr: "/", ar: "/ar" };

/** Textes attendus (packages/i18n/src/messages/<langue>/landing.json et proLogin.json). */
const TEXTS: Record<
  Locale,
  { title: string; createAccount: string; login: string; otherLanguage: string; p1Title: string }
> = {
  fr: {
    title: "Que vous soyez prof, coach ou autre, gérez tous vos rendez-vous clients en un seul endroit.",
    createAccount: "Créer votre compte",
    login: "Se connecter",
    otherLanguage: "العربية",
    p1Title: "Votre espace professionnel",
  },
  ar: {
    title: "سواء كنتم أساتذة أو مدربين أو غير ذلك، أديروا جميع مواعيد زبائنكم في مكان واحد.",
    createAccount: "أنشئوا حسابكم",
    login: "تسجيل الدخول",
    otherLanguage: "Français",
    p1Title: "فضاؤكم المهني",
  },
};

/** Boutons des exemples de rappel (= `whatsapp.button.*`, ticket 043). */
const BUTTONS: Record<Locale, string[]> = {
  fr: ["Je confirme", "J'annule", "Rejoindre la visio"],
  ar: ["أؤكد الموعد", "أُلغي الموعد", "الانضمام إلى الفيديو"],
};

/** Budgets de la partie 11 de l'architecture (ADR 007, « Page de présentation »). */
const JS_BUDGET_BYTES = 150 * 1024; // ADR 007, complément 2 du 2026-12-15
const FONT_BUDGET_BYTES = 100 * 1024;
const LCP_BUDGET_MS = 2_500;

async function openLanding(page: Page, locale: Locale) {
  const response = await page.goto(PAGE_PATHS[locale]);
  expect(response?.status()).toBe(200);
  await expect(page.locator("html")).toHaveAttribute("lang", locale);
}

interface Transfer {
  type: string;
  url: string;
  bytes: number;
}

/** Ouvre la page et relève chaque fichier reçu : type, adresse, taille du corps transféré (compressé). */
async function loadAndMeasure(page: Page, locale: Locale): Promise<Transfer[]> {
  const transfers: Array<Promise<Transfer>> = [];
  page.on("response", (response) => {
    const type = response.request().resourceType();
    transfers.push(
      response
        .request()
        .sizes()
        .then((sizes) => ({ type, url: response.url(), bytes: sizes.responseBodySize })),
    );
  });
  await openLanding(page, locale);
  await page.evaluate(() => document.fonts.ready);
  await page.waitForLoadState("networkidle");
  return Promise.all(transfers);
}

function totalBytes(transfers: Transfer[], type: string): number {
  return transfers.filter((item) => item.type === type).reduce((total, item) => total + item.bytes, 0);
}

test.describe("rendue à l'avance (CA4)", () => {
  test.skip(({ browserName, isMobile }) => browserName !== "chromium" || isMobile, "une fois suffit");

  test("`/` et `/ar` sont dans le résultat de `next build` comme pages statiques", () => {
    // Fichier écrit par `next build` (lancé par `pnpm test:e2e` avant les tests).
    const manifestPath = path.join(import.meta.dirname, "../../apps/web/.next/prerender-manifest.json");
    const manifest = JSON.parse(readFileSync(manifestPath, "utf8")) as {
      routes: Record<string, { routeType?: string; compute?: string }>;
    };
    for (const route of ["/", "/ar"]) {
      expect(manifest.routes[route], route).toBeDefined();
      expect(manifest.routes[route]?.routeType, route).toBe("page");
    }
    // Contre-épreuve : une page rendue à la demande (P1, qui lit la session) n'y est pas.
    expect(manifest.routes[LOGIN_PATH]).toBeUndefined();
  });

  test("le serveur sert la page préparée, sans la recalculer", async ({ request }) => {
    for (const locale of LOCALES) {
      const response = await request.get(PAGE_PATHS[locale]);
      expect(response.status()).toBe(200);
      expect(response.headers()["x-nextjs-cache"], locale).toBe("HIT");
    }
  });
});

test.describe("page de présentation (CA1, CA3)", () => {
  for (const locale of LOCALES) {
    test(`en ${locale} : langue, sens d'écriture, identité du produit, un seul titre principal`, async ({
      page,
    }) => {
      await openLanding(page, locale);
      await expect(page.locator("html")).toHaveAttribute("dir", locale === "ar" ? "rtl" : "ltr");
      await expect(page.locator("body > [data-theme]")).toHaveAttribute("data-theme", "brand");
      await expect(page.locator('meta[name="theme-color"]')).toHaveAttribute("content", "#f6f1e9");
      await expect(page.getByRole("heading", { level: 1 })).toHaveCount(1);
      await expect(page.getByRole("heading", { level: 1 })).toHaveText(TEXTS[locale].title);
      await expect(page.getByRole("heading", { level: 2 })).toHaveCount(4);
      // Le bouton principal est la même action, en haut et en bas.
      await expect(page.getByRole("link", { name: TEXTS[locale].createAccount })).toHaveCount(2);
      // Les exemples de l'outil sont des images décrites, sans rien de cliquable.
      const examples = page.getByRole("img");
      await expect(examples).toHaveCount(2);
      for (const example of await examples.all()) {
        await expect(example).toHaveAttribute("aria-label", /.+/);
        await expect(example.locator("a, button, input")).toHaveCount(0);
      }
    });
  }

  for (const locale of LOCALES) {
    test(`en ${locale} : dans l'illustration du haut, le rappel ne cache aucun texte de la page d'exemple`, async ({
      page,
    }) => {
      await openLanding(page, locale);
      const example = page.getByRole("img").first();
      const reminderBox = await example.locator(":scope > div").nth(1).boundingBox();
      const texts = example.locator(":scope > div").first().locator("span, div").filter({ hasNotText: /^$/ });
      for (const box of await texts.evaluateAll((elements) =>
        elements
          .filter((element) =>
            [...element.childNodes].some((node) => node.nodeType === 3 && node.textContent?.trim()),
          )
          .map((element) => {
            const range = document.createRange();
            range.selectNodeContents(element);
            const { top, bottom, left, right } = range.getBoundingClientRect();
            return { top, bottom, left, right, text: element.textContent?.trim() };
          }),
      )) {
        const overlaps =
          box.bottom > reminderBox!.y + 1 &&
          box.top < reminderBox!.y + reminderBox!.height - 1 &&
          box.right > reminderBox!.x + 1 &&
          box.left < reminderBox!.x + reminderBox!.width - 1;
        expect(overlaps, `texte caché : « ${box.text} »`).toBe(false);
      }
    });

    test(`en ${locale} : les rappels d'exemple donnent l'heure du Maroc (décision 26)`, async ({ page }) => {
      await openLanding(page, locale);
      const mention = locale === "fr" ? "(heure du Maroc, GMT)" : "(بتوقيت المغرب، GMT)";
      await expect(page.getByRole("img").filter({ hasText: mention })).toHaveCount(2);
    });
  }

  test("aucun thème de professionnel : seule l'illustration d'exemple prend des couleurs d'Argile", async ({
    page,
  }) => {
    for (const locale of LOCALES) {
      await openLanding(page, locale);
      const themes = await page
        .locator("[data-theme]")
        .evaluateAll((elements) =>
          elements.map((element) => [
            element.getAttribute("data-theme"),
            element.closest('[role="img"]') !== null,
          ]),
        );
      // La page entière est à l'identité du produit ; le seul autre jeu est dans l'exemple (une image décrite).
      expect(themes[0], locale).toEqual(["brand", false]);
      expect(
        themes.slice(1).every(([, isInsideExample]) => isInsideExample),
        locale,
      ).toBe(true);
    }
  });

  test("ne parle ni des thèmes, ni de prix, ni de paiement (CA3, CA3 bis)", async ({ page }) => {
    const forbidden = [
      /argile/i,
      /nuit et safran/i,
      /\bencre\b/i,
      /th[eè]me/i,
      /صلصال/,
      /ليل وزعفران/,
      /حبر/,
      /المظهر/,
      /\bprix\b/i,
      /gratuit/i,
      /paiement/i,
      /abonnement/i,
      /\bDH\b/,
      /€|\$/,
      /درهم/,
    ];
    for (const locale of LOCALES) {
      await openLanding(page, locale);
      const html = await page.content();
      expect(html, locale).not.toContain("proTheme");
      const text = await page.locator("body").innerText();
      for (const pattern of forbidden) expect(text, `${locale} : ${pattern}`).not.toMatch(pattern);
      // Revue + QA : aussi ce que montrent les moteurs et l'aperçu du lien (titre, description, Open Graph).
      const headTexts = [
        await page.title(),
        ...(await page
          .locator('head meta[name="description"], head meta[property^="og:"]')
          .evaluateAll((metas) => metas.map((meta) => meta.getAttribute("content") ?? ""))),
      ].join("\n");
      for (const pattern of forbidden) {
        expect(headTexts, `${locale}, balises : ${pattern}`).not.toMatch(pattern);
      }
    }
  });

  test("le lien de langue mène directement de `/` à `/ar` et retour, sans redirection", async ({ page }) => {
    await openLanding(page, "fr");
    const toArabic = page.getByRole("banner").getByRole("link", { name: "العربية" });
    await expect(toArabic).toHaveAttribute("href", "/ar");
    await expect(toArabic).toHaveAttribute("hreflang", "ar");
    await expect(toArabic).toHaveAttribute("lang", "ar");
    await toArabic.click();
    await expect(page).toHaveURL(/\/ar$/);
    await expect(page.locator("html")).toHaveAttribute("lang", "ar");
    await page.getByRole("banner").getByRole("link", { name: "Français" }).click();
    await expect(page).toHaveURL(/\/$/);
    await expect(page.locator("html")).toHaveAttribute("lang", "fr");
  });

  test("pas de redirection selon la langue du navigateur ni le cookie", async ({ browser, baseURL }) => {
    const context = await browser.newContext({
      locale: "ar-MA",
      extraHTTPHeaders: { "accept-language": "ar" },
    });
    await context.addCookies([{ name: "NEXT_LOCALE", value: "ar", url: baseURL! }]);
    const page = await context.newPage();
    await page.goto("/");
    await expect(page).toHaveURL(/\/$/);
    await expect(page.locator("html")).toHaveAttribute("lang", "fr");
    await context.close();
  });
});

test.describe("vers P1 (CA2, CA2 bis, CA7)", () => {
  for (const locale of LOCALES) {
    test(`en ${locale} : « ${TEXTS[locale].createAccount} » mène à P1 dans la langue de la page`, async ({
      page,
      context,
      baseURL,
    }) => {
      // Cookie de l'autre langue : la langue de la page de présentation doit l'emporter.
      await context.addCookies([
        { name: "NEXT_LOCALE", value: locale === "fr" ? "ar" : "fr", url: baseURL! },
      ]);
      await openLanding(page, locale);
      await page.getByRole("main").getByRole("link", { name: TEXTS[locale].createAccount }).first().click();
      await expect(page).toHaveURL(new RegExp(`${LOGIN_PATH}$`));
      await expect(page.locator("html")).toHaveAttribute("lang", locale);
      await expect(page.getByRole("heading", { level: 1, name: TEXTS[locale].p1Title })).toBeVisible();
    });
  }

  test("depuis `/ar`, « تسجيل الدخول » de l'en-tête mène à P1 en arabe", async ({ page }) => {
    await openLanding(page, "ar");
    await page.getByRole("banner").getByRole("link", { name: TEXTS.ar.login }).click();
    await expect(page).toHaveURL(new RegExp(`${LOGIN_PATH}$`));
    await expect(page.locator("html")).toHaveAttribute("lang", "ar");
  });

  test("un professionnel déjà connecté arrive dans son espace", async ({ page }) => {
    await useOwnClientIp(page);
    await signIn(page);
    await openLanding(page, "fr");
    await page.getByRole("banner").getByRole("link", { name: TEXTS.fr.login }).click();
    await expect(page).toHaveURL(/\/pro(\/profil)?$/);
    await expect(page.locator("body > [data-theme]")).toHaveAttribute("data-theme", "clay");
  });

  test("P1 reste à `/pro/connexion` et `/` ne redirige plus", async ({ page }) => {
    const response = await page.goto("/");
    expect(response?.status()).toBe(200);
    expect(response?.request().redirectedFrom()).toBeNull();
    await expect(page).toHaveURL(/\/$/);
    expect((await page.goto(LOGIN_PATH))?.status()).toBe(200);
  });
});

test.describe("référencement (CA6)", () => {
  test.skip(({ browserName, isMobile }) => browserName !== "chromium" || isMobile, "balises du HTML");

  for (const locale of LOCALES) {
    test(`balises en ${locale} : titre, description, canonique, hreflang, aperçu`, async ({
      page,
      baseURL,
    }) => {
      await openLanding(page, locale);
      const head = page.locator("head");
      await expect(page).toHaveTitle(
        locale === "fr"
          ? "Rendo — vos rendez-vous clients en un seul endroit"
          : "روندو — مواعيد زبائنكم في مكان واحد",
      );
      await expect(head.locator('meta[name="description"]')).toHaveAttribute("content", /.{40,}/);
      const canonical = await head.locator('link[rel="canonical"]').getAttribute("href");
      expect(new URL(canonical!).pathname).toBe(PAGE_PATHS[locale]);
      for (const [hreflang, expectedPath] of [
        ["fr", "/"],
        ["ar", "/ar"],
        ["x-default", "/"],
      ] as const) {
        const href = await head.locator(`link[rel="alternate"][hreflang="${hreflang}"]`).getAttribute("href");
        expect(new URL(href!).pathname, hreflang).toBe(expectedPath);
      }
      const image = await head.locator('meta[property="og:image"]').getAttribute("content");
      const imagePath = new URL(image!).pathname + new URL(image!).search;
      const imageResponse = await page.request.get(new URL(imagePath, baseURL).toString());
      expect(imageResponse.status()).toBe(200);
      expect(imageResponse.headers()["content-type"]).toBe("image/png");
      await expect(head.locator('meta[property="og:image:width"]')).toHaveAttribute("content", "1200");
      await expect(head.locator('meta[property="og:image:height"]')).toHaveAttribute("content", "630");
      await expect(head.locator('meta[property="og:title"]')).toHaveAttribute("content", /.+/);
      // Hors production (ici), la page ne se propose pas aux moteurs.
      await expect(head.locator('meta[name="robots"]')).toHaveAttribute("content", "noindex, nofollow");
    });
  }

  test("hors production : robots.txt interdit tout et le plan du site n'existe pas", async ({ request }) => {
    const robots = await request.get("/robots.txt");
    expect(robots.status()).toBe(200);
    expect(await robots.text()).toBe("User-agent: *\nDisallow: /\n");
    expect((await request.get("/sitemap.xml")).status()).toBe(404);
  });
});

test.describe("légèreté (CA5)", () => {
  // Mesures du réseau dans Chromium (format téléphone), où Playwright donne la taille transférée.
  test.skip(({ browserName, isMobile }) => browserName !== "chromium" || !isMobile, "mesure dans Chromium");

  for (const locale of LOCALES) {
    test(`en ${locale} : une seule police ≤ 100 Ko, tout vient du site, ni vidéo ni image`, async ({
      page,
      baseURL,
    }, testInfo) => {
      const transfers = await loadAndMeasure(page, locale);
      const families = await page.evaluate(() =>
        [...document.fonts]
          .filter((face) => face.status === "loaded")
          .map((face) => face.family.replace(/^["']|["']$/g, ""))
          .filter((family) => !family.endsWith(" Fallback")),
      );
      expect([...new Set(families)]).toEqual([locale === "fr" ? "Fraunces" : "Noto Naskh Arabic"]);
      for (const { url } of transfers) expect(new URL(url).origin).toBe(new URL(baseURL!).origin);
      const fontBytes = totalBytes(transfers, "font");
      testInfo.annotations.push({
        type: "polices",
        description: `${locale} : ${(fontBytes / 1024).toFixed(1)} Ko`,
      });
      expect(fontBytes).toBeLessThanOrEqual(FONT_BUDGET_BYTES);
      expect(transfers.filter((item) => item.type === "media")).toEqual([]);
      expect(transfers.filter((item) => item.type === "image")).toEqual([]);
    });

    test(`en ${locale} : JavaScript initial ≤ 150 Ko compressé`, async ({ page }, testInfo) => {
      const transfers = await loadAndMeasure(page, locale);
      const scriptBytes = totalBytes(transfers, "script");
      testInfo.annotations.push({
        type: "JavaScript",
        description: `${locale} : ${(scriptBytes / 1024).toFixed(1)} Ko compressés`,
      });
      expect(scriptBytes).toBeLessThanOrEqual(JS_BUDGET_BYTES);
    });

    test(`en ${locale} : affichage principal ≤ 2,5 s en réseau mobile lent simulé`, async ({
      page,
    }, testInfo) => {
      // Réglages de Lighthouse « mobile » : 150 ms d'aller-retour, 1,6 Mbit/s, processeur 4 fois plus lent.
      const session = await page.context().newCDPSession(page);
      await session.send("Network.enable");
      await session.send("Network.emulateNetworkConditions", {
        offline: false,
        latency: 150,
        downloadThroughput: (1.6 * 1024 * 1024) / 8,
        uploadThroughput: (750 * 1024) / 8,
      });
      await session.send("Emulation.setCPUThrottlingRate", { rate: 4 });
      await openLanding(page, locale);
      const lcpMs = await page.evaluate(
        () =>
          new Promise<number>((resolve) => {
            new PerformanceObserver((list) => {
              const entries = list.getEntries();
              resolve(entries[entries.length - 1]!.startTime);
            }).observe({ type: "largest-contentful-paint", buffered: true });
          }),
      );
      testInfo.annotations.push({
        type: "affichage principal",
        description: `${locale} : ${Math.round(lcpMs)} ms`,
      });
      expect(lcpMs).toBeLessThanOrEqual(LCP_BUDGET_MS);
    });
  }
});

test.describe("accessibilité (CA8)", () => {
  for (const locale of LOCALES) {
    test(`axe : aucune violation critique ou sérieuse (${locale})`, async ({ page }) => {
      await openLanding(page, locale);
      expect(await blockingAxeViolations(page)).toEqual([]);
    });

    test(`police à 200 % à 320 px : rien de coupé ni superposé, bouton atteignable (${locale})`, async ({
      page,
    }) => {
      await page.setViewportSize({ width: 320, height: 640 });
      await openLanding(page, locale);
      await page.addStyleTag({ content: "html { font-size: 200% !important; }" });
      await page.evaluate(() => document.fonts.ready);
      expect(await layoutProblems(page)).toEqual([]);
      const createAccount = page.getByRole("link", { name: TEXTS[locale].createAccount }).first();
      await createAccount.scrollIntoViewIfNeeded();
      await expect(createAccount).toBeInViewport();
    });

    test(`200 % à 320 px avec une police du système plus large : rien ne déborde (${locale})`, async ({
      page,
    }) => {
      // La CI (Linux) a montré un débordement que ce poste (Windows) ne voyait pas : la police du système n'a pas
      // la même largeur partout. Police à chasse fixe, bien plus large, pour ne pas dépendre de la machine.
      await page.setViewportSize({ width: 320, height: 640 });
      await openLanding(page, locale);
      await page.addStyleTag({
        content:
          "html { font-size: 200% !important; } [data-theme] { font-family: 'Courier New', monospace !important; }",
      });
      expect(await layoutProblems(page)).toEqual([]);
    });

    test(`200 % à 320 px : aucun mot des boutons des exemples de rappel coupé sur deux lignes (${locale})`, async ({
      page,
    }) => {
      // Ticket 043, CA6 : « أؤكد الموعد » peut passer à la ligne entre ses deux mots, jamais au milieu d'un mot.
      await page.setViewportSize({ width: 320, height: 640 });
      await openLanding(page, locale);
      await page.addStyleTag({ content: "html { font-size: 200% !important; }" });
      await page.evaluate(() => document.fonts.ready);
      const brokenWords = await page.evaluate((buttons) => {
        const spans = [...document.querySelectorAll("span")].filter((span) =>
          buttons.includes(span.textContent?.trim() ?? ""),
        );
        const broken: string[] = [];
        for (const span of spans) {
          const node = span.firstChild;
          if (!node || node.nodeType !== Node.TEXT_NODE) continue;
          const content = node.textContent ?? "";
          for (const match of content.matchAll(/\S+/g)) {
            const range = document.createRange();
            range.setStart(node, match.index);
            range.setEnd(node, match.index + match[0].length);
            const lineTops = new Set([...range.getClientRects()].map((rect) => Math.round(rect.top)));
            if (lineTops.size > 1) broken.push(match[0]);
          }
        }
        return { found: spans.length, broken };
      }, BUTTONS[locale]);
      // Deux exemples : deux fois « confirmer / annuler », une fois « rejoindre ».
      expect(brokenWords).toEqual({ found: 5, broken: [] });
    });

    test(`polices pas encore arrivées : la page reste lisible (${locale})`, async ({ page }) => {
      await page.route(/\.woff2$/, (route) => route.abort());
      await openLanding(page, locale);
      await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
      expect(await layoutProblems(page)).toEqual([]);
    });
  }

  test("clavier : « Aller au contenu », puis l'en-tête, puis le bouton principal", async ({
    page,
    isMobile,
    browserName,
  }) => {
    // Safari ne place pas le focus sur les liens avec Tab par défaut (réglage du navigateur).
    test.skip(isMobile || browserName === "webkit", "clavier sur ordinateur, dans Chromium");
    await openLanding(page, "fr");
    await page.keyboard.press("Tab");
    const skipLink = page.getByRole("link", { name: "Aller au contenu" });
    await expect(skipLink).toBeFocused();
    await expect(skipLink).toBeInViewport();
    await expect(page.locator(":focus")).toHaveCSS("outline-width", "3px");

    const expectedOrder = ["Rendo, accueil", "العربية", "Se connecter", "Créer votre compte"];
    for (const name of expectedOrder) {
      await page.keyboard.press("Tab");
      await expect(page.locator(":focus")).toHaveAccessibleName(name);
    }

    // « Aller au contenu » mène au contenu : la tabulation suivante atteint le bouton principal.
    await openLanding(page, "fr");
    await page.keyboard.press("Tab");
    await page.keyboard.press("Enter");
    await expect(page.locator("main")).toBeFocused();
    await page.keyboard.press("Tab");
    await expect(page.locator(":focus")).toHaveAccessibleName("Créer votre compte");
  });

  test("le logo est un lien vers l'accueil, dessin caché au lecteur d'écran", async ({ page }) => {
    for (const locale of LOCALES) {
      await openLanding(page, locale);
      const logo = page
        .getByRole("banner")
        .getByRole("link", { name: locale === "fr" ? "Rendo, accueil" : "روندو، الصفحة الرئيسية" });
      await expect(logo).toHaveAttribute("href", PAGE_PATHS[locale]);
      // Symbole et nom dessiné (BUG-005) : tous deux cachés au lecteur d'écran ; le nom est un tracé, sans <text>.
      const drawings = logo.locator("svg");
      await expect(drawings).toHaveCount(2);
      for (const drawing of await drawings.all())
        await expect(drawing).toHaveAttribute("aria-hidden", "true");
      await expect(logo.locator("[data-wordmark]")).toHaveAttribute("data-wordmark", locale);
      await expect(logo.locator("svg text")).toHaveCount(0);
    }
  });
});

test.describe("sans JavaScript", () => {
  test.use({ javaScriptEnabled: false });

  test("la page s'affiche et ses liens marchent", async ({ page }) => {
    await openLanding(page, "ar");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(TEXTS.ar.title);
    await page.getByRole("main").getByRole("link", { name: TEXTS.ar.createAccount }).first().click();
    await expect(page).toHaveURL(new RegExp(`${LOGIN_PATH}$`));
    await expect(page.locator("html")).toHaveAttribute("lang", "ar");
  });
});

test("aucune erreur dans la console du navigateur (CSP comprise)", async ({ page }) => {
  const errors: string[] = [];
  page.on("console", (message) => {
    if (message.type() === "error") errors.push(message.text());
  });
  page.on("pageerror", (error) => errors.push(error.message));
  for (const locale of LOCALES) {
    await openLanding(page, locale);
    await page.waitForLoadState("networkidle");
  }
  expect(errors).toEqual([]);
});
