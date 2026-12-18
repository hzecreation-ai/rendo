import { randomUUID } from "node:crypto";
import { expect, type Page, test } from "@playwright/test";
import {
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

// Ticket 034 : écran P11 « Votre compte » (maquette p11-votre-compte.md, décision 50) : corriger son nom affiché et
// son métier ; le lien ne change pas. Ouvert par la ligne « Votre compte » des Réglages et par le nom en bas du menu
// de côté. fr et ar, trois thèmes.

const ACCOUNT_PATH = "/pro/reglages/compte";
const NBSP = "\u00A0";

const TEXT = {
  fr: {
    pageTitle: "Votre compte · Rendo",
    title: "Votre compte",
    intro: "Vos clients voient votre nom et votre métier sur votre page et dans leurs rappels.",
    nameLabel: "Votre nom",
    professionLabel: "Votre métier (facultatif)",
    linkUnchanged: (link: string) =>
      `Votre lien ne change pas${NBSP}: ${link}. Les messages déjà envoyés à vos clients gardent l'ancien nom.`,
    save: "Enregistrer",
    saved: "Vos changements sont enregistrés.",
    loginTitle: "Pour vous connecter",
    loginEmail: "Adresse e-mail",
    loginPhone: "Numéro WhatsApp",
    loginPrivate: "Vos clients ne les voient pas.",
    accountRow: "Votre compte",
    accountLabel: (name: string) => new RegExp(`^${name} ?, votre compte$`),
    nameRequired: "Indiquez le nom que verront vos clients.",
    nameTooShort: "Votre nom doit compter au moins 2 caractères.",
    offline: "Vous semblez hors ligne. Vérifiez votre connexion, puis réessayez.",
    back: "Réglages",
    backLabel: "Retour aux réglages",
  },
  ar: {
    pageTitle: "حسابكم · روندو",
    title: "حسابكم",
    intro: "يرى زبائنكم اسمكم ومهنتكم في صفحتكم وفي تذكيراتهم.",
    nameLabel: "اسمكم",
    professionLabel: "مهنتكم (اختياري)",
    linkUnchanged: (link: string) =>
      `رابطكم لا يتغير: ${link}. الرسائل المرسلة سابقًا إلى زبائنكم تحتفظ بالاسم القديم.`,
    save: "حفظ",
    saved: "تم حفظ تغييراتكم.",
    loginTitle: "لتسجيل دخولكم",
    loginEmail: "البريد الإلكتروني",
    loginPhone: "رقم واتساب",
    loginPrivate: "لا يراهما زبائنكم.",
    accountRow: "حسابكم",
    accountLabel: (name: string) => new RegExp(`^${name} ?، حسابكم$`),
    back: "الإعدادات",
    backLabel: "العودة إلى الإعدادات",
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

/** Nouveau compte prêt (nom « Professionnel e2e », métier « Coach »), dans cette langue, puis l'adresse `path`. */
async function openAccount(
  page: Page,
  options: { theme?: ProfessionalTheme; locale?: Locale; baseURL?: string; path?: string } = {},
): Promise<{ email: string; slug: string; phone: string }> {
  const slug = `e2e-${randomUUID()}`;
  const email = await signIn(page);
  createProfessionalProfile(email, options.theme ?? "CLAY", slug);
  addWeeklyAvailability(email);
  if (options.locale === "ar") {
    await page.context().addCookies([{ name: "NEXT_LOCALE", value: "ar", url: options.baseURL! }]);
  }
  await page.goto(options.path ?? ACCOUNT_PATH);
  await expect(page.getByRole("heading", { level: 1 }).first()).toBeVisible();
  const phone = readJson<string>(`SELECT "declaredPhoneE164" FROM "Professional" WHERE "slug" = '${slug}'`);
  return { email, slug, phone };
}

function storedProfile(slug: string): { displayName: string; profession: string; slug: string } | null {
  return readJson(
    `SELECT json_build_object('displayName', "displayName", 'profession', "profession", 'slug', "slug") ` +
      `FROM "Professional" WHERE "slug" = '${slug}'`,
  );
}

/** Page hydratée : le formulaire réagit (React a pris la main). */
async function waitForHydration(page: Page) {
  await page.waitForLoadState("networkidle");
}

/** « +212 6 61 23 45 67 » : le numéro enregistré, groupé comme sur P11. */
function groupedPhone(e164: string): string {
  return e164.replace(/^\+212(\d)(\d\d)(\d\d)(\d\d)(\d\d)$/, "+212 $1 $2 $3 $4 $5");
}

const ui = {
  name: (page: Page, locale: Locale = "fr") => page.getByLabel(TEXT[locale].nameLabel, { exact: true }),
  profession: (page: Page, locale: Locale = "fr") =>
    page.getByLabel(TEXT[locale].professionLabel, { exact: true }),
  save: (page: Page, locale: Locale = "fr") =>
    page.getByRole("button", { name: TEXT[locale].save, exact: true }),
  accountRow: (page: Page, locale: Locale = "fr") =>
    page.locator("main").getByRole("link", { name: new RegExp(`^${TEXT[locale].accountRow}`) }),
};

for (const locale of ["fr", "ar"] as const) {
  test.describe(`P11 en ${locale === "fr" ? "français" : "arabe"}`, () => {
    test(`${locale} : champs préremplis, lien inchangé, « Pour vous connecter » ; une seule action`, async ({
      page,
      baseURL,
      isMobile,
    }) => {
      const errors: string[] = [];
      page.on("pageerror", (error) => errors.push(error.message));
      const t = TEXT[locale];
      const { email, slug, phone } = await openAccount(page, { locale, baseURL });
      await expect(page).toHaveTitle(t.pageTitle);
      await expect(page.getByRole("heading", { level: 1, name: t.title, exact: true })).toBeVisible();
      await expect(page.getByText(t.intro)).toBeVisible();
      await expect(ui.name(page, locale)).toHaveValue("Professionnel e2e");
      await expect(ui.name(page, locale)).toHaveAttribute("dir", "auto");
      await expect(ui.profession(page, locale)).toHaveValue("Coach");
      // Le lien, sans « http:// », écrit de gauche à droite, toujours visible (même avant une modification).
      const link = `${baseURL!.replace(/^https?:\/\//, "")}/${slug}`;
      const notice = page.locator("main").getByText(t.linkUnchanged(link));
      await expect(notice).toBeVisible();
      await expect(notice.locator("bdi")).toHaveAttribute("dir", "ltr");
      // Ce qui sert à se connecter : en lecture seule, de gauche à droite.
      const login = page.getByRole("region", { name: t.loginTitle });
      await expect(login.locator("dt")).toHaveText([t.loginEmail, t.loginPhone]);
      await expect(login.locator("dd")).toHaveText([email, groupedPhone(phone)]);
      await expect(login.locator("dd").first()).toHaveAttribute("dir", "ltr");
      await expect(login).toContainText(t.loginPrivate);
      await expect(login.locator("input, button, a")).toHaveCount(0);
      // Une seule action principale ; pas encore de « Supprimer mon compte » (ticket 036).
      await expect(page.locator("main button")).toHaveCount(1);
      await expect(ui.save(page, locale)).toBeVisible();
      if (isMobile) {
        await expect(page.getByRole("link", { name: t.backLabel, exact: true })).toBeVisible();
        await expect(page.locator("nav.sticky")).toHaveCount(0);
      } else {
        await expect(page.locator("main").getByRole("link", { name: t.back, exact: true })).toBeVisible();
        await expect(
          page.locator("header nav").first().getByRole("link", { name: t.back, exact: true }),
        ).toHaveAttribute("aria-current", "page");
      }
      await expect(page.locator("body")).not.toContainText(/GMT|heure du Maroc|توقيت/i);
      expect(await horizontalOverflow(page)).toBeLessThanOrEqual(0);
      expect(errors).toEqual([]);
    });

    test(`${locale} : corriger son nom et son métier ; retour aux Réglages avec le message, lien inchangé`, async ({
      page,
      baseURL,
    }) => {
      const t = TEXT[locale];
      const { slug } = await openAccount(page, { locale, baseURL });
      await waitForHydration(page);
      const newName = locale === "fr" ? "Nadia El Tazi" : "نادية التازي";
      await ui.name(page, locale).fill(`  ${newName} `);
      await ui.profession(page, locale).fill("");
      await ui.save(page, locale).click();
      await expect(page).toHaveURL(/\/pro\/reglages\?enregistre=compte$/);
      const saved = page.locator("main [role=status]");
      await expect(saved).toHaveText(t.saved);
      await expect(saved).toBeFocused();
      expect(storedProfile(slug)).toEqual({ displayName: newName, profession: "", slug });
      // La ligne des Réglages : le nom seul quand le métier est vide.
      await expect(ui.accountRow(page, locale)).toHaveAccessibleName(`${t.accountRow} ${newName}`);
    });
  });
}

test.describe("règles de P11", () => {
  test("sans changement : retour aux Réglages sans message, rien n'est écrit", async ({ page }) => {
    const { slug } = await openAccount(page);
    await waitForHydration(page);
    await ui.save(page).click();
    await expect(page).toHaveURL(/\/pro\/reglages$/);
    await expect(page.locator("main [role=status]")).toHaveCount(0);
    expect(storedProfile(slug)).toEqual({ displayName: "Professionnel e2e", profession: "Coach", slug });
  });

  test("nom vide puis trop court : message sous le champ, focus dedans, aucun envoi (CA5)", async ({
    page,
  }) => {
    const { slug } = await openAccount(page);
    await waitForHydration(page);
    const requests: string[] = [];
    page.on("request", (request) => {
      if (request.method() === "POST") requests.push(request.url());
    });
    await ui.name(page).fill("   ");
    await ui.save(page).click();
    await expect(page.getByText(TEXT.fr.nameRequired)).toBeVisible();
    await expect(ui.name(page)).toBeFocused();
    await expect(ui.name(page)).toHaveAttribute("aria-invalid", "true");
    await ui.name(page).fill("N");
    await ui.save(page).click();
    await expect(page.getByText(TEXT.fr.nameTooShort)).toBeVisible();
    expect(requests).toEqual([]);
    await expect(page).toHaveURL(new RegExp(`${ACCOUNT_PATH}$`));
    expect(storedProfile(slug)?.displayName).toBe("Professionnel e2e");
  });

  test("nom très long : le champ s'arrête à 60 caractères, compteur affiché", async ({ page }) => {
    await openAccount(page);
    await waitForHydration(page);
    await ui.name(page).fill("Cabinet Atlas de traduction juridique et assermentée de Rabat et environs");
    await expect(ui.name(page)).toHaveValue(
      "Cabinet Atlas de traduction juridique et assermentée de Rabat et environs".slice(0, 60),
    );
    await expect(page.getByText("60 caractères sur 60")).toBeVisible();
  });

  test("hors ligne : encadré « hors ligne », rien ne part, la saisie reste", async ({ page, context }) => {
    const { slug } = await openAccount(page);
    await waitForHydration(page);
    await context.setOffline(true);
    await ui.name(page).fill("Nadia Hors Ligne");
    await ui.save(page).click();
    await expect(page.locator("main [role=status]").filter({ hasText: TEXT.fr.offline })).toBeVisible();
    await expect(ui.name(page)).toHaveValue("Nadia Hors Ligne");
    expect(storedProfile(slug)?.displayName).toBe("Professionnel e2e");
    await context.setOffline(false);
  });

  test("la page du lien et son aperçu prennent le nouveau nom ; l'ancien lien marche toujours (CA2, CA3)", async ({
    page,
  }) => {
    const { slug } = await openAccount(page);
    await waitForHydration(page);
    await ui.name(page).fill("Nadia Tazi");
    await ui.profession(page).fill("Coach en prise de parole");
    await ui.save(page).click();
    await expect(page).toHaveURL(/\/pro\/reglages\?enregistre=compte$/);
    await expect(ui.accountRow(page)).toHaveAccessibleName(
      "Votre compte Nadia Tazi · Coach en prise de parole",
    );
    await page.goto(`/${slug}`);
    await expect(page.locator("header p").first()).toHaveText("Nadia Tazi");
    await expect(page.getByText("Coach en prise de parole")).toBeVisible();
    await expect(page.locator('meta[property="og:title"]')).toHaveAttribute("content", /^Nadia Tazi/);
  });

  test("A ne modifie que son propre profil, jamais celui de B (CA4)", async ({ page, browser, baseURL }) => {
    // B, dans un autre navigateur.
    const other = await browser.newContext({ baseURL });
    const otherPage = await other.newPage();
    await useOwnClientIp(otherPage);
    const b = await openAccount(otherPage);
    await other.close();
    const a = await openAccount(page);
    await waitForHydration(page);
    await ui.name(page).fill("Nom de A");
    await ui.save(page).click();
    await expect(page).toHaveURL(/\/pro\/reglages\?enregistre=compte$/);
    expect(storedProfile(a.slug)?.displayName).toBe("Nom de A");
    expect(storedProfile(b.slug)).toEqual({
      displayName: "Professionnel e2e",
      profession: "Coach",
      slug: b.slug,
    });
  });

  test("sans JavaScript, l'enregistrement marche aussi", async ({ browser, baseURL }) => {
    const withScripts = await browser.newContext({ baseURL });
    const loginPage = await withScripts.newPage();
    await useOwnClientIp(loginPage);
    const { slug } = await openAccount(loginPage);
    const context = await browser.newContext({ javaScriptEnabled: false, baseURL });
    await context.addCookies(await withScripts.cookies());
    await withScripts.close();
    const page = await context.newPage();
    await page.goto(ACCOUNT_PATH);
    await ui.name(page).fill("Salma Sans Script");
    await ui.save(page).click();
    await expect(page).toHaveURL(/\/pro\/reglages\?enregistre=compte$/);
    await expect(page.locator("main [role=status]")).toHaveText(TEXT.fr.saved);
    expect(storedProfile(slug)?.displayName).toBe("Salma Sans Script");
    await context.close();
  });

  test("sans session, P11 renvoie à P1", async ({ page }) => {
    await page.goto(ACCOUNT_PATH);
    await expect(page).toHaveURL(new RegExp(`${LOGIN_PATH}$`));
  });
});

test.describe("entrées vers P11", () => {
  test("la ligne « Votre compte » des Réglages, puis le retour", async ({ page, isMobile }) => {
    await openAccount(page, { path: "/pro/reglages" });
    await expect(ui.accountRow(page)).toHaveAccessibleName("Votre compte Professionnel e2e · Coach");
    await ui.accountRow(page).click();
    await expect(page).toHaveURL(new RegExp(`${ACCOUNT_PATH}$`));
    const back = isMobile
      ? page.getByRole("link", { name: TEXT.fr.backLabel, exact: true })
      : page.locator("main").getByRole("link", { name: TEXT.fr.back, exact: true });
    await back.click();
    await expect(page).toHaveURL(/\/pro\/reglages$/);
  });

  for (const locale of ["fr", "ar"] as const) {
    test(`${locale} : le nom en bas du menu de côté ouvre P11 (ordinateur)`, async ({
      page,
      baseURL,
      isMobile,
    }) => {
      test.skip(isMobile, "menu de côté : ordinateur");
      await openAccount(page, { locale, baseURL, path: "/pro" });
      const owner = page.locator("header").getByRole("link", {
        name: TEXT[locale].accountLabel("Professionnel e2e"),
      });
      await expect(owner).toContainText("Professionnel e2e");
      await owner.click();
      await expect(page).toHaveURL(new RegExp(`${ACCOUNT_PATH}$`));
    });
  }
});

test.describe("P11 dans les trois thèmes", () => {
  for (const [theme, attribute] of THEMES) {
    for (const locale of ["fr", "ar"] as const) {
      test(`axe ${theme} ${locale} : aucune violation critique ou sérieuse`, async ({ page, baseURL }) => {
        await openAccount(page, { theme, locale, baseURL });
        await expect(page.locator("[data-theme]")).toHaveAttribute("data-theme", attribute);
        expect(await blockingAxeViolations(page)).toEqual([]);
      });
    }
  }

  for (const locale of ["fr", "ar"] as const) {
    test(`${locale} : 320 px et police à 200 %, rien de coupé ni de défilement de côté`, async ({
      page,
      baseURL,
      isMobile,
    }) => {
      test.skip(!isMobile, "petit écran : sur téléphone");
      await page.setViewportSize({ width: 320, height: 640 });
      await openAccount(page, { locale, baseURL, theme: "NIGHT_SAFFRON" });
      await page.addStyleTag({ content: "html { font-size: 200% !important; }" });
      expect(await horizontalOverflow(page), locale).toBeLessThanOrEqual(0);
      await expect(ui.save(page, locale)).toBeVisible();
    });
  }

  test("police à 200 % sur ordinateur, fr et ar", async ({ page, baseURL, isMobile }) => {
    test.skip(isMobile, "ordinateur");
    for (const locale of ["fr", "ar"] as const) {
      await page.context().clearCookies();
      await openAccount(page, { locale, baseURL, theme: "NIGHT_SAFFRON" });
      await page.addStyleTag({ content: "html { font-size: 200% !important; }" });
      expect(await horizontalOverflow(page), locale).toBeLessThanOrEqual(0);
    }
  });
});
