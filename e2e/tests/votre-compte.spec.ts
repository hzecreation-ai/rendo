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
import { waitForHydratedField } from "./helpers/client-login";
import { fillCodesCap } from "./helpers/codes-cap";
import { holdScripts, LONGEST_PROFILE_TEXTS, wrappingFieldMetrics } from "./helpers/wrapping-field";
import { enlargeText } from "./support/page-checks";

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
    unverified: "Pas encore vérifié",
    loginPrivate: "Vos clients ne les voient pas.",
    accountRow: "Votre compte",
    accountLabel: (name: string) => new RegExp(`^${name} ?, votre compte$`),
    nameRequired: "Indiquez le nom que verront vos clients.",
    nameTooShort: "Votre nom doit compter au moins 2 caractères.",
    offline: "Vous semblez hors ligne. Vérifiez votre connexion, puis réessayez.",
    saveFailed: "Vos changements n'ont pas pu être enregistrés. Réessayez dans un instant.",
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
    unverified: "لم يتم التحقق منه بعد",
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

/** React a pris la main sur le formulaire : il réagit, et rien ne réécrit plus les champs (BUG-056). */
async function waitForHydration(page: Page) {
  await waitForHydratedField(page.locator("#pro-account-name"));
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
      await expect(login.locator("dd").first()).toHaveText(email);
      await expect(login.locator("dd bdi")).toHaveText(groupedPhone(phone));
      await expect(login.locator("dd bdi")).toHaveAttribute("dir", "ltr");
      // Ticket 040-c : interrupteur `PRO_WHATSAPP_LOGIN_VISIBLE` éteint → le numéro seul, sans « Pas encore vérifié ».
      await expect(login.locator("dd").nth(1)).toHaveText(groupedPhone(phone));
      await expect(login.locator("dd").first()).toHaveAttribute("dir", "ltr");
      await expect(login).toContainText(t.loginPrivate);
      await expect(login.locator("input, button, a")).toHaveCount(0);
      // Une seule action principale ; « Supprimer mon compte » (ticket 036) est un lien secondaire, en bas.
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

  test("BUG-056 : ce qui est tapé avant la fin du chargement des scripts reste dans le champ", async ({
    page,
  }) => {
    const { slug } = await openAccount(page);
    const releaseScripts = await holdScripts(page);
    await page.goto(ACCOUNT_PATH, { waitUntil: "commit" });
    await ui.name(page).fill("Nadia Tazi");
    await ui.profession(page).fill("Coach en prise de parole");
    releaseScripts();
    await waitForHydration(page);
    await expect(ui.name(page)).toHaveValue("Nadia Tazi");
    await expect(ui.profession(page)).toHaveValue("Coach en prise de parole");
    // C'est bien ce texte qui est enregistré.
    await ui.save(page).click();
    await expect(page).toHaveURL(/\/pro\/reglages\?enregistre=compte$/);
    expect(storedProfile(slug)).toEqual({
      displayName: "Nadia Tazi",
      profession: "Coach en prise de parole",
      slug,
    });
  });

  test("BUG-056 : la frappe continue là où était le curseur ; un champ vidé reste vide", async ({ page }) => {
    await openAccount(page);
    const releaseScripts = await holdScripts(page);
    await page.goto(ACCOUNT_PATH, { waitUntil: "commit" });
    await ui.profession(page).fill("");
    await ui.name(page).fill("Nadia zi");
    // Curseur au milieu : après « Nadia ».
    await ui.name(page).press("ArrowLeft");
    await ui.name(page).press("ArrowLeft");
    releaseScripts();
    await waitForHydration(page);
    await page.keyboard.type("Ta");
    await expect(ui.name(page)).toHaveValue("Nadia Tazi");
    await expect(ui.profession(page)).toHaveValue("");
  });

  test("BUG-056 : la hauteur du champ et le compteur suivent le texte gardé (320 px)", async ({
    page,
    isMobile,
  }) => {
    test.skip(!isMobile, "petit écran : sur téléphone");
    await page.setViewportSize({ width: 320, height: 640 });
    await openAccount(page);
    const releaseScripts = await holdScripts(page);
    await page.goto(ACCOUNT_PATH, { waitUntil: "commit" });
    await ui.name(page).fill(LONGEST_PROFILE_TEXTS.fr.name);
    releaseScripts();
    await waitForHydration(page);
    await expect(ui.name(page)).toHaveValue(LONGEST_PROFILE_TEXTS.fr.name);
    await expect(page.getByText("60 caractères sur 60")).toBeVisible();
    const metrics = await wrappingFieldMetrics(ui.name(page));
    expect(metrics.lines).toBeGreaterThan(1);
    expect(metrics.hiddenHeight).toBeLessThanOrEqual(1);
  });

  test("BUG-056 : texte collé sur deux lignes avant les scripts, puis envoi en échec : la saisie reste", async ({
    page,
  }) => {
    const { slug } = await openAccount(page);
    const releaseScripts = await holdScripts(page);
    await page.goto(ACCOUNT_PATH, { waitUntil: "commit" });
    await ui.profession(page).fill("مدربة صوت");
    await ui.name(page).fill("");
    await page.keyboard.insertText("Nadia\nTazi");
    releaseScripts();
    await waitForHydration(page);
    // La remise à neuf après la réponse reprend la saisie envoyée, pas la valeur de départ.
    await page.route(`**${ACCOUNT_PATH}`, (route) =>
      route.request().method() === "POST" ? route.abort() : route.continue(),
    );
    await ui.save(page).click();
    await expect(page.getByText(TEXT.fr.saveFailed)).toBeVisible();
    await expect(ui.name(page)).toHaveValue(/^Nadia\sTazi$/);
    await expect(ui.profession(page)).toHaveValue("مدربة صوت");
    await page.unroute(`**${ACCOUNT_PATH}`);
    await ui.save(page).click();
    await expect(page).toHaveURL(/\/pro\/reglages\?enregistre=compte$/);
    expect(storedProfile(slug)).toEqual({ displayName: "Nadia Tazi", profession: "مدربة صوت", slug });
  });

  test("BUG-056 : retour en arrière du navigateur : la valeur enregistrée, pas l'ancien brouillon", async ({
    page,
  }) => {
    await openAccount(page);
    await waitForHydration(page);
    await ui.name(page).fill("Brouillon jamais enregistré");
    // Vraie sortie de la page : au retour, le navigateur remet lui-même le brouillon dans le champ.
    await page.goto("/confidentialite");
    await page.goBack();
    await waitForHydration(page);
    await expect(ui.name(page)).toHaveValue("Professionnel e2e");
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

  // BUG-011 (ajouté par la QA) : réseau coupé pendant l'envoi alors que le navigateur se croit en ligne.
  test("BUG-011 : coupure pendant l'envoi (en ligne) : encadré d'échec, saisie gardée ; puis « Enregistrer »", async ({
    page,
    context,
  }) => {
    const { slug } = await openAccount(page);
    // Page prise en main : l'encadré « hors ligne » n'apparaît qu'avec les scripts.
    await context.setOffline(true);
    await ui.save(page).click();
    await expect(page.locator("main [role=status]").filter({ hasText: TEXT.fr.offline })).toBeVisible();
    await context.setOffline(false);
    await page.route("**/*", (route) =>
      route.request().method() === "POST" ? route.abort("internetdisconnected") : route.continue(),
    );
    await ui.name(page).fill("Nadia Coupure");
    await ui.save(page).click();
    await expect(page.getByText(TEXT.fr.saveFailed)).toBeVisible();
    await expect(page).toHaveURL(new RegExp(`${ACCOUNT_PATH}$`));
    await expect(ui.name(page)).toHaveValue("Nadia Coupure");
    expect(storedProfile(slug)?.displayName).toBe("Professionnel e2e");
    await page.unroute("**/*");
    await ui.save(page).click();
    await expect(page).toHaveURL(/\/pro\/reglages\?enregistre=compte$/);
    expect(storedProfile(slug)?.displayName).toBe("Nadia Coupure");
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

// Ticket 049 : le nom et le métier passent à la ligne au lieu de défiler de côté ; Entrée envoie toujours le
// formulaire ; un retour à la ligne collé devient une espace.
test.describe("P11 : nom et métier se lisent en entier (ticket 049)", () => {
  for (const locale of ["fr", "ar"] as const) {
    test(`${locale} : 320 px et police à 200 %, nom de 60 et métier de 80 caractères en entier`, async ({
      page,
      baseURL,
      isMobile,
    }) => {
      test.skip(!isMobile, "petit écran : sur téléphone");
      await page.setViewportSize({ width: 320, height: 640 });
      await openAccount(page, { locale, baseURL, theme: "NIGHT_SAFFRON" });
      await waitForHydration(page);
      await enlargeText(page);
      const texts = LONGEST_PROFILE_TEXTS[locale];
      await ui.name(page, locale).fill(texts.name);
      await ui.profession(page, locale).fill(texts.profession);
      await expect(ui.name(page, locale)).toHaveValue(texts.name);
      await expect(ui.profession(page, locale)).toHaveValue(texts.profession);
      for (const field of [ui.name(page, locale), ui.profession(page, locale)]) {
        await expect.poll(async () => (await wrappingFieldMetrics(field)).lines).toBeGreaterThan(1);
        const metrics = await wrappingFieldMetrics(field);
        expect(metrics.hiddenWidth).toBeLessThanOrEqual(0);
        expect(metrics.hiddenHeight).toBeLessThanOrEqual(1);
      }
      expect(await horizontalOverflow(page)).toBeLessThanOrEqual(0);
    });
  }

  test("taille normale : une ligne, même hauteur qu'un champ d'une ligne (52 px)", async ({ page }) => {
    await openAccount(page);
    await waitForHydration(page);
    for (const field of [ui.name(page), ui.profession(page)]) {
      const metrics = await wrappingFieldMetrics(field);
      expect(metrics.lines).toBe(1);
      expect(metrics.height).toBeGreaterThanOrEqual(51.5);
      expect(metrics.height).toBeLessThanOrEqual(52.5);
      await expect(field).toHaveAttribute("dir", "auto");
      await expect(field).toHaveAttribute("aria-multiline", "false");
    }
  });

  test("Entrée dans le nom envoie le formulaire, sans retour à la ligne", async ({ page }) => {
    const { slug } = await openAccount(page);
    await waitForHydration(page);
    await ui.name(page).fill("Nadia Tazi");
    await ui.name(page).press("Enter");
    await expect(page).toHaveURL(/\/pro\/reglages\?enregistre=compte$/);
    expect(storedProfile(slug)?.displayName).toBe("Nadia Tazi");
  });

  test("un retour à la ligne collé devient une espace ; le compteur suit", async ({ page }) => {
    const { slug } = await openAccount(page);
    await waitForHydration(page);
    // `fill` pose le texte d'un coup, comme un collage (les claviers simulés de WebKit tapent Entrée à chaque
    // retour à la ligne, ce que ne fait pas un vrai collage).
    await ui.profession(page).fill("Coach\r\nsportif\nà Rabat");
    await expect(ui.profession(page)).toHaveValue("Coach sportif à Rabat");
    await page.keyboard.type(" et Salé");
    await expect(ui.profession(page)).toHaveValue("Coach sportif à Rabat et Salé");
    await ui.save(page).click();
    await expect(page).toHaveURL(/\/pro\/reglages\?enregistre=compte$/);
    expect(storedProfile(slug)?.profession).toBe("Coach sportif à Rabat et Salé");
  });

  test("Entrée avec un nom trop court : rien ne part, l'erreur est reliée au champ, aucun retour à la ligne", async ({
    page,
  }) => {
    const { slug } = await openAccount(page);
    await waitForHydration(page);
    await ui.name(page).fill("N");
    await ui.name(page).press("Enter");
    await expect(page.getByText(TEXT.fr.nameTooShort)).toBeVisible();
    await expect(page).toHaveURL(new RegExp(`${ACCOUNT_PATH}$`));
    await expect(ui.name(page)).toHaveValue("N");
    await expect(ui.name(page)).toBeFocused();
    await expect(ui.name(page)).toHaveAttribute("aria-invalid", "true");
    await expect(ui.name(page)).toHaveAccessibleDescription(new RegExp(`^${TEXT.fr.nameTooShort}`));
    await ui.name(page).press("Shift+Enter");
    await expect(ui.name(page)).toHaveValue("N");
    expect(storedProfile(slug)?.displayName).toBe("Professionnel e2e");
  });

  test("sans JavaScript, un retour à la ligne tapé dans le nom est enregistré comme une espace", async ({
    browser,
    baseURL,
  }) => {
    const withScripts = await browser.newContext({ baseURL });
    const loginPage = await withScripts.newPage();
    await useOwnClientIp(loginPage);
    const { slug } = await openAccount(loginPage);
    const context = await browser.newContext({ javaScriptEnabled: false, baseURL });
    await context.addCookies(await withScripts.cookies());
    await withScripts.close();
    const page = await context.newPage();
    await page.goto(ACCOUNT_PATH);
    await ui.name(page).fill("Salma\nSans Script");
    await ui.save(page).click();
    await expect(page).toHaveURL(/\/pro\/reglages\?enregistre=compte$/);
    expect(storedProfile(slug)?.displayName).toBe("Salma Sans Script");
    await context.close();
  });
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
      await enlargeText(page);
      expect(await horizontalOverflow(page), locale).toBeLessThanOrEqual(0);
      await expect(ui.save(page, locale)).toBeVisible();
    });
  }

  test("police à 200 % sur ordinateur, fr et ar", async ({ page, baseURL, isMobile }) => {
    test.skip(isMobile, "ordinateur");
    for (const locale of ["fr", "ar"] as const) {
      await page.context().clearCookies();
      await openAccount(page, { locale, baseURL, theme: "NIGHT_SAFFRON" });
      await enlargeText(page);
      expect(await horizontalOverflow(page), locale).toBeLessThanOrEqual(0);
    }
  });
});

// Passe revue + QA du 2026-12-18 : garde-fous du serveur, vérifiés sans passer par les contrôles du navigateur.
test.describe("garde-fous du serveur de P11", () => {
  /** Contexte sans JavaScript, connecté au compte ouvert dans un contexte avec scripts (formulaire HTML seul). */
  async function openWithoutScripts(
    browser: import("@playwright/test").Browser,
    baseURL: string | undefined,
  ): Promise<{ page: Page; slug: string; close: () => Promise<void> }> {
    const withScripts = await browser.newContext({ baseURL });
    const loginPage = await withScripts.newPage();
    await useOwnClientIp(loginPage);
    const { slug } = await openAccount(loginPage);
    const context = await browser.newContext({ javaScriptEnabled: false, baseURL });
    await context.addCookies(await withScripts.cookies());
    await withScripts.close();
    const page = await context.newPage();
    await useOwnClientIp(page);
    await page.goto(ACCOUNT_PATH);
    return { page, slug, close: () => context.close() };
  }

  test("champs ajoutés au formulaire (lien, thème, identifiants de B) : seuls le nom et le métier de A changent", async ({
    page,
    browser,
    baseURL,
  }) => {
    const other = await browser.newContext({ baseURL });
    const otherPage = await other.newPage();
    await useOwnClientIp(otherPage);
    const b = await openAccount(otherPage);
    await other.close();
    const bIds = readJson<{ id: string; userId: string }>(
      `SELECT json_build_object('id', "id", 'userId', "userId") FROM "Professional" WHERE "slug" = '${b.slug}'`,
    );
    const a = await openAccount(page);
    await waitForHydration(page);
    await page.locator("main form").evaluate((form, ids) => {
      const extra: Record<string, string> = {
        slug: "lien-vole",
        theme: "INK",
        locale: "ar",
        id: ids.id,
        userId: ids.userId,
        professionalId: ids.id,
      };
      for (const [name, value] of Object.entries(extra)) {
        const input = document.createElement("input");
        input.type = "hidden";
        input.name = name;
        input.value = value;
        form.appendChild(input);
      }
    }, bIds);
    await ui.name(page).fill("Nom de A");
    await ui.save(page).click();
    await expect(page).toHaveURL(/\/pro\/reglages\?enregistre=compte$/);
    expect(storedProfile(a.slug)).toEqual({ displayName: "Nom de A", profession: "Coach", slug: a.slug });
    expect(readJson<string>(`SELECT "theme" FROM "Professional" WHERE "slug" = '${a.slug}'`)).toBe("CLAY");
    expect(readJson<number>(`SELECT count(*) FROM "Professional" WHERE "slug" = 'lien-vole'`)).toBe(0);
    expect(storedProfile(b.slug)).toEqual({
      displayName: "Professionnel e2e",
      profession: "Coach",
      slug: b.slug,
    });
  });

  test("sans JavaScript, le serveur refuse un nom vide : message sous le champ, rien n'est écrit", async ({
    browser,
    baseURL,
  }) => {
    const { page, slug, close } = await openWithoutScripts(browser, baseURL);
    await ui.name(page).fill("   ");
    await ui.save(page).click();
    await expect(page.getByText(TEXT.fr.nameRequired)).toBeVisible();
    await expect(ui.name(page)).toHaveAttribute("aria-invalid", "true");
    expect(storedProfile(slug)?.displayName).toBe("Professionnel e2e");
    await close();
  });

  test("envoi venu d'un autre site (en-tête Origin) : refusé, rien n'est écrit ; le même envoi du site passe", async ({
    browser,
    baseURL,
  }) => {
    const { page, slug, close } = await openWithoutScripts(browser, baseURL);
    // L'envoi du formulaire est capturé (puis arrêté), et rejoué hors du navigateur avec une autre origine :
    // Playwright ne sait pas changer l'en-tête Origin d'une requête du navigateur.
    let captured: { headers: Record<string, string>; body: string | null } | null = null;
    await page.route(`**${ACCOUNT_PATH}`, async (route) => {
      if (route.request().method() !== "POST") return route.continue();
      captured = { headers: route.request().headers(), body: route.request().postData() };
      await route.abort();
    });
    await ui.name(page).fill("Nom pirate");
    await ui.save(page).click();
    await expect.poll(() => captured).not.toBeNull();
    const request = captured as unknown as { headers: Record<string, string>; body: string | null };
    const cookie = (await page.context().cookies()).map(({ name, value }) => `${name}=${value}`).join("; ");
    const replay = (origin: string) =>
      fetch(`${baseURL}${ACCOUNT_PATH}`, {
        method: "POST",
        headers: { ...request.headers, cookie, origin },
        body: request.body,
        redirect: "manual",
      });
    const forged = await replay("https://pirate.example");
    expect(forged.status).toBeGreaterThanOrEqual(400);
    expect(storedProfile(slug)?.displayName).toBe("Professionnel e2e");
    // Contre-épreuve : le même envoi, depuis le site lui-même, est bien accepté.
    const genuine = await replay(new URL(baseURL!).origin);
    expect(genuine.status).toBe(303);
    expect(storedProfile(slug)?.displayName).toBe("Nom pirate");
    await close();
  });

  test("double envoi pendant l'enregistrement : une seule requête, « Enregistrement… », champs en lecture seule", async ({
    page,
  }) => {
    const { slug } = await openAccount(page);
    await waitForHydration(page);
    let posts = 0;
    await page.route(`**${ACCOUNT_PATH}`, async (route) => {
      if (route.request().method() !== "POST") return route.continue();
      posts += 1;
      await new Promise((resolve) => setTimeout(resolve, 1_500));
      await route.continue();
    });
    await ui.name(page).fill("Nadia Deux Fois");
    await ui.save(page).click();
    const busy = page.getByRole("button", { name: /Enregistrement…/ });
    await expect(busy).toBeVisible();
    await expect(ui.name(page)).toHaveAttribute("readonly", "");
    await busy.click({ force: true });
    await ui.name(page).press("Enter");
    await expect(page).toHaveURL(/\/pro\/reglages\?enregistre=compte$/);
    expect(posts).toBe(1);
    expect(storedProfile(slug)?.displayName).toBe("Nadia Deux Fois");
  });
});

// Ticket 040-c, CA4 bis (décision du chef de projet du 2026-12-19) : la mention ne paraît qu'avec l'interrupteur
// allumé. Un numéro seulement déclaré n'arrive alors sur P11 que si les codes sont suspendus par le plafond général
// (040-a, CA7 bis) : quatrième serveur des tests.
test.describe("P11, numéro seulement déclaré, interrupteur allumé @pro-codes-paused", () => {
  for (const locale of ["fr", "ar"] as const) {
    test(`${locale} : « Pas encore vérifié » à côté du numéro, sans lien « Changer »`, async ({
      page,
      baseURL,
    }) => {
      const t = TEXT[locale];
      fillCodesCap();
      const { phone } = await openAccount(page, { locale, baseURL });
      const login = page.getByRole("region", { name: t.loginTitle });
      await expect(login.locator("dd bdi")).toHaveText(groupedPhone(phone));
      await expect(login.locator("dd").nth(1)).toContainText(t.unverified);
      await expect(login.locator("input, button, a")).toHaveCount(0);
    });
  }
});
