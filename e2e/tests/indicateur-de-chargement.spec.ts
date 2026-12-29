import { randomUUID } from "node:crypto";
import { type BrowserContext, expect, type Locator, type Page, type Route, test } from "@playwright/test";
import {
  addClientWithAppointments,
  addManyClients,
  addWeeklyAvailability,
  createProfessionalProfile,
  type ProfessionalTheme,
  readJson,
  setProfessionalTheme,
} from "./helpers/database";
import { blockingAxeViolations, signIn, useOwnClientIp } from "./helpers/pro-login";
import { layoutProblems } from "./support/page-checks";

// Ticket 046 : indicateur de chargement commun de l'espace du professionnel (maquette
// `indicateur-de-chargement.md`, direction A validée par le porteur le 2026-12-18). Réseau ralenti par Playwright :
// les réponses des écrans (requêtes RSC de Next.js, hors préchargement) sont retenues avant de partir au serveur.

const DAY_MS = 86_400_000;
const TEXT = {
  fr: { loading: "Chargement…", clients: "Clients", menu: "Menu", nav: "Menu principal" },
  ar: { loading: "جارٍ التحميل…", clients: "الزبائن", menu: "القائمة", nav: "القائمة الرئيسية" },
} as const;
const OFFLINE_FR = "Vous semblez hors ligne. Vérifiez votre connexion, puis réessayez.";

type Locale = keyof typeof TEXT;

/** Instant du jour `offset` à l'heure donnée (heure du Maroc = UTC). */
function at(offset: number, hour: number): Date {
  return new Date(Math.floor(Date.now() / DAY_MS) * DAY_MS + offset * DAY_MS + hour * 3_600_000);
}

const CLIENTS = [
  { name: "Imane Chraïbi", appointments: [{ startsAt: at(1, 18) }] },
  { name: "Youssef El Idrissi", appointments: [{ startsAt: at(2, 16) }, { startsAt: at(-7, 9) }] },
] as const;

/** Compte prêt dans ce thème et cette langue, avec deux clients (ou `manyClients` clients). */
async function prepare(
  page: Page,
  options: { theme?: ProfessionalTheme; locale?: Locale; baseURL?: string; manyClients?: number } = {},
): Promise<string> {
  await useOwnClientIp(page);
  const email = await signIn(page);
  createProfessionalProfile(email, options.theme ?? "CLAY", `e2e-046-${randomUUID().slice(0, 8)}`);
  if (options.manyClients) {
    addManyClients(email, options.manyClients, at(-1, 20));
  } else {
    for (const client of CLIENTS) {
      addClientWithAppointments(email, { name: client.name }, client.appointments);
    }
  }
  if (options.locale === "ar") {
    await page.context().addCookies([{ name: "NEXT_LOCALE", value: "ar", url: options.baseURL! }]);
  }
  return email;
}

function clientIdOf(email: string, name: string): string {
  return readJson<string>(
    `SELECT c."id" FROM "Client" c JOIN "Professional" p ON p."id" = c."professionalId" ` +
      `JOIN "User" u ON u."id" = p."userId" WHERE u."email" = '${email}' AND c."displayName" = '${name.replace(/'/g, "''")}'`,
  );
}

/**
 * Réseau lent : chaque écran demandé (requête RSC d'une navigation, pas un préchargement) attend `delayMs` avant
 * de partir. Rend la liste des adresses demandées (pour compter les navigations).
 */
async function slowDownScreens(page: Page, delayMs: number): Promise<string[]> {
  const requested: string[] = [];
  await page.route(
    (url) => url.pathname.startsWith("/pro"),
    async (route: Route) => {
      const headers = route.request().headers();
      if (headers["rsc"] === "1" && !headers["next-router-prefetch"]) {
        requested.push(new URL(route.request().url()).pathname);
        await new Promise((resolve) => setTimeout(resolve, delayMs));
      }
      // Page ou contexte fermés, réseau coupé : la requête retenue n'a plus d'importance.
      await route.continue().catch(() => undefined);
    },
  );
  return requested;
}

const bar = (page: Page) => page.getByTestId("nav-progress");
const trait = (page: Page) => bar(page).locator("[data-nav-progress-trait]");
const status = (page: Page) => page.locator("[data-nav-progress-status]");

/** JavaScript de la page prêt : les appuis passent par le routeur de Next.js (sinon, rechargement complet). */
async function waitForReady(page: Page) {
  await expect(status(page)).toHaveAttribute("data-ready", "");
}

/**
 * Note dans la page l'instant du premier appui et celui de l'apparition de la barre, et si elle est apparue
 * (`seen`), pour mesurer le délai sans le temps des échanges avec Playwright.
 */
async function watchBar(page: Page) {
  await page.evaluate(() => {
    const probe = { clickAt: -1, shownAt: -1, seen: false };
    (window as unknown as { barProbe: typeof probe }).barProbe = probe;
    // Phase de capture sur la fenêtre : l'instant est noté avant tout écouteur du produit, qui lance son délai de
    // 100 ms pendant le même clic. En remontée, il serait noté après, et le délai mesuré trop court (BUG-060).
    window.addEventListener(
      "click",
      () => {
        if (probe.clickAt < 0) probe.clickAt = performance.now();
      },
      { capture: true },
    );
    new MutationObserver(() => {
      if (!document.querySelector("[data-testid=nav-progress]") || probe.seen) return;
      probe.seen = true;
      probe.shownAt = performance.now();
    }).observe(document.body, { childList: true, subtree: true });
  });
}

async function readProbe(page: Page): Promise<{ clickAt: number; shownAt: number; seen: boolean }> {
  return page.evaluate(
    () => (window as unknown as { barProbe: { clickAt: number; shownAt: number; seen: boolean } }).barProbe,
  );
}

/** « #a63d1f » → « rgb(166, 61, 31) », comme le rend `getComputedStyle`. */
function rgbOf(hex: string): string {
  const value = hex.trim().replace("#", "");
  const [r, g, b] = [0, 2, 4].map((index) => parseInt(value.slice(index, index + 2), 16));
  return `rgb(${r}, ${g}, ${b})`;
}

/** Barre en haut de la fenêtre, sur toute la largeur, 4 px, aux couleurs du thème, cachée au lecteur d'écran. */
async function expectBarShape(page: Page) {
  await expect(bar(page)).toBeVisible();
  await expect(bar(page)).toHaveAttribute("aria-hidden", "true");
  const box = await bar(page).boundingBox();
  const width = await page.evaluate(() => document.documentElement.clientWidth);
  expect(box).toMatchObject({ x: 0, y: 0, height: 4 });
  expect(Math.round(box!.width)).toBeGreaterThanOrEqual(width);
  const colors = await page.evaluate(() => {
    const theme = document.querySelector("[data-theme]")!;
    const style = getComputedStyle(theme);
    const barElement = document.querySelector("[data-testid=nav-progress]")!;
    return {
      primary: style.getPropertyValue("--color-primary"),
      soft: style.getPropertyValue("--color-primary-soft"),
      rail: getComputedStyle(barElement).backgroundColor,
      trait: getComputedStyle(barElement.querySelector("[data-nav-progress-trait]")!).backgroundColor,
      focusable: barElement.querySelectorAll("a, button, input, [tabindex]").length,
    };
  });
  expect(colors.trait).toBe(rgbOf(colors.primary));
  expect(colors.rail).toBe(rgbOf(colors.soft));
  expect(colors.focusable).toBe(0);
}

/** Centre du trait, en fraction de la largeur, figé à 25 % de son passage (300 ms sur 1,2 s). */
async function traitCenterAtQuarter(page: Page): Promise<number> {
  return trait(page).evaluate((element) => {
    const [animation] = element.getAnimations();
    animation!.pause();
    animation!.currentTime = 300;
    const box = element.getBoundingClientRect();
    return (box.left + box.width / 2) / document.documentElement.clientWidth;
  });
}

/** Entrée du menu visible (de côté sur ordinateur, en bas sur téléphone). */
function menuEntry(page: Page, locale: Locale, name: string): Locator {
  return page.getByRole("navigation", { name: TEXT[locale].nav }).getByRole("link", { name }).first();
}

test.describe.configure({ timeout: 180_000 });

test.describe("indicateur de chargement (ticket 046)", () => {
  test("fr, P5 → P7 par le menu : barre entre 100 et 200 ms, écran d'avant intact, annonce après 1 s, axe", async ({
    page,
  }) => {
    await prepare(page);
    await page.goto("/pro");
    await waitForReady(page);
    await expect(status(page)).toBeEmpty();
    const requested = await slowDownScreens(page, 5_000);
    await watchBar(page);
    const title = page.getByRole("heading", { level: 1 });
    const titleBefore = await title.textContent();
    const titleBox = await title.boundingBox();

    await menuEntry(page, "fr", TEXT.fr.clients).click();
    await expectBarShape(page);
    const probe = await readProbe(page);
    const delay = probe.shownAt - probe.clickAt;
    expect(delay).toBeGreaterThanOrEqual(90);
    expect(delay).toBeLessThanOrEqual(200);
    // L'écran d'avant reste affiché, sans squelette, et la barre ne décale rien (CA2 ; maquette, CA 2).
    await expect(title).toHaveText(titleBefore!);
    expect(await title.boundingBox()).toEqual(titleBox);
    await expect(page.locator("main")).not.toHaveAttribute("aria-busy", "true");
    // Le trait part de la gauche en français.
    expect(await traitCenterAtQuarter(page)).toBeLessThan(0.5);
    // Annonce après une seconde, une seule zone (CA1 ; maquette, CA 6).
    await expect(page.locator("[data-nav-progress-status]")).toHaveCount(1);
    await expect(status(page)).toHaveText(TEXT.fr.loading);
    expect(await blockingAxeViolations(page)).toEqual([]);

    // Arrivée : nouvel écran, barre partie, annonce vidée.
    await expect(title).toHaveText("Vos clients", { timeout: 15_000 });
    await expect(bar(page)).toHaveCount(0);
    await expect(status(page)).toBeEmpty();
    expect(requested.filter((path) => path === "/pro/clients")).toHaveLength(1);
  });

  test("ar, P7 → P8 par une ligne : barre de droite à gauche, « جارٍ التحميل… », puis la fiche", async ({
    page,
    baseURL,
    isMobile,
  }) => {
    await prepare(page, { locale: "ar", baseURL });
    await page.goto("/pro/clients");
    await waitForReady(page);
    await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
    await slowDownScreens(page, 3_000);
    await page.locator("#p7-list [data-list-row]").first().click();
    await expectBarShape(page);
    expect(await traitCenterAtQuarter(page)).toBeGreaterThan(0.5);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("زبائنكم");
    await expect(page.locator("#p7-list [data-list-row]")).toHaveCount(2);
    await expect(status(page)).toHaveText(TEXT.ar.loading);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(CLIENTS[0].name, { timeout: 15_000 });
    await expect(bar(page)).toHaveCount(0);
    await expect(status(page)).toBeEmpty();

    // Téléphone : P8 → P7 par la flèche « Retour » de la barre du haut, même barre.
    if (isMobile) {
      await page.getByRole("link", { name: "العودة إلى زبائنكم" }).click();
      await expect(bar(page)).toBeVisible();
      await expect(page.getByRole("heading", { level: 1 })).toHaveText("زبائنكم", { timeout: 15_000 });
      await expect(bar(page)).toHaveCount(0);
    }
    // « Retour » du navigateur pendant l'attente : la barre disparaît, l'écran affiché reste.
    await page.goto("/pro/clients");
    await waitForReady(page);
    await page.locator("#p7-list [data-list-row]").first().click();
    await expect(bar(page)).toBeVisible();
    // `history.back()` plutôt que `page.goBack()` : WebKit annule parfois ce retour (« Navigation canceled by
    // policy check ») quand la navigation en attente de Next.js se termine au même moment, et `goBack` échoue alors
    // sans rapport avec la barre. On vérifie l'effet attendu : la barre disparaît.
    await page.evaluate(() => history.back());
    await expect(bar(page)).toHaveCount(0);
  });

  test("même ligne appuyée deux fois : une seule navigation ; autre ligne pendant l'attente : la dernière compte", async ({
    page,
  }) => {
    const email = await prepare(page);
    await page.goto("/pro/clients");
    await waitForReady(page);
    const requested = await slowDownScreens(page, 2_500);
    const rows = page.locator("#p7-list [data-list-row]");
    const firstId = clientIdOf(email, CLIENTS[0].name);

    await rows.first().click();
    await expect(bar(page)).toBeVisible();
    await rows.first().click();
    await rows.first().press("Enter");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(CLIENTS[0].name, { timeout: 15_000 });
    await expect(bar(page)).toHaveCount(0);
    expect(requested.filter((path) => path === `/pro/clients/${firstId}`)).toHaveLength(1);

    // Lien dont un script empêche la navigation (« Supprimer ce client » ouvre son encadré) : jamais de barre,
    // et un second appui rouvre l'encadré.
    await watchBar(page);
    const deleteTrigger = page.getByRole("link", { name: "Supprimer ce client", exact: true });
    await expect(deleteTrigger).toHaveAttribute("data-hydrated", "");
    await deleteTrigger.click();
    await expect(page.locator("[data-delete-confirm]")).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(page.locator("[data-delete-confirm]")).toHaveCount(0);
    await deleteTrigger.click();
    await expect(page.locator("[data-delete-confirm]")).toBeVisible();
    await page.waitForTimeout(500);
    expect((await readProbe(page)).seen).toBe(false);

    // Changement d'avis : la seconde ligne l'emporte.
    await page.goto("/pro/clients");
    await waitForReady(page);
    await rows.first().click();
    await expect(bar(page)).toBeVisible();
    await rows.nth(1).click();
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(CLIENTS[1].name, { timeout: 15_000 });
    await expect(bar(page)).toHaveCount(0);
    await expect(page).toHaveURL(new RegExp(`/pro/clients/${clientIdOf(email, CLIENTS[1].name)}$`));
  });

  test("P7 : « Voir plus de clients » garde la liste ; la recherche n'affiche pas la barre ; fiche introuvable en 404", async ({
    page,
  }) => {
    await prepare(page, { manyClients: 60 });
    await page.goto("/pro/clients");
    await waitForReady(page);
    await slowDownScreens(page, 2_000);
    const rows = page.locator("#p7-list [data-list-row]");
    await expect(rows).toHaveCount(50);

    // « Voir plus » : barre en haut, les 50 lignes restent (pas de squelette), puis 60.
    await page.getByRole("link", { name: "Voir plus de clients" }).click();
    await expect(bar(page)).toBeVisible();
    await expect(rows).toHaveCount(50);
    await expect(rows).toHaveCount(60, { timeout: 15_000 });
    await expect(bar(page)).toHaveCount(0);

    // Recherche : la liste se filtre sans barre ni squelette.
    await watchBar(page);
    await page.getByRole("searchbox", { name: "Chercher un client" }).pressSequentially("Client 005");
    await expect(page.locator("main [aria-live=polite]")).toHaveText("10 résultats", { timeout: 15_000 });
    await expect(rows).toHaveCount(10);
    expect((await readProbe(page)).seen).toBe(false);

    // Fiche introuvable : toujours 404 (CA2).
    const response = await page.goto(`/pro/clients/${randomUUID()}`);
    expect(response?.status()).toBe(404);
  });

  test("mouvement réduit : barre pleine et immobile", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await prepare(page);
    await page.goto("/pro");
    await waitForReady(page);
    await slowDownScreens(page, 2_500);
    await menuEntry(page, "fr", TEXT.fr.clients).click();
    await expectBarShape(page);
    const traitState = await trait(page).evaluate((element) => ({
      animations: element.getAnimations().length,
      width: element.getBoundingClientRect().width,
      left: element.getBoundingClientRect().left,
      page: document.documentElement.clientWidth,
    }));
    expect(traitState.animations).toBe(0);
    expect(traitState.left).toBe(0);
    expect(Math.round(traitState.width)).toBeGreaterThanOrEqual(traitState.page);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Vos clients", { timeout: 15_000 });
    await expect(bar(page)).toHaveCount(0);
  });

  test("coupure du réseau pendant l'attente : la barre disparaît, « Vous semblez hors ligne » s'affiche", async ({
    page,
    context,
  }) => {
    await prepare(page);
    await page.goto("/pro/clients");
    await waitForReady(page);
    await slowDownScreens(page, 8_000);
    await page.locator("#p7-list [data-list-row]").first().click();
    await expect(bar(page)).toBeVisible();
    await context.setOffline(true);
    await expect(bar(page)).toHaveCount(0);
    await expect(page.locator("main")).toContainText(OFFLINE_FR);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Vos clients");
    await context.setOffline(false);
  });

  test("P5 → P6 par une ligne de l'agenda (page entière rechargée) : la barre court sur l'agenda", async ({
    page,
  }) => {
    const email = await prepare(page);
    // Un rendez-vous dans quelques minutes, agenda ouvert sur son jour (`?date=`) et non sur aujourd'hui : après
    // 23 h 50, il tombe le lendemain et manquerait à l'affichage du jour (téléphone) (BUG-030, comme BUG-023).
    const startsAt = new Date(Date.now() + 10 * 60_000);
    addClientWithAppointments(email, { name: "Karim Tahiri" }, [{ startsAt }]);
    await page.goto(`/pro?date=${startsAt.toISOString().slice(0, 10)}`);
    await waitForReady(page);
    await page.route(
      (url) => url.pathname.startsWith("/pro/rendez-vous/"),
      async (route) => {
        if (route.request().resourceType() === "document") {
          await new Promise((resolve) => setTimeout(resolve, 2_500));
        }
        await route.continue().catch(() => undefined);
      },
    );
    // Pendant un chargement de page entière, Playwright n'interroge plus l'ancienne page : elle signale elle-même
    // l'apparition de la barre et de l'annonce.
    const signals: string[] = [];
    page.on("console", (message) => signals.push(message.text()));
    await page.evaluate(() => {
      new MutationObserver(() => {
        if (document.querySelector("[data-testid=nav-progress]")) console.log("046:bar");
        const text = document.querySelector("[data-nav-progress-status]")?.textContent;
        if (text) console.log(`046:status:${text}`);
      }).observe(document.body, { childList: true, subtree: true, characterData: true });
    });
    const row = page.locator("main a[href^='/pro/rendez-vous/']:visible").first();
    await expect(row).toBeVisible();
    // Appui lancé depuis la page : `click()` de Playwright attendrait l'arrivée de la nouvelle page.
    await row.evaluate((element: HTMLElement) => element.click());
    await expect.poll(() => signals.includes("046:bar")).toBe(true);
    await expect.poll(() => signals.includes(`046:status:${TEXT.fr.loading}`)).toBe(true);
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible({ timeout: 15_000 });
    await expect(page).toHaveURL(/\/pro\/rendez-vous\//);
    await expect(bar(page)).toHaveCount(0);
  });

  test("agenda : changement de période, la barre court puis part", async ({ page }) => {
    const email = await prepare(page);
    addWeeklyAvailability(email);
    await page.goto("/pro");
    await waitForReady(page);
    await page.route("**/api/pro/agenda**", async (route) => {
      await new Promise((resolve) => setTimeout(resolve, 1_500));
      await route.continue().catch(() => undefined);
    });
    await page
      .getByRole("link", { name: /^(Jour suivant|Semaine suivante|Mois suivant)$/ })
      .first()
      .click();
    await expect(bar(page)).toBeVisible();
    await expect(bar(page)).toHaveCount(0, { timeout: 15_000 });
    await expect(status(page)).toBeEmpty();
  });

  test("sans JavaScript : aucune barre dans la page, les liens du menu marchent", async ({
    browser,
    baseURL,
  }) => {
    const jsContext: BrowserContext = await browser.newContext({ baseURL });
    const jsPage = await jsContext.newPage();
    await prepare(jsPage);
    const context = await browser.newContext({ javaScriptEnabled: false, baseURL });
    await context.addCookies(await jsContext.cookies());
    const page = await context.newPage();
    await useOwnClientIp(page);
    await page.goto("/pro");
    await expect(bar(page)).toHaveCount(0);
    expect(await page.content()).not.toContain('nav-progress"');
    await expect(status(page)).toBeEmpty();
    await page.goto("/pro/lien");
    await menuEntry(page, "fr", TEXT.fr.clients).click();
    await expect(page).toHaveURL(/\/pro\/clients$/);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Vos clients");
    await expect(bar(page)).toHaveCount(0);
    await jsContext.close();
    await context.close();
  });

  for (const locale of ["fr", "ar"] as const) {
    test(`${locale} : 320 px et police à 200 %, trois thèmes : « Menu » se referme, barre de 4 px, axe`, async ({
      page,
      baseURL,
    }) => {
      const email = await prepare(page, { locale, baseURL });
      await page.setViewportSize({ width: 320, height: 640 });
      await slowDownScreens(page, 6_000);
      for (const theme of ["CLAY", "NIGHT_SAFFRON", "INK"] as const) {
        setProfessionalTheme(email, theme);
        await page.goto("/pro");
        await page.addStyleTag({ content: "html { font-size: 200% !important; }" });
        await waitForReady(page);
        const titleBefore = await page.getByRole("heading", { level: 1 }).textContent();
        await page.getByText(TEXT[locale].menu, { exact: true }).click();
        await page.getByRole("link", { name: TEXT[locale].clients }).first().click();
        await expect(page.locator("details")).not.toHaveAttribute("open", "");
        await expectBarShape(page);
        await expect(page.getByRole("heading", { level: 1 })).toHaveText(titleBefore!);
        expect(await layoutProblems(page)).toEqual([]);
        expect(await blockingAxeViolations(page)).toEqual([]);
        await expect(page).toHaveURL(/\/pro\/clients$/, { timeout: 15_000 });
        await expect(bar(page)).toHaveCount(0);
      }
    });
  }
});

// Cas ajoutés par la passe revue + QA du ticket 046 (2026-12-18).
test.describe("indicateur de chargement : cas limites (QA 046)", () => {
  test("« Voir plus » en bas d'une longue liste : la barre reste collée en haut de la fenêtre", async ({
    page,
  }) => {
    await prepare(page, { manyClients: 60 });
    await page.goto("/pro/clients");
    await waitForReady(page);
    await slowDownScreens(page, 3_000);
    const more = page.getByRole("link", { name: "Voir plus de clients" });
    await more.scrollIntoViewIfNeeded();
    expect(await page.evaluate(() => window.scrollY)).toBeGreaterThan(0);
    await more.click();
    await expectBarShape(page);
    await expect(page.locator("#p7-list [data-list-row]")).toHaveCount(60, { timeout: 15_000 });
    await expect(bar(page)).toHaveCount(0);
  });

  test("lien vers l'écran affiché (« Clients » depuis « Vos clients ») : aucune barre, aucune annonce", async ({
    page,
  }) => {
    await prepare(page);
    await page.goto("/pro/clients");
    await waitForReady(page);
    await slowDownScreens(page, 2_000);
    await watchBar(page);
    await menuEntry(page, "fr", TEXT.fr.clients).click();
    await page.waitForTimeout(1_500);
    expect((await readProbe(page)).seen).toBe(false);
    await expect(status(page)).toBeEmpty();
  });

  test("erreur du serveur pendant l'attente : la barre ne reste pas bloquée", async ({ page }) => {
    await prepare(page);
    await page.goto("/pro/clients");
    await waitForReady(page);
    await page.route(
      (url) => url.pathname.startsWith("/pro/clients/"),
      async (route: Route) => {
        const headers = route.request().headers();
        if (headers["rsc"] === "1" && !headers["next-router-prefetch"]) {
          await new Promise((resolve) => setTimeout(resolve, 1_000));
          await route.fulfill({ status: 500, body: "Erreur" }).catch(() => undefined);
          return;
        }
        await route.continue().catch(() => undefined);
      },
    );
    await page.locator("#p7-list [data-list-row]").first().click();
    await expect(bar(page)).toBeVisible();
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(CLIENTS[0].name, { timeout: 15_000 });
    await expect(bar(page)).toHaveCount(0);
    await expect(status(page)).toBeEmpty();
  });

  test("pages hors de l'espace du professionnel : ni barre ni zone d'annonce", async ({ page }) => {
    await useOwnClientIp(page);
    const email = await signIn(page);
    const slug = `e2e-046-qa-${randomUUID().slice(0, 8)}`;
    createProfessionalProfile(email, "CLAY", slug);
    for (const path of ["/", `/${slug}`]) {
      await page.goto(path);
      await expect(page.locator("h1").first()).toBeVisible();
      await expect(status(page)).toHaveCount(0);
      await expect(bar(page)).toHaveCount(0);
    }
  });
});
