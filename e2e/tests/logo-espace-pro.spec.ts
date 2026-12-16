import { randomUUID } from "node:crypto";
import { type BrowserContext, expect, type Locator, type Page, test } from "@playwright/test";
import {
  addWeeklyAvailability,
  createProfessionalProfile,
  type ProfessionalTheme,
  setProfessionalTheme,
} from "./helpers/database";
import { signIn, useOwnClientIp } from "./helpers/pro-login";
import { blockingAxeViolations } from "./support/page-checks";

// BUG-005 : le logo de Rendo dans l'espace du professionnel (docs/design/logo.md, partie « Dans l'espace du
// professionnel », critères 1 à 8 ; décision 29). Menu sur le côté (ordinateur), barre du haut (téléphone),
// en-tête de la mise en route (P2, P3) ; trois thèmes ; français et arabe.

type Locale = "fr" | "ar";
const LOCALES: Locale[] = ["fr", "ar"];
const THEMES: ProfessionalTheme[] = ["CLAY", "NIGHT_SAFFRON", "INK"];
const DATA_THEME: Record<ProfessionalTheme, string> = {
  CLAY: "clay",
  NIGHT_SAFFRON: "night-saffron",
  INK: "ink",
};

/** Couleurs du logo (logo.md) : symbole prune #5B2A63, nom encre prune #2A1830. */
const MARK_COLOR = "rgb(91, 42, 99)";
const NAME_COLOR = "rgb(42, 24, 48)";

const TEXT: Record<Locale, { name: string; homeLink: string }> = {
  fr: { name: "Rendo", homeLink: "Rendo, votre agenda" },
  ar: { name: "روندو", homeLink: "روندو، جدول مواعيدكم" },
};

/** Hauteur du nom dessiné, en em (ascendante − descendante de la police d'origine, `product-wordmark.tsx`). */
const WORDMARK_HEIGHT_EM: Record<Locale, number> = { fr: 1.233, ar: 1.703 };

async function useLocale(context: BrowserContext, baseURL: string | undefined, locale: Locale) {
  await context.addCookies([{ name: "NEXT_LOCALE", value: locale, url: baseURL! }]);
}

/** Compte prêt (profil, numéro et créneaux) : l'agenda s'ouvre. Rend l'adresse e-mail. */
async function readyAccount(page: Page, theme: ProfessionalTheme): Promise<string> {
  await useOwnClientIp(page);
  const email = await signIn(page);
  createProfessionalProfile(email, theme, `logo-${randomUUID().slice(0, 8)}`);
  addWeeklyAvailability(email);
  return email;
}

/** Compte sans numéro déclaré : renvoyé sur P2, dans ce thème. */
async function setupAccount(page: Page, theme: ProfessionalTheme): Promise<string> {
  await useOwnClientIp(page);
  const email = await signIn(page);
  createProfessionalProfile(email, theme, `logo-${randomUUID().slice(0, 8)}`, null);
  return email;
}

async function open(page: Page, path: string, theme: ProfessionalTheme, locale: Locale) {
  await page.goto(path);
  await expect(page.locator("html")).toHaveAttribute("lang", locale);
  await expect(page.locator("[data-theme]")).toHaveAttribute("data-theme", DATA_THEME[theme]);
  await expect(page.locator("h1")).toBeVisible();
  await page.evaluate(() => document.fonts.ready);
}

/** Ce qu'on vérifie du logo, lu dans le navigateur (valeurs calculées). */
async function readLogo(logo: Locator) {
  const mark = logo.locator("[data-logo-mark]");
  const name = logo.locator("[data-logo-name]");
  await expect(mark).toBeVisible();
  await expect(name).toBeVisible();
  const read = await logo.evaluate((element) => {
    const markElement = element.querySelector("[data-logo-mark]")!;
    const nameElement = element.querySelector("[data-logo-name]")!;
    const paths = [...nameElement.querySelectorAll("path")];
    // Transformations de l'élément et de ses parents jusqu'au logo : aucune inversion.
    const transformsUpTo = (node: Element) => {
      const found: string[] = [];
      for (
        let current: Element | null = node;
        current && current !== element.parentElement;
        current = current.parentElement
      ) {
        const transform = getComputedStyle(current).transform;
        if (transform !== "none") found.push(transform);
        const scale = getComputedStyle(current).scale;
        if (scale !== "none") found.push(`scale ${scale}`);
      }
      return found;
    };
    // Texte visible du logo : tout le texte hors du texte caché (`sr-only`).
    const visibleText = [...element.querySelectorAll("*")]
      .filter((child) => !child.closest(".sr-only"))
      .flatMap((child) => [...child.childNodes].filter((node) => node.nodeType === Node.TEXT_NODE))
      .map((node) => node.textContent?.trim())
      .filter(Boolean);
    return {
      markColor: getComputedStyle(markElement).color,
      markHidden: markElement.getAttribute("aria-hidden"),
      nameTag: nameElement.tagName.toLowerCase(),
      nameHidden: nameElement.getAttribute("aria-hidden"),
      nameVariant: nameElement.getAttribute("data-wordmark"),
      textElements: nameElement.querySelectorAll("text").length,
      pathCount: paths.length,
      fills: paths.map((path) => getComputedStyle(path).fill),
      transforms: [...transformsUpTo(markElement), ...transformsUpTo(nameElement)],
      visibleText,
      srOnly: [...element.querySelectorAll(".sr-only")].map((node) => node.textContent),
      fontSize: parseFloat(getComputedStyle(element).fontSize),
    };
  });
  const markBox = (await mark.boundingBox())!;
  const nameBox = (await name.boundingBox())!;
  return { ...read, markBox, nameBox };
}

/**
 * CA2 à CA4 : couleurs, nom dessiné (aucune police), variante de la langue et place du symbole, identiques quel que
 * soit le thème (ADR 007, complément du 2026-12-16 : le logo n'utilise aucune police).
 */
async function expectBrandLogo(logo: Locator, locale: Locale) {
  const read = await readLogo(logo);
  expect(read.markColor).toBe(MARK_COLOR);
  // Le nom est un dessin : un SVG à un seul chemin, sans élément <text>, rempli de l'encre prune.
  expect(read.nameTag).toBe("svg");
  expect(read.textElements).toBe(0);
  expect(read.pathCount).toBe(1);
  expect(read.fills).toEqual([NAME_COLOR]);
  expect(read.nameVariant).toBe(locale);
  // Aucun texte affiché par une police dans le logo ; le nom reste lisible par la machine.
  expect(read.visibleText).toEqual([]);
  expect(read.srOnly).toEqual([TEXT[locale].name]);
  // Dessins cachés au lecteur d'écran, jamais retournés ; symbole au début de la ligne (à droite en arabe).
  expect(read.markHidden).toBe("true");
  expect(read.nameHidden).toBe("true");
  expect(read.transforms).toEqual([]);
  if (locale === "ar") expect(read.markBox.x).toBeGreaterThan(read.nameBox.x + read.nameBox.width - 1);
  else expect(read.markBox.x + read.markBox.width).toBeLessThan(read.nameBox.x + 1);
  // Taille en em : le nom suit la taille du texte autour.
  expect(read.nameBox.height).toBeCloseTo(WORDMARK_HEIGHT_EM[locale] * read.fontSize, 0);
  // Le symbole ne descend jamais sous 24 px (CA7).
  expect(read.markBox.height).toBeGreaterThanOrEqual(24);
  return read;
}

test.describe("logo dans le menu et la barre du haut (BUG-005)", () => {
  test.describe.configure({ timeout: 120_000 });

  test("trois thèmes, fr et ar : même logo, lien vers l'agenda, axe sans erreur (CA1 à CA6, CA8)", async ({
    page,
    context,
    baseURL,
    browserName,
  }) => {
    const email = await readyAccount(page, "CLAY");
    const seen: Record<Locale, string[]> = { fr: [], ar: [] };
    for (const locale of LOCALES) {
      await useLocale(context, baseURL, locale);
      for (const theme of THEMES) {
        setProfessionalTheme(email, theme);
        await open(page, "/pro", theme, locale);
        const link = page.getByRole("link", { name: TEXT[locale].homeLink, exact: true });
        await expect(link).toHaveCount(1);
        await expect(link).toHaveAttribute("href", "/pro");
        const read = await expectBrandLogo(link, locale);
        seen[locale].push(
          JSON.stringify([read.markColor, read.fills, read.nameBox.width, read.nameBox.height]),
        );
        // L'arche provisoire n'existe plus (CA1).
        await expect(page.locator("header span.bg-primary")).toHaveCount(0);
        if (browserName === "chromium") {
          expect(await blockingAxeViolations(page), `${theme} ${locale}`).toEqual([]);
        }
      }
      // Changer de thème ne change ni la couleur ni la police du logo (CA2).
      expect(new Set(seen[locale]).size, locale).toBe(1);
    }
  });

  test("le logo ramène à l'agenda depuis « Votre lien »", async ({ page }) => {
    await readyAccount(page, "INK");
    await page.goto("/pro/lien");
    await page.getByRole("link", { name: TEXT.fr.homeLink, exact: true }).click();
    await expect(page).toHaveURL(/\/pro$/);
  });
});

test.describe("logo dans l'en-tête de la mise en route (BUG-005)", () => {
  test.describe.configure({ timeout: 120_000 });

  test("P2 dans les trois thèmes, fr et ar : même logo, pas un lien, axe sans erreur (CA1 à CA5, CA8)", async ({
    page,
    context,
    baseURL,
    browserName,
  }) => {
    const email = await setupAccount(page, "CLAY");
    for (const locale of LOCALES) {
      await useLocale(context, baseURL, locale);
      for (const theme of THEMES) {
        setProfessionalTheme(email, theme);
        await open(page, "/pro/profil", theme, locale);
        const logo = page.locator("header .product-logo");
        await expect(logo).toHaveCount(1);
        await expectBrandLogo(logo, locale);
        // Pas de lien : on ne quitte pas une étape par le logo (CA5).
        expect(await logo.evaluate((element) => element.closest("a") === null)).toBe(true);
        await expect(page.getByRole("link", { name: TEXT[locale].homeLink })).toHaveCount(0);
        if (browserName === "chromium") {
          expect(await blockingAxeViolations(page), `${theme} ${locale}`).toEqual([]);
        }
      }
    }
  });

  test("P3 « Vos créneaux » : même logo en tête, pas un lien", async ({ page }) => {
    // Profil complet, sans créneaux : P3 s'ouvre.
    await useOwnClientIp(page);
    const email = await signIn(page);
    createProfessionalProfile(email, "NIGHT_SAFFRON", `logo-${randomUUID().slice(0, 8)}`);
    await open(page, "/pro/creneaux", "NIGHT_SAFFRON", "fr");
    const logo = page.locator("header .product-logo");
    await expect(logo).toHaveCount(1);
    await expectBrandLogo(logo, "fr");
    expect(await logo.evaluate((element) => element.closest("a") === null)).toBe(true);
  });
});

test.describe("logo à 360 px, à 320 px et police à 200 % (BUG-005, CA6, CA7)", () => {
  test.describe.configure({ timeout: 120_000 });
  test.skip(({ browserName }) => browserName !== "chromium", "tailles d'écran imposées : Chromium");

  /** Nom ni coupé ni terminé par « … » ; rien ne déborde de côté. */
  /** Nom ni coupé ni réduit ; rien ne déborde de côté ; le dessin grandit avec le texte (hauteur en em). */
  async function expectUncut(page: Page, logo: Locator, locale: Locale) {
    const problems = await logo.evaluate((element) => {
      const name = element.querySelector("[data-logo-name]")!;
      const root = document.documentElement;
      const issues: string[] = [];
      const box = name.getBoundingClientRect();
      if (box.left < -1 || box.right > root.clientWidth + 1) issues.push("nom hors de l'écran");
      // Dessin entier visible : aucun parent ne le rogne.
      for (
        let parent = name.parentElement;
        parent && parent !== document.body;
        parent = parent.parentElement
      ) {
        const style = getComputedStyle(parent);
        if (style.overflow !== "visible" || style.overflowX !== "visible") {
          const clip = parent.getBoundingClientRect();
          if (box.left < clip.left - 1 || box.right > clip.right + 1) issues.push("nom rogné");
        }
      }
      if (root.scrollWidth > root.clientWidth + 1) issues.push(`défilement horizontal ${root.scrollWidth}`);
      return issues;
    });
    expect(problems).toEqual([]);
    const fontSize = await logo.evaluate((element) => parseFloat(getComputedStyle(element).fontSize));
    const nameBox = (await logo.locator("[data-logo-name]").boundingBox())!;
    // À 200 %, le texte du logo passe de 18 à 36 px : le dessin du nom suit (hauteur en em, pas de réduction).
    expect(fontSize).toBeGreaterThanOrEqual(36);
    expect(nameBox.height).toBeCloseTo(WORDMARK_HEIGHT_EM[locale] * fontSize, 0);
    const markBox = (await logo.locator("[data-logo-mark]").boundingBox())!;
    expect(markBox.height).toBeGreaterThanOrEqual(24);
    // Le logo ne rétrécit pas : à 200 %, le symbole grandit avec le texte (1,6 × 36 px).
    expect(markBox.height).toBeGreaterThan(50);
  }

  test("agenda : symbole visible à 360 px ; à 320 px et 200 %, rien de coupé", async ({
    page,
    context,
    baseURL,
  }) => {
    await readyAccount(page, "INK");
    for (const locale of LOCALES) {
      await useLocale(context, baseURL, locale);
      await page.setViewportSize({ width: 360, height: 780 });
      await open(page, "/pro", "INK", locale);
      const link = page.getByRole("link", { name: TEXT[locale].homeLink, exact: true });
      await expect(link.locator("[data-logo-mark]")).toBeVisible();

      await page.setViewportSize({ width: 320, height: 640 });
      await page.addStyleTag({ content: "html { font-size: 200% !important; }" });
      await page.evaluate(() => document.fonts.ready);
      await expect(link.locator("[data-logo-mark]")).toBeVisible();
      await expectUncut(page, link, locale);
    }
  });

  test("P2 : à 320 px et 200 %, rien de coupé", async ({ page, context, baseURL }) => {
    await setupAccount(page, "CLAY");
    for (const locale of LOCALES) {
      await useLocale(context, baseURL, locale);
      await page.setViewportSize({ width: 320, height: 640 });
      await open(page, "/pro/profil", "CLAY", locale);
      await page.addStyleTag({ content: "html { font-size: 200% !important; }" });
      await page.evaluate(() => document.fonts.ready);
      await expectUncut(page, page.locator("header .product-logo"), locale);
    }
  });
});

test.describe("poids des polices dans l'espace du professionnel (BUG-005)", () => {
  // Mesure du réseau dans Chromium (format téléphone), comme `themes.spec.ts`. ADR 007, complément du 2026-12-16 :
  // le logo n'utilise aucune police ; une seule famille par page, celle du thème ; 100 Ko au plus, en fr et en ar.
  test.skip(({ browserName, isMobile }) => browserName !== "chromium" || !isMobile, "mesure dans Chromium");
  test.describe.configure({ timeout: 120_000 });

  const THEME_FAMILY: Record<ProfessionalTheme, Record<Locale, string>> = {
    CLAY: { fr: "Cairo", ar: "Cairo" },
    NIGHT_SAFFRON: { fr: "Readex Pro", ar: "Readex Pro" },
    INK: { fr: "IBM Plex Sans", ar: "IBM Plex Sans Arabic" },
  };
  /** Budget de polices par page (ADR 007, complément du 2026-12-15) : corps des fichiers. */
  const FONT_BUDGET_BYTES = 100 * 1024;

  /**
   * Ouvre `path` cache vide et mesure : familles chargées, fichiers de police reçus (taille du corps), et fichiers
   * des polices de l'identité du produit (Fraunces, Noto Naskh Arabic) demandés, repérés par les `@font-face` des
   * familles de `--font-fraunces` et `--font-naskh-arabic` (les noms de fichiers sont hachés).
   */
  async function measureFonts(page: Page, path: string, theme: ProfessionalTheme, locale: Locale) {
    const session = await page.context().newCDPSession(page);
    await session.send("Network.clearBrowserCache");
    await session.detach();
    const responses: Array<Promise<{ url: string; bytes: number }>> = [];
    const requested: string[] = [];
    const onRequest = (request: import("@playwright/test").Request) => {
      if (request.resourceType() === "font") requested.push(new URL(request.url()).pathname);
    };
    const onResponse = (response: import("@playwright/test").Response) => {
      if (response.request().resourceType() !== "font") return;
      responses.push(
        response
          .request()
          .sizes()
          .then((sizes) => ({ url: response.url(), bytes: sizes.responseBodySize })),
      );
    };
    page.on("request", onRequest);
    page.on("response", onResponse);
    await open(page, path, theme, locale);
    await page.waitForLoadState("networkidle");
    page.off("request", onRequest);
    page.off("response", onResponse);

    const families = await page.evaluate(() =>
      [...document.fonts]
        .filter((face) => face.status === "loaded" || face.status === "loading")
        .map((face) => face.family.replace(/^["']|["']$/g, ""))
        .filter((family) => !family.endsWith(" Fallback")),
    );
    const brandFiles = await page.evaluate(() => {
      const root = getComputedStyle(document.documentElement);
      const familiesOf = (variable: string) =>
        root
          .getPropertyValue(variable)
          .split(",")
          .map((family) => family.trim().replace(/^["']|["']$/g, ""))
          .filter((family) => family && !family.endsWith(" Fallback"));
      const brandFamilies = new Set([...familiesOf("--font-fraunces"), ...familiesOf("--font-naskh-arabic")]);
      const files: string[] = [];
      for (const sheet of [...document.styleSheets]) {
        for (const rule of [...sheet.cssRules]) {
          if (!(rule instanceof CSSFontFaceRule)) continue;
          const family = rule.style.getPropertyValue("font-family").replace(/^["']|["']$/g, "");
          if (!brandFamilies.has(family)) continue;
          for (const match of rule.style.getPropertyValue("src").matchAll(/url\("?([^")]+)"?\)/g)) {
            files.push(new URL(match[1]!, sheet.href ?? location.href).pathname);
          }
        }
      }
      return { families: [...brandFamilies], files };
    });
    const files = await Promise.all(responses);
    return { families: [...new Set(families)].sort(), brandFiles, requested, files };
  }

  async function expectWithinBudget(
    page: Page,
    path: string,
    theme: ProfessionalTheme,
    locale: Locale,
    baseURL: string | undefined,
  ): Promise<string> {
    const label = `${path} ${theme} ${locale}`;
    const measured = await measureFonts(page, path, theme, locale);
    // (1) Une seule famille téléchargée : celle du thème.
    expect(measured.families, label).toEqual([THEME_FAMILY[theme][locale]]);
    // (2) Aucune requête de fichier Fraunces ni Noto Naskh Arabic (familles bien repérées dans la feuille de style).
    expect(measured.brandFiles.families.sort(), label).toEqual(["Fraunces", "Noto Naskh Arabic"]);
    expect(measured.brandFiles.files.length, label).toBeGreaterThan(0);
    expect(
      measured.requested.filter((file) => measured.brandFiles.files.includes(file)),
      label,
    ).toEqual([]);
    // Toutes les polices viennent de notre site.
    for (const { url } of measured.files) expect(new URL(url).origin, label).toBe(new URL(baseURL!).origin);
    // (3) 100 Ko au plus, en fr comme en ar.
    const total = measured.files.reduce((sum, file) => sum + file.bytes, 0);
    expect(total, label).toBeLessThanOrEqual(FONT_BUDGET_BYTES);
    return `${label} : ${measured.files.length} fichiers, ${(total / 1024).toFixed(1)} Ko`;
  }

  test("agenda, trois thèmes, fr et ar : la police du thème seule, aucune police du logo, ≤ 100 Ko", async ({
    page,
    context,
    baseURL,
  }, testInfo) => {
    const email = await readyAccount(page, "CLAY");
    const lines: string[] = [];
    for (const locale of LOCALES) {
      await useLocale(context, baseURL, locale);
      for (const theme of THEMES) {
        setProfessionalTheme(email, theme);
        lines.push(await expectWithinBudget(page, "/pro", theme, locale, baseURL));
      }
    }
    testInfo.annotations.push({ type: "polices", description: lines.join(" ; ") });
    console.log(`Polices de l'agenda (BUG-005) : ${lines.join(" ; ")}`);
  });

  test("mise en route (P2), thème A, fr et ar : la police du thème seule, ≤ 100 Ko", async ({
    page,
    context,
    baseURL,
  }, testInfo) => {
    await setupAccount(page, "CLAY");
    const lines: string[] = [];
    for (const locale of LOCALES) {
      await useLocale(context, baseURL, locale);
      lines.push(await expectWithinBudget(page, "/pro/profil", "CLAY", locale, baseURL));
    }
    testInfo.annotations.push({ type: "polices", description: lines.join(" ; ") });
    console.log(`Polices de P2 (BUG-005) : ${lines.join(" ; ")}`);
  });
});
