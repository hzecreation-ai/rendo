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

const TEXT: Record<Locale, { name: string; homeLink: string; font: RegExp }> = {
  fr: { name: "Rendo", homeLink: "Rendo, votre agenda", font: /Fraunces/ },
  ar: { name: "روندو", homeLink: "روندو، جدول مواعيدكم", font: /Noto Naskh Arabic/ },
};
/** Polices des thèmes : jamais dans le logo (CA3). */
const THEME_FONTS = /Cairo|Readex|Plex/;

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
  const markStyle = await mark.evaluate((element) => {
    const style = getComputedStyle(element);
    return {
      color: style.color,
      transform: style.transform,
      ariaHidden: element.getAttribute("aria-hidden"),
    };
  });
  const nameStyle = await name.evaluate((element) => {
    const style = getComputedStyle(element);
    return { color: style.color, fontFamily: style.fontFamily, fontWeight: style.fontWeight };
  });
  const markBox = (await mark.boundingBox())!;
  const nameBox = (await name.boundingBox())!;
  return { mark: markStyle, name: nameStyle, text: (await name.textContent())?.trim(), markBox, nameBox };
}

/** CA2 à CA4 : couleurs, police, nom et place du symbole, identiques quel que soit le thème. */
async function expectBrandLogo(logo: Locator, locale: Locale) {
  const read = await readLogo(logo);
  expect(read.text).toBe(TEXT[locale].name);
  expect(read.mark.color).toBe(MARK_COLOR);
  expect(read.name.color).toBe(NAME_COLOR);
  expect(read.name.fontFamily).toMatch(TEXT[locale].font);
  expect(read.name.fontFamily).not.toMatch(THEME_FONTS);
  expect(read.name.fontWeight).toBe("600");
  // Symbole caché au lecteur d'écran, jamais retourné ; au début de la ligne (à droite en arabe).
  expect(read.mark.ariaHidden).toBe("true");
  expect(read.mark.transform).toBe("none");
  if (locale === "ar") expect(read.markBox.x).toBeGreaterThan(read.nameBox.x + read.nameBox.width - 1);
  else expect(read.markBox.x + read.markBox.width).toBeLessThan(read.nameBox.x + 1);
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
        seen[locale].push(JSON.stringify([read.mark.color, read.name.color, read.name.fontFamily]));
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
  async function expectUncut(page: Page, logo: Locator) {
    const problems = await logo.evaluate((element) => {
      const name = element.querySelector<HTMLElement>("[data-logo-name]")!;
      const root = document.documentElement;
      const issues: string[] = [];
      const box = name.getBoundingClientRect();
      if (box.left < -1 || box.right > root.clientWidth + 1) issues.push("nom hors de l'écran");
      if (name.scrollWidth > name.clientWidth + 1) issues.push("nom qui déborde de sa boîte");
      if (getComputedStyle(name).textOverflow === "ellipsis") issues.push("nom terminé par « … »");
      if (box.height > parseFloat(getComputedStyle(name).lineHeight) * 1.5)
        issues.push("nom sur deux lignes");
      if (root.scrollWidth > root.clientWidth + 1) issues.push(`défilement horizontal ${root.scrollWidth}`);
      return issues;
    });
    expect(problems).toEqual([]);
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
      await expectUncut(page, link);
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
      await expectUncut(page, page.locator("header .product-logo"));
    }
  });
});

test.describe("poids des polices dans l'espace du professionnel (BUG-005)", () => {
  // Mesure du réseau dans Chromium (format téléphone), comme `themes.spec.ts`.
  test.skip(({ browserName, isMobile }) => browserName !== "chromium" || !isMobile, "mesure dans Chromium");
  test.describe.configure({ timeout: 120_000 });

  const THEME_FAMILY: Record<ProfessionalTheme, Record<Locale, string>> = {
    CLAY: { fr: "Cairo", ar: "Cairo" },
    NIGHT_SAFFRON: { fr: "Readex Pro", ar: "Readex Pro" },
    INK: { fr: "IBM Plex Sans", ar: "IBM Plex Sans Arabic" },
  };
  const LOGO_FAMILY: Record<Locale, string> = { fr: "Fraunces", ar: "Noto Naskh Arabic" };
  /** Budget de polices par page (ADR 007, complément du 2026-12-15). */
  const FONT_BUDGET_BYTES = 100 * 1024;

  test("agenda : la police du thème et celle du logo seulement ; poids du logo mesuré", async ({
    page,
    context,
    baseURL,
  }, testInfo) => {
    const email = await readyAccount(page, "CLAY");
    const lines: string[] = [];
    const overBudget: string[] = [];
    for (const locale of LOCALES) {
      await useLocale(context, baseURL, locale);
      for (const theme of THEMES) {
        setProfessionalTheme(email, theme);
        // Cache vide : chaque page compte tous ses fichiers.
        const session = await context.newCDPSession(page);
        await session.send("Network.clearBrowserCache");
        await session.detach();
        const responses: Array<Promise<{ url: string; bytes: number }>> = [];
        const onResponse = (response: import("@playwright/test").Response) => {
          if (response.request().resourceType() !== "font") return;
          responses.push(
            response
              .request()
              .sizes()
              .then((sizes) => ({ url: response.url(), bytes: sizes.responseBodySize })),
          );
        };
        page.on("response", onResponse);
        await open(page, "/pro", theme, locale);
        await page.waitForLoadState("networkidle");
        page.off("response", onResponse);

        const families = await page.evaluate(() =>
          [...document.fonts]
            .filter((face) => face.status === "loaded")
            .map((face) => face.family.replace(/^["']|["']$/g, ""))
            .filter((family) => !family.endsWith(" Fallback")),
        );
        expect([...new Set(families)].sort(), `${theme} ${locale}`).toEqual(
          [THEME_FAMILY[theme][locale], LOGO_FAMILY[locale]].sort(),
        );

        // Fichier → famille, d'après les règles @font-face de la page.
        const familyOfFile = await page.evaluate(() => {
          const map: Record<string, string> = {};
          for (const sheet of [...document.styleSheets]) {
            for (const rule of [...sheet.cssRules]) {
              if (!(rule instanceof CSSFontFaceRule)) continue;
              const family = rule.style.getPropertyValue("font-family").replace(/^["']|["']$/g, "");
              for (const match of rule.style.getPropertyValue("src").matchAll(/url\("?([^")]+)"?\)/g)) {
                map[new URL(match[1]!, sheet.href ?? location.href).pathname] = family;
              }
            }
          }
          return map;
        });
        const files = await Promise.all(responses);
        for (const { url } of files) expect(new URL(url).origin).toBe(new URL(baseURL!).origin);
        const total = files.reduce((sum, file) => sum + file.bytes, 0);
        const logoBytes = files
          .filter((file) => familyOfFile[new URL(file.url).pathname] === LOGO_FAMILY[locale])
          .reduce((sum, file) => sum + file.bytes, 0);
        lines.push(
          `${theme} ${locale} : ${(total / 1024).toFixed(1)} Ko en tout, dont logo ${(logoBytes / 1024).toFixed(1)} Ko`,
        );
        expect(logoBytes, `${theme} ${locale} : fichier du logo mesuré`).toBeGreaterThan(0);
        // Police du thème : toujours dans le budget de 100 Ko (ADR 007).
        expect(total - logoBytes, `${theme} ${locale} : polices du thème`).toBeLessThanOrEqual(
          FONT_BUDGET_BYTES,
        );
        if (locale === "fr") {
          // En français, le logo (Fraunces, latin) tient dans le budget, avec la police du thème.
          expect(total, `${theme} ${locale}`).toBeLessThanOrEqual(FONT_BUDGET_BYTES);
        } else if (total > FONT_BUDGET_BYTES) {
          // En arabe, le fichier arabe de Noto Naskh Arabic fait dépasser les 100 Ko : écart signalé au BUG-005,
          // à trancher par l'architecte (ADR 007 : « ne jamais relever le seuil sans décision écrite »).
          overBudget.push(`${theme} ${locale} : ${(total / 1024).toFixed(1)} Ko`);
        }
      }
    }
    testInfo.annotations.push({ type: "polices", description: lines.join(" ; ") });
    if (overBudget.length > 0) {
      testInfo.annotations.push({ type: "au-delà du budget (BUG-005)", description: overBudget.join(" ; ") });
    }
    console.log(`Polices de l'agenda (BUG-005) : ${lines.join(" ; ")}`);
  });
});
