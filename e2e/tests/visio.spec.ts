import { randomUUID } from "node:crypto";
import { type Browser, type BrowserContext, expect, type Page, test } from "@playwright/test";
import {
  addAppointments,
  addWeeklyAvailability,
  appointmentIdOf,
  createAccessLinkFor,
  createBookableProfessional,
  createManagedAppointment,
  createProfessionalProfile,
  type ProfessionalTheme,
  readJson,
} from "./helpers/database";
import { type MediaAnswer, mediaRequests, simulateMediaAnswer } from "./helpers/media";
import { signIn, useOwnClientIp } from "./helpers/pro-login";
import {
  blockingAxeViolations,
  expectSecurityHeaders,
  layoutProblems,
  singleThemeOf,
} from "./support/page-checks";

// Ticket 022-c : écran C5 « Visio » (maquette `c5-visio.md`, validée le 2026-12-17, décision 46) : entrée, salle à
// deux, caméra refusée. Tests `@video-on` : deuxième serveur (interrupteur `VIDEO_VISIBLE` allumé, serveur LiveKit
// local), Chromium avec caméra et micro simulés (`playwright.config.ts`). Les autres : premier serveur, visio cachée.

const NB = " ";

/** Textes exacts du ticket (packages/i18n/src/messages/<langue>/video.json). */
const TEXT = {
  fr: {
    pageTitle: (name: string) => `Visio · ${name}`,
    title: "Votre visio",
    titlePro: (name: string) => `Visio avec ${name}`,
    back: "Retour au rendez-vous",
    permissionHint: (name: string) =>
      `Votre navigateur va demander l'accès à la caméra et au micro. Acceptez pour que ${name} vous voie et vous entende.`,
    preview: "Votre image",
    you: "Vous",
    enter: "Entrer dans la visio",
    notRecorded: "La visio n'est jamais enregistrée.",
    roomTitle: (name: string) => `Visio avec ${name}`,
    controls: "Commandes de la visio",
    micOn: "Micro",
    micOff: "Micro coupé",
    cameraOn: "Caméra",
    cameraOff: "Caméra coupée",
    hangUp: "Raccrocher",
    otherImage: (name: string) => `Image de ${name}`,
    waitingForOther: (name: string) =>
      `En attente de ${name}. Restez sur cette page${NB}: la visio commence dès son arrivée.`,
    otherJoined: (name: string) => `${name} a rejoint la visio.`,
    otherLeft: (name: string) => `${name} n'est plus dans la visio. Vous pouvez attendre son retour ici.`,
    cameraDenied: (name: string) =>
      `La caméra n'est pas autorisée. Vous pouvez entrer sans caméra${NB}: ${name} vous entendra.`,
    audioOnly: "Entrer sans caméra",
    permissionsDenied: (name: string) =>
      `Le micro et la caméra ne sont pas autorisés. Sans micro, ${name} ne pourra pas vous entendre.`,
    howTo:
      "Pour changer cela, ouvrez les réglages du site dans votre navigateur (souvent l'icône juste à côté de l'adresse), puis réessayez.",
    enterAnyway: "Entrer quand même",
    leftTitle: "Vous avez quitté la visio",
    leftText: "Vous pouvez fermer cette page.",
    rejoin: "Revenir dans la visio",
    retry: "Réessayer",
    oneZone: "(heure du Maroc, GMT)",
    expiredTitle: "Ce lien n'est plus valable",
  },
  ar: {
    title: "موعدكم عبر الفيديو",
    enter: "الدخول إلى الفيديو",
    notRecorded: "لا تُسجَّل مكالمة الفيديو أبدًا.",
    preview: "صورتكم",
    controls: "أزرار مكالمة الفيديو",
    micOn: "الميكروفون",
    cameraOn: "الكاميرا",
    hangUp: "مغادرة",
    oneZone: "(بتوقيت المغرب، GMT)",
  },
} as const;

const PRO_NAME = "Nadia Tazi";
const MINUTE_MS = 60_000;

/** Rendez-vous en visio commencé il y a 5 minutes (fenêtre d'accès ouverte), lien `JOIN_VIDEO` du client. */
function prepareClientLink(options: { theme?: ProfessionalTheme; displayName?: string } = {}): string {
  const slug = `c5-${randomUUID().slice(0, 8)}`;
  createBookableProfessional({
    slug,
    displayName: options.displayName ?? PRO_NAME,
    theme: options.theme ?? "CLAY",
    ranges: [],
  });
  return createManagedAppointment({
    slug,
    startsAt: new Date(Date.now() - 5 * MINUTE_MS),
    mode: "VIDEO",
    purpose: "JOIN_VIDEO",
  });
}

async function newClientContext(
  browser: Browser,
  baseURL: string | undefined,
  answer: MediaAnswer,
  locale?: "fr" | "ar",
): Promise<{ context: BrowserContext; page: Page }> {
  const context = await browser.newContext({ baseURL });
  await simulateMediaAnswer(context, answer);
  if (locale) await context.addCookies([{ name: "NEXT_LOCALE", value: locale, url: baseURL! }]);
  const page = await context.newPage();
  await useOwnClientIp(page);
  return { context, page };
}

test.describe("visio cachée (interrupteur VIDEO_VISIBLE éteint, défaut)", () => {
  test("/visio/{jeton} répond « introuvable » et la route d'entrée refuse", async ({ page, request }) => {
    const token = prepareClientLink();
    const response = await page.goto(`/visio/${token}`);
    expect(response?.status()).toBe(404);
    await expect(page.getByRole("heading", { name: TEXT.fr.title })).toHaveCount(0);
    const entry = await request.post("/api/visio/entree", { data: { token } });
    expect(entry.status()).toBe(404);
    expect(await entry.json()).toEqual({ ok: false, reason: "NOT_FOUND" });
  });

  test("entrée du professionnel : « introuvable », même pour son propre rendez-vous en visio", async ({
    page,
  }) => {
    await useOwnClientIp(page);
    const email = await signIn(page);
    createProfessionalProfile(email, "CLAY", `e2e-${randomUUID()}`);
    addWeeklyAvailability(email);
    const name = "Client caché";
    addAppointments(email, [{ name, startsAt: new Date(Date.now() - 5 * MINUTE_MS), mode: "VIDEO" }]);
    const appointmentId = appointmentIdOf(email, name);
    const response = await page.goto(`/pro/rendez-vous/${appointmentId}/visio`);
    expect(response?.status()).toBe(404);
    await expect(page.getByRole("button", { name: TEXT.fr.enter })).toHaveCount(0);
    const entry = await page.request.post("/api/visio/entree", { data: { appointmentId } });
    expect(entry.status()).toBe(404);
    expect(await entry.json()).toEqual({ ok: false, reason: "NOT_FOUND" });
  });
});

test.describe("écran C5 : entrée et salle @video-on", () => {
  test.skip(({ browserName }) => browserName !== "chromium", "caméra et micro simulés : Chromium seulement");

  test("entrée du client : demande à l'arrivée, aperçu, bascules, une action principale (CA1)", async ({
    browser,
    baseURL,
  }) => {
    const token = prepareClientLink();
    const { context, page } = await newClientContext(browser, baseURL, "granted");
    await page.goto(`/visio/${token}`);
    await expect(page).toHaveTitle(TEXT.fr.pageTitle(PRO_NAME));
    await expect(page.getByRole("heading", { level: 1, name: TEXT.fr.title })).toBeVisible();
    await expect(page.getByText(TEXT.fr.oneZone)).toBeVisible();
    // Accès accordé : l'aperçu (en miroir), « Vous », les deux bascules allumées.
    await expect(page.getByRole("img", { name: TEXT.fr.preview })).toBeVisible();
    const mic = page.getByRole("button", { name: TEXT.fr.micOn, exact: true });
    const camera = page.getByRole("button", { name: TEXT.fr.cameraOn, exact: true });
    await expect(mic).toHaveAttribute("aria-pressed", "true");
    await expect(camera).toHaveAttribute("aria-pressed", "true");
    await expect(page.getByRole("button", { name: TEXT.fr.enter })).toBeEnabled();
    await expect(page.getByText(TEXT.fr.notRecorded)).toBeVisible();
    // Une seule demande d'accès, pour la caméra et le micro ensemble.
    expect(await mediaRequests(page)).toBe(1);
    // Aucun champ de saisie (maquette, critère 3).
    await expect(page.locator("main input, main textarea")).toHaveCount(0);
    // Couper la caméra avant d'entrer : le mot change, et c'est l'état de l'arrivée en salle.
    await camera.click();
    const cameraOff = page.getByRole("button", { name: TEXT.fr.cameraOff, exact: true });
    await expect(cameraOff).toHaveAttribute("aria-pressed", "false");
    await expect(page.getByRole("img", { name: TEXT.fr.preview })).toHaveCount(0);
    expect(await layoutProblems(page)).toEqual([]);
    expect(await blockingAxeViolations(page)).toEqual([]);

    await page.getByRole("button", { name: TEXT.fr.enter }).click();
    const controls = page.getByRole("group", { name: TEXT.fr.controls });
    await expect(controls).toBeVisible({ timeout: 20_000 });
    await expect(page.getByRole("heading", { level: 1, name: TEXT.fr.roomTitle(PRO_NAME) })).toBeAttached();
    await expect(controls.getByRole("button", { name: TEXT.fr.cameraOff, exact: true })).toHaveAttribute(
      "aria-pressed",
      "false",
    );
    // Seul dans la salle : message d'attente, et le focus sur les commandes.
    await expect(
      page.getByRole("status").filter({ hasText: TEXT.fr.waitingForOther(PRO_NAME) }),
    ).toBeVisible();
    await expect(controls.getByRole("button", { name: TEXT.fr.micOn, exact: true })).toBeFocused();
    expect(await blockingAxeViolations(page)).toEqual([]);
    await context.close();
  });

  test("caméra refusée, micro accordé : explication et entrée en audio seul (CA4)", async ({
    browser,
    baseURL,
  }) => {
    const token = prepareClientLink({ theme: "NIGHT_SAFFRON" });
    const { context, page } = await newClientContext(browser, baseURL, "cameraDenied");
    await page.goto(`/visio/${token}`);
    await expect(page.getByRole("main").getByRole("alert")).toHaveText(TEXT.fr.cameraDenied(PRO_NAME));
    await expect(page.getByText(TEXT.fr.howTo)).toBeVisible();
    await expect(page.getByRole("button", { name: TEXT.fr.retry })).toBeVisible();
    expect(await blockingAxeViolations(page)).toEqual([]);
    await page.getByRole("button", { name: TEXT.fr.audioOnly }).click();
    const controls = page.getByRole("group", { name: TEXT.fr.controls });
    await expect(controls).toBeVisible({ timeout: 20_000 });
    // Audio seul : la caméra est coupée, le micro allumé.
    await expect(controls.getByRole("button", { name: TEXT.fr.cameraOff, exact: true })).toHaveAttribute(
      "aria-pressed",
      "false",
    );
    await expect(controls.getByRole("button", { name: TEXT.fr.micOn, exact: true })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    await context.close();
  });

  test("micro et caméra refusés : « Réessayer » en principal, « Entrer quand même » possible", async ({
    browser,
    baseURL,
  }) => {
    const token = prepareClientLink({ theme: "INK" });
    const { context, page } = await newClientContext(browser, baseURL, "allDenied");
    await page.goto(`/visio/${token}`);
    await expect(page.getByRole("main").getByRole("alert")).toHaveText(TEXT.fr.permissionsDenied(PRO_NAME));
    // Refus : pas de seconde fenêtre pour le micro seul (CA1).
    expect(await mediaRequests(page)).toBe(1);
    await expect(page.getByRole("button", { name: TEXT.fr.retry })).toBeVisible();
    await expect(page.getByRole("button", { name: TEXT.fr.enter })).toHaveCount(0);
    expect(await blockingAxeViolations(page)).toEqual([]);
    await page.getByRole("button", { name: TEXT.fr.enterAnyway }).click();
    await expect(page.getByRole("group", { name: TEXT.fr.controls })).toBeVisible({ timeout: 20_000 });
    await context.close();
  });

  test("arabe : de droite à gauche, textes du ticket, axe", async ({ browser, baseURL }) => {
    const token = prepareClientLink({ theme: "INK" });
    const { context, page } = await newClientContext(browser, baseURL, "granted", "ar");
    await page.goto(`/visio/${token}`);
    await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
    await expect(page.getByRole("heading", { level: 1, name: TEXT.ar.title })).toBeVisible();
    await expect(page.getByText(TEXT.ar.oneZone)).toBeVisible();
    await expect(page.getByRole("img", { name: TEXT.ar.preview })).toBeVisible();
    await expect(page.getByText(TEXT.ar.notRecorded)).toBeVisible();
    expect(await layoutProblems(page)).toEqual([]);
    expect(await blockingAxeViolations(page)).toEqual([]);
    await page.getByRole("button", { name: TEXT.ar.enter }).click();
    const controls = page.getByRole("group", { name: TEXT.ar.controls });
    await expect(controls).toBeVisible({ timeout: 20_000 });
    // Ordre de lecture Micro, Caméra, Raccrocher ; en arabe, le micro est à droite.
    const names = await controls.getByRole("button").allTextContents();
    expect(names).toEqual([TEXT.ar.micOn, TEXT.ar.cameraOn, TEXT.ar.hangUp]);
    const micBox = await controls.getByRole("button").nth(0).boundingBox();
    const hangUpBox = await controls.getByRole("button").nth(2).boundingBox();
    expect(micBox!.x).toBeGreaterThan(hangUpBox!.x);
    expect(await blockingAxeViolations(page)).toEqual([]);
    await context.close();
  });

  for (const theme of ["CLAY", "NIGHT_SAFFRON", "INK"] as const) {
    test(`entrée au thème du professionnel « ${theme} » : axe sans violation`, async ({
      browser,
      baseURL,
    }) => {
      const token = prepareClientLink({ theme });
      const { context, page } = await newClientContext(browser, baseURL, "granted");
      await page.goto(`/visio/${token}`);
      await expect(page.getByRole("button", { name: TEXT.fr.enter })).toBeEnabled();
      expect(await singleThemeOf(page)).toBe(
        { CLAY: "clay", NIGHT_SAFFRON: "night-saffron", INK: "ink" }[theme],
      );
      expect(await blockingAxeViolations(page)).toEqual([]);
      await context.close();
    });
  }

  test("cloisonnement : A n'ouvre ni la visio d'un rendez-vous de B, ni celle d'un rendez-vous sur place", async ({
    page,
  }) => {
    await useOwnClientIp(page);
    const email = await signIn(page);
    createProfessionalProfile(email, "CLAY", `e2e-${randomUUID()}`);
    addWeeklyAvailability(email);
    const inPersonName = "Client sur place";
    addAppointments(email, [
      { name: inPersonName, startsAt: new Date(Date.now() - 5 * MINUTE_MS), mode: "IN_PERSON" },
    ]);
    const inPersonId = appointmentIdOf(email, inPersonName);
    const otherSlug = `c5-b-${randomUUID().slice(0, 8)}`;
    createBookableProfessional({ slug: otherSlug, displayName: "Professionnel B", ranges: [] });
    createManagedAppointment({
      slug: otherSlug,
      startsAt: new Date(Date.now() - 5 * MINUTE_MS),
      mode: "VIDEO",
      purpose: "JOIN_VIDEO",
    });
    const theirs = readJson<string>(
      `SELECT a."id" FROM "Appointment" a JOIN "Professional" p ON p."id" = a."professionalId" ` +
        `WHERE p."slug" = '${otherSlug}' LIMIT 1`,
    );
    for (const target of [theirs, inPersonId]) {
      const response = await page.goto(`/pro/rendez-vous/${target}/visio`);
      expect(response?.status()).toBe(404);
      await expect(page.getByRole("button", { name: TEXT.fr.enter })).toHaveCount(0);
      await expect(page.locator("body")).not.toContainText("Client e2e");
    }
    // La route d'entrée refuse aussi : aucune salle n'est ouverte pour A chez B.
    const entry = await page.request.post("/api/visio/entree", { data: { appointmentId: theirs } });
    expect(entry.status()).toBe(404);
    expect(await entry.json()).toEqual({ ok: false, reason: "NOT_FOUND" });
  });

  test("page à jeton : hors de tout cache, non indexée, en-têtes de sécurité (ticket 029-d)", async ({
    page,
  }) => {
    const response = await page.goto(`/visio/${prepareClientLink()}`);
    await expect(page.getByRole("heading", { level: 1, name: TEXT.fr.title })).toBeVisible();
    expect(response?.headers()["cache-control"]).toContain("no-store");
    expectSecurityHeaders(response?.headers() ?? {});
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", /noindex/);
  });

  test("sans session : la visio d'un rendez-vous renvoie à P1, rien n'est montré (ticket 029-d)", async ({
    page,
  }) => {
    const slug = `c5-${randomUUID().slice(0, 8)}`;
    createBookableProfessional({ slug, displayName: PRO_NAME, ranges: [] });
    createManagedAppointment({ slug, startsAt: new Date(Date.now() - 5 * MINUTE_MS), mode: "VIDEO" });
    const appointmentId = readJson<string>(
      `SELECT a."id" FROM "Appointment" a JOIN "Professional" p ON p."id" = a."professionalId" ` +
        `WHERE p."slug" = '${slug}' LIMIT 1`,
    );
    const response = await page.goto(`/pro/rendez-vous/${appointmentId}/visio`);
    await expect(page).toHaveURL(/\/pro\/connexion/);
    expect(await response?.text()).not.toContain("Client e2e");
  });

  // BUG-013 : le relais de la langue du rendez-vous (`proxy.ts`) couvre aussi `/visio/` (lien `JOIN_VIDEO`).
  test("BUG-013 : sans cookie, la page s'ouvre dans la langue du rendez-vous", async ({
    browser,
    baseURL,
  }) => {
    const slug = `c5-${randomUUID().slice(0, 8)}`;
    createBookableProfessional({ slug, displayName: PRO_NAME, ranges: [] });
    const token = createManagedAppointment({
      slug,
      startsAt: new Date(Date.now() - 5 * MINUTE_MS),
      mode: "VIDEO",
      purpose: "JOIN_VIDEO",
      locale: "ar",
    });
    const context = await browser.newContext({ baseURL, locale: "fr-FR" });
    await simulateMediaAnswer(context, "granted");
    const page = await context.newPage();
    await useOwnClientIp(page);
    await page.goto(`/visio/${token}`);
    await expect(page.locator("html")).toHaveAttribute("lang", "ar");
    await expect(page.getByRole("heading", { level: 1, name: TEXT.ar.title })).toBeVisible();
    await context.close();
  });

  test("lien inconnu : page « lien plus valable » de C4", async ({ page }) => {
    await page.goto(`/visio/${randomUUID()}`);
    await expect(page.getByRole("heading", { name: TEXT.fr.expiredTitle })).toBeVisible();
  });

  test("à deux : chacun voit l'autre ; micro coupé ; raccrocher puis revenir (CA2)", async ({
    browser,
    baseURL,
  }) => {
    test.setTimeout(120_000);
    // Le professionnel, connecté, avec un rendez-vous en visio commencé il y a 5 minutes.
    const proContext = await browser.newContext({ baseURL });
    await simulateMediaAnswer(proContext, "granted");
    const proPage = await proContext.newPage();
    await useOwnClientIp(proPage);
    const email = await signIn(proPage);
    createProfessionalProfile(email, "CLAY", `e2e-${randomUUID()}`);
    addWeeklyAvailability(email);
    const clientName = "Youssef El Idrissi";
    addAppointments(email, [
      { name: clientName, startsAt: new Date(Date.now() - 5 * MINUTE_MS), mode: "VIDEO" },
    ]);
    const appointmentId = appointmentIdOf(email, clientName);
    const token = createAccessLinkFor(appointmentId, "JOIN_VIDEO");
    const proName = "Professionnel e2e";

    // Entrée du professionnel : « Retour au rendez-vous », titre avec le nom du client, sans fuseau.
    await proPage.goto(`/pro/rendez-vous/${appointmentId}/visio`);
    await expect(proPage).toHaveTitle(TEXT.fr.pageTitle(clientName));
    await expect(proPage.getByRole("link", { name: TEXT.fr.back })).toHaveAttribute(
      "href",
      `/pro/rendez-vous/${appointmentId}`,
    );
    await expect(
      proPage.getByRole("heading", { level: 1, name: TEXT.fr.titlePro(clientName) }),
    ).toBeVisible();
    await expect(proPage.getByText("heure du Maroc")).toHaveCount(0);
    expect(await blockingAxeViolations(proPage)).toEqual([]);
    await proPage.getByRole("button", { name: TEXT.fr.enter }).click();
    const proControls = proPage.getByRole("group", { name: TEXT.fr.controls });
    await expect(proControls).toBeVisible({ timeout: 20_000 });
    await expect(proPage.getByText(TEXT.fr.waitingForOther(clientName))).toBeVisible();

    // Le client entre à son tour.
    const { context: clientContext, page: clientPage } = await newClientContext(browser, baseURL, "granted");
    await clientPage.goto(`/visio/${token}`);
    await clientPage.getByRole("button", { name: TEXT.fr.enter }).click();
    await expect(clientPage.getByRole("group", { name: TEXT.fr.controls })).toBeVisible({ timeout: 20_000 });

    // Chacun voit l'image de l'autre (nommée), entière.
    await expect(clientPage.getByLabel(TEXT.fr.otherImage(proName))).toBeVisible({ timeout: 20_000 });
    await expect(proPage.getByLabel(TEXT.fr.otherImage(clientName))).toBeVisible({ timeout: 20_000 });
    await expect(proPage.locator("[data-room-notice]")).toContainText(TEXT.fr.otherJoined(clientName));
    expect(
      await clientPage
        .getByLabel(TEXT.fr.otherImage(proName))
        .evaluate((video) => getComputedStyle(video).objectFit),
    ).toBe("contain");
    // Trois boutons de 56 px au moins, dans l'ordre Micro, Caméra, Raccrocher.
    const clientControls = clientPage.getByRole("group", { name: TEXT.fr.controls });
    expect(await clientControls.getByRole("button").allTextContents()).toEqual([
      TEXT.fr.micOn,
      TEXT.fr.cameraOn,
      TEXT.fr.hangUp,
    ]);
    for (const button of await clientControls.getByRole("button").all()) {
      const box = await button.boundingBox();
      expect(box!.width).toBeGreaterThanOrEqual(56);
      expect(box!.height).toBeGreaterThanOrEqual(56);
    }
    expect(await blockingAxeViolations(clientPage)).toEqual([]);

    // Le client coupe son micro : bouton « Micro coupé », non pressé.
    await clientControls.getByRole("button", { name: TEXT.fr.micOn, exact: true }).click();
    await expect(clientControls.getByRole("button", { name: TEXT.fr.micOff, exact: true })).toHaveAttribute(
      "aria-pressed",
      "false",
    );
    // Il coupe sa caméra : le professionnel ne reçoit plus d'image (initiales et « Caméra coupée »).
    await clientControls.getByRole("button", { name: TEXT.fr.cameraOn, exact: true }).click();
    await expect(proPage.getByLabel(TEXT.fr.otherImage(clientName))).toHaveCount(0, { timeout: 15_000 });
    await expect(proPage.getByText(TEXT.fr.cameraOff).first()).toBeVisible();

    // Raccrocher : sortie immédiate, sans confirmation ; le titre reçoit le focus.
    await clientControls.getByRole("button", { name: TEXT.fr.hangUp }).click();
    const leftTitle = clientPage.getByRole("heading", { level: 1, name: TEXT.fr.leftTitle });
    await expect(leftTitle).toBeFocused();
    await expect(clientPage.getByText(TEXT.fr.leftText)).toBeVisible();
    await expect(proPage.getByText(TEXT.fr.otherLeft(clientName))).toBeVisible({ timeout: 20_000 });

    // « Revenir dans la visio » : directement dans la salle, sans repasser par l'aperçu.
    await clientPage.getByRole("button", { name: TEXT.fr.rejoin }).click();
    await expect(clientPage.getByRole("group", { name: TEXT.fr.controls })).toBeVisible({ timeout: 20_000 });
    // Revenu avec sa caméra coupée (choix gardé) : le professionnel ne voit plus « n'est plus dans la visio ».
    await expect(proPage.getByText(TEXT.fr.otherLeft(clientName))).toHaveCount(0, { timeout: 20_000 });
    await expect(clientPage.getByRole("button", { name: TEXT.fr.cameraOff, exact: true })).toBeVisible();

    // Le professionnel raccroche : « Retour au rendez-vous » (plein) et « Revenir dans la visio ».
    await proControls.getByRole("button", { name: TEXT.fr.hangUp }).click();
    await expect(proPage.getByRole("heading", { level: 1, name: TEXT.fr.leftTitle })).toBeFocused();
    // Un seul « Retour au rendez-vous » (planche 4j) : le lien du haut de l'entrée n'est plus là.
    await expect(proPage.getByRole("link", { name: TEXT.fr.back })).toHaveCount(1);
    await expect(proPage.getByRole("link", { name: TEXT.fr.back })).toHaveAttribute(
      "href",
      `/pro/rendez-vous/${appointmentId}`,
    );
    await expect(proPage.getByRole("button", { name: TEXT.fr.rejoin })).toBeVisible();
    await expect(proPage.getByText(TEXT.fr.leftText)).toHaveCount(0);

    await clientContext.close();
    await proContext.close();
  });
});

test.describe("écran C5 : salle à 320 px avec la police à 200 % @video-on", () => {
  test.skip(({ browserName }) => browserName !== "chromium", "caméra et micro simulés : Chromium seulement");

  test("le message d'attente tient entier dans le cadre, « Raccrocher » n'est pas coupé", async ({
    browser,
    baseURL,
  }) => {
    test.setTimeout(90_000);
    const { context, page } = await newClientContext(browser, baseURL, "granted");
    await page.setViewportSize({ width: 320, height: 640 });
    await page.goto(`/visio/${prepareClientLink()}`);
    await page.getByRole("button", { name: TEXT.fr.enter }).click();
    const controls = page.getByRole("group", { name: TEXT.fr.controls });
    await expect(controls).toBeVisible({ timeout: 20_000 });
    await page.addStyleTag({ content: "html { font-size: 200% !important; }" });
    const notice = page.locator("[data-room-notice]");
    await expect(notice).toContainText(TEXT.fr.waitingForOther(PRO_NAME));

    // Le panneau reste dans le cadre de l'image (rien ne sort par le haut) ; s'il est trop long, il défile.
    const fits = await notice.evaluate((element) => {
      const frame = element.parentElement!.parentElement!.getBoundingClientRect();
      const box = element.getBoundingClientRect();
      return { top: box.top >= frame.top - 0.5, bottom: box.bottom <= frame.bottom + 0.5 };
    });
    expect(fits).toEqual({ top: true, bottom: true });
    expect(await layoutProblems(page)).toEqual([]);

    // Chaque libellé de bouton tient sans mot coupé : un mot n'est jamais réparti sur deux lignes.
    for (const button of await controls.getByRole("button").all()) {
      const box = await button.boundingBox();
      expect(box!.width).toBeGreaterThanOrEqual(48);
      expect(box!.height).toBeGreaterThanOrEqual(48);
      const brokenWords = await button.evaluate((element) => {
        const label = [...element.childNodes].find((node) => node.nodeType === Node.TEXT_NODE)!;
        const text = label.textContent ?? "";
        const broken: string[] = [];
        let index = 0;
        for (const word of text.split(" ")) {
          const range = document.createRange();
          range.setStart(label, index);
          range.setEnd(label, index + word.length);
          const lines = new Set([...range.getClientRects()].map((rect) => Math.round(rect.top)));
          if (lines.size > 1) broken.push(word);
          index += word.length + 1;
        }
        return broken;
      });
      expect(brokenWords).toEqual([]);
    }
    expect(await blockingAxeViolations(page)).toEqual([]);
    await context.close();
  });
});
