import { type BrowserContext, expect, type Page, test } from "@playwright/test";
import { blockingAxeViolations, layoutProblems } from "./support/page-checks";

// Ticket 032-a : les trois thèmes et l'identité du produit, sur la page d'exemple interne (`?theme=…`).
const PAGE_PATH = "/exemples/elements-de-base";

const THEME_SETS = ["clay", "night-saffron", "ink", "brand"] as const;
type ThemeSet = (typeof THEME_SETS)[number];
const LOCALES = ["fr", "ar"] as const;
type Locale = (typeof LOCALES)[number];

/** Valeurs attendues (docs/design/themes.md, partie 3 ; identite-du-produit.md). */
const EXPECTED: Record<ThemeSet, { bar: string; primary: string; buttonRadius: string }> = {
  clay: { bar: "#fbf6f1", primary: "rgb(166, 61, 31)", buttonRadius: "16px" },
  "night-saffron": { bar: "#f7f7fb", primary: "rgb(58, 53, 168)", buttonRadius: "12px" },
  ink: { bar: "#ffffff", primary: "rgb(22, 22, 29)", buttonRadius: "6px" },
  brand: { bar: "#f6f1e9", primary: "rgb(91, 42, 99)", buttonRadius: "999px" },
};

/**
 * Familles de polices téléchargées par jeu et par langue (ADR 007) : une seule. Encre en arabe n'a besoin que de
 * Plex Sans Arabic, qui contient aussi les lettres latines de Plex Sans. L'identité du produit ne télécharge
 * que la police de ses grands titres ; son texte courant est en police du système.
 */
const EXPECTED_FONT_FAMILIES: Record<ThemeSet, Record<Locale, string[]>> = {
  clay: { fr: ["Cairo"], ar: ["Cairo"] },
  "night-saffron": { fr: ["Readex Pro"], ar: ["Readex Pro"] },
  ink: { fr: ["IBM Plex Sans"], ar: ["IBM Plex Sans Arabic"] },
  brand: { fr: ["Fraunces"], ar: ["Noto Naskh Arabic"] },
};

/** Budget de polices transférées par page (ADR 007, partie « Polices » ; mesures notées dans le ticket 032-a). */
const FONT_BUDGET_BYTES = 100 * 1024;

function themeUrl(theme: ThemeSet): string {
  return `${PAGE_PATH}?theme=${theme}`;
}

async function useLocale(context: BrowserContext, baseURL: string | undefined, locale: Locale) {
  await context.addCookies([{ name: "NEXT_LOCALE", value: locale, url: baseURL! }]);
}

async function openThemePage(page: Page, theme: ThemeSet, locale: Locale) {
  await page.goto(themeUrl(theme));
  await expect(page.locator("html")).toHaveAttribute("lang", locale);
  await expect(page.locator("[data-theme]")).toHaveAttribute("data-theme", theme);
}

test.describe("thème posé par le serveur (CA2)", () => {
  for (const theme of THEME_SETS) {
    test(`le HTML reçu porte déjà « ${theme} » et sa couleur de barre`, async ({ request }) => {
      const html = await (await request.get(themeUrl(theme))).text();
      expect(html).toContain(`data-theme="${theme}"`);
      const head = /<head>([\s\S]*)<\/head>/.exec(html)?.[1] ?? "";
      expect(head).toContain(`<meta name="theme-color" content="${EXPECTED[theme].bar}"/>`);
      // Une seule couleur de barre par page.
      expect(html.match(/name="theme-color"/g)).toHaveLength(1);
    });
  }

  test("valeur inconnue ou absente : thème A « Argile »", async ({ request }) => {
    for (const url of [PAGE_PATH, `${PAGE_PATH}?theme=rouge`, `${PAGE_PATH}?theme=CLAY`]) {
      expect(await (await request.get(url)).text(), url).toContain('data-theme="clay"');
    }
  });

  test.describe("sans JavaScript", () => {
    test.use({ javaScriptEnabled: false });

    test("les couleurs et les arrondis du thème s'appliquent sans aucun script", async ({ page }) => {
      for (const theme of THEME_SETS) {
        await page.goto(themeUrl(theme));
        const primary = page.getByRole("button", { name: "Continuer" }).first();
        await expect(primary, theme).toHaveCSS("background-color", EXPECTED[theme].primary);
        await expect(primary, theme).toHaveCSS("border-top-left-radius", EXPECTED[theme].buttonRadius);
      }
    });
  });
});

test.describe("polices (CA3, CA4)", () => {
  // Mesure du réseau : faite dans Chromium (format téléphone), où Playwright donne la taille transférée.
  test.skip(({ browserName, isMobile }) => browserName !== "chromium" || !isMobile, "mesure dans Chromium");

  for (const theme of THEME_SETS) {
    for (const locale of LOCALES) {
      test(`« ${theme} » en ${locale} : une seule famille téléchargée, sous le budget`, async ({
        page,
        context,
        baseURL,
      }, testInfo) => {
        await useLocale(context, baseURL, locale);
        const fontResponses: Array<Promise<{ url: string; bytes: number }>> = [];
        page.on("response", (response) => {
          if (response.request().resourceType() !== "font") return;
          fontResponses.push(
            response
              .request()
              .sizes()
              .then((sizes) => ({
                url: response.url(),
                bytes: sizes.responseBodySize + sizes.responseHeadersSize,
              })),
          );
        });
        await openThemePage(page, theme, locale);
        await page.evaluate(() => document.fonts.ready);
        await page.waitForLoadState("networkidle");

        const families = await page.evaluate(() =>
          [...document.fonts]
            .filter((face) => face.status === "loaded")
            .map((face) => face.family.replace(/^["']|["']$/g, ""))
            .filter((family) => !family.endsWith(" Fallback")),
        );
        expect([...new Set(families)].sort()).toEqual(EXPECTED_FONT_FAMILIES[theme][locale]);

        const responses = await Promise.all(fontResponses);
        // Toutes les polices viennent de notre site, jamais de Google.
        for (const { url } of responses) expect(new URL(url).origin).toBe(new URL(baseURL!).origin);
        const totalBytes = responses.reduce((sum, { bytes }) => sum + bytes, 0);
        testInfo.annotations.push({
          type: "polices",
          description: `${theme} ${locale} : ${responses.length} fichiers, ${(totalBytes / 1024).toFixed(1)} Ko`,
        });
        expect(totalBytes).toBeLessThanOrEqual(FONT_BUDGET_BYTES);
      });
    }
  }
});

// Hors du bloc de mesure du réseau : la police de secours doit tenir dans tous les navigateurs, Safari compris.
test.describe("polices pas encore arrivées (CA3)", () => {
  test("le texte reste lisible avec la police du téléphone", async ({ page, context, baseURL }) => {
    await page.route(/\.woff2$/, (route) => route.abort());
    for (const locale of LOCALES) {
      await useLocale(context, baseURL, locale);
      for (const theme of THEME_SETS) {
        await openThemePage(page, theme, locale);
        await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
        expect(await layoutProblems(page), `${theme} ${locale}`).toEqual([]);
      }
    }
  });
});

test.describe("accessibilité dans les quatre jeux (CA10)", () => {
  for (const theme of THEME_SETS) {
    for (const locale of LOCALES) {
      test(`axe : aucune violation critique ou sérieuse (« ${theme} », ${locale})`, async ({
        page,
        context,
        baseURL,
      }) => {
        await useLocale(context, baseURL, locale);
        await openThemePage(page, theme, locale);
        expect(await blockingAxeViolations(page)).toEqual([]);
      });
    }
  }
});

test.describe("police agrandie à 200 % à 320 px (CA9)", () => {
  for (const theme of THEME_SETS) {
    for (const locale of LOCALES) {
      test(`rien n'est coupé ni superposé (« ${theme} », ${locale})`, async ({ page, context, baseURL }) => {
        await useLocale(context, baseURL, locale);
        await page.setViewportSize({ width: 320, height: 640 });
        await openThemePage(page, theme, locale);
        await page.evaluate(() => document.fonts.ready);
        await page.addStyleTag({ content: "html { font-size: 200% !important; }" });
        await page.evaluate(() => document.fonts.ready);
        expect(await layoutProblems(page)).toEqual([]);
      });
    }
  }

  test("largeur des polices : mesure du libellé long dans chaque jeu", async ({
    page,
    context,
    baseURL,
    browserName,
  }, testInfo) => {
    test.skip(browserName !== "chromium", "mesure dans Chromium");
    const widths: string[] = [];
    for (const locale of LOCALES) {
      await useLocale(context, baseURL, locale);
      for (const theme of THEME_SETS) {
        await openThemePage(page, theme, locale);
        await page.evaluate(() => document.fonts.ready);
        // Largeur du libellé long du champ, sur une ligne, à la taille du texte courant.
        const width = await page.locator('label[for="sample-long-label"]').evaluate((label) => {
          const probe = document.createElement("span");
          probe.textContent = label.textContent;
          probe.style.whiteSpace = "nowrap";
          probe.style.position = "absolute";
          probe.style.font = getComputedStyle(label).font;
          label.after(probe);
          const measured = probe.getBoundingClientRect().width;
          probe.remove();
          return measured;
        });
        widths.push(`${theme} ${locale} : ${Math.round(width)} px`);
      }
    }
    testInfo.annotations.push({ type: "largeur", description: widths.join(" ; ") });
    console.log(`Largeur du libellé long : ${widths.join(" ; ")}`);
  });
});

test.describe("éléments de base dans les quatre jeux (CA8)", () => {
  test("titre, bouton et champ prennent les valeurs du jeu", async ({ page }) => {
    for (const theme of THEME_SETS) {
      await page.goto(themeUrl(theme));
      const field = page.locator("#sample-name");
      const radius = await field.evaluate((element) => getComputedStyle(element).borderTopLeftRadius);
      expect(radius, theme).toBe({ clay: "16px", "night-saffron": "12px", ink: "6px", brand: "12px" }[theme]);
      const headingFont = await page
        .getByRole("heading", { level: 1 })
        .evaluate((element) => getComputedStyle(element).fontFamily);
      expect(headingFont, theme).toContain(
        { clay: "Cairo", "night-saffron": "Readex Pro", ink: "IBM Plex Sans", brand: "Fraunces" }[theme],
      );
    }
  });

  test("le lien de langue garde le jeu affiché", async ({ page }) => {
    await page.goto(themeUrl("ink"));
    await page.getByRole("link", { name: "العربية" }).click();
    await expect(page.locator("html")).toHaveAttribute("lang", "ar");
    await expect(page.locator("[data-theme]")).toHaveAttribute("data-theme", "ink");
  });
});
