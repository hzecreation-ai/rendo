import { createHash, randomUUID } from "node:crypto";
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
  runSql,
} from "./helpers/database";
import { type MediaAnswer, mediaRequests, simulateMediaAnswer } from "./helpers/media";
import { signIn, useOwnClientIp } from "./helpers/pro-login";
import { controlVideoSignal } from "./helpers/video-signal";
import { blockingAxeViolations, layoutProblems, singleThemeOf } from "./support/page-checks";

// Ticket 022-e : écran C5 « Visio » quand quelque chose ne va pas (maquette `c5-visio.md`, tableau 2.4, planches 4a
// à 4i ; textes fixés par le PO le 2026-12-17) : navigateur qui ne convient pas, trop tôt (page qui passe seule à
// l'entrée), terminé, annulé, salle pleine, service indisponible, coupure et retour du réseau, visio ouverte sur un
// autre appareil, et l'étiquette du nom collée à l'image affichée (CA5).
// Deuxième serveur (`@video-on` : interrupteur `VIDEO_VISIBLE` allumé, serveur LiveKit local), Chromium (caméra et
// micro simulés). Les tests « dans la salle » ont besoin du serveur LiveKit ; les autres s'arrêtent avant.

const NB = " ";

const TEXT = {
  fr: {
    enter: "Entrer dans la visio",
    controls: "Commandes de la visio",
    retry: "Réessayer",
    back: "Retour au rendez-vous",
    rejoin: "Revenir dans la visio",
    you: "Vous",
    oneZone: "(heure du Maroc, GMT)",
    unsupportedTitle: "Ouvrez ce lien dans Chrome ou Safari",
    unsupportedText:
      "Ce navigateur ne permet pas la visio. Copiez le lien, puis collez-le dans Chrome ou Safari.",
    menuHint: `Ou cherchez «${NB}Ouvrir dans le navigateur${NB}» dans le menu de cette appli.`,
    copyLink: "Copier le lien",
    linkCopied: "Lien copié. Collez-le dans Chrome ou Safari.",
    tooEarlyTitle: "La visio n'est pas encore ouverte",
    tooEarlyHint: `Si vous gardez cette page ouverte, la visio s'affichera ici à cette heure-là. Sinon, revenez avec le bouton «${NB}Rejoindre la visio${NB}» de votre rappel.`,
    openNow: "La visio est ouverte.",
    endedTitle: "Ce rendez-vous est terminé",
    endedText: "La visio n'est plus ouverte.",
    cancelledTitle: "Ce rendez-vous a été annulé",
    cancelledText: "La visio n'aura pas lieu.",
    rebook: "Choisir un autre créneau",
    roomFullTitle: "Il y a déjà deux personnes dans cette visio",
    roomFullText: "Si vous l'avez ouverte sur un autre appareil, quittez-la d'abord, puis réessayez.",
    serverUnavailable: "Le service de visio ne répond pas pour le moment. Réessayez dans un instant.",
    reconnecting: "Connexion perdue. Reconnexion…",
    connectionLostTitle: "La connexion a été coupée",
    connectionLostText: "Vérifiez votre réseau, puis réessayez.",
    openedElsewhereTitle: "La visio s'est ouverte sur un autre appareil",
    openedElsewhereText: "Elle ne peut être ouverte que sur un seul appareil à la fois.",
  },
  ar: {
    enter: "الدخول إلى الفيديو",
    oneZone: "(بتوقيت المغرب، GMT)",
    unsupportedTitle: "افتحوا هذا الرابط في Chrome أو Safari",
    copyLink: "نسخ الرابط",
    tooEarlyTitle: "لم تُفتح مكالمة الفيديو بعد",
    tooEarlyHint:
      "إذا أبقيتم هذه الصفحة مفتوحة، ستظهر مكالمة الفيديو هنا في ذلك الوقت. وإلا، عودوا عبر زر «الانضمام إلى الفيديو» في التذكير.",
    endedTitle: "انتهى هذا الموعد",
    cancelledTitle: "تم إلغاء هذا الموعد",
  },
} as const;

const PRO_NAME = "Nadia Tazi";
const MINUTE_MS = 60_000;
const INSTAGRAM_USER_AGENT =
  "Mozilla/5.0 (Linux; Android 14; Pixel 7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile " +
  "Safari/537.36 Instagram 357.0.0.25.101 Android (34/14; 420dpi; 1080x2400; Google; Pixel 7)";

/** Lien `JOIN_VIDEO` d'un rendez-vous en visio ; par défaut commencé il y a 5 minutes (fenêtre ouverte). */
function prepareClientLink(
  options: {
    theme?: ProfessionalTheme;
    startsAt?: Date;
    status?: "BOOKED" | "CANCELLED";
    linkExpiresAt?: Date;
  } = {},
): { token: string; slug: string } {
  const slug = `c5e-${randomUUID().slice(0, 8)}`;
  createBookableProfessional({ slug, displayName: PRO_NAME, theme: options.theme ?? "CLAY", ranges: [] });
  const token = createManagedAppointment({
    slug,
    startsAt: options.startsAt ?? new Date(Date.now() - 5 * MINUTE_MS),
    mode: "VIDEO",
    purpose: "JOIN_VIDEO",
    status: options.status,
    cancelledBy: options.status === "CANCELLED" ? "PROFESSIONAL" : undefined,
    linkExpiresAt: options.linkExpiresAt,
  });
  return { token, slug };
}

/** Annule le rendez-vous d'un lien (comme si le professionnel l'avait annulé entre-temps). */
function cancelAppointmentOf(token: string): void {
  const tokenHash = createHash("sha256").update(token, "utf8").digest("base64url");
  runSql(
    `UPDATE "Appointment" SET "status" = 'CANCELLED', "cancelledBy" = 'PROFESSIONAL', "cancelledAt" = now() ` +
      `WHERE "id" = (SELECT "appointmentId" FROM "AccessLink" WHERE "tokenHash" = '${tokenHash}');`,
  );
}

async function newClientContext(
  browser: Browser,
  baseURL: string | undefined,
  options: {
    answer?: MediaAnswer;
    locale?: "fr" | "ar";
    userAgent?: string;
    isPhone?: boolean;
    permissions?: string[];
  } = {},
): Promise<{ context: BrowserContext; page: Page }> {
  const context = await browser.newContext({
    baseURL,
    ...(options.userAgent ? { userAgent: options.userAgent } : {}),
    ...(options.isPhone ? { viewport: { width: 390, height: 780 }, isMobile: true, hasTouch: true } : {}),
    ...(options.permissions ? { permissions: options.permissions } : {}),
  });
  await simulateMediaAnswer(context, options.answer ?? "granted");
  if (options.locale)
    await context.addCookies([{ name: "NEXT_LOCALE", value: options.locale, url: baseURL! }]);
  const page = await context.newPage();
  await useOwnClientIp(page);
  return { context, page };
}

/** Professionnel connecté, avec un rendez-vous en visio ; rend sa page, l'identifiant et le lien du client. */
async function preparePro(
  browser: Browser,
  baseURL: string | undefined,
  options: { startsAt?: Date; status?: "BOOKED" | "CANCELLED" } = {},
): Promise<{ context: BrowserContext; page: Page; appointmentId: string; clientName: string }> {
  const context = await browser.newContext({ baseURL });
  await simulateMediaAnswer(context, "granted");
  const page = await context.newPage();
  await useOwnClientIp(page);
  const email = await signIn(page);
  createProfessionalProfile(email, "CLAY", `e2e-${randomUUID()}`);
  addWeeklyAvailability(email);
  const clientName = "Youssef El Idrissi";
  addAppointments(email, [
    {
      name: clientName,
      startsAt: options.startsAt ?? new Date(Date.now() - 5 * MINUTE_MS),
      mode: "VIDEO",
      status: options.status,
      cancelledBy: options.status === "CANCELLED" ? "CLIENT" : undefined,
    },
  ]);
  return { context, page, appointmentId: appointmentIdOf(email, clientName), clientName };
}

test.describe("écran C5 : navigateur, trop tôt, terminé, annulé (avant la salle) @video-on", () => {
  test.skip(({ browserName }) => browserName !== "chromium", "caméra et micro simulés : Chromium seulement");

  test("navigateur intégré d'Instagram : page « Ouvrez ce lien… » avant toute demande ; copier le lien (CA2)", async ({
    browser,
    baseURL,
  }) => {
    const { token } = prepareClientLink();
    const { context, page } = await newClientContext(browser, baseURL, {
      userAgent: INSTAGRAM_USER_AGENT,
      isPhone: true,
      permissions: ["clipboard-read", "clipboard-write"],
    });
    await page.goto(`/visio/${token}`);
    await expect(page.getByRole("heading", { level: 1, name: TEXT.fr.unsupportedTitle })).toBeVisible();
    await expect(page.getByText(TEXT.fr.unsupportedText)).toBeVisible();
    await expect(page.getByText(TEXT.fr.menuHint)).toBeVisible();
    await expect(page.getByRole("button", { name: TEXT.fr.enter })).toHaveCount(0);
    // Aucune demande d'accès à la caméra ni au micro.
    expect(await mediaRequests(page)).toBe(0);
    expect(await layoutProblems(page)).toEqual([]);
    expect(await blockingAxeViolations(page)).toEqual([]);

    await page.getByRole("button", { name: TEXT.fr.copyLink }).click();
    await expect(page.getByRole("status").filter({ hasText: TEXT.fr.linkCopied })).toBeVisible();
    expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(page.url());
    expect(await mediaRequests(page)).toBe(0);
    await context.close();
  });

  test("navigateur sans connexion directe (WebRTC) : même page, sans demande d'accès", async ({
    browser,
    baseURL,
  }) => {
    const { token } = prepareClientLink();
    const { context, page } = await newClientContext(browser, baseURL);
    // Ni le nom courant ni l'ancien nom préfixé (que la bibliothèque de visio recopierait sous le nom courant).
    await context.addInitScript(() => {
      for (const name of ["RTCPeerConnection", "webkitRTCPeerConnection"]) {
        Object.defineProperty(window, name, { value: undefined, configurable: true });
      }
    });
    await page.goto(`/visio/${token}`);
    await expect(page.getByRole("heading", { level: 1, name: TEXT.fr.unsupportedTitle })).toBeVisible();
    expect(await mediaRequests(page)).toBe(0);
    await context.close();
  });

  test("navigateur intégré, en arabe : de droite à gauche, axe", async ({ browser, baseURL }) => {
    const { token } = prepareClientLink({ theme: "INK" });
    const { context, page } = await newClientContext(browser, baseURL, {
      userAgent: INSTAGRAM_USER_AGENT,
      locale: "ar",
      isPhone: true,
    });
    await page.goto(`/visio/${token}`);
    await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
    await expect(page.getByRole("heading", { level: 1, name: TEXT.ar.unsupportedTitle })).toBeVisible();
    await expect(page.getByRole("button", { name: TEXT.ar.copyLink })).toBeVisible();
    expect(await blockingAxeViolations(page)).toEqual([]);
    await context.close();
  });

  test("trop tôt : heure d'ouverture, rien de demandé, puis la page passe seule à l'entrée (CA3, question 4)", async ({
    browser,
    baseURL,
  }) => {
    test.setTimeout(90_000);
    // Ouverture 15 minutes avant le début : ici, dans une douzaine de secondes.
    const { token } = prepareClientLink({ startsAt: new Date(Date.now() + 15 * MINUTE_MS + 12_000) });
    const { context, page } = await newClientContext(browser, baseURL);
    await page.goto(`/visio/${token}`);
    await expect(page.getByRole("heading", { level: 1, name: TEXT.fr.tooEarlyTitle })).toBeVisible();
    const text = page.getByText(/^Elle ouvrira le /);
    await expect(text).toContainText(TEXT.fr.oneZone);
    await expect(page.getByText(TEXT.fr.tooEarlyHint)).toBeVisible();
    await expect(page.getByRole("button", { name: TEXT.fr.enter })).toHaveCount(0);
    expect(await mediaRequests(page)).toBe(0);
    expect(await layoutProblems(page)).toEqual([]);
    expect(await blockingAxeViolations(page)).toEqual([]);

    // À l'heure d'ouverture : l'entrée, annoncée, sans rechargement ; la demande d'accès part alors seulement.
    await expect(page.getByRole("button", { name: TEXT.fr.enter })).toBeVisible({ timeout: 30_000 });
    await expect(page.getByRole("status").filter({ hasText: TEXT.fr.openNow })).toBeAttached();
    await expect.poll(() => mediaRequests(page)).toBe(1);
    await context.close();
  });

  test("trop tôt, en arabe, côté client : heure du Maroc", async ({ browser, baseURL }) => {
    const { token } = prepareClientLink({
      startsAt: new Date(Date.now() + 3 * 60 * MINUTE_MS),
      theme: "NIGHT_SAFFRON",
    });
    const { context, page } = await newClientContext(browser, baseURL, { locale: "ar" });
    await page.goto(`/visio/${token}`);
    await expect(page.getByRole("heading", { level: 1, name: TEXT.ar.tooEarlyTitle })).toBeVisible();
    await expect(page.getByText(/^ستُفتح يوم /)).toContainText(TEXT.ar.oneZone);
    await expect(page.getByText(TEXT.ar.tooEarlyHint)).toBeVisible();
    expect(await blockingAxeViolations(page)).toEqual([]);
    await context.close();
  });

  test("trop tôt, côté professionnel : heure sans mention de fuseau, sans l'aide du rappel", async ({
    browser,
    baseURL,
  }) => {
    const pro = await preparePro(browser, baseURL, { startsAt: new Date(Date.now() + 2 * 60 * MINUTE_MS) });
    await pro.page.goto(`/pro/rendez-vous/${pro.appointmentId}/visio`);
    await expect(pro.page.getByRole("heading", { level: 1, name: TEXT.fr.tooEarlyTitle })).toBeVisible();
    await expect(pro.page.getByText(/^Elle ouvrira le /)).toBeVisible();
    await expect(pro.page.getByText("heure du Maroc")).toHaveCount(0);
    await expect(pro.page.getByText(TEXT.fr.tooEarlyHint)).toHaveCount(0);
    await expect(pro.page.getByRole("link", { name: TEXT.fr.back })).toHaveCount(1);
    expect(await mediaRequests(pro.page)).toBe(0);
    await pro.context.close();
  });

  test("terminé, côté professionnel : « Retour au rendez-vous », une seule fois", async ({
    browser,
    baseURL,
  }) => {
    const pro = await preparePro(browser, baseURL, { startsAt: new Date(Date.now() - 3 * 60 * MINUTE_MS) });
    await pro.page.goto(`/pro/rendez-vous/${pro.appointmentId}/visio`);
    await expect(pro.page.getByRole("heading", { level: 1, name: TEXT.fr.endedTitle })).toBeVisible();
    await expect(pro.page.getByText(TEXT.fr.endedText)).toBeVisible();
    const back = pro.page.getByRole("link", { name: TEXT.fr.back });
    await expect(back).toHaveCount(1);
    await expect(back).toHaveAttribute("href", `/pro/rendez-vous/${pro.appointmentId}`);
    expect(await mediaRequests(pro.page)).toBe(0);
    expect(await blockingAxeViolations(pro.page)).toEqual([]);
    await pro.context.close();
  });

  test("terminé, côté client (lien encore valable), en arabe", async ({ browser, baseURL }) => {
    const { token } = prepareClientLink({
      startsAt: new Date(Date.now() - 3 * 60 * MINUTE_MS),
      linkExpiresAt: new Date(Date.now() + 60 * MINUTE_MS),
      theme: "INK",
    });
    const { context, page } = await newClientContext(browser, baseURL, { locale: "ar" });
    await page.goto(`/visio/${token}`);
    await expect(page.getByRole("heading", { level: 1, name: TEXT.ar.endedTitle })).toBeVisible();
    expect(await mediaRequests(page)).toBe(0);
    expect(await blockingAxeViolations(page)).toEqual([]);
    await context.close();
  });

  for (const theme of ["CLAY", "NIGHT_SAFFRON", "INK"] as const) {
    test(`annulé, côté client, thème « ${theme} » : « Choisir un autre créneau », axe`, async ({
      browser,
      baseURL,
    }) => {
      const { token, slug } = prepareClientLink({ theme, status: "CANCELLED" });
      const { context, page } = await newClientContext(browser, baseURL);
      await page.goto(`/visio/${token}`);
      await expect(page.getByRole("heading", { level: 1, name: TEXT.fr.cancelledTitle })).toBeVisible();
      await expect(page.getByText(TEXT.fr.cancelledText)).toBeVisible();
      await expect(page.getByRole("link", { name: TEXT.fr.rebook })).toHaveAttribute("href", `/${slug}`);
      expect(await mediaRequests(page)).toBe(0);
      expect(await singleThemeOf(page)).toBe(
        { CLAY: "clay", NIGHT_SAFFRON: "night-saffron", INK: "ink" }[theme],
      );
      expect(await blockingAxeViolations(page)).toEqual([]);
      await context.close();
    });
  }

  test("annulé, en arabe ; annulé côté professionnel : « Retour au rendez-vous »", async ({
    browser,
    baseURL,
  }) => {
    const { token } = prepareClientLink({ status: "CANCELLED" });
    const { context, page } = await newClientContext(browser, baseURL, { locale: "ar" });
    await page.goto(`/visio/${token}`);
    await expect(page.getByRole("heading", { level: 1, name: TEXT.ar.cancelledTitle })).toBeVisible();
    expect(await blockingAxeViolations(page)).toEqual([]);
    await context.close();

    const pro = await preparePro(browser, baseURL, { status: "CANCELLED" });
    await pro.page.goto(`/pro/rendez-vous/${pro.appointmentId}/visio`);
    await expect(pro.page.getByRole("heading", { level: 1, name: TEXT.fr.cancelledTitle })).toBeVisible();
    await expect(pro.page.getByRole("link", { name: TEXT.fr.back })).toHaveCount(1);
    await expect(pro.page.getByRole("link", { name: TEXT.fr.rebook })).toHaveCount(0);
    await pro.context.close();
  });

  test("pages d'erreur : aucune demande d'entrée ni jeton de la salle dans la page (QA 022-e)", async ({
    browser,
    baseURL,
  }) => {
    test.setTimeout(90_000);
    const links = [
      prepareClientLink({ status: "CANCELLED" }),
      prepareClientLink({ startsAt: new Date(Date.now() + 3 * 60 * MINUTE_MS) }),
      prepareClientLink({
        startsAt: new Date(Date.now() - 3 * 60 * MINUTE_MS),
        linkExpiresAt: new Date(Date.now() + 60 * MINUTE_MS),
      }),
    ];
    const titles = [TEXT.fr.cancelledTitle, TEXT.fr.tooEarlyTitle, TEXT.fr.endedTitle];
    for (const [index, { token }] of links.entries()) {
      const { context, page } = await newClientContext(browser, baseURL);
      let entries = 0;
      await page.route("**/api/visio/entree", (route) => {
        entries += 1;
        return route.abort();
      });
      const response = await page.goto(`/visio/${token}`);
      await expect(page.getByRole("heading", { level: 1, name: titles[index] })).toBeVisible();
      const html = (await response?.text()) ?? "";
      // Ni jeton d'accès à la salle (JWT LiveKit), ni adresse du serveur de visio.
      expect(html).not.toMatch(/eyJ[\w-]{10,}\.[\w-]{10,}/);
      expect(html).not.toContain("7880");
      await page.waitForTimeout(1_000);
      expect(entries).toBe(0);
      expect(await mediaRequests(page)).toBe(0);
      await context.close();
    }
  });

  test("annulé pendant que la page est ouverte : « Entrer » montre la page « annulé »", async ({
    browser,
    baseURL,
  }) => {
    const { token } = prepareClientLink();
    const { context, page } = await newClientContext(browser, baseURL);
    await page.goto(`/visio/${token}`);
    await expect(page.getByRole("button", { name: TEXT.fr.enter })).toBeEnabled();
    cancelAppointmentOf(token);
    await page.getByRole("button", { name: TEXT.fr.enter }).click();
    await expect(page.getByRole("heading", { level: 1, name: TEXT.fr.cancelledTitle })).toBeVisible({
      timeout: 15_000,
    });
    await context.close();
  });

  test("service de visio injoignable, puis réseau coupé : message sous le bouton, qui réessaie", async ({
    browser,
    baseURL,
  }) => {
    const { token } = prepareClientLink();
    const { context, page } = await newClientContext(browser, baseURL);
    await page.route("**/api/visio/entree", (route) =>
      route.fulfill({ status: 503, json: { ok: false, reason: "VIDEO_UNAVAILABLE" } }),
    );
    await page.goto(`/visio/${token}`);
    const enter = page.getByRole("button", { name: TEXT.fr.enter });
    await enter.click();
    await expect(page.getByRole("main").getByRole("alert")).toHaveText(TEXT.fr.serverUnavailable);
    await expect(enter).toBeEnabled();
    expect(await blockingAxeViolations(page)).toEqual([]);

    // Hors ligne après l'affichage : même message (maquette, partie 5).
    await page.unroute("**/api/visio/entree");
    await context.setOffline(true);
    await enter.click();
    await expect(page.getByRole("main").getByRole("alert")).toHaveText(TEXT.fr.serverUnavailable);
    await context.setOffline(false);
    await context.close();
  });

  test("déjà deux personnes : page à part, « Réessayer » redemande l'entrée", async ({
    browser,
    baseURL,
  }) => {
    const { token } = prepareClientLink();
    const { context, page } = await newClientContext(browser, baseURL);
    let entries = 0;
    await page.route("**/api/visio/entree", (route) => {
      entries += 1;
      return entries === 1
        ? route.fulfill({ status: 409, json: { ok: false, reason: "ROOM_FULL" } })
        : route.fulfill({ status: 503, json: { ok: false, reason: "VIDEO_UNAVAILABLE" } });
    });
    await page.goto(`/visio/${token}`);
    await page.getByRole("button", { name: TEXT.fr.enter }).click();
    const title = page.getByRole("heading", { level: 1, name: TEXT.fr.roomFullTitle });
    await expect(title).toBeFocused();
    await expect(page.getByText(TEXT.fr.roomFullText)).toBeVisible();
    expect(await blockingAxeViolations(page)).toEqual([]);
    // « Réessayer » rentre directement (sans repasser par « Entrer ») : nouvelle demande d'entrée.
    await page.getByRole("button", { name: TEXT.fr.retry }).click();
    await expect(page.getByRole("main").getByRole("alert")).toHaveText(TEXT.fr.serverUnavailable, {
      timeout: 15_000,
    });
    expect(entries).toBe(2);
    await context.close();
  });
});

test.describe("écran C5 : réseau et appareils dans la salle @video-on", () => {
  test.skip(({ browserName }) => browserName !== "chromium", "caméra et micro simulés : Chromium seulement");

  test("coupure puis retour du réseau : voile « Reconnexion… », puis « La connexion a été coupée » et « Réessayer » (CA1)", async ({
    browser,
    baseURL,
  }) => {
    test.setTimeout(150_000);
    const { token } = prepareClientLink();
    const { context, page } = await newClientContext(browser, baseURL, { isPhone: true });
    const signal = await controlVideoSignal(page);
    await page.goto(`/visio/${token}`);
    await page.getByRole("button", { name: TEXT.fr.enter }).click();
    const controls = page.getByRole("group", { name: TEXT.fr.controls });
    await expect(controls).toBeVisible({ timeout: 20_000 });

    // Courte coupure : voile annoncé ; « Raccrocher » reste utilisable ; puis retour seul dans la salle.
    signal.cut();
    const veil = page.locator("[data-reconnecting]");
    await expect(veil).toContainText(TEXT.fr.reconnecting, { timeout: 15_000 });
    await expect(controls).toBeVisible();
    expect(await blockingAxeViolations(page)).toEqual([]);
    signal.restore();
    await expect(veil).toHaveCount(0, { timeout: 30_000 });
    await expect(controls).toBeVisible();

    // Coupure longue : après environ 30 secondes, la page cesse d'essayer.
    signal.cut();
    const lost = page.getByRole("heading", { level: 1, name: TEXT.fr.connectionLostTitle });
    await expect(lost).toBeFocused({ timeout: 60_000 });
    await expect(page.getByText(TEXT.fr.connectionLostText)).toBeVisible();
    expect(await blockingAxeViolations(page)).toEqual([]);
    // Retour du réseau : « Réessayer » rentre directement dans la salle.
    signal.restore();
    await page.getByRole("button", { name: TEXT.fr.retry }).click();
    await expect(page.getByRole("group", { name: TEXT.fr.controls })).toBeVisible({ timeout: 20_000 });
    await context.close();
  });

  test("même lien ouvert sur un autre appareil : page à part, sans reconnexion automatique", async ({
    browser,
    baseURL,
  }) => {
    test.setTimeout(120_000);
    const { token } = prepareClientLink();
    const first = await newClientContext(browser, baseURL, { isPhone: true });
    await first.page.goto(`/visio/${token}`);
    await first.page.getByRole("button", { name: TEXT.fr.enter }).click();
    await expect(first.page.getByRole("group", { name: TEXT.fr.controls })).toBeVisible({ timeout: 20_000 });

    const second = await newClientContext(browser, baseURL);
    await second.page.goto(`/visio/${token}`);
    await second.page.getByRole("button", { name: TEXT.fr.enter }).click();
    await expect(second.page.getByRole("group", { name: TEXT.fr.controls })).toBeVisible({ timeout: 20_000 });

    const title = first.page.getByRole("heading", { level: 1, name: TEXT.fr.openedElsewhereTitle });
    await expect(title).toBeFocused({ timeout: 20_000 });
    await expect(first.page.getByText(TEXT.fr.openedElsewhereText)).toBeVisible();
    expect(await blockingAxeViolations(first.page)).toEqual([]);
    // Aucune reconnexion seule : l'autre appareil garde sa place.
    await first.page.waitForTimeout(5_000);
    await expect(title).toBeVisible();
    await expect(second.page.getByRole("group", { name: TEXT.fr.controls })).toBeVisible();

    // « Revenir dans la visio » reprend la place.
    await first.page.getByRole("button", { name: TEXT.fr.rejoin }).click();
    await expect(first.page.getByRole("group", { name: TEXT.fr.controls })).toBeVisible({ timeout: 20_000 });
    await expect(
      second.page.getByRole("heading", { level: 1, name: TEXT.fr.openedElsewhereTitle }),
    ).toBeVisible({
      timeout: 20_000,
    });
    await first.context.close();
    await second.context.close();
  });
});

/** L'étiquette est-elle collée au coin bas de début de l'image affichée (et l'image plus petite que le cadre) ? */
async function tagPlacement(page: Page, videoSelector: string, isRtl = false) {
  return page.evaluate(
    ({ videoSelector, isRtl }) => {
      const video = document.querySelector(videoSelector)!;
      const box = video.closest("[data-video-box]")!.getBoundingClientRect();
      const tag = video
        .closest("[data-video-box]")!
        .querySelector("[data-name-tag]")!
        .getBoundingClientRect();
      const frame = video.closest("[data-video-box]")!.parentElement!.getBoundingClientRect();
      const element = video as HTMLVideoElement;
      // Image réellement affichée (`contain`) dans l'élément vidéo.
      const scale = Math.min(box.width / element.videoWidth, box.height / element.videoHeight);
      const shownHeight = element.videoHeight * scale;
      const shownWidth = element.videoWidth * scale;
      return {
        isBand: box.height < frame.height - 20 || box.width < frame.width - 20,
        fillsBox: Math.abs(shownHeight - box.height) < 2 && Math.abs(shownWidth - box.width) < 2,
        isInside: tag.top >= box.top && tag.bottom <= box.bottom + 0.5,
        bottomGap: Math.round(box.bottom - tag.bottom),
        startGap: Math.round(isRtl ? box.right - tag.right : tag.left - box.left),
      };
    },
    { videoSelector, isRtl },
  );
}

test.describe("écran C5 : étiquette du nom collée à l'image (CA5) @video-on", () => {
  test.skip(({ browserName }) => browserName !== "chromium", "caméra et micro simulés : Chromium seulement");

  for (const locale of ["fr", "ar"] as const) {
    test(`seul, téléphone tenu droit, ${locale} : « Vous » au bas de début de sa propre image`, async ({
      browser,
      baseURL,
    }) => {
      test.setTimeout(90_000);
      const { token } = prepareClientLink();
      const { context, page } = await newClientContext(browser, baseURL, { isPhone: true, locale });
      await page.goto(`/visio/${token}`);
      await page.getByRole("button", { name: locale === "fr" ? TEXT.fr.enter : TEXT.ar.enter }).click();
      const selfVideo = "[data-testid=self-tile] video";
      await expect(page.locator(selfVideo)).toBeVisible({ timeout: 20_000 });
      await expect
        .poll(() => page.locator(selfVideo).evaluate((v) => (v as HTMLVideoElement).videoWidth))
        .toBeGreaterThan(0);
      const placement = await tagPlacement(page, selfVideo, locale === "ar");
      expect(placement).toMatchObject({ isBand: true, fillsBox: true, isInside: true });
      expect(placement.bottomGap).toBeLessThanOrEqual(16);
      expect(placement.startGap).toBeLessThanOrEqual(16);
      await context.close();
    });
  }

  test("à deux, client sur téléphone tenu droit, professionnel sur ordinateur : nom de l'autre au bas de son image", async ({
    browser,
    baseURL,
  }) => {
    test.setTimeout(120_000);
    const pro = await preparePro(browser, baseURL);
    const token = createAccessLinkFor(pro.appointmentId, "JOIN_VIDEO");
    await pro.page.goto(`/pro/rendez-vous/${pro.appointmentId}/visio`);
    await pro.page.getByRole("button", { name: TEXT.fr.enter }).click();
    const proControls = pro.page.getByRole("group", { name: TEXT.fr.controls });
    await expect(proControls).toBeVisible({ timeout: 20_000 });
    // Le professionnel coupe son micro : l'icône « micro coupé » est dans l'étiquette, collée à l'image.
    await proControls.getByRole("button").first().click();

    const client = await newClientContext(browser, baseURL, { isPhone: true });
    await client.page.goto(`/visio/${token}`);
    await client.page.getByRole("button", { name: TEXT.fr.enter }).click();
    const otherVideo = "[data-testid=other-video]";
    await expect(client.page.locator(otherVideo)).toBeVisible({ timeout: 30_000 });
    await expect
      .poll(() => client.page.locator(otherVideo).evaluate((v) => (v as HTMLVideoElement).videoWidth))
      .toBeGreaterThan(0);
    const placement = await tagPlacement(client.page, otherVideo);
    expect(placement).toMatchObject({ isBand: true, fillsBox: true, isInside: true });
    expect(placement.bottomGap).toBeLessThanOrEqual(16);
    expect(placement.startGap).toBeLessThanOrEqual(16);
    await expect(
      client.page.locator("[data-video-box]:has([data-testid=other-video]) [data-name-tag] svg"),
    ).toBeVisible({ timeout: 15_000 });
    expect(await blockingAxeViolations(client.page)).toEqual([]);
    await client.context.close();
    await pro.context.close();
  });
});
