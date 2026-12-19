import { randomUUID } from "node:crypto";
import { expect, type Page, test } from "@playwright/test";
import {
  addAppointments,
  addWeeklyAvailability,
  appointmentIdOf,
  createBookableProfessional,
  createManagedAppointment,
  createProfessionalProfile,
  type ProfessionalTheme,
  readManagedAppointment,
  type TestManagedAppointment,
} from "./helpers/database";
import { canRunVideo } from "./helpers/media";
import { signIn, useOwnClientIp } from "./helpers/pro-login";
import { blockingAxeViolations, layoutProblems, singleThemeOf } from "./support/page-checks";

// Ticket 022-d : boutons « Rejoindre la visio » de C4 (client) et P6 (professionnel), étiquette « Visio ouverte » de
// l'agenda P5 (maquette `c5-visio.md`, partie 2.5, validée le 2026-12-17, décision 46). Fenêtre de la visio : 15 min
// avant le début → 30 min après la fin. Tests `@video-on` : deuxième serveur (interrupteur `VIDEO_VISIBLE` allumé) ;
// les autres : premier serveur, visio cachée. Aucun test n'entre dans la salle (ticket 022-c).

const MINUTE_MS = 60_000;
const PRO_NAME = "Nadia Tazi";

/** Textes exacts du ticket (clés `clientAppointment`, `proAppointment`, `appointment`, `proAgenda`). */
const TEXT = {
  fr: {
    join: "Rejoindre la visio",
    confirm: "Je confirme",
    cancel: "Annuler le rendez-vous",
    question: "Confirmez ce rendez-vous, ou annulez-le si vous n'êtes plus disponible.",
    opensAtClient: /^La visio ouvrira à .+ \(heure du Maroc, GMT\), sur cette page\. Rien à installer\.$/,
    opensAtPro: /^La visio ouvrira à [^()]+, sur cette page\.$/,
    openNowClient: "La visio est ouverte. Rien à installer.",
    openNow: "La visio est ouverte.",
    startedClient: "Votre rendez-vous a commencé.",
    startedPro: "Ce rendez-vous a commencé",
    videoOpenTag: "Visio ouverte",
    videoTitle: "Votre visio",
    unsupportedTitle: "Ouvrez ce lien dans Chrome ou Safari",
  },
  ar: {
    join: "الانضمام إلى الفيديو",
    cancel: "إلغاء الموعد",
    openNowClient: "مكالمة الفيديو مفتوحة الآن. لا حاجة لتثبيت أي شيء.",
    opensAtClient:
      /^ستُفتح مكالمة الفيديو على الساعة .+ \(بتوقيت المغرب، GMT\)، في هذه الصفحة\. لا حاجة لتثبيت أي شيء\.$/,
    openNow: "مكالمة الفيديو مفتوحة الآن.",
    videoOpenTag: "الفيديو مفتوح",
  },
} as const;

/** Rendez-vous en visio d'une heure commençant dans `startsInMin` minutes, ouvert par son lien `MANAGE` (C4). */
function prepareC4(
  startsInMin: number,
  options: Partial<Omit<TestManagedAppointment, "slug" | "startsAt">> & { theme?: ProfessionalTheme } = {},
): string {
  const slug = `c4v-${randomUUID().slice(0, 8)}`;
  createBookableProfessional({ slug, displayName: PRO_NAME, theme: options.theme ?? "CLAY", ranges: [] });
  return createManagedAppointment({
    slug,
    startsAt: new Date(Date.now() + startsInMin * MINUTE_MS),
    mode: "VIDEO",
    ...options,
  });
}

const videoLine = (page: Page) => page.locator("[data-video-line]");

/** Professionnel connecté avec un rendez-vous en visio commençant dans `startsInMin` minutes ; renvoie son identifiant. */
/** Descend tout en bas de la page (la barre collée du bas de P6 reprend sa place). */
async function scrollToEnd(page: Page): Promise<void> {
  await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
}

async function prepareP6(page: Page, startsInMin: number, name = "Salma Bennani"): Promise<string> {
  await useOwnClientIp(page);
  const email = await signIn(page);
  createProfessionalProfile(email, "CLAY", `e2e-${randomUUID()}`);
  addWeeklyAvailability(email);
  addAppointments(email, [{ name, startsAt: new Date(Date.now() + startsInMin * MINUTE_MS), mode: "VIDEO" }]);
  return appointmentIdOf(email, name);
}

test.describe("visio cachée (interrupteur VIDEO_VISIBLE éteint, défaut)", () => {
  test("C4 dans la fenêtre : écran de l'étape 5, ni bouton ni phrase de la visio", async ({ page }) => {
    const token = prepareC4(5);
    await page.goto(`/rdv/${token}`);
    await expect(page.getByRole("button", { name: TEXT.fr.confirm })).toBeVisible();
    await expect(page.getByText(TEXT.fr.question)).toBeVisible();
    await expect(page.getByRole("button", { name: TEXT.fr.join })).toHaveCount(0);
    await expect(videoLine(page)).toHaveCount(0);
  });

  test("P6 et agenda dans la fenêtre : ni bouton, ni phrase, ni étiquette", async ({ page }) => {
    const id = await prepareP6(page, 5);
    await page.goto(`/pro/rendez-vous/${id}`);
    await expect(page.getByRole("link", { name: TEXT.fr.cancel })).toBeVisible();
    await expect(page.getByRole("link", { name: TEXT.fr.join })).toHaveCount(0);
    await expect(videoLine(page)).toHaveCount(0);
    await expect(page.getByText(TEXT.fr.videoOpenTag, { exact: true })).toHaveCount(0);
    await page.goto("/pro");
    // Ordinateur : affichage Semaine par défaut (la liste du jour est alors dans la page, cachée).
    await expect(
      page.locator(`[data-appointment-id="${id}"], [data-week-block="${id}"]`).first(),
    ).toBeAttached();
    await expect(page.locator("[data-video-open]")).toHaveCount(0);
  });
});

test.describe("C4 : « Rejoindre la visio » (ticket 022-d) @video-on", () => {
  test("avant l'ouverture : heure d'ouverture du Maroc, barre inchangée", async ({ page }) => {
    const token = prepareC4(60 * 24);
    await page.goto(`/rdv/${token}`);
    await expect(videoLine(page)).toHaveText(TEXT.fr.opensAtClient);
    await expect(videoLine(page)).toHaveAttribute("role", "status");
    await expect(page.getByRole("button", { name: TEXT.fr.confirm })).toBeVisible();
    await expect(page.getByRole("link", { name: TEXT.fr.cancel })).toBeVisible();
    await expect(page.getByRole("button", { name: TEXT.fr.join })).toHaveCount(0);
    expect(await layoutProblems(page)).toEqual([]);
    expect(await blockingAxeViolations(page)).toEqual([]);
  });

  test("fenêtre ouverte, avant le début : seul bouton plein, « Je confirme » absent, puis l'écran C5", async ({
    page,
  }) => {
    const token = prepareC4(10);
    await page.goto(`/rdv/${token}`);
    await expect(videoLine(page)).toHaveText(TEXT.fr.openNowClient);
    const join = page.getByRole("button", { name: TEXT.fr.join });
    await expect(join).toBeVisible();
    await expect(page.getByRole("button", { name: TEXT.fr.confirm })).toHaveCount(0);
    await expect(page.getByText(TEXT.fr.question)).toHaveCount(0);
    // « Annuler » reste, à contour, sous le bouton (téléphone) ou après lui (ordinateur).
    const cancel = page.getByRole("link", { name: TEXT.fr.cancel });
    await expect(cancel).toBeVisible();
    const [joinBox, cancelBox] = [await join.boundingBox(), await cancel.boundingBox()];
    expect(joinBox!.y < cancelBox!.y || joinBox!.x < cancelBox!.x).toBe(true);
    expect(await layoutProblems(page)).toEqual([]);
    expect(await blockingAxeViolations(page)).toEqual([]);

    await join.click();
    await expect(page).toHaveURL(/\/visio\/[A-Za-z0-9_-]{22}$/);
    // BUG-016 : sans WebRTC (WebKit de Playwright sous Windows), C5 montre à juste titre la page « navigateur non
    // permis » une fois prise en main ; le titre attendu dépend donc du navigateur, jamais de la vitesse de la page.
    const c5Title = (await canRunVideo(page)) ? TEXT.fr.videoTitle : TEXT.fr.unsupportedTitle;
    await expect(page.getByRole("heading", { level: 1, name: c5Title })).toBeVisible();
    // Rejoindre ne vaut pas confirmation : le rendez-vous reste « Réservé » (décision 46).
    expect(readManagedAppointment(token)).toMatchObject({ status: "BOOKED", confirmedAt: null });
  });

  test("après le début, en arabe : « الانضمام إلى الفيديو » seul, de droite à gauche", async ({ page }) => {
    const token = prepareC4(-10, { locale: "ar", status: "CONFIRMED", theme: "INK" });
    await page.goto(`/rdv/${token}`);
    await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
    await expect(videoLine(page)).toHaveText(TEXT.ar.openNowClient);
    await expect(page.getByRole("button", { name: TEXT.ar.join })).toBeVisible();
    await expect(page.getByRole("link", { name: TEXT.ar.cancel })).toHaveCount(0);
    expect(await layoutProblems(page)).toEqual([]);
    expect(await blockingAxeViolations(page)).toEqual([]);
  });

  test("après la fin, fenêtre encore ouverte : on peut encore rejoindre ; à la fermeture, plus rien", async ({
    page,
  }) => {
    const open = prepareC4(-70);
    await page.goto(`/rdv/${open}`);
    await expect(page.getByRole("button", { name: TEXT.fr.join })).toBeVisible();
    await expect(page.getByText(TEXT.fr.startedClient)).toHaveCount(0);
    // Fermée (fin + 30 min) : le lien du rappel expire en même temps ; un lien encore valable montre « Passé ».
    const closed = prepareC4(-95, { linkExpiresAt: new Date(Date.now() + 60 * MINUTE_MS) });
    await page.goto(`/rdv/${closed}`);
    await expect(page.getByRole("button", { name: TEXT.fr.join })).toHaveCount(0);
    await expect(videoLine(page)).toHaveCount(0);
  });

  test("page restée ouverte : le bouton apparaît seul à l'heure d'ouverture, annoncé", async ({ page }) => {
    test.setTimeout(120_000);
    // Ouverture dans 15 secondes (début dans 15 min 15 s) : de la marge pour charger la page sur un poste chargé.
    const token = prepareC4(15 + 0.25);
    await page.goto(`/rdv/${token}`);
    await expect(videoLine(page)).toHaveText(TEXT.fr.opensAtClient);
    await expect(page.getByRole("button", { name: TEXT.fr.confirm })).toBeVisible();
    // Sans rechargement : la même zone `role="status"` change de texte.
    const line = await videoLine(page).elementHandle();
    // Première demande juste après l'ouverture, puis une toutes les 30 s si elle échoue (revue + QA, I1).
    await expect(page.getByRole("button", { name: TEXT.fr.join })).toBeVisible({ timeout: 75_000 });
    await expect(videoLine(page)).toHaveText(TEXT.fr.openNowClient);
    expect(await line!.evaluate((element) => element.isConnected)).toBe(true);
    await expect(page.getByRole("button", { name: TEXT.fr.confirm })).toHaveCount(0);
  });

  test("hors ligne à l'heure d'ouverture : pas de rechargement, le bouton apparaît au retour du réseau", async ({
    page,
    context,
  }) => {
    test.setTimeout(120_000);
    const token = prepareC4(15 + 0.25);
    await page.goto(`/rdv/${token}`);
    await expect(videoLine(page)).toHaveText(TEXT.fr.opensAtClient);
    // Repère posé dans la page : un rechargement complet l'effacerait.
    await page.evaluate(() => Object.assign(window, { __sameDocument022d: true }));
    await context.setOffline(true);
    // L'heure d'ouverture passe hors ligne (ouverture dans 15 s, première demande 1 s après).
    await page.waitForTimeout(20_000);
    expect(await page.evaluate(() => (window as { __sameDocument022d?: boolean }).__sameDocument022d)).toBe(
      true,
    );
    await expect(videoLine(page)).toHaveText(TEXT.fr.opensAtClient);
    await context.setOffline(false);
    await expect(page.getByRole("button", { name: TEXT.fr.join })).toBeVisible({ timeout: 45_000 });
    await expect(videoLine(page)).toHaveText(TEXT.fr.openNowClient);
    expect(await page.evaluate(() => (window as { __sameDocument022d?: boolean }).__sameDocument022d)).toBe(
      true,
    );
  });

  test("rendez-vous à 00 h 05 : l'ouverture est dite « la veille »", async ({ page }) => {
    const slug = `c4v-${randomUUID().slice(0, 8)}`;
    createBookableProfessional({ slug, displayName: PRO_NAME, theme: "CLAY", ranges: [] });
    const day = Math.floor(Date.now() / 86_400_000) * 86_400_000;
    const token = createManagedAppointment({
      slug,
      startsAt: new Date(day + 2 * 86_400_000 + 5 * MINUTE_MS),
      mode: "VIDEO",
    });
    await page.goto(`/rdv/${token}`);
    await expect(videoLine(page)).toHaveText(
      /^La visio ouvrira la veille à .+ \(heure du Maroc, GMT\), sur cette page\. Rien à installer\.$/,
    );
  });

  for (const theme of ["CLAY", "NIGHT_SAFFRON", "INK"] as const) {
    test(`thème « ${theme} » : bouton de la visio, axe sans violation`, async ({ page }) => {
      const token = prepareC4(5, { theme });
      await page.goto(`/rdv/${token}`);
      await expect(page.getByRole("button", { name: TEXT.fr.join })).toBeVisible();
      expect(await singleThemeOf(page)).toBe(
        { CLAY: "clay", NIGHT_SAFFRON: "night-saffron", INK: "ink" }[theme],
      );
      expect(await blockingAxeViolations(page)).toEqual([]);
    });
  }
});

test.describe("C4 sans JavaScript @video-on", () => {
  test.use({ javaScriptEnabled: false });

  test("« Rejoindre la visio » est un formulaire : il mène à l'écran C5", async ({ page }) => {
    const token = prepareC4(5);
    await page.goto(`/rdv/${token}`);
    await page.getByRole("button", { name: TEXT.fr.join }).click();
    await expect(page).toHaveURL(/\/visio\/[A-Za-z0-9_-]{22}$/);
    await expect(page.getByRole("heading", { level: 1, name: TEXT.fr.videoTitle })).toBeVisible();
  });
});

test.describe("P6 et agenda : « Rejoindre la visio » (ticket 022-d) @video-on", () => {
  test("avant l'ouverture : heure d'ouverture sans mention de fuseau, « Annuler » seul", async ({ page }) => {
    const id = await prepareP6(page, 60 * 3);
    await page.goto(`/pro/rendez-vous/${id}`);
    await expect(videoLine(page)).toHaveText(TEXT.fr.opensAtPro);
    await expect(page.getByRole("link", { name: TEXT.fr.join })).toHaveCount(0);
    await expect(page.getByRole("link", { name: TEXT.fr.cancel })).toBeVisible();
    await expect(page.getByText(TEXT.fr.videoOpenTag, { exact: true })).toHaveCount(0);
  });

  test("fenêtre ouverte : étiquette, « Rejoindre la visio » avant « Annuler », vers l'entrée de la visio", async ({
    page,
  }) => {
    const id = await prepareP6(page, 10);
    await page.goto(`/pro/rendez-vous/${id}`);
    await expect(page.getByText(TEXT.fr.videoOpenTag, { exact: true })).toBeVisible();
    await expect(videoLine(page)).toHaveText(TEXT.fr.openNow);
    const join = page.getByRole("link", { name: TEXT.fr.join });
    const cancel = page.getByRole("link", { name: TEXT.fr.cancel });
    await expect(join).toHaveCount(1);
    await expect(join).toHaveAttribute("href", `/pro/rendez-vous/${id}/visio`);
    await expect(cancel).toBeVisible();
    const [joinBox, cancelBox] = [await join.boundingBox(), await cancel.boundingBox()];
    // Ordinateur : sur la ligne du nom, avant « Annuler » ; téléphone : au-dessus, dans la barre du bas.
    expect(joinBox!.y < cancelBox!.y || joinBox!.x < cancelBox!.x).toBe(true);
    // Ticket 021-f : avec la carte « Messages WhatsApp », P6 dépasse la hauteur du téléphone ; la barre du bas,
    // collée au bas de l'écran, passe par-dessus la fin de la page tant qu'on n'y est pas descendu. La mise en
    // page se vérifie en bas de la page, où la barre reprend sa place.
    await scrollToEnd(page);
    expect(await layoutProblems(page)).toEqual([]);
    expect(await blockingAxeViolations(page)).toEqual([]);
  });

  test("après le début : « Rejoindre la visio » seul, sans « Ce rendez-vous a commencé »", async ({
    page,
  }) => {
    const id = await prepareP6(page, -10);
    await page.goto(`/pro/rendez-vous/${id}`);
    await expect(page.getByRole("link", { name: TEXT.fr.join })).toBeVisible();
    await expect(page.getByRole("link", { name: TEXT.fr.cancel })).toHaveCount(0);
    await expect(page.getByText(TEXT.fr.startedPro)).toHaveCount(0);
    await expect(videoLine(page)).toHaveText(TEXT.fr.openNow);
  });

  test("arabe : textes du ticket, de droite à gauche, axe", async ({ page, context, baseURL }) => {
    // Connexion en français, puis l'espace du professionnel en arabe.
    const id = await prepareP6(page, 5);
    await context.addCookies([{ name: "NEXT_LOCALE", value: "ar", url: baseURL! }]);
    await page.goto(`/pro/rendez-vous/${id}`);
    await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
    await expect(page.getByText(TEXT.ar.videoOpenTag, { exact: true })).toBeVisible();
    await expect(page.getByRole("link", { name: TEXT.ar.join })).toBeVisible();
    await expect(videoLine(page)).toHaveText(TEXT.ar.openNow);
    // Ticket 021-f : avec la carte « Messages WhatsApp », P6 dépasse la hauteur du téléphone ; la barre du bas,
    // collée au bas de l'écran, passe par-dessus la fin de la page tant qu'on n'y est pas descendu. La mise en
    // page se vérifie en bas de la page, où la barre reprend sa place.
    await scrollToEnd(page);
    expect(await layoutProblems(page)).toEqual([]);
    expect(await blockingAxeViolations(page)).toEqual([]);
  });

  test("agenda (P5) : « Visio ouverte » sur la ligne, un appui ouvre P6", async ({ page }) => {
    const id = await prepareP6(page, 5);
    await page.goto("/pro");
    const row = page.locator(`[data-appointment-id="${id}"]`);
    await expect(row.locator("[data-video-open]")).toHaveText(TEXT.fr.videoOpenTag);
    await expect(row).toHaveAccessibleName(/visio ouverte$/);
    // Les étiquettes ne recouvrent pas l'heure (téléphone : l'une sous l'autre).
    const timeBox = await row.locator("bdi").first().boundingBox();
    const tagBox = await row.locator("[data-video-open]").boundingBox();
    const statusBox = await row
      .locator("[data-video-open]")
      .locator("xpath=preceding-sibling::span[1]")
      .boundingBox();
    for (const box of [tagBox!, statusBox!]) {
      const overlaps =
        box.x < timeBox!.x + timeBox!.width &&
        timeBox!.x < box.x + box.width &&
        box.y < timeBox!.y + timeBox!.height &&
        timeBox!.y < box.y + box.height;
      expect(overlaps).toBe(false);
    }
    expect(await blockingAxeViolations(page)).toEqual([]);
    await row.click();
    await expect(page).toHaveURL(new RegExp(`/pro/rendez-vous/${id}$`));
    await expect(page.getByRole("link", { name: TEXT.fr.join })).toBeVisible();
  });
});
