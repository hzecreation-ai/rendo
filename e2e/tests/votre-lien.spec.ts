import { randomUUID } from "node:crypto";
import { expect, type Page, test } from "@playwright/test";
import {
  addWeeklyAvailability,
  createProfessionalProfile,
  type ProfessionalTheme,
  uniqueMobile,
} from "./helpers/database";
import {
  LOGIN_PATH,
  blockingAxeViolations,
  horizontalOverflow,
  readLoginCode,
  requestCode,
  signIn,
  uniqueEmail,
  useOwnClientIp,
} from "./helpers/pro-login";

// Ticket 011 : écran P4 « Votre lien » (lien de réservation, partage sur WhatsApp, copie), fr et ar, trois thèmes.
// Ticket 011-b (décision 38) : P4 n'a plus qu'une version, ouverte depuis le bouton de l'agenda ; le parcours
// « prêt en deux minutes » va de P1 à l'agenda (P1 → P2 → P3 → agenda → P4).

const LINK_PATH = "/pro/lien";
/** Ancienne adresse du premier passage (ticket 011) : le paramètre est désormais ignoré (ticket 011-b, CA5). */
const OLD_FIRST_VISIT_PATH = "/pro/lien?depuis=creneaux";
const AGENDA_PATH = "/pro";

const TEXT = {
  fr: {
    title: "Votre lien",
    agendaTitle: "Votre agenda",
    linkHint: "Envoyez votre lien à vos clients\u00A0: ils choisiront leur créneau, sans rien installer.",
    openLink: "Votre lien de réservation",
    homeLink: "Rendo, votre agenda",
    intro: "Partagez-le avec vos clients. Ils choisiront leur créneau, sans rien installer.",
    linkLabel: "Votre lien de réservation",
    shareWhatsApp: "Partager sur WhatsApp",
    hint: "s'ouvre dans WhatsApp",
    copy: "Copier le lien",
    copied: "Lien copié",
    copyFailed: "Le lien n'a pas pu être copié. Sélectionnez-le, puis copiez-le.",
    message: (link: string) => `Bonjour, vous pouvez prendre rendez-vous ici\u00A0: ${link}`,
    prepared: "Message préparé\u00A0:",
    shareOther: "Partager autrement",
    tip: "Vous pouvez aussi le mettre dans votre bio Instagram ou votre statut WhatsApp.",
    noSlots:
      "Vous n'avez pas encore indiqué vos créneaux\u00A0: vos clients ne peuvent pas réserver pour l'instant.",
    addSlots: "Indiquer vos créneaux",
    offline: "Vous semblez hors ligne. Vérifiez votre connexion, puis réessayez.",
    navSettings: "Réglages",
  },
  ar: {
    title: "رابطكم",
    agendaTitle: "جدول مواعيدكم",
    linkHint: "أرسلوا رابطكم إلى زبائنكم: سيختارون موعدهم دون تثبيت أي شيء.",
    openLink: "رابط الحجز الخاص بكم",
    homeLink: "روندو، جدول مواعيدكم",
    intro: "شاركوه مع زبائنكم. سيختارون موعدهم دون تثبيت أي شيء.",
    linkLabel: "رابط الحجز الخاص بكم",
    shareWhatsApp: "مشاركة عبر واتساب",
    hint: "يُفتح في واتساب",
    copy: "نسخ الرابط",
    copied: "تم نسخ الرابط",
    copyFailed: "تعذّر نسخ الرابط. حدّدوه ثم انسخوه.",
    message: (link: string) => `مرحبًا، يمكنكم حجز موعد من هنا: ${link}`,
    prepared: "الرسالة المُعدّة:",
    shareOther: "مشاركة بطريقة أخرى",
    tip: "يمكنكم أيضًا وضعه في نبذتكم على إنستغرام أو في حالتكم على واتساب.",
    noSlots: "لم تحدّدوا أوقاتكم بعد: لا يمكن لزبائنكم الحجز الآن.",
    addSlots: "تحديد أوقاتكم",
    offline: "يبدو أنكم غير متصلين بالإنترنت. تحققوا من الاتصال ثم أعيدوا المحاولة.",
    navSettings: "الإعدادات",
  },
} as const;

type Locale = keyof typeof TEXT;

test.beforeEach(async ({ page }) => {
  await useOwnClientIp(page);
});

/**
 * Nouveau compte avec un profil complet (et une plage, sauf `hasSlots: false`), puis P4 (ou l'adresse `path`, par
 * ex. l'agenda). Rend le lien attendu. `locale` : langue de l'interface (cookie) ; `accountLocale` : langue du
 * compte (`Professional.locale`, ticket 045), la même que celle de l'interface par défaut.
 */
async function openLink(
  page: Page,
  options: {
    theme?: ProfessionalTheme;
    locale?: Locale;
    accountLocale?: Locale;
    baseURL?: string;
    slug?: string;
    hasSlots?: boolean;
    path?: string;
  } = {},
): Promise<{ email: string; link: string }> {
  const slug = options.slug ?? `e2e-${randomUUID()}`;
  const email = await signIn(page);
  createProfessionalProfile(
    email,
    options.theme ?? "CLAY",
    slug,
    undefined,
    options.accountLocale ?? options.locale ?? "fr",
  );
  if (options.hasSlots !== false) addWeeklyAvailability(email);
  if (options.locale === "ar") {
    await page.context().addCookies([{ name: "NEXT_LOCALE", value: "ar", url: options.baseURL! }]);
  }
  await page.goto(options.path ?? LINK_PATH);
  // Adresse du site des tests (`SITE_URL`, playwright.config.ts) suivie du lien du professionnel.
  return { email, link: `${options.baseURL}/${slug}` };
}

/** Presse-papiers remplacé : garde ce qui est copié (`window.__copied`), ou refuse la copie. */
async function stubClipboard(page: Page, behaviour: "accept" | "refuse") {
  await page.addInitScript((isRefused) => {
    const target = window as unknown as { __copied: string[] };
    target.__copied = [];
    Object.defineProperty(navigator, "clipboard", {
      configurable: true,
      value: {
        writeText: (text: string) => {
          if (isRefused) return Promise.reject(new DOMException("refusé", "NotAllowedError"));
          target.__copied.push(text);
          return Promise.resolve();
        },
      },
    });
    if (isRefused) document.execCommand = () => false;
  }, behaviour === "refuse");
}

/** Partage du téléphone remplacé : garde ce qui lui est passé (`window.__shared`). */
async function stubNativeShare(page: Page) {
  await page.addInitScript(() => {
    const target = window as unknown as { __shared: unknown[] };
    target.__shared = [];
    Object.defineProperty(navigator, "share", {
      configurable: true,
      value: (data: unknown) => {
        target.__shared.push(data);
        return Promise.resolve();
      },
    });
  });
}

const ui = {
  whatsApp: (page: Page, locale: Locale = "fr") =>
    page.getByRole("link", { name: TEXT[locale].shareWhatsApp, exact: true }),
  copy: (page: Page, locale: Locale = "fr") =>
    page.getByRole("button", { name: TEXT[locale].copy, exact: true }),
  copied: (page: Page, locale: Locale = "fr") =>
    page.getByRole("button", { name: TEXT[locale].copied, exact: true }),
  linkText: (page: Page) => page.locator("#pro-link-url"),
  openLink: (page: Page, locale: Locale = "fr") =>
    page.getByRole("link", { name: TEXT[locale].openLink, exact: true }),
  home: (page: Page, locale: Locale = "fr") =>
    page.getByRole("link", { name: TEXT[locale].homeLink, exact: true }),
};

test.describe("P4 en français", () => {
  test("version unique : « Votre lien », cadre de l'espace, le lien complet, aucune mention de fuseau", async ({
    page,
    baseURL,
  }) => {
    const errors: string[] = [];
    page.on("pageerror", (error) => errors.push(error.message));
    const { link } = await openLink(page, { baseURL });
    const t = TEXT.fr;
    await expect(page).toHaveTitle("Votre lien · Rendo");
    await expect(page.locator("[data-theme]")).toHaveAttribute("data-theme", "clay");
    await expect(page.getByRole("heading", { level: 1, name: t.title, exact: true })).toBeVisible();
    // Ni bandeau d'étape, ni focus forcé sur le titre (ticket 011-b, CA4).
    await expect(page.getByText(/sur 3|sur 2/)).toHaveCount(0);
    await expect(page.getByRole("heading", { level: 1 })).not.toBeFocused();
    await expect(ui.home(page)).toBeVisible();
    // « Se déconnecter » n'est plus que dans les Réglages (ticket 020, décision 50).
    await expect(page.getByRole("button", { name: /Se déconnecter/ })).toHaveCount(0);
    await expect(page.getByText(t.intro)).toBeVisible();
    await expect(page.getByText(t.linkLabel, { exact: true })).toBeVisible();
    // À l'écran sans « http(s):// » (CA3 : adresse du site lue dans l'environnement, jamais en dur).
    await expect(ui.linkText(page)).toHaveText(link.replace(/^https?:\/\//, ""));
    await expect(ui.linkText(page).locator("bdi")).toHaveAttribute("dir", "ltr");
    // Message préparé : exactement celui qui part, le lien complet en dernier.
    await expect(page.getByText(t.prepared)).toHaveText(`${t.prepared} ${t.message(link)}`);
    await expect(page.getByText(t.tip)).toBeVisible();
    await expect(page.getByText(t.noSlots)).toHaveCount(0);
    await expect(page.locator("main")).not.toContainText(/GMT|heure du Maroc|fuseau/i);
    expect(errors).toEqual([]);
  });

  test("« Partager sur WhatsApp » : wa.me avec le message prérempli, dans un nouvel onglet, annoncé", async ({
    page,
    baseURL,
  }) => {
    const { link } = await openLink(page, { baseURL });
    const whatsApp = ui.whatsApp(page);
    await expect(whatsApp).toHaveAttribute("target", "_blank");
    await expect(whatsApp).toHaveAttribute("rel", /noopener/);
    await expect(whatsApp).toHaveAccessibleDescription(TEXT.fr.hint);
    const href = new URL((await whatsApp.getAttribute("href"))!);
    expect(href.origin + href.pathname).toBe("https://wa.me/");
    expect(href.searchParams.get("text")).toBe(TEXT.fr.message(link));
  });

  test("le lien mène à la page de réservation du professionnel (C1)", async ({ page, baseURL }) => {
    const { link } = await openLink(page, { baseURL, slug: `e2e-c1-${randomUUID().slice(0, 8)}` });
    // Le lien partagé (lu dans le bouton WhatsApp), pas celui calculé par le test (renforcé par la QA).
    const href = new URL((await ui.whatsApp(page).getAttribute("href"))!);
    const shared = href.searchParams.get("text")!.split(" ").at(-1)!;
    expect(shared).toBe(link);
    const response = await page.goto(shared);
    expect(response?.status()).toBe(200);
  });

  test("« Copier le lien » : l'adresse complète copiée, « Lien copié » annoncé, puis retour au geste suivant", async ({
    page,
    baseURL,
  }) => {
    await stubClipboard(page, "accept");
    const { link } = await openLink(page, { baseURL });
    await ui.copy(page).click();
    await expect(ui.copied(page)).toBeVisible();
    await expect(page.getByRole("status").filter({ hasText: TEXT.fr.copied })).toHaveText(TEXT.fr.copied);
    expect(await page.evaluate(() => (window as unknown as { __copied: string[] }).__copied)).toEqual([link]);
    // Geste suivant : le bouton redevient « Copier le lien », l'annonce s'efface.
    await page.getByText(TEXT.fr.tip).click();
    await expect(ui.copy(page)).toBeVisible();
    await expect(page.getByRole("status").filter({ hasText: TEXT.fr.copied })).toHaveCount(0);
  });

  test("copie refusée par le navigateur : message, et le lien complet sélectionné en entier", async ({
    page,
    baseURL,
  }) => {
    await stubClipboard(page, "refuse");
    const { link } = await openLink(page, { baseURL });
    await ui.copy(page).click();
    await expect(page.getByRole("alert").filter({ hasText: TEXT.fr.copyFailed })).toBeVisible();
    await expect(ui.linkText(page)).toHaveText(link);
    await expect(ui.linkText(page)).toBeFocused();
    expect(await page.evaluate(() => window.getSelection()?.toString())).toBe(link);
    await expect(ui.copied(page)).toHaveCount(0);
  });

  test("sans créneaux : information et lien vers P3 ; le partage reste possible", async ({
    page,
    baseURL,
  }) => {
    await openLink(page, { baseURL, hasSlots: false });
    await expect(page.getByText(TEXT.fr.noSlots)).toBeVisible();
    await expect(ui.whatsApp(page)).toBeVisible();
    await expect(ui.copy(page)).toBeVisible();
    await page.getByRole("link", { name: TEXT.fr.addSlots }).click();
    await expect(page).toHaveURL(/\/pro\/creneaux$/);
  });

  test("`?depuis=creneaux` est ignoré : même page que /pro/lien, sans étape, coche ni « Aller à votre agenda »", async ({
    page,
    baseURL,
  }) => {
    const errors: string[] = [];
    page.on("pageerror", (error) => errors.push(error.message));
    const { link } = await openLink(page, { baseURL, path: OLD_FIRST_VISIT_PATH });
    // Ni redirection ni réécriture de l'adresse (ticket 011-b, CA5).
    await expect(page).toHaveURL(/\/pro\/lien\?depuis=creneaux$/);
    await expect(page).toHaveTitle("Votre lien · Rendo");
    await expect(page.getByRole("heading", { level: 1, name: TEXT.fr.title, exact: true })).toBeVisible();
    await expect(page.getByRole("heading", { level: 1 })).not.toBeFocused();
    await expect(page.getByText(/Étape \d sur \d/)).toHaveCount(0);
    await expect(page.getByText("Votre lien est prêt")).toHaveCount(0);
    await expect(page.getByText("Aller à votre agenda")).toHaveCount(0);
    await expect(page.locator("header ol")).toHaveCount(0);
    await expect(ui.home(page)).toBeVisible();
    await expect(ui.linkText(page)).toHaveText(link.replace(/^https?:\/\//, ""));
    await expect(ui.whatsApp(page)).toBeVisible();
    expect(errors).toEqual([]);
  });

  test("depuis l'agenda : le bouton ouvre P4, puis « Rendo » ramène à l'agenda", async ({
    page,
    baseURL,
  }) => {
    const { link } = await openLink(page, { baseURL, path: AGENDA_PATH });
    await expect(page.getByRole("heading", { level: 1, name: TEXT.fr.agendaTitle })).toBeVisible();
    await expect(page.getByText(TEXT.fr.linkHint)).toBeVisible();
    await expect(ui.openLink(page)).toHaveAttribute("href", LINK_PATH);
    await ui.openLink(page).click();
    await expect(page).toHaveURL(/\/pro\/lien$/);
    await expect(ui.linkText(page)).toHaveText(link.replace(/^https?:\/\//, ""));
    await ui.home(page).click();
    await expect(page).toHaveURL(/\/pro$/);
    await expect(page.getByRole("heading", { level: 1, name: TEXT.fr.agendaTitle })).toBeVisible();
  });

  test("« Partager autrement » : sur téléphone seulement, avec le même message", async ({
    page,
    baseURL,
    isMobile,
  }) => {
    await stubNativeShare(page);
    const { link } = await openLink(page, { baseURL });
    const shareOther = page.getByRole("button", { name: TEXT.fr.shareOther });
    if (!isMobile) {
      // Ordinateur : jamais, même si le navigateur sait partager.
      await expect(ui.whatsApp(page)).toBeVisible();
      await expect(shareOther).toHaveCount(0);
      return;
    }
    await shareOther.click();
    expect(await page.evaluate(() => (window as unknown as { __shared: unknown[] }).__shared)).toEqual([
      { text: TEXT.fr.message(link) },
    ]);
  });

  test("sans partage du téléphone : pas de « Partager autrement »", async ({ page, baseURL }) => {
    await page.addInitScript(() => {
      Object.defineProperty(navigator, "share", { configurable: true, value: undefined });
    });
    await openLink(page, { baseURL });
    await expect(ui.whatsApp(page)).toBeVisible();
    await expect(page.getByRole("button", { name: TEXT.fr.shareOther })).toHaveCount(0);
  });

  test("téléphone : les deux boutons dans la barre du bas, après le lien dans l'ordre du code", async ({
    page,
    baseURL,
    isMobile,
  }) => {
    test.skip(!isMobile, "barre du bas : sur téléphone");
    await openLink(page, { baseURL });
    const viewportHeight = page.viewportSize()!.height;
    const copyBottom = async () => {
      const box = (await ui.copy(page).boundingBox())!;
      return box.y + box.height;
    };
    // La barre n'est fixée qu'une fois les scripts chargés (le serveur ne connaît pas la hauteur de l'écran) :
    // attendre, sinon le test échoue quand la machine est chargée (vu par la QA dans WebKit).
    // Depuis le ticket 016-a, la barre des onglets du menu occupe le bas : la barre de P4 se pose juste au-dessus.
    const menuBox = await page.locator("nav.sticky").boundingBox();
    const barBottom = menuBox ? menuBox.y : viewportHeight;
    await expect.poll(copyBottom).toBeGreaterThan(barBottom - 40);
    expect(await copyBottom()).toBeLessThanOrEqual(barBottom + 1);
    // Ordre de lecture : lien, WhatsApp, copier, message préparé, agenda.
    const order = await page.evaluate(() => {
      const nodes = [
        document.querySelector("#pro-link-url"),
        document.querySelector("main a[href^='https://wa.me/']"),
        document.querySelector("main button"),
        [...document.querySelectorAll("main p")].find((p) => p.textContent?.startsWith("Message préparé")),
      ];
      return nodes.every(
        (node, index) =>
          index === 0 ||
          (nodes[index - 1]!.compareDocumentPosition(node!) & Node.DOCUMENT_POSITION_FOLLOWING) > 0,
      );
    });
    expect(order).toBe(true);
  });

  test("hors ligne : message ; la copie marche encore", async ({ page, context, baseURL }) => {
    await stubClipboard(page, "accept");
    const { link } = await openLink(page, { baseURL });
    await context.setOffline(true);
    await expect(page.getByText(TEXT.fr.offline)).toBeVisible();
    await ui.copy(page).click();
    await expect(ui.copied(page)).toBeVisible();
    expect(await page.evaluate(() => (window as unknown as { __copied: string[] }).__copied)).toEqual([link]);
    await context.setOffline(false);
    await expect(page.getByText(TEXT.fr.offline)).toHaveCount(0);
  });

  test("au clavier seul : « Rendo », le menu, « Se déconnecter », « Partager sur WhatsApp », « Copier le lien » (Entrée), puis retour à l'agenda", async ({
    page,
    baseURL,
    isMobile,
    browserName,
  }) => {
    test.skip(isMobile, "clavier : sur ordinateur");
    test.skip(browserName === "webkit", "Safari ne donne pas le focus aux liens par Tab sans réglage");
    await stubClipboard(page, "accept");
    await openLink(page, { baseURL });
    await expect(ui.whatsApp(page)).toBeVisible();
    await page.keyboard.press("Tab");
    await expect(ui.home(page)).toBeFocused();
    // Menu de côté de l'espace (ticket 016-a) : « Agenda », « Clients » (ticket 019), puis « Votre lien ».
    await page.keyboard.press("Tab");
    await page.keyboard.press("Tab");
    await page.keyboard.press("Tab");
    await expect(page.getByRole("link", { name: "Votre lien", exact: true })).toBeFocused();
    await page.keyboard.press("Tab");
    await expect(page.getByRole("link", { name: TEXT.fr.navSettings, exact: true })).toBeFocused();
    // Nom en bas du menu de côté, vers « Votre compte » (ticket 034).
    await page.keyboard.press("Tab");
    await expect(page.getByRole("link", { name: /, votre compte$/ })).toBeFocused();
    await page.keyboard.press("Tab");
    await expect(ui.whatsApp(page)).toBeFocused();
    await page.keyboard.press("Tab");
    await expect(ui.copy(page)).toBeFocused();
    await page.keyboard.press("Enter");
    await expect(ui.copied(page)).toBeFocused();
    // Retour à l'agenda par « Rendo », validé au clavier.
    await ui.home(page).focus();
    await page.keyboard.press("Enter");
    await expect(page).toHaveURL(/\/pro$/);
  });

  test("copie sans presse-papiers moderne (page sans https) : copiée par sélection, le focus reste sur le bouton", async ({
    page,
    baseURL,
  }) => {
    // Ajouté par la QA (15/12/2026) : l'ancienne méthode passe par un champ caché qui prenait le focus.
    await page.addInitScript(() => {
      const target = window as unknown as { __copied: string[] };
      target.__copied = [];
      Object.defineProperty(navigator, "clipboard", { configurable: true, value: undefined });
      document.execCommand = () => {
        const field = document.activeElement as HTMLTextAreaElement;
        target.__copied.push(field.value.slice(field.selectionStart, field.selectionEnd));
        return true;
      };
    });
    const { link } = await openLink(page, { baseURL });
    await ui.copy(page).focus();
    await page.keyboard.press("Enter");
    await expect(ui.copied(page)).toBeFocused();
    expect(await page.evaluate(() => (window as unknown as { __copied: string[] }).__copied)).toEqual([link]);
  });

  test("cloisonnement : chaque professionnel ne voit que son lien et ses créneaux", async ({
    page,
    browser,
    baseURL,
  }) => {
    // Ajouté par la QA (15/12/2026) : A a une plage, B aucune ; B ne voit ni le lien ni les créneaux de A.
    const other = await browser.newContext({ baseURL });
    const otherPage = await other.newPage();
    await useOwnClientIp(otherPage);
    const first = await openLink(otherPage, { baseURL, hasSlots: true });
    await other.close();
    const second = await openLink(page, { baseURL, hasSlots: false });
    expect(second.link).not.toBe(first.link);
    await expect(ui.linkText(page)).toHaveText(second.link.replace(/^https?:\/\//, ""));
    await expect(page.locator("main")).not.toContainText(first.link.replace(/^https?:\/\//, ""));
    await expect(page.getByText(TEXT.fr.noSlots)).toBeVisible();
  });

  test("garde : sans session, P1 ; profil incomplet, P2", async ({ page }) => {
    await page.goto(LINK_PATH);
    await expect(page).toHaveURL(/\/pro\/connexion$/);
    const email = await signIn(page);
    createProfessionalProfile(email, "CLAY", `e2e-${randomUUID()}`, null);
    await page.goto(OLD_FIRST_VISIT_PATH);
    await expect(page).toHaveURL(/\/pro\/profil$/);
  });
});

test.describe("P4 en arabe", () => {
  test("textes, lien de gauche à droite, message prérempli en arabe", async ({ page, baseURL }) => {
    const { link } = await openLink(page, { baseURL, locale: "ar" });
    const t = TEXT.ar;
    await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
    await expect(page).toHaveTitle("رابطكم · Rendo");
    await expect(page.getByRole("heading", { level: 1, name: t.title, exact: true })).toBeVisible();
    await expect(page.getByText(/من \d/)).toHaveCount(0);
    await expect(ui.home(page, "ar")).toBeVisible();
    await expect(page.getByText(t.intro)).toBeVisible();
    await expect(page.getByText(t.linkLabel, { exact: true })).toBeVisible();
    await expect(ui.linkText(page)).toHaveText(link.replace(/^https?:\/\//, ""));
    await expect(ui.linkText(page).locator("bdi")).toHaveAttribute("dir", "ltr");
    await expect(ui.whatsApp(page, "ar")).toHaveAccessibleDescription(t.hint);
    const href = new URL((await ui.whatsApp(page, "ar").getAttribute("href"))!);
    expect(href.searchParams.get("text")).toBe(t.message(link));
    await expect(page.getByText(t.prepared)).toHaveText(`${t.prepared} ${t.message(link)}`);
    await expect(ui.copy(page, "ar")).toBeVisible();
    await expect(page.getByText(t.tip)).toBeVisible();
    await expect(page.locator("main")).not.toContainText(/GMT|توقيت/);
  });

  test("copie, sans créneaux, hors ligne", async ({ page, context, baseURL }) => {
    await stubClipboard(page, "accept");
    await openLink(page, { baseURL, locale: "ar", hasSlots: false });
    const t = TEXT.ar;
    await expect(page.getByText(t.noSlots)).toBeVisible();
    await expect(page.getByRole("link", { name: t.addSlots })).toBeVisible();
    await ui.copy(page, "ar").click();
    await expect(ui.copied(page, "ar")).toBeVisible();
    await context.setOffline(true);
    await expect(page.getByText(t.offline)).toBeVisible();
    await context.setOffline(false);
  });
});

test.describe("P4 : message dans la langue du compte (ticket 045)", () => {
  const OG_LOCALE = { fr: "fr_MA", ar: "ar_MA" } as const;
  const cases: { ui: Locale; account: Locale }[] = [
    { ui: "ar", account: "fr" },
    { ui: "fr", account: "ar" },
  ];

  for (const { ui: uiLocale, account } of cases) {
    test(`interface ${uiLocale}, compte ${account} : écran en ${uiLocale}, message et aperçu en ${account}`, async ({
      page,
      baseURL,
      isMobile,
    }) => {
      await stubNativeShare(page);
      const slug = `e2e-${randomUUID()}`;
      const { link } = await openLink(page, { baseURL, locale: uiLocale, accountLocale: account, slug });
      const shown = TEXT[uiLocale];
      const message = TEXT[account].message(link);
      // CA2 : l'écran reste dans la langue de l'interface.
      await expect(page.locator("html")).toHaveAttribute("lang", uiLocale);
      await expect(page.getByRole("heading", { level: 1, name: shown.title, exact: true })).toBeVisible();
      await expect(page.getByText(shown.intro)).toBeVisible();
      await expect(ui.copy(page, uiLocale)).toBeVisible();
      // CA1 : bouton WhatsApp et message préparé dans la langue du compte, isolé dans sa langue et son sens.
      const href = new URL((await ui.whatsApp(page, uiLocale).getAttribute("href"))!);
      expect(href.searchParams.get("text")).toBe(message);
      await expect(page.getByText(shown.prepared)).toHaveText(`${shown.prepared} ${message}`);
      const preparedText = page.locator("q > bdi");
      await expect(preparedText).toHaveAttribute("lang", account);
      await expect(preparedText).toHaveAttribute("dir", account === "ar" ? "rtl" : "ltr");
      await expect(preparedText).toHaveText(message);
      // « Partager autrement » (téléphone seulement) : le même message.
      if (isMobile) {
        await page.getByRole("button", { name: shown.shareOther }).click();
        expect(await page.evaluate(() => (window as unknown as { __shared: unknown[] }).__shared)).toEqual([
          { text: message },
        ]);
      }
      // CA3 : l'aperçu du lien collé dans WhatsApp est dans la même langue que le message.
      const response = await page.request.get(`/${slug}`, {
        headers: { "User-Agent": "WhatsApp/2.23.20.0 A" },
      });
      expect(await response.text()).toContain(`<meta property="og:locale" content="${OG_LOCALE[account]}"`);
    });
  }
});

test.describe("P4 dans les trois thèmes", () => {
  for (const theme of ["CLAY", "NIGHT_SAFFRON", "INK"] as const) {
    test(`${theme} : axe sans violation bloquante, fr et ar, P4 sans créneaux, copie refusée, ancienne adresse, agenda`, async ({
      page,
      baseURL,
    }) => {
      await stubClipboard(page, "refuse");
      for (const locale of ["fr", "ar"] as const) {
        await page.context().clearCookies();
        await openLink(page, { baseURL, theme, locale, hasSlots: false });
        await expect(page.locator("[data-theme]")).toHaveAttribute(
          "data-theme",
          { CLAY: "clay", NIGHT_SAFFRON: "night-saffron", INK: "ink" }[theme],
        );
        expect(await blockingAxeViolations(page), `${theme} ${locale}`).toEqual([]);
        await ui.copy(page, locale).click();
        await expect(page.getByRole("alert").filter({ hasText: TEXT[locale].copyFailed })).toBeVisible();
        expect(await blockingAxeViolations(page), `${theme} ${locale} copie refusée`).toEqual([]);
        await page.goto(OLD_FIRST_VISIT_PATH);
        await expect(ui.whatsApp(page, locale)).toBeVisible();
        expect(await blockingAxeViolations(page), `${theme} ${locale} ?depuis=creneaux`).toEqual([]);
        await page.goto(AGENDA_PATH);
        await expect(ui.openLink(page, locale)).toBeVisible();
        expect(await blockingAxeViolations(page), `${theme} ${locale} agenda`).toEqual([]);
      }
    });
  }
});

test.describe("P4, petit écran et police agrandie", () => {
  test("320 px et texte à 200 % (Nuit et safran), lien très long : rien ne déborde, lien entier", async ({
    page,
    baseURL,
  }) => {
    for (const locale of ["fr", "ar"] as const) {
      await page.context().clearCookies();
      await page.setViewportSize({ width: 320, height: 640 });
      // Lien de 80 caractères ou plus une fois écrit (maquette P4, critère 8).
      const slug = `e2e-centre-de-soutien-scolaire-les-jardins-de-la-reussite-${randomUUID().slice(0, 8)}`;
      const { link } = await openLink(page, { baseURL, theme: "NIGHT_SAFFRON", locale, slug });
      await page.addStyleTag({ content: "html { font-size: 200% !important; }" });
      expect(link.replace(/^https?:\/\//, "").length).toBeGreaterThanOrEqual(80);
      await expect(ui.linkText(page)).toHaveText(link.replace(/^https?:\/\//, ""));
      expect(await horizontalOverflow(page), locale).toBeLessThanOrEqual(0);
      const isClipped = await ui
        .linkText(page)
        .evaluate(
          (element) =>
            element.scrollWidth > element.clientWidth ||
            getComputedStyle(element).textOverflow === "ellipsis",
        );
      expect(isClipped, locale).toBe(false);
      const whatsApp = ui.whatsApp(page, locale);
      await whatsApp.scrollIntoViewIfNeeded();
      await expect(whatsApp).toBeInViewport();
      // Barre non fixée (moins de 30 em de haut) : les boutons suivent le lien.
      const linkBox = (await ui.linkText(page).boundingBox())!;
      const whatsAppBox = (await whatsApp.boundingBox())!;
      expect(whatsAppBox.y, locale).toBeGreaterThan(linkBox.y);
    }
  });
});

test.describe("agenda : bouton « Votre lien de réservation » (ticket 011-b)", () => {
  for (const locale of ["fr", "ar"] as const) {
    test(`${locale} : texte, bouton principal, taille, ordre de lecture, aucune mention de fuseau`, async ({
      page,
      baseURL,
      isMobile,
    }) => {
      const t = TEXT[locale];
      await openLink(page, { baseURL, locale, path: AGENDA_PATH });
      await expect(page.getByRole("heading", { level: 1, name: t.agendaTitle })).toBeVisible();
      await expect(page.getByText(t.linkHint)).toBeVisible();
      const button = ui.openLink(page, locale);
      await expect(button).toBeVisible();
      await expect(button).toHaveAttribute("href", LINK_PATH);
      // Seule action principale : un seul bouton plein (couleur principale du thème) sur l'écran.
      await expect(page.locator("main .bg-primary")).toHaveCount(1);
      await expect(button).toHaveClass(/\bbg-primary\b/);
      const box = (await button.boundingBox())!;
      expect(box.height).toBeGreaterThanOrEqual(48);
      const mainBox = (await page.locator("main").boundingBox())!;
      if (isMobile) {
        // Téléphone : pleine largeur de la carte « agenda vide » (ticket 016-a), dans le fil de la page.
        const cardWidth = await button.evaluate((element) => {
          const card = element.parentElement!;
          const style = getComputedStyle(card);
          return card.clientWidth - parseFloat(style.paddingLeft) - parseFloat(style.paddingRight);
        });
        expect(box.width).toBeGreaterThan(cardWidth - 2);
        expect(await button.evaluate((element) => getComputedStyle(element).position)).toBe("static");
      } else {
        // Ordinateur : largeur de son texte.
        expect(box.width).toBeLessThan(mainBox.width / 2);
      }
      // Ordre de lecture : « Rendo », le menu (« Se déconnecter » n'est plus que dans les Réglages, ticket 020),
      // titre, texte de la carte « agenda vide », bouton.
      const order = await page.evaluate(
        ([homeLink, hint, openLink]) => {
          const nodes = [
            document.querySelector(`a[aria-label="${homeLink}"]`),
            document.querySelector("header nav, header details"),
            document.querySelector("main h1"),
            [...document.querySelectorAll("main p")].find((p) => p.textContent === hint),
            [...document.querySelectorAll("main a")].find((a) => a.textContent === openLink),
          ];
          return nodes.every(
            (node, index) =>
              node != null &&
              (index === 0 ||
                (nodes[index - 1]!.compareDocumentPosition(node) & Node.DOCUMENT_POSITION_FOLLOWING) > 0),
          );
        },
        [t.homeLink, t.linkHint, t.openLink],
      );
      expect(order).toBe(true);
      await expect(page.locator("body")).not.toContainText(/GMT|heure du Maroc|fuseau|توقيت/i);
    });

    test(`${locale} : au clavier, Tab jusqu'au bouton puis Entrée ouvre P4`, async ({
      page,
      baseURL,
      isMobile,
      browserName,
    }) => {
      test.skip(isMobile, "clavier : sur ordinateur");
      test.skip(browserName === "webkit", "Safari ne donne pas le focus aux liens par Tab sans réglage");
      await openLink(page, { baseURL, locale, path: AGENDA_PATH });
      await expect(ui.openLink(page, locale)).toBeVisible();
      await page.keyboard.press("Tab");
      await expect(ui.home(page, locale)).toBeFocused();
      // Puis le menu de côté (Agenda, Clients, Votre lien, Réglages), le sélecteur Jour / Semaine / Mois (ticket 016-c),
      // « Aujourd'hui » et les deux flèches (ticket 016-a), puis le bouton de la carte de l'agenda vide. Le nom en
      // bas du menu de côté, vers « Votre compte » (ticket 034), s'ajoute après « Réglages ».
      for (let index = 0; index < 4; index += 1) await page.keyboard.press("Tab");
      await expect(page.getByRole("link", { name: TEXT[locale].navSettings, exact: true })).toBeFocused();
      for (let index = 0; index < 8; index += 1) await page.keyboard.press("Tab");
      await expect(ui.openLink(page, locale)).toBeFocused();
      await page.keyboard.press("Enter");
      await expect(page).toHaveURL(/\/pro\/lien$/);
      await expect(
        page.getByRole("heading", { level: 1, name: TEXT[locale].title, exact: true }),
      ).toBeVisible();
    });

    test(`${locale} : 320 px et texte à 200 % (Nuit et safran) : rien ne déborde, le bouton n'est pas coupé`, async ({
      page,
      baseURL,
    }) => {
      await page.setViewportSize({ width: 320, height: 640 });
      await openLink(page, { baseURL, theme: "NIGHT_SAFFRON", locale, path: AGENDA_PATH });
      await page.addStyleTag({ content: "html { font-size: 200% !important; }" });
      const button = ui.openLink(page, locale);
      await expect(button).toBeVisible();
      expect(await horizontalOverflow(page), locale).toBeLessThanOrEqual(0);
      const isClipped = await button.evaluate(
        (element) =>
          element.scrollWidth > element.clientWidth || getComputedStyle(element).textOverflow === "ellipsis",
      );
      expect(isClipped, locale).toBe(false);
      await expect(button).toHaveText(TEXT[locale].openLink);
    });
  }
});

test.describe("P4 sans JavaScript", () => {
  test.use({ javaScriptEnabled: false });

  test("le lien et « Partager sur WhatsApp » marchent ; les boutons suivent le lien", async ({
    page,
    baseURL,
  }) => {
    const slug = `e2e-${randomUUID()}`;
    const email = uniqueEmail();
    // Connexion sans JavaScript impossible à mener ici simplement : session ouverte avec JavaScript, puis coupé.
    const browser = page.context().browser()!;
    const withScripts = await browser.newContext({ baseURL });
    const scriptPage = await withScripts.newPage();
    await useOwnClientIp(scriptPage);
    await signIn(scriptPage, email);
    createProfessionalProfile(email, "CLAY", slug);
    addWeeklyAvailability(email);
    await page.context().addCookies(await withScripts.cookies());
    await withScripts.close();

    await page.goto(LINK_PATH);
    const link = `${baseURL}/${slug}`;
    await expect(page.getByRole("heading", { level: 1, name: TEXT.fr.title, exact: true })).toBeVisible();
    await expect(ui.linkText(page)).toHaveText(link.replace(/^https?:\/\//, ""));
    const href = new URL((await ui.whatsApp(page).getAttribute("href"))!);
    expect(href.searchParams.get("text")).toBe(TEXT.fr.message(link));
    const linkBox = (await ui.linkText(page).boundingBox())!;
    const whatsAppBox = (await ui.whatsApp(page).boundingBox())!;
    const messageBox = (await page.getByText(TEXT.fr.prepared).boundingBox())!;
    expect(whatsAppBox.y).toBeGreaterThan(linkBox.y);
    expect(whatsAppBox.y).toBeLessThan(messageBox.y);

    // Agenda sans JavaScript (ticket 011-b) : le bouton est un simple lien, « Rendo » aussi.
    await ui.home(page).click();
    await expect(page).toHaveURL(/\/pro$/);
    await ui.openLink(page).click();
    await expect(page).toHaveURL(/\/pro\/lien$/);
    await expect(ui.linkText(page)).toHaveText(link.replace(/^https?:\/\//, ""));
  });
});

test.describe("prêt en deux minutes (CA5, garde-fou automatique)", () => {
  // Parcours complet par l'écran, comme un nouveau professionnel : P1 (code e-mail), P2, P3 (une proposition
  // prête cochée), l'agenda et son bouton, P4 (ticket 011-b). Le chronométrage à la main reste à faire sur la
  // recette (ticket 011, CA5 ; ticket 011-b, CA10).
  const FLOW = {
    fr: {
      emailLabel: "Votre adresse e-mail",
      sendCode: "Recevoir un code par e-mail",
      codeLabel: "Code à 6 chiffres",
      validate: "Continuer",
      nameLabel: "Votre nom",
      phoneLabel: "Votre numéro WhatsApp",
      continue: "Continuer",
      preset: "En semaine, en journée",
      save: "Enregistrer",
    },
    ar: {
      emailLabel: "بريدكم الإلكتروني",
      sendCode: "تلقي رمز عبر البريد الإلكتروني",
      codeLabel: "الرمز المكوّن من 6 أرقام",
      validate: "متابعة",
      nameLabel: "اسمكم",
      phoneLabel: "رقمكم على واتساب",
      continue: "متابعة",
      preset: "أيام الأسبوع، خلال النهار",
      save: "حفظ",
    },
  } as const;

  for (const locale of ["fr", "ar"] as const) {
    test(`${locale} : P1 → P2 → P3 → agenda → P4 sans erreur`, async ({ page, baseURL }) => {
      const errors: string[] = [];
      page.on("pageerror", (error) => errors.push(error.message));
      const f = FLOW[locale];
      if (locale === "ar") {
        await page.context().addCookies([{ name: "NEXT_LOCALE", value: "ar", url: baseURL! }]);
      }
      const startedAt = Date.now();
      const email = uniqueEmail();
      await page.goto(LOGIN_PATH);
      await requestCode(page, email, f.sendCode);
      await page.getByLabel(f.codeLabel).fill(await readLoginCode(email));
      await page.getByRole("button", { name: f.validate }).click();
      await expect(page).toHaveURL(/\/pro\/profil$/);

      const word =
        randomUUID()
          .replace(/[^a-f]/g, "")
          .slice(0, 8) || "abc";
      await page.getByLabel(f.nameLabel, { exact: true }).fill(`Nadia ${word}`);
      await page.getByLabel(f.phoneLabel).fill(`0${uniqueMobile().slice(4)}`);
      await page.getByRole("button", { name: f.continue }).click();
      await expect(page).toHaveURL(/\/pro\/creneaux$/);

      await page.getByRole("checkbox", { name: new RegExp(`^${f.preset}`) }).check();
      await page.getByRole("button", { name: f.save }).click();
      // Fin de l'inscription : l'agenda, avec le bouton du lien (ticket 011-b, décision 38).
      await expect(page).toHaveURL(/\/pro$/);
      await expect(page.getByRole("heading", { level: 1, name: TEXT[locale].agendaTitle })).toBeVisible();
      await expect(ui.openLink(page, locale)).toBeVisible();
      await ui.openLink(page, locale).click();
      await expect(page).toHaveURL(/\/pro\/lien$/);
      await expect(ui.linkText(page)).toContainText(`/nadia-${word}`);
      test.info().annotations.push({
        type: "durée du parcours automatique",
        description: `${Math.round((Date.now() - startedAt) / 1000)} s`,
      });
      expect(errors).toEqual([]);
    });
  }
});
