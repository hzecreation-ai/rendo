import { randomUUID } from "node:crypto";
import { expect, type Page, test } from "@playwright/test";
import {
  addAppointments,
  addWeeklyAvailability,
  createProfessionalProfile,
  type ProfessionalTheme,
  readJson,
} from "./helpers/database";
import {
  LOGIN_PATH,
  blockingAxeViolations,
  horizontalOverflow,
  signIn,
  useOwnClientIp,
} from "./helpers/pro-login";

// Ticket 020 : écran P9 « Réglages » (maquette p9-reglages.md, décision 50) : Vos créneaux (P3 sous les Réglages),
// Votre lien (P4), la langue en un appui, « Se déconnecter » ; l'entrée « Réglages » du menu ; le nom du
// professionnel en bas du menu de côté, à la place de « Se déconnecter ». fr et ar, trois thèmes.

const SETTINGS_PATH = "/pro/reglages";
const NBSP = "\u00A0";
/** Marques d'isolement autour de l'adresse e-mail (de gauche à droite, même dans une phrase arabe). */
const LRI = "\u2066";
const PDI = "\u2069";

const TEXT = {
  fr: {
    pageTitle: "Réglages · Rendo",
    title: "Réglages",
    nav: "Réglages",
    activity: "Votre activité",
    preferences: "Préférences",
    slots: "Vos créneaux",
    slotsHint: "Jours, heures, visio ou sur place",
    link: "Votre lien",
    language: "Langue",
    currentLanguage: "Français",
    languageHint: "Elle sert aussi au message proposé quand vous partagez votre lien.",
    otherLanguage: "العربية",
    switchLabel: "(passer en arabe)",
    logout: "Se déconnecter",
    logoutHint: (email: string) => `Compte${NBSP}: ${LRI}${email}${PDI}`,
    back: "Réglages",
    backLabel: "Retour aux réglages",
    saved: "Vos créneaux sont enregistrés. Les rendez-vous déjà pris ne changent pas.",
    existingUnchanged: "Les rendez-vous déjà pris ne changent pas.",
    offline: "Vous semblez hors ligne. Vérifiez votre connexion, puis réessayez.",
    menu: "Menu",
    slotsTitle: "Vos créneaux",
    linkTitle: "Votre lien",
    save: "Enregistrer",
  },
  ar: {
    pageTitle: "الإعدادات · روندو",
    title: "الإعدادات",
    nav: "الإعدادات",
    activity: "نشاطكم",
    preferences: "التفضيلات",
    slots: "أوقاتكم المتاحة",
    slotsHint: "الأيام والساعات، فيديو أو حضوريًا",
    link: "رابطكم",
    language: "اللغة",
    currentLanguage: "العربية",
    languageHint: "تُستعمل أيضًا في الرسالة المقترحة عند مشاركة رابطكم.",
    otherLanguage: "Français",
    switchLabel: "(التحويل إلى الفرنسية)",
    logout: "تسجيل الخروج",
    logoutHint: (email: string) => `الحساب: ${LRI}${email}${PDI}`,
    back: "الإعدادات",
    backLabel: "العودة إلى الإعدادات",
    saved: "تم حفظ أوقاتكم. المواعيد المحجوزة مسبقًا لا تتغير.",
    existingUnchanged: "المواعيد المحجوزة مسبقًا لا تتغير.",
    offline: "يبدو أنكم غير متصلين بالإنترنت. تحققوا من الاتصال ثم أعيدوا المحاولة.",
    menu: "القائمة",
    slotsTitle: "أوقاتكم المتاحة",
    linkTitle: "رابطكم",
    save: "حفظ",
  },
} as const;

type Locale = keyof typeof TEXT;

const THEMES: Array<[ProfessionalTheme, string]> = [
  ["CLAY", "clay"],
  ["NIGHT_SAFFRON", "night-saffron"],
  ["INK", "ink"],
];

test.describe.configure({ timeout: 120_000 });

test.beforeEach(async ({ page }) => {
  await useOwnClientIp(page);
});

/** Nouveau compte avec un profil complet et une plage, dans cette langue, puis l'adresse `path` (P9 par défaut). */
async function openSettings(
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
  await page.goto(options.path ?? SETTINGS_PATH);
  await expect(page.getByRole("heading", { level: 1 }).first()).toBeVisible();
  return { email, slug };
}

/** Langue enregistrée sur le compte de ce professionnel. */
function storedLocale(slug: string): string {
  return readJson<string>(`SELECT "locale" FROM "Professional" WHERE "slug" = '${slug}'`);
}

/** Page hydratée : la barre d'onglets a publié sa hauteur (effet du premier rendu, ticket 016-a). */
async function waitForHydration(page: Page) {
  await expect
    .poll(() => page.evaluate(() => document.documentElement.style.getPropertyValue("--pro-tab-bar-height")))
    .not.toBe("");
}

const ui = {
  slotsRow: (page: Page, locale: Locale = "fr") =>
    page.locator("main").getByRole("link", { name: new RegExp(`^${TEXT[locale].slots}`) }),
  linkRow: (page: Page, locale: Locale = "fr") =>
    page.locator("main").getByRole("link", { name: new RegExp(`^${TEXT[locale].link}`) }),
  languageSwitch: (page: Page, locale: Locale = "fr") =>
    page.getByRole("button", { name: `${TEXT[locale].otherLanguage} ${TEXT[locale].switchLabel}` }),
  logout: (page: Page, locale: Locale = "fr") =>
    page.getByRole("button", { name: new RegExp(`^${TEXT[locale].logout}`) }),
  title: (page: Page, locale: Locale = "fr") =>
    page.getByRole("heading", { level: 1, name: TEXT[locale].title, exact: true }),
  /** Menu visible : sur le côté sur ordinateur, en bas sur téléphone. */
  nav: (page: Page, isMobile: boolean) =>
    isMobile ? page.locator("nav.sticky") : page.locator("header nav").first(),
};

for (const locale of ["fr", "ar"] as const) {
  test.describe(`P9 en ${locale === "fr" ? "français" : "arabe"}`, () => {
    test(`${locale} : deux groupes, valeurs actuelles, langue et déconnexion ; entrée du menu marquée`, async ({
      page,
      baseURL,
      isMobile,
    }) => {
      const errors: string[] = [];
      page.on("pageerror", (error) => errors.push(error.message));
      const t = TEXT[locale];
      const { email, slug } = await openSettings(page, { locale, baseURL });
      await expect(page).toHaveTitle(t.pageTitle);
      await expect(page.locator("html")).toHaveAttribute("lang", locale);
      await expect(ui.title(page, locale)).toBeVisible();
      await expect(page.getByRole("heading", { level: 2 })).toHaveText([t.activity, t.preferences]);
      // Valeur actuelle sur chaque ligne ; l'adresse du lien, sans « http:// », reste de gauche à droite.
      await expect(ui.slotsRow(page, locale)).toHaveAccessibleName(`${t.slots} ${t.slotsHint}`);
      await expect(ui.slotsRow(page, locale)).toHaveAttribute("href", "/pro/reglages/creneaux");
      const displayedLink = `${baseURL!.replace(/^https?:\/\//, "")}/${slug}`;
      await expect(ui.linkRow(page, locale)).toHaveAccessibleName(`${t.link} ${displayedLink}`);
      await expect(ui.linkRow(page, locale).locator("bdi")).toHaveAttribute("dir", "ltr");
      await expect(page.getByText(t.language, { exact: true })).toBeVisible();
      await expect(page.getByText(t.languageHint)).toBeVisible();
      await expect(ui.languageSwitch(page, locale)).toHaveAttribute("lang", locale === "fr" ? "ar" : "fr");
      await expect(ui.logout(page, locale)).toContainText(t.logoutHint(email));
      // Pas de bouton plein : l'écran est une liste (règle 3).
      await expect(page.locator("main a.bg-primary, main button.bg-primary")).toHaveCount(0);
      // Menu : « Réglages » en cours ; plus aucun « Se déconnecter » hors de la liste.
      await expect(ui.nav(page, isMobile).getByRole("link", { name: t.nav, exact: true })).toHaveAttribute(
        "aria-current",
        "page",
      );
      await expect(page.getByRole("button", { name: new RegExp(t.logout) })).toHaveCount(1);
      await expect(page.locator("header").getByRole("button")).toHaveCount(0);
      await expect(page.locator("body")).not.toContainText(/GMT|heure du Maroc|fuseau|توقيت/i);
      expect(await horizontalOverflow(page)).toBeLessThanOrEqual(0);
      expect(errors).toEqual([]);
    });

    test(`${locale} : 320 px et police à 200 %, rien de coupé ni de défilement de côté ; icônes du début masquées`, async ({
      page,
      baseURL,
      isMobile,
    }) => {
      test.skip(!isMobile, "petit écran : sur téléphone");
      await page.setViewportSize({ width: 320, height: 640 });
      await openSettings(page, { locale, baseURL, theme: "NIGHT_SAFFRON" });
      await page.addStyleTag({ content: "html { font-size: 200% !important; }" });
      expect(await horizontalOverflow(page), locale).toBeLessThanOrEqual(0);
      await expect(page.locator("summary", { hasText: TEXT[locale].menu })).toBeVisible();
      await expect(ui.slotsRow(page, locale).locator("svg").first()).toBeHidden();
      for (const row of [ui.slotsRow(page, locale), ui.linkRow(page, locale), ui.logout(page, locale)]) {
        const isClipped = await row.evaluate((node) => node.scrollWidth > node.clientWidth + 1);
        expect(isClipped, locale).toBe(false);
      }
    });
  });
}

test.describe("P9 dans les trois thèmes", () => {
  for (const [theme, attribute] of THEMES) {
    for (const locale of ["fr", "ar"] as const) {
      test(`axe ${theme} ${locale} : aucune violation critique ou sérieuse`, async ({ page, baseURL }) => {
        await openSettings(page, { theme, locale, baseURL });
        await expect(page.locator("[data-theme]")).toHaveAttribute("data-theme", attribute);
        expect(await blockingAxeViolations(page)).toEqual([]);
      });
    }
  }

  test("police à 200 % sur ordinateur, Nuit et safran (police la plus large), fr et ar", async ({
    page,
    baseURL,
    isMobile,
  }) => {
    test.skip(isMobile, "ordinateur");
    for (const locale of ["fr", "ar"] as const) {
      await page.context().clearCookies();
      await openSettings(page, { locale, baseURL, theme: "NIGHT_SAFFRON" });
      await page.addStyleTag({ content: "html { font-size: 200% !important; }" });
      expect(await horizontalOverflow(page), locale).toBeLessThanOrEqual(0);
      await expect(ui.logout(page, locale)).toBeVisible();
    }
  });
});

test.describe("menu de l'espace (décision 50)", () => {
  test("l'entrée « Réglages » ouvre P9 ; le nom en bas du menu de côté, sans « Se déconnecter »", async ({
    page,
    isMobile,
  }) => {
    await openSettings(page, { path: "/pro" });
    await expect(page.getByRole("button", { name: /Se déconnecter/ })).toHaveCount(0);
    const nav = ui.nav(page, isMobile);
    await expect(nav.getByRole("link")).toHaveText(["Agenda", "Votre lien", "Réglages"]);
    if (!isMobile) {
      // Le nom du professionnel (texte simple jusqu'au ticket 034) et ses initiales, en bas du menu de côté.
      const owner = page.locator("header p").filter({ hasText: "Professionnel e2e" });
      await expect(owner).toBeVisible();
      await expect(owner.getByRole("link")).toHaveCount(0);
    }
    await nav.getByRole("link", { name: "Réglages", exact: true }).click();
    await expect(page).toHaveURL(/\/pro\/reglages$/);
    await expect(ui.title(page)).toBeVisible();
  });

  test("sans session, P9 et P3 sous les Réglages renvoient à P1", async ({ page }) => {
    for (const path of [SETTINGS_PATH, "/pro/reglages/creneaux"]) {
      await page.goto(path);
      await expect(page).toHaveURL(new RegExp(`${LOGIN_PATH}$`));
    }
  });
});

test.describe("Vos créneaux depuis les Réglages (CA2)", () => {
  for (const locale of ["fr", "ar"] as const) {
    test(`${locale} : P3 sans étape, « existingUnchanged » ; Enregistrer revient aux Réglages avec le message`, async ({
      page,
      baseURL,
      isMobile,
    }) => {
      const t = TEXT[locale];
      const { email, slug } = await openSettings(page, { locale, baseURL });
      // Un rendez-vous déjà pris, hors des créneaux qu'on va enregistrer : il ne doit pas changer.
      const startsAt = new Date(Date.now() + 3 * 24 * 3_600_000);
      startsAt.setUTCHours(18, 0, 0, 0);
      addAppointments(email, [{ name: "Omar Kettani", startsAt }]);
      await ui.slotsRow(page, locale).click();
      await expect(page).toHaveURL(/\/pro\/reglages\/creneaux$/);
      await expect(page).toHaveTitle(`${t.slotsTitle} · Rendo`);
      await expect(page.getByRole("heading", { level: 1, name: t.slotsTitle, exact: true })).toBeVisible();
      await expect(page.getByText(/Étape|الخطوة/)).toHaveCount(0);
      await expect(page.getByText(t.existingUnchanged)).toBeVisible();
      if (isMobile) {
        // Écran secondaire : flèche « Retour aux réglages », pas de menu du bas.
        await expect(page.getByRole("link", { name: t.backLabel, exact: true })).toBeVisible();
        await expect(page.locator("nav.sticky")).toHaveCount(0);
      } else {
        await expect(page.locator("main").getByRole("link", { name: t.back, exact: true })).toBeVisible();
        await expect(
          page.locator("header nav").first().getByRole("link", { name: t.nav, exact: true }),
        ).toHaveAttribute("aria-current", "page");
      }
      expect(await blockingAxeViolations(page)).toEqual([]);
      expect(await horizontalOverflow(page)).toBeLessThanOrEqual(0);

      await page.getByRole("button", { name: t.save, exact: true }).click();
      await expect(page).toHaveURL(/\/pro\/reglages\?enregistre=creneaux$/);
      const notice = page.locator("main [role=status]").filter({ hasText: t.existingUnchanged });
      await expect(notice).toHaveText(t.saved);
      await expect(notice).toBeFocused();
      const count = readJson<number>(
        `SELECT count(*) FROM "Appointment" a JOIN "Professional" p ON p."id" = a."professionalId" ` +
          `WHERE p."slug" = '${slug}' AND a."startsAt" = '${startsAt.toISOString()}' AND a."status" = 'BOOKED'`,
      );
      expect(count).toBe(1);
    });
  }

  test("la flèche « Retour aux réglages » (téléphone) ou le lien « Réglages » (ordinateur) ramène à P9", async ({
    page,
    isMobile,
  }) => {
    await openSettings(page, { path: "/pro/reglages/creneaux" });
    const back = isMobile
      ? page.getByRole("link", { name: TEXT.fr.backLabel, exact: true })
      : page.locator("main").getByRole("link", { name: TEXT.fr.back, exact: true });
    await back.click();
    await expect(page).toHaveURL(/\/pro\/reglages$/);
    await expect(page.locator("main [role=status]")).toHaveCount(0);
  });
});

test.describe("Votre lien depuis les Réglages (CA3)", () => {
  test("ouvre P4 comme écran secondaire, et revient aux Réglages", async ({ page, isMobile }) => {
    await openSettings(page);
    await ui.linkRow(page).click();
    await expect(page).toHaveURL(/\/pro\/lien\?depuis=reglages$/);
    await expect(page.getByRole("heading", { level: 1, name: TEXT.fr.linkTitle, exact: true })).toBeVisible();
    await expect(page.getByRole("link", { name: "Partager sur WhatsApp" })).toBeVisible();
    const back = isMobile
      ? page.getByRole("link", { name: TEXT.fr.backLabel, exact: true })
      : page.locator("main").getByRole("link", { name: TEXT.fr.back, exact: true });
    if (isMobile) await expect(page.locator("nav.sticky")).toHaveCount(0);
    expect(await blockingAxeViolations(page)).toEqual([]);
    await back.click();
    await expect(page).toHaveURL(/\/pro\/reglages$/);
  });

  test("ouvert par le menu « Votre lien », P4 garde son menu et sa place", async ({ page, isMobile }) => {
    await openSettings(page, { path: "/pro/lien" });
    await expect(
      ui.nav(page, isMobile).getByRole("link", { name: "Votre lien", exact: true }),
    ).toHaveAttribute("aria-current", "page");
    await expect(page.getByRole("link", { name: TEXT.fr.backLabel })).toHaveCount(0);
  });
});

test.describe("langue en un appui (CA4)", () => {
  test("fr → ar : tout l'espace bascule, focus sur le titre, langue enregistrée sur le compte ; puis retour", async ({
    page,
    baseURL,
  }) => {
    const { slug } = await openSettings(page);
    await waitForHydration(page);
    expect(storedLocale(slug)).toBe("fr");
    await ui.languageSwitch(page, "fr").click();
    await expect(page.locator("html")).toHaveAttribute("lang", "ar");
    await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
    await expect(ui.title(page, "ar")).toBeFocused();
    await expect(page).toHaveTitle(TEXT.ar.pageTitle);
    expect(storedLocale(slug)).toBe("ar");
    const cookies = await page.context().cookies(baseURL);
    expect(cookies.find((cookie) => cookie.name === "NEXT_LOCALE")?.value).toBe("ar");
    // Le message prérempli de P4 suit la nouvelle langue.
    await page.goto("/pro/lien");
    await expect(page.getByText("الرسالة المُعدّة:")).toBeVisible();
    await page.goto(SETTINGS_PATH);
    await waitForHydration(page);
    await ui.languageSwitch(page, "ar").click();
    await expect(page.locator("html")).toHaveAttribute("lang", "fr");
    await expect(ui.title(page, "fr")).toBeFocused();
    expect(storedLocale(slug)).toBe("fr");
  });

  test("sans JavaScript, le changement de langue marche aussi", async ({ browser, baseURL }) => {
    const context = await browser.newContext({ javaScriptEnabled: false, baseURL });
    const page = await context.newPage();
    // Connexion avec JavaScript (formulaire de P1), puis le même compte sans JavaScript.
    const withScripts = await browser.newContext({ baseURL });
    const loginPage = await withScripts.newPage();
    await useOwnClientIp(loginPage);
    const { slug } = await openSettings(loginPage);
    await context.addCookies(await withScripts.cookies());
    await withScripts.close();
    await page.goto(SETTINGS_PATH);
    await ui.languageSwitch(page, "fr").click();
    await expect(page.locator("html")).toHaveAttribute("lang", "ar");
    await expect(page).toHaveURL(/\/pro\/reglages\?langue=changee$/);
    expect(storedLocale(slug)).toBe("ar");
    await context.close();
  });

  test("hors ligne : encadré « hors ligne », la langue ne change pas", async ({ page, context }) => {
    const { slug } = await openSettings(page);
    await waitForHydration(page);
    await context.setOffline(true);
    await ui.languageSwitch(page, "fr").click();
    await expect(page.locator("main [role=status]").filter({ hasText: TEXT.fr.offline })).toBeVisible();
    await expect(page.locator("html")).toHaveAttribute("lang", "fr");
    expect(storedLocale(slug)).toBe("fr");
    await context.setOffline(false);
    await expect(page.getByText(TEXT.fr.offline)).toHaveCount(0);
  });
});

test.describe("déconnexion (CA5)", () => {
  test("sans confirmation, retour à P1 ; le retour arrière ne rouvre pas l'espace", async ({ page }) => {
    await openSettings(page);
    await ui.logout(page).click();
    await expect(page).toHaveURL(new RegExp(`${LOGIN_PATH}$`));
    await page.goBack();
    // WebKit : le retour arrière renvoie aussitôt vers P1 ; attendre cette redirection avant de naviguer de nouveau.
    await expect(page).toHaveURL(new RegExp(`${LOGIN_PATH}import { randomUUID } from "node:crypto";
import { expect, type Page, test } from "@playwright/test";
import {
  addAppointments,
  addWeeklyAvailability,
  createProfessionalProfile,
  type ProfessionalTheme,
  readJson,
} from "./helpers/database";
import {
  LOGIN_PATH,
  blockingAxeViolations,
  horizontalOverflow,
  signIn,
  useOwnClientIp,
} from "./helpers/pro-login";

// Ticket 020 : écran P9 « Réglages » (maquette p9-reglages.md, décision 50) : Vos créneaux (P3 sous les Réglages),
// Votre lien (P4), la langue en un appui, « Se déconnecter » ; l'entrée « Réglages » du menu ; le nom du
// professionnel en bas du menu de côté, à la place de « Se déconnecter ». fr et ar, trois thèmes.

const SETTINGS_PATH = "/pro/reglages";
const NBSP = "\u00A0";
/** Marques d'isolement autour de l'adresse e-mail (de gauche à droite, même dans une phrase arabe). */
const LRI = "\u2066";
const PDI = "\u2069";

const TEXT = {
  fr: {
    pageTitle: "Réglages · Rendo",
    title: "Réglages",
    nav: "Réglages",
    activity: "Votre activité",
    preferences: "Préférences",
    slots: "Vos créneaux",
    slotsHint: "Jours, heures, visio ou sur place",
    link: "Votre lien",
    language: "Langue",
    currentLanguage: "Français",
    languageHint: "Elle sert aussi au message proposé quand vous partagez votre lien.",
    otherLanguage: "العربية",
    switchLabel: "(passer en arabe)",
    logout: "Se déconnecter",
    logoutHint: (email: string) => `Compte${NBSP}: ${LRI}${email}${PDI}`,
    back: "Réglages",
    backLabel: "Retour aux réglages",
    saved: "Vos créneaux sont enregistrés. Les rendez-vous déjà pris ne changent pas.",
    existingUnchanged: "Les rendez-vous déjà pris ne changent pas.",
    offline: "Vous semblez hors ligne. Vérifiez votre connexion, puis réessayez.",
    menu: "Menu",
    slotsTitle: "Vos créneaux",
    linkTitle: "Votre lien",
    save: "Enregistrer",
  },
  ar: {
    pageTitle: "الإعدادات · روندو",
    title: "الإعدادات",
    nav: "الإعدادات",
    activity: "نشاطكم",
    preferences: "التفضيلات",
    slots: "أوقاتكم المتاحة",
    slotsHint: "الأيام والساعات، فيديو أو حضوريًا",
    link: "رابطكم",
    language: "اللغة",
    currentLanguage: "العربية",
    languageHint: "تُستعمل أيضًا في الرسالة المقترحة عند مشاركة رابطكم.",
    otherLanguage: "Français",
    switchLabel: "(التحويل إلى الفرنسية)",
    logout: "تسجيل الخروج",
    logoutHint: (email: string) => `الحساب: ${LRI}${email}${PDI}`,
    back: "الإعدادات",
    backLabel: "العودة إلى الإعدادات",
    saved: "تم حفظ أوقاتكم. المواعيد المحجوزة مسبقًا لا تتغير.",
    existingUnchanged: "المواعيد المحجوزة مسبقًا لا تتغير.",
    offline: "يبدو أنكم غير متصلين بالإنترنت. تحققوا من الاتصال ثم أعيدوا المحاولة.",
    menu: "القائمة",
    slotsTitle: "أوقاتكم المتاحة",
    linkTitle: "رابطكم",
    save: "حفظ",
  },
} as const;

type Locale = keyof typeof TEXT;

const THEMES: Array<[ProfessionalTheme, string]> = [
  ["CLAY", "clay"],
  ["NIGHT_SAFFRON", "night-saffron"],
  ["INK", "ink"],
];

test.describe.configure({ timeout: 120_000 });

test.beforeEach(async ({ page }) => {
  await useOwnClientIp(page);
});

/** Nouveau compte avec un profil complet et une plage, dans cette langue, puis l'adresse `path` (P9 par défaut). */
async function openSettings(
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
  await page.goto(options.path ?? SETTINGS_PATH);
  await expect(page.getByRole("heading", { level: 1 }).first()).toBeVisible();
  return { email, slug };
}

/** Langue enregistrée sur le compte de ce professionnel. */
function storedLocale(slug: string): string {
  return readJson<string>(`SELECT "locale" FROM "Professional" WHERE "slug" = '${slug}'`);
}

/** Page hydratée : la barre d'onglets a publié sa hauteur (effet du premier rendu, ticket 016-a). */
async function waitForHydration(page: Page) {
  await expect
    .poll(() => page.evaluate(() => document.documentElement.style.getPropertyValue("--pro-tab-bar-height")))
    .not.toBe("");
}

const ui = {
  slotsRow: (page: Page, locale: Locale = "fr") =>
    page.locator("main").getByRole("link", { name: new RegExp(`^${TEXT[locale].slots}`) }),
  linkRow: (page: Page, locale: Locale = "fr") =>
    page.locator("main").getByRole("link", { name: new RegExp(`^${TEXT[locale].link}`) }),
  languageSwitch: (page: Page, locale: Locale = "fr") =>
    page.getByRole("button", { name: `${TEXT[locale].otherLanguage} ${TEXT[locale].switchLabel}` }),
  logout: (page: Page, locale: Locale = "fr") =>
    page.getByRole("button", { name: new RegExp(`^${TEXT[locale].logout}`) }),
  title: (page: Page, locale: Locale = "fr") =>
    page.getByRole("heading", { level: 1, name: TEXT[locale].title, exact: true }),
  /** Menu visible : sur le côté sur ordinateur, en bas sur téléphone. */
  nav: (page: Page, isMobile: boolean) =>
    isMobile ? page.locator("nav.sticky") : page.locator("header nav").first(),
};

for (const locale of ["fr", "ar"] as const) {
  test.describe(`P9 en ${locale === "fr" ? "français" : "arabe"}`, () => {
    test(`${locale} : deux groupes, valeurs actuelles, langue et déconnexion ; entrée du menu marquée`, async ({
      page,
      baseURL,
      isMobile,
    }) => {
      const errors: string[] = [];
      page.on("pageerror", (error) => errors.push(error.message));
      const t = TEXT[locale];
      const { email, slug } = await openSettings(page, { locale, baseURL });
      await expect(page).toHaveTitle(t.pageTitle);
      await expect(page.locator("html")).toHaveAttribute("lang", locale);
      await expect(ui.title(page, locale)).toBeVisible();
      await expect(page.getByRole("heading", { level: 2 })).toHaveText([t.activity, t.preferences]);
      // Valeur actuelle sur chaque ligne ; l'adresse du lien, sans « http:// », reste de gauche à droite.
      await expect(ui.slotsRow(page, locale)).toHaveAccessibleName(`${t.slots} ${t.slotsHint}`);
      await expect(ui.slotsRow(page, locale)).toHaveAttribute("href", "/pro/reglages/creneaux");
      const displayedLink = `${baseURL!.replace(/^https?:\/\//, "")}/${slug}`;
      await expect(ui.linkRow(page, locale)).toHaveAccessibleName(`${t.link} ${displayedLink}`);
      await expect(ui.linkRow(page, locale).locator("bdi")).toHaveAttribute("dir", "ltr");
      await expect(page.getByText(t.language, { exact: true })).toBeVisible();
      await expect(page.getByText(t.languageHint)).toBeVisible();
      await expect(ui.languageSwitch(page, locale)).toHaveAttribute("lang", locale === "fr" ? "ar" : "fr");
      await expect(ui.logout(page, locale)).toContainText(t.logoutHint(email));
      // Pas de bouton plein : l'écran est une liste (règle 3).
      await expect(page.locator("main a.bg-primary, main button.bg-primary")).toHaveCount(0);
      // Menu : « Réglages » en cours ; plus aucun « Se déconnecter » hors de la liste.
      await expect(ui.nav(page, isMobile).getByRole("link", { name: t.nav, exact: true })).toHaveAttribute(
        "aria-current",
        "page",
      );
      await expect(page.getByRole("button", { name: new RegExp(t.logout) })).toHaveCount(1);
      await expect(page.locator("header").getByRole("button")).toHaveCount(0);
      await expect(page.locator("body")).not.toContainText(/GMT|heure du Maroc|fuseau|توقيت/i);
      expect(await horizontalOverflow(page)).toBeLessThanOrEqual(0);
      expect(errors).toEqual([]);
    });

    test(`${locale} : 320 px et police à 200 %, rien de coupé ni de défilement de côté ; icônes du début masquées`, async ({
      page,
      baseURL,
      isMobile,
    }) => {
      test.skip(!isMobile, "petit écran : sur téléphone");
      await page.setViewportSize({ width: 320, height: 640 });
      await openSettings(page, { locale, baseURL, theme: "NIGHT_SAFFRON" });
      await page.addStyleTag({ content: "html { font-size: 200% !important; }" });
      expect(await horizontalOverflow(page), locale).toBeLessThanOrEqual(0);
      await expect(page.locator("summary", { hasText: TEXT[locale].menu })).toBeVisible();
      await expect(ui.slotsRow(page, locale).locator("svg").first()).toBeHidden();
      for (const row of [ui.slotsRow(page, locale), ui.linkRow(page, locale), ui.logout(page, locale)]) {
        const isClipped = await row.evaluate((node) => node.scrollWidth > node.clientWidth + 1);
        expect(isClipped, locale).toBe(false);
      }
    });
  });
}

test.describe("P9 dans les trois thèmes", () => {
  for (const [theme, attribute] of THEMES) {
    for (const locale of ["fr", "ar"] as const) {
      test(`axe ${theme} ${locale} : aucune violation critique ou sérieuse`, async ({ page, baseURL }) => {
        await openSettings(page, { theme, locale, baseURL });
        await expect(page.locator("[data-theme]")).toHaveAttribute("data-theme", attribute);
        expect(await blockingAxeViolations(page)).toEqual([]);
      });
    }
  }

  test("police à 200 % sur ordinateur, Nuit et safran (police la plus large), fr et ar", async ({
    page,
    baseURL,
    isMobile,
  }) => {
    test.skip(isMobile, "ordinateur");
    for (const locale of ["fr", "ar"] as const) {
      await page.context().clearCookies();
      await openSettings(page, { locale, baseURL, theme: "NIGHT_SAFFRON" });
      await page.addStyleTag({ content: "html { font-size: 200% !important; }" });
      expect(await horizontalOverflow(page), locale).toBeLessThanOrEqual(0);
      await expect(ui.logout(page, locale)).toBeVisible();
    }
  });
});

test.describe("menu de l'espace (décision 50)", () => {
  test("l'entrée « Réglages » ouvre P9 ; le nom en bas du menu de côté, sans « Se déconnecter »", async ({
    page,
    isMobile,
  }) => {
    await openSettings(page, { path: "/pro" });
    await expect(page.getByRole("button", { name: /Se déconnecter/ })).toHaveCount(0);
    const nav = ui.nav(page, isMobile);
    await expect(nav.getByRole("link")).toHaveText(["Agenda", "Votre lien", "Réglages"]);
    if (!isMobile) {
      // Le nom du professionnel (texte simple jusqu'au ticket 034) et ses initiales, en bas du menu de côté.
      const owner = page.locator("header p").filter({ hasText: "Professionnel e2e" });
      await expect(owner).toBeVisible();
      await expect(owner.getByRole("link")).toHaveCount(0);
    }
    await nav.getByRole("link", { name: "Réglages", exact: true }).click();
    await expect(page).toHaveURL(/\/pro\/reglages$/);
    await expect(ui.title(page)).toBeVisible();
  });

  test("sans session, P9 et P3 sous les Réglages renvoient à P1", async ({ page }) => {
    for (const path of [SETTINGS_PATH, "/pro/reglages/creneaux"]) {
      await page.goto(path);
      await expect(page).toHaveURL(new RegExp(`${LOGIN_PATH}$`));
    }
  });
});

test.describe("Vos créneaux depuis les Réglages (CA2)", () => {
  for (const locale of ["fr", "ar"] as const) {
    test(`${locale} : P3 sans étape, « existingUnchanged » ; Enregistrer revient aux Réglages avec le message`, async ({
      page,
      baseURL,
      isMobile,
    }) => {
      const t = TEXT[locale];
      const { email, slug } = await openSettings(page, { locale, baseURL });
      // Un rendez-vous déjà pris, hors des créneaux qu'on va enregistrer : il ne doit pas changer.
      const startsAt = new Date(Date.now() + 3 * 24 * 3_600_000);
      startsAt.setUTCHours(18, 0, 0, 0);
      addAppointments(email, [{ name: "Omar Kettani", startsAt }]);
      await ui.slotsRow(page, locale).click();
      await expect(page).toHaveURL(/\/pro\/reglages\/creneaux$/);
      await expect(page).toHaveTitle(`${t.slotsTitle} · Rendo`);
      await expect(page.getByRole("heading", { level: 1, name: t.slotsTitle, exact: true })).toBeVisible();
      await expect(page.getByText(/Étape|الخطوة/)).toHaveCount(0);
      await expect(page.getByText(t.existingUnchanged)).toBeVisible();
      if (isMobile) {
        // Écran secondaire : flèche « Retour aux réglages », pas de menu du bas.
        await expect(page.getByRole("link", { name: t.backLabel, exact: true })).toBeVisible();
        await expect(page.locator("nav.sticky")).toHaveCount(0);
      } else {
        await expect(page.locator("main").getByRole("link", { name: t.back, exact: true })).toBeVisible();
        await expect(
          page.locator("header nav").first().getByRole("link", { name: t.nav, exact: true }),
        ).toHaveAttribute("aria-current", "page");
      }
      expect(await blockingAxeViolations(page)).toEqual([]);
      expect(await horizontalOverflow(page)).toBeLessThanOrEqual(0);

      await page.getByRole("button", { name: t.save, exact: true }).click();
      await expect(page).toHaveURL(/\/pro\/reglages\?enregistre=creneaux$/);
      const notice = page.locator("main [role=status]").filter({ hasText: t.existingUnchanged });
      await expect(notice).toHaveText(t.saved);
      await expect(notice).toBeFocused();
      const count = readJson<number>(
        `SELECT count(*) FROM "Appointment" a JOIN "Professional" p ON p."id" = a."professionalId" ` +
          `WHERE p."slug" = '${slug}' AND a."startsAt" = '${startsAt.toISOString()}' AND a."status" = 'BOOKED'`,
      );
      expect(count).toBe(1);
    });
  }

  test("la flèche « Retour aux réglages » (téléphone) ou le lien « Réglages » (ordinateur) ramène à P9", async ({
    page,
    isMobile,
  }) => {
    await openSettings(page, { path: "/pro/reglages/creneaux" });
    const back = isMobile
      ? page.getByRole("link", { name: TEXT.fr.backLabel, exact: true })
      : page.locator("main").getByRole("link", { name: TEXT.fr.back, exact: true });
    await back.click();
    await expect(page).toHaveURL(/\/pro\/reglages$/);
    await expect(page.locator("main [role=status]")).toHaveCount(0);
  });
});

test.describe("Votre lien depuis les Réglages (CA3)", () => {
  test("ouvre P4 comme écran secondaire, et revient aux Réglages", async ({ page, isMobile }) => {
    await openSettings(page);
    await ui.linkRow(page).click();
    await expect(page).toHaveURL(/\/pro\/lien\?depuis=reglages$/);
    await expect(page.getByRole("heading", { level: 1, name: TEXT.fr.linkTitle, exact: true })).toBeVisible();
    await expect(page.getByRole("link", { name: "Partager sur WhatsApp" })).toBeVisible();
    const back = isMobile
      ? page.getByRole("link", { name: TEXT.fr.backLabel, exact: true })
      : page.locator("main").getByRole("link", { name: TEXT.fr.back, exact: true });
    if (isMobile) await expect(page.locator("nav.sticky")).toHaveCount(0);
    expect(await blockingAxeViolations(page)).toEqual([]);
    await back.click();
    await expect(page).toHaveURL(/\/pro\/reglages$/);
  });

  test("ouvert par le menu « Votre lien », P4 garde son menu et sa place", async ({ page, isMobile }) => {
    await openSettings(page, { path: "/pro/lien" });
    await expect(
      ui.nav(page, isMobile).getByRole("link", { name: "Votre lien", exact: true }),
    ).toHaveAttribute("aria-current", "page");
    await expect(page.getByRole("link", { name: TEXT.fr.backLabel })).toHaveCount(0);
  });
});

test.describe("langue en un appui (CA4)", () => {
  test("fr → ar : tout l'espace bascule, focus sur le titre, langue enregistrée sur le compte ; puis retour", async ({
    page,
    baseURL,
  }) => {
    const { slug } = await openSettings(page);
    await waitForHydration(page);
    expect(storedLocale(slug)).toBe("fr");
    await ui.languageSwitch(page, "fr").click();
    await expect(page.locator("html")).toHaveAttribute("lang", "ar");
    await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
    await expect(ui.title(page, "ar")).toBeFocused();
    await expect(page).toHaveTitle(TEXT.ar.pageTitle);
    expect(storedLocale(slug)).toBe("ar");
    const cookies = await page.context().cookies(baseURL);
    expect(cookies.find((cookie) => cookie.name === "NEXT_LOCALE")?.value).toBe("ar");
    // Le message prérempli de P4 suit la nouvelle langue.
    await page.goto("/pro/lien");
    await expect(page.getByText("الرسالة المُعدّة:")).toBeVisible();
    await page.goto(SETTINGS_PATH);
    await waitForHydration(page);
    await ui.languageSwitch(page, "ar").click();
    await expect(page.locator("html")).toHaveAttribute("lang", "fr");
    await expect(ui.title(page, "fr")).toBeFocused();
    expect(storedLocale(slug)).toBe("fr");
  });

  test("sans JavaScript, le changement de langue marche aussi", async ({ browser, baseURL }) => {
    const context = await browser.newContext({ javaScriptEnabled: false, baseURL });
    const page = await context.newPage();
    // Connexion avec JavaScript (formulaire de P1), puis le même compte sans JavaScript.
    const withScripts = await browser.newContext({ baseURL });
    const loginPage = await withScripts.newPage();
    await useOwnClientIp(loginPage);
    const { slug } = await openSettings(loginPage);
    await context.addCookies(await withScripts.cookies());
    await withScripts.close();
    await page.goto(SETTINGS_PATH);
    await ui.languageSwitch(page, "fr").click();
    await expect(page.locator("html")).toHaveAttribute("lang", "ar");
    await expect(page).toHaveURL(/\/pro\/reglages\?langue=changee$/);
    expect(storedLocale(slug)).toBe("ar");
    await context.close();
  });

  test("hors ligne : encadré « hors ligne », la langue ne change pas", async ({ page, context }) => {
    const { slug } = await openSettings(page);
    await waitForHydration(page);
    await context.setOffline(true);
    await ui.languageSwitch(page, "fr").click();
    await expect(page.locator("main [role=status]").filter({ hasText: TEXT.fr.offline })).toBeVisible();
    await expect(page.locator("html")).toHaveAttribute("lang", "fr");
    expect(storedLocale(slug)).toBe("fr");
    await context.setOffline(false);
    await expect(page.getByText(TEXT.fr.offline)).toHaveCount(0);
  });
});

test.describe("déconnexion (CA5)", () => {
  test("sans confirmation, retour à P1 ; le retour arrière ne rouvre pas l'espace", async ({ page }) => {
    await openSettings(page);
    await ui.logout(page).click();
    await expect(page).toHaveURL(new RegExp(`${LOGIN_PATH}$`));
));
    await expect(page.getByRole("heading", { level: 1, name: TEXT.fr.title, exact: true })).toHaveCount(0);
    await page.goto(SETTINGS_PATH);
    await expect(page).toHaveURL(new RegExp(`${LOGIN_PATH}$`));
  });

  // Passe revue + QA : la même chose une fois la page hydratée (action serveur et routeur du navigateur, dont le
  // cache sert les retours arrière), après un passage par l'agenda, puis deux retours arrière.
  test("page hydratée, après l'agenda : aucun retour arrière ne rouvre l'espace", async ({ page }) => {
    await openSettings(page, { path: "/pro" });
    await waitForHydration(page);
    await page.getByRole("link", { name: "Réglages", exact: true }).first().click();
    await expect(ui.title(page)).toBeVisible();
    await waitForHydration(page);
    await ui.logout(page).click();
    await expect(page).toHaveURL(new RegExp(`${LOGIN_PATH}$`));
    for (let step = 0; step < 2; step++) {
      await page.goBack();
      await expect(page).toHaveURL(new RegExp(`${LOGIN_PATH}$`));
      await expect(page.getByRole("heading", { level: 1, name: TEXT.fr.title, exact: true })).toHaveCount(0);
    }
  });
});

test.describe("clavier", () => {
  test("ordre : logo, menu, puis les lignes, la langue et « Se déconnecter »", async ({
    page,
    isMobile,
    browserName,
  }) => {
    test.skip(isMobile, "clavier : sur ordinateur");
    test.skip(browserName === "webkit", "Safari ne donne pas le focus aux liens par Tab sans réglage");
    await openSettings(page);
    await waitForHydration(page);
    const order = [
      page.getByRole("link", { name: "Rendo, votre agenda" }),
      page.getByRole("link", { name: "Agenda", exact: true }),
      // Entrée « Clients » du menu (ticket 019).
      page.getByRole("link", { name: "Clients", exact: true }),
      page.getByRole("link", { name: "Votre lien", exact: true }),
      page.getByRole("link", { name: "Réglages", exact: true }),
      ui.slotsRow(page),
      ui.linkRow(page),
      ui.languageSwitch(page),
      ui.logout(page),
    ];
    for (const element of order) {
      await page.keyboard.press("Tab");
      await expect(element).toBeFocused();
    }
    // Entrée sur « Vos créneaux » ouvre P3.
    await ui.slotsRow(page).focus();
    await page.keyboard.press("Enter");
    await expect(page).toHaveURL(/\/pro\/reglages\/creneaux$/);
  });
});
