import { randomUUID } from "node:crypto";
import { expect, type Page, test } from "@playwright/test";
import {
  addWeeklyAvailability,
  createProfessionalProfile,
  type ProfessionalTheme,
  readJson,
  runSql,
} from "./helpers/database";
import { blockingAxeViolations, horizontalOverflow, signIn, useOwnClientIp } from "./helpers/pro-login";
import { pageBackground, singleThemeOf } from "./support/page-checks";

// Ticket 032-z : écran P10 « Thème » (maquette p10-theme.md, décision 50) et sa ligne des Réglages. Le
// professionnel choisit parmi trois thèmes ; tout son espace change sans rechargement, la page de ses clients à
// l'ouverture suivante. fr et ar, trois thèmes.

const THEME_PATH = "/pro/reglages/theme";
const SETTINGS_PATH = "/pro/reglages";
const NBSP = "\u00A0";

const TEXT = {
  fr: {
    pageTitle: "Thème · Rendo",
    title: "Thème",
    intro: "Choisissez l'allure de votre espace et de la page de vos clients.",
    legend: "Thèmes disponibles",
    current: "Thème actuel",
    names: { CLAY: "Argile", NIGHT_SAFFRON: "Nuit et safran", INK: "Encre" },
    descriptions: {
      CLAY: `Chaleureux${NBSP}: terre cuite et formes rondes.`,
      NIGHT_SAFFRON: `Calme${NBSP}: indigo profond et touche de safran.`,
      INK: `Sobre${NBSP}: noir et blanc, lignes nettes.`,
    },
    previewTitle: "Aperçu de la page de vos clients",
    previewNote: "Vos menus et votre agenda prendront aussi ce thème.",
    previewAlt: (name: string) => `Aperçu de votre page avec le thème ${name}`,
    apply: "Appliquer ce thème",
    applyHelp: "Vos clients le verront à leur prochaine visite.",
    applied: (name: string) =>
      `Thème «${NBSP}${name}${NBSP}» appliqué. Vos clients le verront à leur prochaine visite.`,
    alreadyCurrent: "C'est votre thème actuel.",
    error: "Le thème n'a pas pu être changé. Réessayez dans un instant.",
    offline: "Vous semblez hors ligne. Vérifiez votre connexion, puis réessayez.",
    row: "Thème",
    back: "Réglages",
    backLabel: "Retour aux réglages",
    chooseSlot: "Choisissez un créneau",
  },
  ar: {
    pageTitle: "المظهر · روندو",
    title: "المظهر",
    intro: "اختاروا مظهر فضائكم وصفحة زبائنكم.",
    legend: "المظاهر المتاحة",
    current: "المظهر الحالي",
    names: { CLAY: "صلصال", NIGHT_SAFFRON: "ليل وزعفران", INK: "حبر" },
    descriptions: {
      CLAY: "دافئ: لون الطين وأشكال مستديرة.",
      NIGHT_SAFFRON: "هادئ: نيلي عميق ولمسة زعفران.",
      INK: "بسيط: أبيض وأسود وخطوط واضحة.",
    },
    previewTitle: "معاينة صفحة زبائنكم",
    previewNote: "ستأخذ قوائمكم ومواعيدكم هذا المظهر أيضًا.",
    previewAlt: (name: string) => `معاينة صفحتكم بمظهر ${name}`,
    apply: "تطبيق هذا المظهر",
    applyHelp: "سيراه زبائنكم في زيارتهم القادمة.",
    applied: (name: string) => `تم تطبيق مظهر «${name}». سيراه زبائنكم في زيارتهم القادمة.`,
    alreadyCurrent: "هذا هو مظهركم الحالي.",
    error: "تعذّر تغيير المظهر. أعيدوا المحاولة بعد قليل.",
    offline: "يبدو أنكم غير متصلين بالإنترنت. تحققوا من الاتصال ثم أعيدوا المحاولة.",
    row: "المظهر",
    back: "الإعدادات",
    backLabel: "العودة إلى الإعدادات",
    chooseSlot: "اختاروا موعدًا",
  },
} as const;

type Locale = keyof typeof TEXT;

const SETS: Record<ProfessionalTheme, { attribute: string; background: string }> = {
  CLAY: { attribute: "clay", background: "rgb(251, 246, 241)" },
  NIGHT_SAFFRON: { attribute: "night-saffron", background: "rgb(247, 247, 251)" },
  INK: { attribute: "ink", background: "rgb(255, 255, 255)" },
};
const THEMES = Object.keys(SETS) as ProfessionalTheme[];

test.describe.configure({ timeout: 120_000 });

test.beforeEach(async ({ page }) => {
  await useOwnClientIp(page);
});

/** Nouveau compte prêt (« Professionnel e2e », « Coach »), dans ce thème et cette langue, puis l'adresse `path`. */
async function openTheme(
  page: Page,
  options: { theme?: ProfessionalTheme; locale?: Locale; baseURL?: string; path?: string } = {},
): Promise<{ email: string; slug: string }> {
  const slug = `e2e-${randomUUID()}`;
  const email = await signIn(page);
  createProfessionalProfile(email, options.theme ?? "CLAY", slug);
  addWeeklyAvailability(email);
  if (options.locale === "ar") {
    await page.context().addCookies([{ name: "NEXT_LOCALE", value: "ar", url: options.baseURL! }]);
  }
  await page.goto(options.path ?? THEME_PATH);
  await expect(page.getByRole("heading", { level: 1 }).first()).toBeVisible();
  return { email, slug };
}

function storedTheme(slug: string): string {
  return readJson<string>(`SELECT "theme" FROM "Professional" WHERE "slug" = '${slug}'`);
}

/** Ce qu'un changement de thème ne doit pas toucher (CA4) : profil, lien, plages. */
function storedProfile(slug: string): unknown {
  return readJson(
    `SELECT json_build_object('displayName', p."displayName", 'profession', p."profession", 'slug', p."slug", ` +
      `'locale', p."locale", 'ranges', (SELECT count(*) FROM "WeeklyAvailability" w WHERE w."professionalId" = p."id")) ` +
      `FROM "Professional" p WHERE p."slug" = '${slug}'`,
  );
}

/** Page hydratée : le routeur du navigateur a pris la main. */
async function waitForHydration(page: Page) {
  await page.waitForLoadState("networkidle");
}

/** Jeu de la page (hors aperçus) : un seul, avec le fond de `<html>` qui le suit. */
async function expectSpaceTheme(page: Page, theme: ProfessionalTheme) {
  await expect(page.locator("[data-theme]:not([data-theme-preview])")).toHaveAttribute(
    "data-theme",
    SETS[theme].attribute,
  );
  expect(await singleThemeOf(page)).toBe(SETS[theme].attribute);
  expect(await pageBackground(page)).toBe(SETS[theme].background);
}

const ui = {
  radio: (page: Page, theme: ProfessionalTheme, locale: Locale = "fr") =>
    page.getByRole("radio", { name: new RegExp(`^${TEXT[locale].names[theme]}`) }),
  /** Carte entière (un `label`) : c'est elle qu'on touche, le bouton radio est caché. */
  card: (page: Page, theme: ProfessionalTheme, locale: Locale = "fr") =>
    page
      .locator("label")
      .filter({ has: page.getByRole("radio", { name: new RegExp(`^${TEXT[locale].names[theme]}`) }) }),
  apply: (page: Page, locale: Locale = "fr") =>
    page.getByRole("button", { name: TEXT[locale].apply, exact: true }),
  themeRow: (page: Page, locale: Locale = "fr") =>
    page.locator("main").getByRole("link", { name: new RegExp(`^${TEXT[locale].row}`) }),
  preview: (page: Page) => page.locator("[data-theme-preview][role=img]"),
};

for (const locale of ["fr", "ar"] as const) {
  test.describe(`P10 en ${locale === "fr" ? "français" : "arabe"}`, () => {
    test(`${locale} : ligne « Thème » des Réglages, puis trois choix, thème actuel coché, pas de bouton`, async ({
      page,
      baseURL,
      isMobile,
    }) => {
      const errors: string[] = [];
      page.on("pageerror", (error) => errors.push(error.message));
      const t = TEXT[locale];
      await openTheme(page, { locale, baseURL, path: SETTINGS_PATH });
      await expect(ui.themeRow(page, locale)).toHaveAccessibleName(`${t.row} ${t.names.CLAY}`);
      await ui.themeRow(page, locale).click();
      await expect(page).toHaveURL(new RegExp(`${THEME_PATH}$`));

      await expect(page).toHaveTitle(t.pageTitle);
      await expect(page.getByRole("heading", { level: 1, name: t.title, exact: true })).toBeVisible();
      await expect(page.getByText(t.intro)).toBeVisible();
      const group = page.getByRole("group", { name: t.legend, exact: true });
      await expect(group.getByRole("radio")).toHaveCount(3);
      for (const theme of THEMES) {
        await expect(ui.radio(page, theme, locale)).toHaveAccessibleDescription(t.descriptions[theme]);
        await expect(page.getByText(t.names[theme], { exact: true })).toBeVisible();
      }
      await expect(ui.radio(page, "CLAY", locale)).toBeChecked();
      await expect(ui.radio(page, "CLAY", locale)).toHaveAccessibleName(`${t.names.CLAY} ${t.current}`);
      await expect(ui.radio(page, "INK", locale)).toHaveAccessibleName(t.names.INK);
      await expect(page.getByText(t.current, { exact: true })).toHaveCount(1);
      await expect(page.getByText(t.alreadyCurrent, { exact: true })).toBeVisible();
      await expect(ui.apply(page, locale)).toHaveCount(0);

      // Chaque miniature est dessinée dans son thème, avec le nom du professionnel ; cachée au lecteur d'écran.
      const thumbnails = page.locator("label [data-theme-preview]");
      await expect(thumbnails).toHaveCount(3);
      await expect(thumbnails.nth(0)).toHaveAttribute("data-theme", "clay");
      await expect(thumbnails.nth(1)).toHaveAttribute("data-theme", "night-saffron");
      await expect(thumbnails.nth(2)).toHaveAttribute("data-theme", "ink");
      await expect(thumbnails.nth(0)).toHaveAttribute("aria-hidden", "true");
      await expect(thumbnails.nth(2)).toContainText("Professionnel e2e");
      await expect(thumbnails.nth(2)).toContainText(t.chooseSlot);

      // Ordinateur : grand aperçu dans le thème coché ; téléphone : les miniatures suffisent.
      if (isMobile) {
        await expect(ui.preview(page)).toBeHidden();
        await expect(page.getByRole("link", { name: t.backLabel })).toBeVisible();
      } else {
        await expect(page.getByRole("heading", { level: 2, name: t.previewTitle })).toBeVisible();
        await expect(page.getByText(t.previewNote)).toBeVisible();
        await expect(ui.preview(page)).toHaveAttribute("data-theme", "clay");
        await expect(ui.preview(page)).toHaveAccessibleName(t.previewAlt(t.names.CLAY));
        await expect(page.locator("main").getByRole("link", { name: t.back, exact: true })).toBeVisible();
      }
      await expectSpaceTheme(page, "CLAY");
      expect(await horizontalOverflow(page)).toBeLessThanOrEqual(0);
      expect(errors).toEqual([]);
    });

    test(`${locale} : cocher ne change que l'aperçu ; appliquer change tout l'espace sans recharger`, async ({
      page,
      baseURL,
      isMobile,
    }) => {
      const t = TEXT[locale];
      const { slug } = await openTheme(page, { locale, baseURL });
      const before = storedProfile(slug);
      await waitForHydration(page);
      // Repère posé dans la page : il disparaîtrait avec un rechargement.
      await page.evaluate(() => Object.assign(window, { notReloaded: true }));

      await ui.card(page, "NIGHT_SAFFRON", locale).click();
      await expect(ui.apply(page, locale)).toBeVisible();
      await expect(page.getByText(t.applyHelp, { exact: true })).toBeVisible();
      await expect(page.getByText(t.alreadyCurrent)).toHaveCount(0);
      if (!isMobile) {
        await expect(ui.preview(page)).toHaveAttribute("data-theme", "night-saffron");
        await expect(ui.preview(page)).toHaveAccessibleName(t.previewAlt(t.names.NIGHT_SAFFRON));
      }
      // Rien n'est enregistré et l'espace garde son thème tant qu'on n'applique pas.
      await expectSpaceTheme(page, "CLAY");
      expect(storedTheme(slug)).toBe("CLAY");

      await ui.apply(page, locale).click();
      const success = page
        .locator("main [role=status]")
        .filter({ hasText: t.applied(t.names.NIGHT_SAFFRON) });
      await expect(success).toBeVisible();
      await expect(success).toBeFocused();
      await expectSpaceTheme(page, "NIGHT_SAFFRON");
      await expect(page.locator('meta[name="theme-color"]')).toHaveAttribute("content", "#f7f7fb");
      expect(await page.evaluate(() => (window as { notReloaded?: boolean }).notReloaded)).toBe(true);
      expect(storedTheme(slug)).toBe("NIGHT_SAFFRON");
      expect(storedProfile(slug)).toEqual(before);
      await expect(ui.radio(page, "NIGHT_SAFFRON", locale)).toBeChecked();
      await expect(ui.radio(page, "NIGHT_SAFFRON", locale)).toHaveAccessibleName(
        `${t.names.NIGHT_SAFFRON} ${t.current}`,
      );
      await expect(page.getByText(t.current, { exact: true })).toHaveCount(1);
      await expect(ui.apply(page, locale)).toHaveCount(0);
      await expect(page.getByText(t.alreadyCurrent, { exact: true })).toBeVisible();

      // Les Réglages suivent ; la page des clients s'ouvre dans le nouveau thème (CA3).
      await page.goto(SETTINGS_PATH);
      await expect(ui.themeRow(page, locale)).toHaveAccessibleName(`${t.row} ${t.names.NIGHT_SAFFRON}`);
      await expectSpaceTheme(page, "NIGHT_SAFFRON");
      await page.goto(`/${slug}`);
      await expectSpaceTheme(page, "NIGHT_SAFFRON");
    });

    test(`${locale} : après « Appliquer », cocher une autre carte efface le message de réussite (050)`, async ({
      page,
      baseURL,
    }) => {
      const t = TEXT[locale];
      await openTheme(page, { locale, baseURL });
      await waitForHydration(page);
      await ui.card(page, "INK", locale).click();
      await ui.apply(page, locale).click();
      const success = page.locator("main [role=status]").filter({ hasText: t.applied(t.names.INK) });
      await expect(success).toBeFocused();

      // CA1 : une autre carte cochée, le message disparaît ; le focus reste sur la carte (CA3).
      // Au clavier (Espace sur le bouton radio) : Safari ne donne pas le focus aux boutons radio touchés.
      await ui.radio(page, "CLAY", locale).focus();
      await page.keyboard.press("Space");
      await expect(ui.radio(page, "CLAY", locale)).toBeChecked();
      await expect(page.getByText(t.applied(t.names.INK))).toHaveCount(0);
      await expect(ui.apply(page, locale)).toBeVisible();
      await expect(ui.radio(page, "CLAY", locale)).toBeFocused();

      // CA2 : recocher le thème actuel ne le fait pas revenir ; « C'est votre thème actuel. » comme à l'arrivée.
      await ui.radio(page, "INK", locale).focus();
      await page.keyboard.press("Space");
      await expect(ui.radio(page, "INK", locale)).toBeChecked();
      await expect(ui.radio(page, "INK", locale)).toBeFocused();
      await expect(page.getByText(t.alreadyCurrent, { exact: true })).toBeVisible();
      await expect(ui.apply(page, locale)).toHaveCount(0);
      await expect(page.getByText(t.applied(t.names.INK))).toHaveCount(0);
      await expect(page.locator("main [role=status]")).toHaveCount(0);
    });
  });
}

test.describe("P10 : clavier, échecs, retour sans appliquer", () => {
  test("au clavier : Tab entre sur la carte cochée, flèche, Tab, Entrée", async ({ page, browserName }) => {
    test.skip(
      browserName === "webkit",
      "Safari ne donne pas le focus aux boutons radio par Tab (réglage du système)",
    );
    const { slug } = await openTheme(page, { theme: "INK" });
    await waitForHydration(page);
    // Depuis l'élément qui précède le groupe, Tab entre sur la carte cochée.
    await ui.radio(page, "INK").focus();
    await page.keyboard.press("Shift+Tab");
    await expect(ui.radio(page, "INK")).not.toBeFocused();
    await page.keyboard.press("Tab");
    await expect(ui.radio(page, "INK")).toBeFocused();
    await page.keyboard.press("ArrowUp");
    await expect(ui.radio(page, "NIGHT_SAFFRON")).toBeChecked();
    await expect(ui.radio(page, "NIGHT_SAFFRON")).toBeFocused();
    await page.keyboard.press("Tab");
    await expect(ui.apply(page)).toBeFocused();
    await page.keyboard.press("Enter");
    await expect(
      page.locator("main [role=status]").filter({ hasText: TEXT.fr.applied(TEXT.fr.names.NIGHT_SAFFRON) }),
    ).toBeFocused();
    expect(storedTheme(slug)).toBe("NIGHT_SAFFRON");
  });

  test("quitter sans appliquer n'enregistre rien et ne demande rien", async ({ page }) => {
    const { slug } = await openTheme(page);
    await waitForHydration(page);
    await ui.card(page, "INK").click();
    await page.goto(SETTINGS_PATH);
    await expect(ui.themeRow(page)).toHaveAccessibleName(`${TEXT.fr.row} ${TEXT.fr.names.CLAY}`);
    expect(storedTheme(slug)).toBe("CLAY");
  });

  test("hors ligne : encadré « hors ligne », rien n'est envoyé, le choix reste coché", async ({
    page,
    context,
  }) => {
    const { slug } = await openTheme(page);
    await waitForHydration(page);
    await ui.card(page, "INK").click();
    await context.setOffline(true);
    await expect(page.locator("main [role=status]").filter({ hasText: TEXT.fr.offline })).toBeVisible();
    await ui.apply(page).click();
    await expect(ui.radio(page, "INK")).toBeChecked();
    await expect(ui.apply(page)).toBeVisible();
    await expectSpaceTheme(page, "CLAY");
    expect(storedTheme(slug)).toBe("CLAY");
    await context.setOffline(false);
    await expect(page.getByText(TEXT.fr.offline)).toHaveCount(0);
  });

  test("réponse perdue : message d'erreur, thème inchangé, choix gardé ; le second essai passe", async ({
    page,
  }) => {
    const { slug } = await openTheme(page);
    await waitForHydration(page);
    await ui.card(page, "INK").click();
    await page.route(`**${THEME_PATH}`, (route) =>
      route.request().method() === "POST" ? route.abort("connectionreset") : route.continue(),
    );
    await ui.apply(page).click();
    const alert = page.locator("main [role=alert]").filter({ hasText: TEXT.fr.error });
    await expect(alert).toBeVisible();
    await expect(alert).toBeFocused();
    await expect(ui.radio(page, "INK")).toBeChecked();
    await expectSpaceTheme(page, "CLAY");
    expect(storedTheme(slug)).toBe("CLAY");

    await page.unroute(`**${THEME_PATH}`);
    await ui.apply(page).click();
    await expect(page.getByText(TEXT.fr.applied(TEXT.fr.names.INK))).toBeVisible();
    await expect(alert).toHaveCount(0);
    await expectSpaceTheme(page, "INK");
  });

  // Ajouts QA (18/12/2026) : garde-fous du serveur de l'action (double appui, origine, session).
  test("double appui pendant l'envoi : une seule requête, « Application du thème… », aria-busy", async ({
    page,
  }) => {
    const { slug } = await openTheme(page);
    await waitForHydration(page);
    await ui.card(page, "INK").click();
    let posts = 0;
    await page.route(`**${THEME_PATH}`, async (route) => {
      if (route.request().method() !== "POST") return route.continue();
      posts += 1;
      await new Promise((resolve) => setTimeout(resolve, 1_500));
      await route.continue();
    });
    await ui.apply(page).click();
    const busy = page.getByRole("button", { name: /Application du thème…/ });
    await expect(busy).toBeVisible();
    await expect(page.locator("form[aria-busy=true]")).toHaveCount(1);
    await busy.click({ force: true });
    await busy.press("Enter").catch(() => {});
    await expect(page.getByText(TEXT.fr.applied(TEXT.fr.names.INK))).toBeVisible();
    expect(posts).toBe(1);
    expect(storedTheme(slug)).toBe("INK");
  });

  test("envoi rejoué depuis un autre site ou sans session : refusé, rien n'est écrit ; le vrai envoi passe", async ({
    page,
    baseURL,
  }) => {
    const { slug } = await openTheme(page);
    await waitForHydration(page);
    // L'appel de l'action est capturé puis arrêté, et rejoué hors du navigateur (Playwright ne sait pas changer
    // l'en-tête Origin d'une requête du navigateur).
    let captured: { headers: Record<string, string>; body: string | null } | null = null;
    await page.route(`**${THEME_PATH}`, async (route) => {
      if (route.request().method() !== "POST") return route.continue();
      captured = { headers: route.request().headers(), body: route.request().postData() };
      await route.abort();
    });
    await ui.card(page, "INK").click();
    await ui.apply(page).click();
    await expect.poll(() => captured).not.toBeNull();
    const request = captured as unknown as { headers: Record<string, string>; body: string | null };
    const cookie = (await page.context().cookies()).map(({ name, value }) => `${name}=${value}`).join("; ");
    const replay = (headers: Record<string, string>) =>
      fetch(`${baseURL}${THEME_PATH}`, {
        method: "POST",
        headers: { ...request.headers, ...headers },
        body: request.body,
        redirect: "manual",
      });

    await replay({ cookie, origin: "https://pirate.example" });
    expect(storedTheme(slug)).toBe("CLAY");
    await replay({ cookie: "", origin: new URL(baseURL!).origin });
    expect(storedTheme(slug)).toBe("CLAY");
    // Contre-épreuve : le même envoi, depuis le site et avec la session, est accepté.
    const genuine = await replay({ cookie, origin: new URL(baseURL!).origin });
    expect(genuine.status).toBe(200);
    expect(storedTheme(slug)).toBe("INK");
  });

  test("l'image d'aperçu du lien change d'adresse avec le thème (ticket 017 ; maquette P10, partie 10)", async ({
    page,
    request,
  }) => {
    const { slug } = await openTheme(page);
    const imageOf = async () => {
      const response = await request.get(`/${slug}`);
      const html = await response.text();
      return /<meta property="og:image" content="([^"]+)"/.exec(html)?.[1] ?? null;
    };
    const before = await imageOf();
    expect(before).not.toBeNull();
    await waitForHydration(page);
    await ui.card(page, "INK").click();
    await ui.apply(page).click();
    await expect(page.getByText(TEXT.fr.applied(TEXT.fr.names.INK))).toBeVisible();
    const after = await imageOf();
    expect(after).not.toBeNull();
    expect(after).not.toBe(before);
    const image = await request.get(new URL(after!).pathname);
    expect(image.status()).toBe(200);
    expect(image.headers()["content-type"]).toBe("image/png");
  });

  test("valeur hors liste envoyée à la main : refusée, thème inchangé (CA2)", async ({ page }) => {
    const { slug } = await openTheme(page);
    await waitForHydration(page);
    await ui.card(page, "INK").click();
    // Le bouton radio coché envoie une valeur trafiquée.
    await ui.radio(page, "INK").evaluate((input) => input.setAttribute("value", "BRAND"));
    await ui.apply(page).click();
    await expect(page.locator("main [role=alert]").filter({ hasText: TEXT.fr.error })).toBeVisible();
    expect(storedTheme(slug)).toBe("CLAY");
    await expectSpaceTheme(page, "CLAY");
  });
});

test.describe("P10 dans les trois thèmes", () => {
  for (const theme of THEMES) {
    for (const locale of ["fr", "ar"] as const) {
      test(`axe ${theme} ${locale} : à l'arrivée et avec une autre carte cochée`, async ({
        page,
        baseURL,
      }) => {
        await openTheme(page, { theme, locale, baseURL });
        await expectSpaceTheme(page, theme);
        expect(await blockingAxeViolations(page)).toEqual([]);
        await waitForHydration(page);
        const other = THEMES.find((candidate) => candidate !== theme)!;
        await ui.card(page, other, locale).click();
        await expect(ui.apply(page, locale)).toBeVisible();
        expect(await blockingAxeViolations(page)).toEqual([]);
      });
    }
  }

  for (const locale of ["fr", "ar"] as const) {
    test(`${locale} : 320 px et police à 200 %, rien de coupé ni de défilement de côté ; bouton atteignable`, async ({
      page,
      baseURL,
      isMobile,
    }) => {
      test.skip(!isMobile, "petit écran : sur téléphone");
      await page.setViewportSize({ width: 320, height: 640 });
      await openTheme(page, { locale, baseURL, theme: "NIGHT_SAFFRON" });
      await page.addStyleTag({ content: "html { font-size: 200% !important; }" });
      await waitForHydration(page);
      await ui.card(page, "INK", locale).click();
      expect(await horizontalOverflow(page), locale).toBeLessThanOrEqual(0);
      for (const theme of THEMES) {
        const card = page.locator("label").filter({ has: ui.radio(page, theme, locale) });
        const isClipped = await card.evaluate((node) => node.scrollWidth > node.clientWidth + 1);
        expect(isClipped, `${locale} ${theme}`).toBe(false);
      }
      await ui.apply(page, locale).scrollIntoViewIfNeeded();
      await expect(ui.apply(page, locale)).toBeInViewport();
    });
  }

  test("police à 200 % sur ordinateur, Nuit et safran, fr et ar : aperçu sous la liste, rien qui déborde", async ({
    page,
    baseURL,
    isMobile,
  }) => {
    test.skip(isMobile, "ordinateur");
    for (const locale of ["fr", "ar"] as const) {
      await page.context().clearCookies();
      await page.setViewportSize({ width: 1280, height: 720 });
      await openTheme(page, { locale, baseURL, theme: "NIGHT_SAFFRON" });
      await page.addStyleTag({ content: "html { font-size: 200% !important; }" });
      // 1280 px à 200 % : 40 em de large, la mise en page du téléphone (sans grand aperçu) ; rien ne déborde.
      expect(await horizontalOverflow(page), locale).toBeLessThanOrEqual(0);
      await expect(ui.preview(page)).toBeHidden();
      // Écran large (1920 px, 60 em) : menu de côté, et le grand aperçu passe sous la liste.
      await page.setViewportSize({ width: 1920, height: 1080 });
      await expect(ui.preview(page)).toBeVisible();
      expect(await horizontalOverflow(page), locale).toBeLessThanOrEqual(0);
      const listBottom = (await page.getByRole("group").boundingBox())!;
      const previewTop = (await ui.preview(page).boundingBox())!;
      expect(previewTop.y, locale).toBeGreaterThan(listBottom.y + listBottom.height);
    }
  });

  test("nom et métier très longs : ils passent à la ligne dans les aperçus", async ({ page }) => {
    const { slug } = await openTheme(page);
    const longName = "Cabinet Atlas de traduction juridique et assermentée de Rabat";
    const longProfession = "Traductrice assermentée près la cour d'appel de Rabat et de Casablanca";
    runSql(
      `UPDATE "Professional" SET "displayName" = '${longName}', "profession" = '${longProfession.replace("'", "''")}' ` +
        `WHERE "slug" = '${slug}';`,
    );
    await page.reload();
    await expect(page.locator("label [data-theme-preview]").first()).toContainText(longName);
    expect(await horizontalOverflow(page)).toBeLessThanOrEqual(0);
    const thumbnails = page.locator("label [data-theme-preview]");
    for (let index = 0; index < 3; index++) {
      const isClipped = await thumbnails
        .nth(index)
        .evaluate((node) => node.scrollWidth > node.clientWidth + 1);
      expect(isClipped).toBe(false);
    }
  });
});
