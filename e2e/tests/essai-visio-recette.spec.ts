import { randomInt, randomUUID } from "node:crypto";
import { type BrowserContext, expect, type Page, test } from "@playwright/test";
import { createBookableProfessional, readJson, runSql, type TestRange } from "./helpers/database";
import { canRunVideo } from "./helpers/media";
import { useOwnClientIp } from "./helpers/pro-login";
import { blockingAxeViolations, layoutProblems, singleThemeOf } from "./support/page-checks";

// Ticket 044 (décision 49) : en recette seulement, lien « Ouvrir la page de votre rendez-vous » sur C3, qui crée un
// lien `MANAGE` et ouvre C4, d'où part « Rejoindre la visio ». Premier serveur : interrupteur
// `STAGING_MANAGE_LINK_VISIBLE` absent (lien caché, action refusée). Deuxième serveur (`@video-on`) : interrupteur
// allumé. Le refus « branche main » ou « domaine rendo.ma » est couvert par les tests unitaires (pas de Render ici).

const TEXT = {
  fr: {
    submit: "Réserver",
    nameLabel: "Votre nom",
    phoneLabel: "Votre numéro WhatsApp",
    doneTitle: "Votre rendez-vous est réservé",
    finish: "Terminé",
    link: "Ouvrir la page de votre rendez-vous",
    notice:
      "Version d'essai : ce lien n'existe qu'ici. Dans l'appli publiée, il arrive dans le rappel WhatsApp. Pour une visio, gardez la page ouverte ou en favori : elle ne s'ouvre que 15 minutes avant l'heure.",
    c4PageTitle: (name: string) => `Votre rendez-vous · ${name}`,
    c4Title: "Votre rendez-vous",
    join: "Rejoindre la visio",
    videoTitle: "Votre visio",
    unsupportedTitle: "Ouvrez ce lien dans Chrome ou Safari",
  },
  ar: {
    submit: "حجز",
    nameLabel: "اسمكم",
    phoneLabel: "رقم واتساب الخاص بكم",
    doneTitle: "تم حجز موعدكم",
    link: "افتحوا صفحة موعدكم",
    notice:
      "نسخة تجريبية: هذا الرابط موجود هنا فقط. في التطبيق المنشور، يصلكم في تذكير واتساب. إذا كان الموعد بالفيديو، أبقوا الصفحة مفتوحة أو احفظوها في المفضلة: لا يُفتح الفيديو إلا قبل الموعد بـ15 دقيقة.",
    c4Title: "موعدكم",
  },
} as const;

type Locale = keyof typeof TEXT;

const DAY_MS = 24 * 60 * 60 * 1000;
const PRO_NAME = "Nadia Tazi";
const AFTER_SUBMIT = { timeout: 15_000 };

/** Chaque jour : matin en visio, après-midi sur place. */
const EVERY_DAY: TestRange[] = [0, 1, 2, 3, 4, 5, 6].flatMap((weekday) => [
  { weekday, start: "09:00", end: "12:00", mode: "VIDEO" as const },
  { weekday, start: "14:00", end: "17:00", mode: "IN_PERSON" as const },
]);

test.beforeEach(async ({ page }) => {
  await useOwnClientIp(page);
});

async function useLocale(context: BrowserContext, baseURL: string | undefined, locale: Locale) {
  await context.addCookies([{ name: "NEXT_LOCALE", value: locale, url: baseURL! }]);
}

/** Professionnel réservable ; réserve par C2 l'heure de 9 h (visio) ou 14 h (sur place) dans trois jours, puis C3. */
async function bookThroughC2(
  page: Page,
  options: { hour?: "09" | "14"; locale?: Locale } = {},
): Promise<{ slug: string }> {
  const { hour = "09", locale = "fr" } = options;
  const slug = `e2e-044-${randomUUID().slice(0, 8)}`;
  createBookableProfessional({ slug, displayName: PRO_NAME, theme: "CLAY", ranges: EVERY_DAY });
  const day = new Date(Date.now() + 3 * DAY_MS).toISOString().slice(0, 10);
  await page.goto(`/${slug}/reserver?creneau=${day}T${hour}:00Z`);
  await page.getByLabel(TEXT[locale].nameLabel, { exact: true }).fill("Essai visio");
  await page
    .getByLabel(TEXT[locale].phoneLabel, { exact: true })
    .fill(`+212 6${String(randomInt(10_000_000, 99_999_999))}`);
  await page.getByRole("button", { name: TEXT[locale].submit }).click();
  await expect(page).toHaveURL(`/${slug}/merci`, AFTER_SUBMIT);
  await expect(page.getByRole("heading", { level: 1, name: TEXT[locale].doneTitle })).toBeVisible();
  return { slug };
}

/** Nombre de liens `MANAGE` des rendez-vous du professionnel de ce lien. */
function manageLinkCount(slug: string): number {
  return readJson<number>(
    `SELECT count(*)::int FROM "AccessLink" l JOIN "Appointment" a ON a."id" = l."appointmentId" ` +
      `JOIN "Professional" p ON p."id" = a."professionalId" WHERE p."slug" = '${slug}' AND l."purpose" = 'MANAGE'`,
  );
}

/** Adresse du deuxième serveur (interrupteur allumé), à partir de celle du premier (`playwright.config.ts`). */
function secondServerUrl(baseURL: string | undefined): string {
  const url = new URL(baseURL!);
  url.port = String(Number(url.port) + 1);
  return url.origin;
}

test.describe("interrupteur éteint (défaut, premier serveur)", () => {
  test("C3 ne montre pas le lien ; un envoi direct du formulaire n'ouvre pas C4", async ({
    page,
    baseURL,
  }) => {
    const { slug } = await bookThroughC2(page);
    await expect(page.getByRole("link", { name: TEXT.fr.finish })).toBeVisible();
    await expect(page.getByRole("button", { name: TEXT.fr.link })).toHaveCount(0);
    await expect(page.getByText(TEXT.fr.notice)).toHaveCount(0);

    // Le formulaire du deuxième serveur (même site construit, même base, même clé du témoin), rejoué sur le
    // premier : l'action revérifie l'interrupteur et répond « introuvable », sans créer de lien.
    await page.goto(`${secondServerUrl(baseURL)}/${slug}/merci`);
    const form = page.locator("form", { has: page.getByRole("button", { name: TEXT.fr.link }) });
    await expect(form).toBeVisible();
    const fields = await form.evaluate((element) =>
      Object.fromEntries(
        Array.from(element.querySelectorAll<HTMLInputElement>("input[type=hidden]")).map((input) => [
          input.name,
          input.value,
        ]),
      ),
    );
    expect(Object.keys(fields).length).toBeGreaterThan(0);
    const response = await page.request.post(`${baseURL}/${slug}/merci`, {
      multipart: fields,
      headers: { origin: baseURL! },
      maxRedirects: 0,
    });
    expect(response.status()).toBe(404);
    expect(response.headers().location ?? "").not.toContain("/rdv/");
    expect(manageLinkCount(slug)).toBe(0);
  });
});

test.describe("interrupteur allumé (deuxième serveur) @video-on", () => {
  test("visio : C3 montre le lien et la mention, l'appui ouvre C4 du bon rendez-vous, puis C5 dans la fenêtre", async ({
    page,
    context,
  }) => {
    const { slug } = await bookThroughC2(page);
    const link = page.getByRole("button", { name: TEXT.fr.link });
    await expect(link).toBeVisible();
    await expect(page.getByText(TEXT.fr.notice)).toBeVisible();
    // Lien secondaire : « Terminé » reste la seule action principale, et vient après.
    await expect(page.getByRole("link", { name: TEXT.fr.finish })).toBeVisible();
    expect(await singleThemeOf(page)).toBe("clay");
    expect(await layoutProblems(page)).toEqual([]);
    expect(await blockingAxeViolations(page)).toEqual([]);
    // La page C3 n'a rien créé.
    expect(manageLinkCount(slug)).toBe(0);

    await link.click();
    await expect(page).toHaveURL(/\/rdv\/[A-Za-z0-9_-]{22}$/, AFTER_SUBMIT);
    const token = new URL(page.url()).pathname.split("/").pop()!;
    await expect(page).toHaveTitle(TEXT.fr.c4PageTitle(PRO_NAME));
    const card = page.getByRole("region", { name: TEXT.fr.c4Title });
    await expect(card).toContainText("9 h 00");
    expect(manageLinkCount(slug)).toBe(1);
    // Le jeton n'est dans aucun témoin, et l'adresse de C3 n'en porte pas.
    for (const cookie of await context.cookies()) expect(cookie.value).not.toContain(token);
    await page.goBack();
    await expect(page).toHaveURL(`/${slug}/merci`);

    // Rendez-vous déplacé dans la fenêtre de la visio (ouverte 15 minutes avant le début) : le lien reste valable.
    runSql(
      `UPDATE "Appointment" SET "startsAt" = now() + interval '10 minutes', "endsAt" = now() + interval '70 minutes' ` +
        `WHERE "professionalId" = (SELECT "id" FROM "Professional" WHERE "slug" = '${slug}');`,
    );
    await page.goto(`/rdv/${token}`);
    await page.getByRole("button", { name: TEXT.fr.join }).click();
    await expect(page).toHaveURL(/\/visio\/[A-Za-z0-9_-]{22}$/, AFTER_SUBMIT);
    // BUG-016 : sans WebRTC (WebKit de Playwright sous Windows), C5 montre à juste titre la page « navigateur non
    // permis » une fois prise en main ; le titre attendu dépend donc du navigateur, jamais de la vitesse de la page.
    const c5Title = (await canRunVideo(page)) ? TEXT.fr.videoTitle : TEXT.fr.unsupportedTitle;
    await expect(page.getByRole("heading", { level: 1, name: c5Title })).toBeVisible();
  });

  test("sur place, en arabe : le lien et la mention, de droite à gauche", async ({
    page,
    context,
    baseURL,
  }) => {
    await useLocale(context, baseURL, "ar");
    await bookThroughC2(page, { hour: "14", locale: "ar" });
    await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
    await expect(page.getByRole("button", { name: TEXT.ar.link })).toBeVisible();
    await expect(page.getByText(TEXT.ar.notice)).toBeVisible();
    expect(await layoutProblems(page)).toEqual([]);
    await page.getByRole("button", { name: TEXT.ar.link }).click();
    await expect(page).toHaveURL(/\/rdv\/[A-Za-z0-9_-]{22}$/, AFTER_SUBMIT);
    await expect(page.getByRole("heading", { level: 1, name: TEXT.ar.c4Title })).toBeVisible();
  });

  // Revue + QA (17/12/2026) : condition « police agrandie, petit écran » du ticket.
  for (const locale of ["fr", "ar"] as const) {
    test(`320 px, police à 200 %, ${locale} : le lien et la mention passent à la ligne sans être coupés`, async ({
      page,
      context,
      baseURL,
    }) => {
      await useLocale(context, baseURL, locale);
      await page.setViewportSize({ width: 320, height: 640 });
      await bookThroughC2(page, { locale });
      await page.addStyleTag({ content: "html { font-size: 200% !important; }" });
      const link = page.getByRole("button", { name: TEXT[locale].link });
      await expect(link).toBeVisible();
      await expect(page.getByText(TEXT[locale].notice)).toBeVisible();
      expect(await layoutProblems(page)).toEqual([]);
      // Le lien reste dans la largeur de l'écran et garde au moins 48 px de haut.
      const box = (await link.boundingBox())!;
      expect(box.x).toBeGreaterThanOrEqual(0);
      expect(box.x + box.width).toBeLessThanOrEqual(320);
      expect(box.height).toBeGreaterThanOrEqual(48);
    });
  }

  test("témoin de réservation absent : retour à C1, aucun lien créé", async ({ page }) => {
    const { slug } = await bookThroughC2(page);
    const link = page.getByRole("button", { name: TEXT.fr.link });
    await expect(link).toBeVisible();
    await page.context().clearCookies({ name: "rdv_booking" });
    await link.click();
    await expect(page).toHaveURL(`/${slug}`, AFTER_SUBMIT);
    expect(manageLinkCount(slug)).toBe(0);
  });

  test("rendez-vous annulé entre-temps : retour à C1, aucun lien créé", async ({ page }) => {
    const { slug } = await bookThroughC2(page);
    const link = page.getByRole("button", { name: TEXT.fr.link });
    await expect(link).toBeVisible();
    runSql(
      `UPDATE "Appointment" SET "status" = 'CANCELLED', "cancelledAt" = now(), "cancelledBy" = 'CLIENT' ` +
        `WHERE "professionalId" = (SELECT "id" FROM "Professional" WHERE "slug" = '${slug}');`,
    );
    await link.click();
    await expect(page).toHaveURL(`/${slug}`, AFTER_SUBMIT);
    expect(manageLinkCount(slug)).toBe(0);
  });
});

test.describe("interrupteur allumé, sans JavaScript @video-on", () => {
  test.use({ javaScriptEnabled: false });

  test("le formulaire marche sans JavaScript et ouvre C4", async ({ page }) => {
    // Sans JavaScript, C2 envoie aussi son formulaire au serveur : le parcours reste le même.
    const { slug } = await bookThroughC2(page);
    await page.getByRole("button", { name: TEXT.fr.link }).click();
    await expect(page).toHaveURL(/\/rdv\/[A-Za-z0-9_-]{22}$/, AFTER_SUBMIT);
    await expect(page).toHaveTitle(TEXT.fr.c4PageTitle(PRO_NAME));
    expect(manageLinkCount(slug)).toBe(1);
  });
});
