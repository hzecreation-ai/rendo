import { randomUUID } from "node:crypto";
import { type BrowserContext, expect, type Page, test } from "@playwright/test";
import { createProfessionalBeingDeleted } from "./helpers/database";
import { blockingAxeViolations, layoutProblems, singleThemeOf } from "./support/page-checks";

// Page « introuvable » (ticket 032-b, CA3, CA9 ; adapté du test du ticket 039, CA2) : identité du produit, un seul
// composant pour deux cas. Cas 1 : adresse qui ne correspond à rien (`global-not-found.tsx`), français puis
// arabe. Cas 2 : `notFound()` dans une page (`(app)/not-found.tsx`), une seule langue, celle du visiteur.

const TEXTS = {
  fr: {
    title: "Cette page est introuvable",
    text: "L'adresse a peut-être changé, ou la page n'existe plus. Si un professionnel vous a envoyé ce lien, demandez-lui le bon lien.",
    home: "Aller à l'accueil",
    homeHref: "/",
    logo: "Rendo, accueil",
    metaTitle: "Page introuvable · Rendo",
    dir: "ltr",
  },
  ar: {
    title: "هذه الصفحة غير موجودة",
    text: "ربما تغيّر العنوان، أو لم تعد الصفحة موجودة. إذا أرسل إليكم مهنيّ هذا الرابط، اطلبوا منه الرابط الصحيح.",
    home: "الذهاب إلى الصفحة الرئيسية",
    homeHref: "/ar",
    logo: "روندو، الصفحة الرئيسية",
    metaTitle: "الصفحة غير موجودة · روندو",
    dir: "rtl",
  },
} as const;
type Locale = keyof typeof TEXTS;

const BILINGUAL_TITLE = "Page introuvable · الصفحة غير موجودة · Rendo";
const UNKNOWN_ADDRESS = "/une/adresse/inconnue";

async function useLocale(context: BrowserContext, baseURL: string | undefined, locale: Locale) {
  await context.addCookies([{ name: "NEXT_LOCALE", value: locale, url: baseURL! }]);
}

/** Ce que toute page « introuvable » doit être : 404, `noindex`, identité du produit, aucun code visible. */
async function expectNotFoundBasics(page: Page, path: string) {
  const errors: string[] = [];
  page.on("console", (message) => {
    if (message.type() === "error") errors.push(message.text());
  });
  page.on("pageerror", (error) => errors.push(error.message));

  const response = await page.goto(path);
  expect(response?.status()).toBe(404);
  expect(response?.headers()["content-type"]).toContain("text/html");
  expect(response?.headers()["content-security-policy"]).toContain("default-src 'self'");
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  expect(await singleThemeOf(page)).toBe("brand");
  await expect(page.locator('meta[name="theme-color"]')).toHaveAttribute("content", "#f6f1e9");
  const robots = await page
    .locator('meta[name="robots"]')
    .evaluateAll((metas) => metas.map((meta) => meta.getAttribute("content") ?? ""));
  expect(robots.some((content) => content.includes("noindex"))).toBe(true);
  // Aucun « 404 », aucun texte anglais de Next.js, ni l'adresse tapée.
  const visibleText = await page.locator("body").innerText();
  expect(visibleText).not.toContain("404");
  expect(visibleText).not.toContain("could not be found");
  expect(visibleText).not.toContain(path.split("/").pop()!);
  await page.waitForLoadState("networkidle");
  // La console signale « 404 » pour le document lui-même : seule erreur attendue.
  expect(errors.filter((error) => !error.includes("404"))).toEqual([]);
}

test.describe("cas 1 : adresse qui ne correspond à rien, français puis arabe", () => {
  test("404, identité du produit, deux blocs dans l'ordre, chacun vers l'accueil de sa langue", async ({
    page,
  }) => {
    await expectNotFoundBasics(page, UNKNOWN_ADDRESS);
    await expect(page.locator("html")).toHaveAttribute("lang", "fr");
    await expect(page.locator("html")).toHaveAttribute("dir", "ltr");
    await expect(page).toHaveTitle(BILINGUAL_TITLE);

    const sections = page.locator("main section");
    await expect(sections).toHaveCount(2);
    for (const [index, locale] of (["fr", "ar"] as const).entries()) {
      const section = sections.nth(index);
      const texts = TEXTS[locale];
      await expect(section).toHaveAttribute("lang", locale);
      await expect(section).toHaveAttribute("dir", texts.dir);
      await expect(
        section.getByRole("heading", { level: index === 0 ? 1 : 2, name: texts.title }),
      ).toBeVisible();
      await expect(section.getByText(texts.text)).toBeVisible();
      await expect(section.getByRole("link", { name: texts.home })).toHaveAttribute("href", texts.homeHref);
      // La section est nommée par son titre.
      await expect(page.getByRole("region", { name: texts.title })).toBeVisible();
    }
    await expect(page.getByRole("link", { name: TEXTS.fr.logo })).toHaveAttribute("href", "/");
  });

  test("le bouton arabe mène à l'accueil en arabe", async ({ page }) => {
    await page.goto(UNKNOWN_ADDRESS);
    await page.getByRole("link", { name: TEXTS.ar.home }).click();
    await expect(page).toHaveURL(/\/ar$/);
    await expect(page.locator("html")).toHaveAttribute("lang", "ar");
  });

  test("même page quelle que soit la langue choisie (elle est préparée à l'avance)", async ({
    page,
    context,
    baseURL,
  }) => {
    await useLocale(context, baseURL, "ar");
    await page.goto(UNKNOWN_ADDRESS);
    await expect(page.locator("html")).toHaveAttribute("lang", "fr");
    await expect(page.locator("main section")).toHaveCount(2);
  });

  test("ordinateur : côte à côte, français à gauche ; téléphone : l'un sous l'autre", async ({
    page,
    isMobile,
  }) => {
    await page.goto(UNKNOWN_ADDRESS);
    const [fr, ar] = await page
      .locator("main section")
      .evaluateAll((sections) =>
        sections.map((section) => section.getBoundingClientRect().toJSON() as DOMRect),
      );
    if (isMobile) {
      expect(ar!.top).toBeGreaterThanOrEqual(fr!.bottom);
    } else {
      expect(Math.abs(ar!.top - fr!.top)).toBeLessThan(1);
      expect(ar!.left).toBeGreaterThanOrEqual(fr!.right - 1);
    }
  });

  test("ordinateur : le trait de séparation est ENTRE le bloc français et le bloc arabe", async ({
    page,
    isMobile,
  }) => {
    test.skip(isMobile, "sur téléphone, le trait est horizontal, au-dessus du bloc arabe");
    await page.goto(UNKNOWN_ADDRESS);
    const borders = await page.locator("main section").evaluateAll((sections) =>
      sections.map((section) => {
        const style = getComputedStyle(section);
        return { left: style.borderLeftWidth, right: style.borderRightWidth, top: style.borderTopWidth };
      }),
    );
    // Trait à droite du bloc français, donc entre les deux blocs ; aucun trait au bord de la page.
    expect(borders[0]).toEqual({ left: "0px", right: "1px", top: "0px" });
    expect(borders[1]).toEqual({ left: "0px", right: "0px", top: "0px" });
  });

  test("clavier : logo, bouton français, bouton arabe", async ({ page, browserName }) => {
    test.skip(browserName === "webkit", "Safari ne donne pas le focus aux liens par Tab sans réglage");
    await page.goto(UNKNOWN_ADDRESS);
    const order: string[] = [];
    for (let i = 0; i < 3; i += 1) {
      await page.keyboard.press("Tab");
      order.push(await page.evaluate(() => document.activeElement?.textContent?.trim() ?? ""));
    }
    expect(order).toEqual(["Rendo", TEXTS.fr.home, TEXTS.ar.home]);
  });

  test("sans JavaScript : la page complète est dans le HTML reçu", async ({ browser }) => {
    const context = await browser.newContext({ javaScriptEnabled: false });
    const page = await context.newPage();
    await page.goto(UNKNOWN_ADDRESS);
    await expect(page.getByRole("heading", { level: 1, name: TEXTS.fr.title })).toBeVisible();
    await expect(page.getByRole("heading", { level: 2, name: TEXTS.ar.title })).toBeVisible();
    await context.close();
  });

  test("axe : aucune violation critique ou sérieuse", async ({ page }) => {
    await page.goto(UNKNOWN_ADDRESS);
    expect(await blockingAxeViolations(page)).toEqual([]);
  });

  test("320 px, police à 200 % : rien de coupé, boutons d'au moins 48 px", async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 640 });
    await page.goto(UNKNOWN_ADDRESS);
    await page.addStyleTag({ content: "html { font-size: 200% !important; }" });
    await page.evaluate(() => document.fonts.ready);
    expect(await layoutProblems(page)).toEqual([]);
    for (const name of [TEXTS.fr.home, TEXTS.ar.home]) {
      const box = await page.getByRole("link", { name }).boundingBox();
      expect(box!.height, name).toBeGreaterThanOrEqual(48);
      // Pleine largeur dans ce cas (maquette, planche 1c).
      const column = await page
        .getByRole("link", { name })
        .evaluate((link) => link.closest("section")!.getBoundingClientRect().width);
      expect(Math.abs(box!.width - column), name).toBeLessThan(1);
    }
  });

  test("taille de police normale : boutons à la largeur de leur texte, jamais pleine largeur", async ({
    page,
  }) => {
    for (const width of [320, 412, 1280]) {
      await page.setViewportSize({ width, height: 800 });
      await page.goto(UNKNOWN_ADDRESS);
      for (const name of [TEXTS.fr.home, TEXTS.ar.home]) {
        const link = page.getByRole("link", { name });
        const box = (await link.boundingBox())!;
        const column = await link.evaluate(
          (element) => element.closest("section")!.getBoundingClientRect().width,
        );
        expect(box.width, `${name} à ${width} px`).toBeLessThan(column - 20);
      }
    }
  });

  test("une adresse d'un seul niveau répond aussi 404", async ({ request }) => {
    expect((await request.get(`/adresse-inconnue-${randomUUID()}`)).status()).toBe(404);
  });

  test("ce qui ne peut pas être un lien (majuscules, accents, point) : « introuvable », dans la langue du visiteur", async ({
    page,
  }) => {
    // `/favicon.ico` est maintenant une vraie icône (ticket 053, `icones-du-site.spec.ts`).
    for (const path of ["/Demo-Salma", "/nad%C3%AFa", "/robots.TXT", "/apple-touch-icon.png"]) {
      const response = await page.goto(path);
      expect(response?.status(), path).toBe(404);
      await expect(page.getByRole("heading", { level: 1, name: TEXTS.fr.title }), path).toBeVisible();
      expect(await singleThemeOf(page), path).toBe("brand");
    }
  });
});

test.describe("cas 2 : lien de professionnel inconnu, une seule langue", () => {
  for (const locale of ["fr", "ar"] as const) {
    const texts = TEXTS[locale];

    test(`${locale} : 404, langue du visiteur, un seul bloc, rien de révélé`, async ({
      page,
      context,
      baseURL,
    }) => {
      await useLocale(context, baseURL, locale);
      await expectNotFoundBasics(page, `/lien-inconnu-${randomUUID()}`);
      await expect(page.locator("html")).toHaveAttribute("lang", locale);
      await expect(page.locator("html")).toHaveAttribute("dir", texts.dir);
      await expect(page).toHaveTitle(texts.metaTitle);
      await expect(page.locator("main section")).toHaveCount(1);
      await expect(page.getByRole("heading", { level: 1, name: texts.title })).toBeVisible();
      await expect(page.getByText(texts.text)).toBeVisible();
      await expect(page.getByRole("link", { name: texts.home })).toHaveAttribute("href", texts.homeHref);
      const logo = page.getByRole("link", { name: texts.logo });
      await expect(logo).toHaveAttribute("href", texts.homeHref);
      // Ajouté par la QA (BUG-005) : même logo que partout, nom dessiné dans la langue de la page, dans les
      // couleurs du logo (symbole prune, nom encre prune), dessins cachés au lecteur d'écran, aucun <text>.
      await expect(logo.locator("[data-wordmark]")).toHaveAttribute("data-wordmark", locale);
      await expect(logo.locator("svg text")).toHaveCount(0);
      for (const drawing of await logo.locator("svg").all())
        await expect(drawing).toHaveAttribute("aria-hidden", "true");
      await expect(logo.locator("[data-logo-mark]")).toHaveCSS("color", "rgb(91, 42, 99)");
      await expect(logo.locator("[data-wordmark] path")).toHaveCSS("fill", "rgb(42, 24, 48)");
      await expect(logo.locator(".sr-only")).toHaveText(locale === "fr" ? "Rendo" : "روندو");
    });

    test(`${locale} : axe sans violation critique ou sérieuse ; 320 px à 200 % sans texte coupé`, async ({
      page,
      context,
      baseURL,
    }) => {
      await useLocale(context, baseURL, locale);
      await page.goto(`/lien-inconnu-${randomUUID()}`);
      await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
      expect(await blockingAxeViolations(page)).toEqual([]);
      await page.setViewportSize({ width: 320, height: 640 });
      await page.addStyleTag({ content: "html { font-size: 200% !important; }" });
      await page.evaluate(() => document.fonts.ready);
      expect(await layoutProblems(page)).toEqual([]);
      const box = await page.getByRole("link", { name: texts.home }).boundingBox();
      expect(box!.height).toBeGreaterThanOrEqual(48);
    });
  }

  // Ajouté par la QA (maquette « page introuvable », partie 6) : ordre du clavier du cas 2, logo puis bouton.
  for (const locale of ["fr", "ar"] as const) {
    test(`${locale} : clavier, logo puis bouton, focus visible`, async ({
      page,
      context,
      baseURL,
      browserName,
    }) => {
      test.skip(browserName === "webkit", "Safari ne donne pas le focus aux liens par Tab sans réglage");
      await useLocale(context, baseURL, locale);
      await page.goto(`/lien-inconnu-${randomUUID()}`);
      await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
      await page.keyboard.press("Tab");
      await expect(page.getByRole("link", { name: TEXTS[locale].logo })).toBeFocused();
      await page.keyboard.press("Tab");
      const button = page.getByRole("link", { name: TEXTS[locale].home });
      await expect(button).toBeFocused();
      const outline = await button.evaluate((element) => getComputedStyle(element).outlineStyle);
      expect(outline).not.toBe("none");
    });
  }

  test("professionnel en cours de suppression : la même page, sans son nom ni son thème", async ({
    page,
  }) => {
    const slug = `supprime-${randomUUID()}`;
    createProfessionalBeingDeleted(slug, "Nom A Ne Pas Montrer");
    await expectNotFoundBasics(page, `/${slug}`);
    await expect(page.locator("main section")).toHaveCount(1);
    await expect(page.getByRole("heading", { level: 1, name: TEXTS.fr.title })).toBeVisible();
    await expect(page).toHaveTitle(TEXTS.fr.metaTitle);
    expect(await page.content()).not.toContain("Nom A Ne Pas Montrer");
  });
});
