import { randomUUID } from "node:crypto";
import { expect, type Page, test } from "@playwright/test";
import {
  createBookableProfessional,
  createManagedAppointment,
  createProfessionalProfile,
  addWeeklyAvailability,
  type ProfessionalTheme,
  readJson,
  runSql,
} from "./helpers/database";
import { horizontalOverflow, signIn, useOwnClientIp } from "./helpers/pro-login";
import {
  addPushSubscription,
  fakeEndpoint,
  fakePushRecord,
  installFakePush,
  setFakePermission,
  sentPushesTo,
  storedEndpoints,
  waitForPush,
} from "./helpers/push";
import { blockingAxeViolations } from "./support/page-checks";

// Ticket 024 : notifications au professionnel (maquette `notifications.md`, décision 52). Ligne « Notifications »
// des Réglages, écran `/pro/reglages/notifications` (activer, bloquées, iPhone, navigateur sans notifications,
// échec), notification envoyée quand un client confirme ou annule, retour par P1 (`?retour=`), déconnexion.
// Le navigateur des tests n'a pas de vrai service de notification : il est simulé (`helpers/push.ts`) ; le site
// envoie par son faux service (`PUSH_MODE=fake`).

const SETTINGS_PATH = "/pro/reglages";
const NOTIFICATIONS_PATH = "/pro/reglages/notifications";
const NBSP = "\u00A0";
const NNBSP = "\u202F";

const TEXT = {
  fr: {
    title: "Notifications",
    pageTitle: "Notifications · Rendo",
    off: "Désactivées sur cet appareil",
    on: "Activées sur cet appareil",
    blocked: "Bloquées sur cet appareil",
    unavailable: "Pas disponibles ici",
    intro: "Recevez une notification sur cet appareil quand un client réserve, confirme ou annule.",
    exampleAlt: `Exemple de notification${NBSP}: Nouveau rendez-vous, Karim Benali, mardi 22 décembre à 14${NBSP}h${NBSP}30`,
    perDevice: "Ce réglage vaut pour cet appareil. Faites de même sur vos autres appareils.",
    perDeviceDesktop:
      "Ce réglage vaut pour cet ordinateur et ce navigateur. Activez-le aussi sur votre téléphone.",
    enable: "Activer les notifications",
    enabled: "Les notifications sont activées sur cet appareil.",
    testSent: "Une notification d'essai vient de s'afficher.",
    testMissing: `Rien ne s'est affiché${NNBSP}? Vérifiez que le mode «${NBSP}Ne pas déranger${NBSP}» est coupé.`,
    disable: "Désactiver sur cet appareil",
    disabledDone: "Les notifications sont désactivées sur cet appareil.",
    denied: "Les notifications sont bloquées pour Rendo sur cet appareil.",
    howTitle: "Pour les débloquer",
    desktopStep1: "Cliquez sur l'icône juste à côté de l'adresse.",
    chromeStep1: "Touchez l'icône juste à côté de l'adresse, en haut.",
    appStep1: "Ouvrez les Paramètres du téléphone.",
    iphoneStep1: "Ouvrez les Réglages de l'iPhone.",
    after: `Revenez ensuite ici${NBSP}: l'écran se mettra à jour tout seul.`,
    iphoneTitle: "Sur iPhone, ajoutez d'abord Rendo à votre écran d'accueil",
    iphoneUpdate: "Il faut un iPhone à jour (iOS 16.4 ou plus récent).",
    unsupported: "Ce navigateur ne peut pas afficher les notifications de Rendo.",
    unsupportedHow: "Ouvrez Rendo dans Chrome, Edge, Firefox ou Safari.",
    error: "Les notifications n'ont pas pu être activées. Réessayez dans un instant.",
    testTitle: "Notifications activées",
    back: "Retour aux réglages",
    logout: "Se déconnecter",
  },
  ar: {
    title: "الإشعارات",
    pageTitle: "الإشعارات · روندو",
    off: "غير مفعّلة على هذا الجهاز",
    on: "مفعّلة على هذا الجهاز",
    enable: "تفعيل الإشعارات",
    enabled: "الإشعارات مفعّلة على هذا الجهاز.",
    disable: "إيقاف الإشعارات على هذا الجهاز",
    exampleAlt: "مثال لإشعار: موعد جديد، كريم بنعلي، الثلاثاء 22 دجنبر على الساعة 14:30",
    testTitle: "تم تفعيل الإشعارات",
  },
} as const;

type Locale = keyof typeof TEXT;

test.describe.configure({ timeout: 120_000 });

test.beforeEach(async ({ page }) => {
  await useOwnClientIp(page);
});

/** Nouveau professionnel prêt, connecté, dans cette langue ; la page n'est pas encore ouverte. */
async function signInReady(
  page: Page,
  options: { theme?: ProfessionalTheme; locale?: Locale; baseURL?: string } = {},
): Promise<{ email: string; slug: string }> {
  const slug = `e2e-${randomUUID()}`;
  const email = await signIn(page);
  createProfessionalProfile(email, options.theme ?? "CLAY", slug);
  addWeeklyAvailability(email);
  if (options.locale === "ar") {
    await page.context().addCookies([{ name: "NEXT_LOCALE", value: "ar", url: options.baseURL! }]);
  }
  return { email, slug };
}

const ui = {
  row: (page: Page, locale: Locale = "fr") =>
    page.locator("main").getByRole("link", { name: new RegExp(`^${TEXT[locale].title}`) }),
  enable: (page: Page, locale: Locale = "fr") => page.getByRole("button", { name: TEXT[locale].enable }),
  disable: (page: Page, locale: Locale = "fr") => page.getByRole("button", { name: TEXT[locale].disable }),
  title: (page: Page, locale: Locale = "fr") =>
    page.getByRole("heading", { level: 1, name: TEXT[locale].title, exact: true }),
};

/** Écran ouvert et état de l'appareil lu (le bouton « Activer » ou un encadré est affiché). */
async function openNotifications(page: Page, locale: Locale = "fr") {
  await page.goto(NOTIFICATIONS_PATH);
  await expect(ui.title(page, locale)).toBeVisible();
  await expect(page.locator('main [aria-busy="true"]')).toHaveCount(0);
}

for (const locale of ["fr", "ar"] as const) {
  test(`${locale} : ligne des Réglages, aucune question au chargement, activer puis désactiver`, async ({
    page,
    baseURL,
  }) => {
    const errors: string[] = [];
    page.on("pageerror", (error) => errors.push(error.message));
    const t = TEXT[locale];
    const { endpoint } = await installFakePush(page);
    const { email } = await signInReady(page, { locale, baseURL });

    await page.goto(SETTINGS_PATH);
    // Ligne sous « Langue », valeur calculée sur cet appareil, sans poser la question.
    await expect(ui.row(page, locale)).toHaveAccessibleName(`${t.title} ${t.off}`);
    await expect(ui.row(page, locale)).toHaveAttribute("href", NOTIFICATIONS_PATH);
    await ui.row(page, locale).click();
    await expect(page).toHaveURL(new RegExp(`${NOTIFICATIONS_PATH}$`));
    await expect(page).toHaveTitle(t.pageTitle);
    await expect(page.getByRole("img", { name: t.exampleAlt })).toBeVisible();
    await expect(ui.enable(page, locale)).toBeVisible();
    expect((await fakePushRecord(page)).requestPermission).toBe(0);

    await ui.enable(page, locale).click();
    const done = page.getByRole("status").filter({ hasText: t.enabled });
    await expect(done).toBeVisible();
    await expect(done).toBeFocused();
    await expect(ui.disable(page, locale)).toBeVisible();
    const record = await fakePushRecord(page);
    expect(record.requestPermission).toBe(1);
    // Notification d'essai affichée par l'appareil lui-même, dans la langue de l'écran.
    expect(record.shown.map((shown) => shown.title)).toEqual([t.testTitle]);
    expect(record.shown[0]!.options).toMatchObject({ lang: locale, dir: locale === "ar" ? "rtl" : "ltr" });
    expect(storedEndpoints(email)).toEqual([endpoint]);

    // Retour aux Réglages : « Activées ».
    await page.goto(SETTINGS_PATH);
    await expect(ui.row(page, locale)).toHaveAccessibleName(`${t.title} ${t.on}`);

    // Désactiver : sans confirmation, l'appareil est retiré partout.
    await openNotifications(page, locale);
    await ui.disable(page, locale).click();
    await expect(ui.enable(page, locale)).toBeVisible();
    expect(storedEndpoints(email)).toEqual([]);
    expect((await fakePushRecord(page)).endpoint).toBeNull();
    expect(errors).toEqual([]);
  });
}

test("textes de l'écran : ordinateur ou téléphone ; après l'activation, essai et conseil", async ({
  page,
  baseURL,
  isMobile,
}) => {
  const t = TEXT.fr;
  await installFakePush(page);
  await signInReady(page, { baseURL });
  await openNotifications(page);
  await expect(page.getByText(t.intro)).toBeVisible();
  await expect(page.getByText(isMobile ? t.perDevice : t.perDeviceDesktop)).toBeVisible();
  await ui.enable(page).click();
  await expect(page.getByText(t.testSent)).toBeVisible();
  await expect(page.getByText(t.testMissing)).toBeVisible();
  // Visite suivante : carte d'état, plus de message d'essai.
  await page.reload();
  await expect(page.getByText(t.enabled)).toBeVisible();
  await expect(page.getByText(t.testSent)).toHaveCount(0);
  await expect(ui.disable(page)).toBeVisible();
});

test("refus : bloquées, étapes de l'appareil, plus de bouton ; débloquées : l'écran se met à jour seul", async ({
  page,
  baseURL,
  isMobile,
  browserName,
}) => {
  const t = TEXT.fr;
  await installFakePush(page, { answer: "denied" });
  const { email } = await signInReady(page, { baseURL });
  await openNotifications(page);
  await ui.enable(page).click();
  await expect(page.getByText(t.denied)).toBeVisible();
  await expect(ui.title(page)).toBeFocused();
  await expect(page.getByRole("heading", { level: 2, name: t.howTitle })).toBeVisible();
  const firstStep = !isMobile ? t.desktopStep1 : browserName === "webkit" ? t.iphoneStep1 : t.chromeStep1;
  await expect(page.locator("main ol li").first()).toHaveText(`1${firstStep}`);
  await expect(page.getByText(t.after)).toBeVisible();
  await expect(page.locator("main button")).toHaveCount(0);
  expect(storedEndpoints(email)).toEqual([]);

  await page.goto(SETTINGS_PATH);
  await expect(ui.row(page)).toHaveAccessibleName(`${t.title} ${t.blocked}`);

  // Débloquées dans les réglages du navigateur, puis retour sur l'écran : le bouton revient sans recharger.
  await openNotifications(page);
  await setFakePermission(page, "default");
  await page.evaluate(() => window.dispatchEvent(new Event("focus")));
  await expect(ui.enable(page)).toBeVisible();
});

test("appli Android : étapes des paramètres du téléphone", async ({
  page,
  baseURL,
  isMobile,
  browserName,
}) => {
  test.skip(!isMobile || browserName !== "chromium", "téléphone Android seulement");
  await installFakePush(page, { initialPermission: "denied", isStandalone: true });
  await signInReady(page, { baseURL });
  await openNotifications(page);
  await expect(page.locator("main ol li").first()).toHaveText(`1${TEXT.fr.appStep1}`);
});

test("iPhone dans Safari : ajouter d'abord à l'écran d'accueil ; iOS trop ancien", async ({
  page,
  baseURL,
  isMobile,
  browserName,
}) => {
  test.skip(!isMobile || browserName !== "webkit", "iPhone seulement");
  const t = TEXT.fr;
  await installFakePush(page, { hasPushManager: false });
  await signInReady(page, { baseURL });
  await openNotifications(page);
  await expect(page.getByRole("heading", { level: 2, name: t.iphoneTitle })).toBeVisible();
  await expect(page.locator("main ol li")).toHaveCount(3);
  await expect(page.getByText(t.iphoneUpdate)).toBeVisible();
  await expect(page.locator("main button")).toHaveCount(0);
  await page.goto(SETTINGS_PATH);
  await expect(ui.row(page)).toHaveAccessibleName(`${t.title} ${t.unavailable}`);
});

test("navigateur sans notifications : explication, pas de bouton", async ({
  page,
  baseURL,
  isMobile,
  browserName,
}) => {
  test.skip(isMobile && browserName === "webkit", "sur iPhone : cas précédent");
  await installFakePush(page, { hasPushManager: false });
  await signInReady(page, { baseURL });
  await openNotifications(page);
  await expect(page.getByText(TEXT.fr.unsupported)).toBeVisible();
  await expect(page.getByText(TEXT.fr.unsupportedHow)).toBeVisible();
  await expect(page.locator("main button")).toHaveCount(0);
});

test("échec de l'enregistrement : encadré d'erreur, abonnement du navigateur retiré, bouton de nouveau là", async ({
  page,
  baseURL,
}) => {
  // Service inconnu : le serveur refuse l'abonnement.
  await installFakePush(page, { endpoint: "https://push.example.invalid/e2e" });
  const { email } = await signInReady(page, { baseURL });
  await openNotifications(page);
  await ui.enable(page).click();
  const alert = page.getByRole("alert").filter({ hasText: TEXT.fr.error });
  await expect(alert).toBeVisible();
  await expect(ui.enable(page)).toBeVisible();
  const record = await fakePushRecord(page);
  expect(record.endpoint).toBeNull();
  expect(record.unsubscribed).toBe(1);
  expect(storedEndpoints(email)).toEqual([]);
});

test("hors ligne : message, rien n'est demandé", async ({ page, baseURL, context }) => {
  await installFakePush(page);
  await signInReady(page, { baseURL });
  await openNotifications(page);
  await context.setOffline(true);
  await ui.enable(page).click();
  await expect(
    page.getByText("Vous semblez hors ligne. Vérifiez votre connexion, puis réessayez."),
  ).toBeVisible();
  expect((await fakePushRecord(page)).requestPermission).toBe(0);
  await context.setOffline(false);
});

test("déconnexion : cet appareil ne reçoit plus les notifications", async ({ page, baseURL }) => {
  await installFakePush(page);
  const { email } = await signInReady(page, { baseURL });
  await openNotifications(page);
  await ui.enable(page).click();
  await expect(ui.disable(page)).toBeVisible();
  expect(storedEndpoints(email)).toHaveLength(1);
  await page.goto(SETTINGS_PATH);
  await page.getByRole("button", { name: new RegExp(`^${TEXT.fr.logout}`) }).click();
  await expect(page).toHaveURL(/\/pro\/connexion$/);
  expect(storedEndpoints(email)).toEqual([]);
  expect((await fakePushRecord(page)).endpoint).toBeNull();
});

// Date des rendez-vous de ces tests : dans 10 jours à 14 h 30, heure du Maroc (= UTC, ADR 006), écrite comme la
// notification doit l'écrire (jour et mois en toutes lettres, jamais « aujourd'hui » ni « demain »).
const FR_WEEKDAYS = ["dimanche", "lundi", "mardi", "mercredi", "jeudi", "vendredi", "samedi"];
const FR_MONTHS = [
  "janvier",
  "février",
  "mars",
  "avril",
  "mai",
  "juin",
  "juillet",
  "août",
  "septembre",
  "octobre",
  "novembre",
  "décembre",
];
const AR_WEEKDAYS = ["الأحد", "الاثنين", "الثلاثاء", "الأربعاء", "الخميس", "الجمعة", "السبت"];
const AR_MONTHS = [
  "يناير",
  "فبراير",
  "مارس",
  "أبريل",
  "ماي",
  "يونيو",
  "يوليوز",
  "غشت",
  "شتنبر",
  "أكتوبر",
  "نونبر",
  "دجنبر",
];

function appointmentIn10Days(): { startsAt: Date; fr: string; ar: string } {
  const day = new Date(Date.now() + 10 * 86_400_000);
  const startsAt = new Date(Date.UTC(day.getUTCFullYear(), day.getUTCMonth(), day.getUTCDate(), 14, 30));
  const dayOfMonth = startsAt.getUTCDate();
  const weekday = startsAt.getUTCDay();
  const month = startsAt.getUTCMonth();
  return {
    startsAt,
    fr: `${FR_WEEKDAYS[weekday]} ${dayOfMonth === 1 ? "1er" : dayOfMonth} ${FR_MONTHS[month]} à 14${NBSP}h${NBSP}30`,
    ar: `${AR_WEEKDAYS[weekday]} ${dayOfMonth} ${AR_MONTHS[month]} على الساعة 14:30`,
  };
}

function appointmentIdOfSlug(slug: string): string {
  return readJson<string>(
    `SELECT a."id" FROM "Appointment" a JOIN "Professional" p ON p."id" = a."professionalId" WHERE p."slug" = '${slug}'`,
  );
}

test("le client confirme : notification au professionnel, nom et date complète, jamais le numéro", async ({
  page,
}) => {
  const slug = `n-${randomUUID().slice(0, 8)}`;
  createBookableProfessional({ slug, ranges: [] });
  const endpoint = fakeEndpoint();
  addPushSubscription(slug, endpoint);
  const when = appointmentIn10Days();
  const token = createManagedAppointment({ slug, startsAt: when.startsAt });
  await page.goto(`/rdv/${token}`);
  await expect(page.locator("[data-hydrated]")).toBeAttached();
  await page.getByRole("button", { name: "Je confirme" }).click();
  await expect(page.getByRole("status").first()).toBeVisible();

  const push = await waitForPush(endpoint);
  const appointmentId = appointmentIdOfSlug(slug);
  expect(push.message).toEqual({
    title: "Rendez-vous confirmé",
    body: `Client e2e · ${when.fr}`,
    url: `/pro/rendez-vous/${appointmentId}`,
    tag: appointmentId,
    lang: "fr",
  });
  expect(push.topic).toBe(appointmentId.replace(/-/g, ""));
  expect(JSON.stringify(push)).not.toMatch(/\+212|aujourd|demain/);
});

test("le client réserve par le lien : « Nouveau rendez-vous », sans son numéro, une seule fois", async ({
  page,
}) => {
  const slug = `n-${randomUUID().slice(0, 8)}`;
  const when = appointmentIn10Days();
  createBookableProfessional({
    slug,
    ranges: [{ weekday: when.startsAt.getUTCDay(), start: "14:00", end: "17:00", mode: "IN_PERSON" }],
    durationMin: 30,
  });
  const endpoint = fakeEndpoint();
  addPushSubscription(slug, endpoint);
  const digits = String(10_000_000 + Math.floor(Math.random() * 89_999_999));
  await page.goto(`/${slug}/reserver?creneau=${when.startsAt.toISOString().slice(0, 16)}Z`);
  await page.getByLabel("Votre nom", { exact: true }).fill("Salma Idrissi");
  await page.getByLabel("Votre numéro WhatsApp", { exact: true }).fill(`06${digits}`);
  await page.getByRole("button", { name: "Réserver" }).click();
  await expect(page).toHaveURL(`/${slug}/merci`, { timeout: 15_000 });

  const push = await waitForPush(endpoint);
  expect(push.message).toMatchObject({
    title: "Nouveau rendez-vous",
    body: `Salma Idrissi · ${when.fr}`,
    url: `/pro/rendez-vous/${appointmentIdOfSlug(slug)}`,
    lang: "fr",
  });
  expect(JSON.stringify(push)).not.toContain(digits);
  await page.waitForTimeout(1_500);
  expect(sentPushesTo(endpoint)).toHaveLength(1);
});

test("le client annule depuis C4, professionnel en arabe : titre, nom isolé et date en arabe", async ({
  page,
}) => {
  const slug = `n-${randomUUID().slice(0, 8)}`;
  createBookableProfessional({ slug, ranges: [] });
  runSql(`UPDATE "Professional" SET "locale" = 'ar' WHERE "slug" = '${slug}';`);
  const endpoint = fakeEndpoint();
  addPushSubscription(slug, endpoint);
  const when = appointmentIn10Days();
  const token = createManagedAppointment({ slug, startsAt: when.startsAt });
  await page.goto(`/rdv/${token}`);
  await expect(page.locator("[data-hydrated]")).toBeAttached();
  await page.getByRole("link", { name: "Annuler le rendez-vous" }).click();
  await page.getByRole("button", { name: "Oui, annuler" }).click();
  await expect(page.getByRole("status").first()).toBeVisible();

  const push = await waitForPush(endpoint);
  expect(push.message).toMatchObject({
    title: "موعد ألغاه الزبون",
    body: `\u2068Client e2e\u2069 · ${when.ar}`,
    lang: "ar",
  });
});

test("le professionnel annule lui-même (P6) : aucune notification", async ({ page, baseURL }) => {
  const { slug } = await signInReady(page, { baseURL });
  const endpoint = fakeEndpoint();
  addPushSubscription(slug, endpoint);
  createManagedAppointment({ slug, startsAt: appointmentIn10Days().startsAt });
  const appointmentId = appointmentIdOfSlug(slug);
  await page.goto(`/pro/rendez-vous/${appointmentId}`);
  await page.getByRole("link", { name: "Annuler le rendez-vous", exact: true }).click();
  await page.getByRole("button", { name: "Oui, annuler le rendez-vous", exact: true }).click();
  await expect
    .poll(() => readJson<string>(`SELECT "status" FROM "Appointment" WHERE "id" = '${appointmentId}'`))
    .toBe("CANCELLED");
  // L'envoi part après la réponse : on laisse à un envoi fautif le temps d'arriver.
  await page.waitForTimeout(3_000);
  expect(sentPushesTo(endpoint)).toEqual([]);
});

test("appui sur la notification : P1 mène au rendez-vous, déjà connecté ou après la connexion", async ({
  page,
  baseURL,
}) => {
  await signInReady(page, { baseURL });
  await page.goto(`/pro/connexion?retour=${encodeURIComponent(SETTINGS_PATH)}`);
  await expect(page).toHaveURL(new RegExp(`${SETTINGS_PATH}$`));
  // Adresse hors de l'espace du professionnel : ignorée, arrivée habituelle.
  for (const unsafe of ["//exemple.com/pro/x", "https://exemple.com/pro", "/rdv/abc"]) {
    await page.goto(`/pro/connexion?retour=${encodeURIComponent(unsafe)}`);
    await expect(page).toHaveURL(new RegExp(`${baseURL}/pro(/agenda)?$`));
  }
  // Formes encodées (points, barres doublées, barre oblique inverse) : on ne quitte jamais le site.
  for (const query of [
    "%2F%2Fexemple.com",
    "%2F%5Cexemple.com",
    "/pro/%5C%5Cexemple.com",
    "/pro/%252e%252e/%252e%252e//exemple.com",
    "/pro/%2F%2Fexemple.com",
    "/pro%2F..%2F..%2F%2Fexemple.com",
  ]) {
    await page.goto(`/pro/connexion?retour=${query}`).catch(() => undefined);
    expect(new URL(page.url()).origin, query).toBe(new URL(baseURL!).origin);
  }
});

test("adresse sans compte : P1 garde le retour jusqu'après la connexion", async ({ page }) => {
  await page.goto(`/pro/connexion?retour=${encodeURIComponent(SETTINGS_PATH)}`);
  await expect(page.locator('form:has(#pro-login-email) input[type="hidden"][name="retour"]')).toHaveValue(
    SETTINGS_PATH,
  );
  // Ticket 013 : le bouton « Continuer avec Google » (son propre formulaire) garde aussi le retour.
  await expect(
    page
      .locator("form")
      .filter({ has: page.getByRole("button", { name: "Continuer avec Google" }) })
      .locator('input[type="hidden"][name="retour"]'),
  ).toHaveValue(SETTINGS_PATH);
});

for (const theme of ["CLAY", "NIGHT_SAFFRON", "INK"] as const) {
  test(`thème ${theme} : aucune violation d'accessibilité bloquante (désactivées, puis activées)`, async ({
    page,
    baseURL,
  }) => {
    await installFakePush(page);
    await signInReady(page, { baseURL, theme });
    await openNotifications(page);
    expect(await blockingAxeViolations(page)).toEqual([]);
    await ui.enable(page).click();
    await expect(ui.disable(page)).toBeVisible();
    expect(await blockingAxeViolations(page)).toEqual([]);
  });
}

for (const locale of ["fr", "ar"] as const) {
  test(`${locale} : 320 px et police à 200 %, rien de coupé ni de défilement de côté`, async ({
    page,
    baseURL,
    isMobile,
  }) => {
    test.skip(!isMobile, "petit écran : sur téléphone");
    await installFakePush(page, { answer: "denied" });
    await page.setViewportSize({ width: 320, height: 640 });
    await signInReady(page, { baseURL, locale });
    await page.goto(NOTIFICATIONS_PATH);
    await expect(ui.enable(page, locale)).toBeVisible();
    await page.addStyleTag({ content: "html { font-size: 200% !important; }" });
    expect(await horizontalOverflow(page)).toBeLessThanOrEqual(0);
    await ui.enable(page, locale).click();
    await expect(page.locator("main ol li")).toHaveCount(3);
    expect(await horizontalOverflow(page)).toBeLessThanOrEqual(0);
  });
}

// Revue + QA du 19/12/2026 : à 320 px et police à 200 %, le texte de l'exemple se coupait lettre par lettre (colonne
// d'environ 30 px à côté de l'icône) sans défilement de côté, donc invisible pour le test précédent. Le titre
// « Nouveau rendez-vous » doit tenir en trois lignes au plus.
for (const locale of ["fr", "ar"] as const) {
  test(`${locale} : 320 px et police à 200 %, l'exemple de notification reste lisible`, async ({
    page,
    baseURL,
    isMobile,
  }) => {
    test.skip(!isMobile, "petit écran : sur téléphone");
    await installFakePush(page);
    await page.setViewportSize({ width: 320, height: 640 });
    await signInReady(page, { baseURL, locale });
    await page.goto(NOTIFICATIONS_PATH);
    await expect(ui.enable(page, locale)).toBeVisible();
    await page.addStyleTag({ content: "html { font-size: 200% !important; }" });
    const lines = await page
      .getByRole("img", { name: TEXT[locale].exampleAlt })
      .locator("span.font-semibold")
      .evaluate((title) => {
        const style = getComputedStyle(title);
        return title.getBoundingClientRect().height / parseFloat(style.lineHeight);
      });
    expect(lines).toBeLessThanOrEqual(3.2);
  });
}
