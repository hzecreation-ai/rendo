import { randomUUID } from "node:crypto";
import { expect, type Page, test } from "@playwright/test";
import {
  CLIENT_LOGIN_PATH,
  readWhatsAppCode,
  requestWhatsAppCode,
  signInAsClient,
  waitForCodeStep,
} from "./helpers/client-login";
import {
  createBookableProfessional,
  createClientAppointments,
  type ProfessionalTheme,
  readAppointmentStatus,
  type TestClientAppointment,
  uniqueMobile,
} from "./helpers/database";
import { useOwnClientIp } from "./helpers/pro-login";
import { blockingAxeViolations, layoutProblems, singleThemeOf } from "./support/page-checks";

// Ticket 027-b : écran C7 « Mes rendez-vous » (maquette `c7-mes-rendez-vous.md`, version 2) et C4 ouvert depuis C7
// (`/mes-rendez-vous/{id}`). Le compte client est caché par défaut (`CLIENT_ACCOUNT_VISIBLE`) : les parcours tournent
// sur le deuxième serveur (`@client-account-on`, visio visible), le premier vérifie que les adresses restent
// introuvables. Professionnels et rendez-vous créés par les tests (numéros fictifs, faux WhatsApp).

const C7_PATH = "/mes-rendez-vous";

/** Textes exacts du ticket (packages/i18n/src/messages/<langue>/clientAppointments.json et existants). */
const TEXT = {
  fr: {
    pageTitle: "Mes rendez-vous · Rendo",
    title: "Vos rendez-vous",
    timeZoneNote: "Heures du Maroc (GMT)",
    upcoming: "À venir",
    past: "Passés",
    morePast: "Voir les rendez-vous plus anciens",
    empty: "Aucun rendez-vous pour l'instant.",
    emptyHint: "Pour réserver, utilisez le lien que votre professionnel vous a envoyé.",
    back: "Mes rendez-vous",
    backLabel: "Retour à mes rendez-vous",
    account: "Votre compte",
    phone: "Numéro WhatsApp",
    logout: "Se déconnecter",
    videoOpen: "Visio ouverte",
  },
  ar: {
    pageTitle: "مواعيدي · روندو",
    title: "مواعيدكم",
    timeZoneNote: "بتوقيت المغرب (GMT)",
    upcoming: "القادمة",
    past: "السابقة",
    back: "مواعيدي",
    backLabel: "العودة إلى مواعيدي",
  },
} as const;

const HOUR_MS = 3_600_000;
const DAY_MS = 24 * HOUR_MS;

/** Minuit UTC (= minuit heure du Maroc, GMT) d'aujourd'hui, plus `days` jours, plus `hours` heures. */
function dayAt(days: number, hours: number): Date {
  return new Date(Math.floor(Date.now() / DAY_MS) * DAY_MS + days * DAY_MS + hours * HOUR_MS);
}

/** Professionnel de test dans ce thème ; renvoie son lien. */
function professional(theme: ProfessionalTheme, displayName: string, profession = "Coach"): string {
  const slug = `c7-${randomUUID().slice(0, 8)}`;
  createBookableProfessional({ slug, displayName, profession, theme, ranges: [] });
  return slug;
}

/** Les rendez-vous de ce numéro, puis la connexion du client par le faux WhatsApp (les fiches se relient à la session). */
async function signInWith(
  page: Page,
  phone: string,
  appointments: Omit<TestClientAppointment, "phoneE164">[],
) {
  const ids = createClientAppointments(
    appointments.map((appointment) => ({ ...appointment, phoneE164: phone })),
  );
  await signInAsClient(page, phone);
  return ids;
}

/** Liens des lignes d'un groupe (« À venir » ou « Passés »), dans l'ordre affiché. */
function rowsOf(page: Page, group: string) {
  return page.getByRole("region", { name: group }).getByRole("listitem").getByRole("link");
}

test.describe("compte client caché (interrupteur éteint)", () => {
  test("/mes-rendez-vous et /mes-rendez-vous/{id} répondent « introuvable »", async ({ page }) => {
    expect((await page.goto(C7_PATH))?.status()).toBe(404);
    expect((await page.goto(`${C7_PATH}/${randomUUID()}`))?.status()).toBe(404);
  });
});

test.describe("écran C7 @client-account-on", () => {
  test.use({ locale: "fr-FR" });

  test.beforeEach(async ({ page }) => {
    await useOwnClientIp(page);
  });

  test("sans session : C6, puis retour sur C7 après la connexion (lien de la page de présentation)", async ({
    page,
  }) => {
    const phone = uniqueMobile();
    await page.goto(C7_PATH);
    await expect(page).toHaveURL(`${CLIENT_LOGIN_PATH}?retour=${encodeURIComponent(C7_PATH)}`);
    await requestWhatsAppCode(page, phone);
    await waitForCodeStep(page, "Saisissez votre code");
    await page.getByLabel("Code à 6 chiffres").fill(await readWhatsAppCode(phone));
    await page.getByRole("button", { name: "Continuer", exact: true }).click();
    await expect(page).toHaveURL(/\/mes-rendez-vous$/);
    await expect(page.getByRole("heading", { level: 1, name: TEXT.fr.title })).toBeVisible();

    // Un rendez-vous ouvert sans session : C6 avec ce rendez-vous pour retour.
    await page.context().clearCookies();
    const id = randomUUID();
    await page.goto(`${C7_PATH}/${id}`);
    await expect(page).toHaveURL(`${CLIENT_LOGIN_PATH}?retour=${encodeURIComponent(`${C7_PATH}/${id}`)}`);
  });

  test("CA1, CA2, CA4 : à venir puis passés, chez trois professionnels, identité du produit, fuseau dit une fois", async ({
    page,
  }) => {
    const salma = professional("CLAY", "Salma Idrissi", "Professeure de mathématiques");
    const karim = professional("NIGHT_SAFFRON", "Karim Alaoui", "");
    const yasmine = professional("INK", "Yasmine Berrada", "Coach en orientation");
    const [tomorrow, cancelledLater, later, recent, oldCancelled] = await signInWith(page, uniqueMobile(), [
      { slug: salma, startsAt: dayAt(1, 11.25), mode: "VIDEO", status: "BOOKED" },
      {
        slug: karim,
        startsAt: dayAt(2, 8.5),
        mode: "IN_PERSON",
        status: "CANCELLED",
        cancelledBy: "PROFESSIONAL",
      },
      { slug: yasmine, startsAt: dayAt(5, 18), mode: "VIDEO", status: "CONFIRMED" },
      { slug: salma, startsAt: dayAt(-2, 10), mode: "IN_PERSON", status: "CONFIRMED" },
      { slug: yasmine, startsAt: dayAt(-9, 9), mode: "VIDEO", status: "CANCELLED", cancelledBy: "CLIENT" },
    ]);
    // Rendez-vous d'un autre numéro chez le même professionnel : jamais visible (CA4).
    const [other] = createClientAppointments([
      { slug: salma, phoneE164: uniqueMobile(), startsAt: dayAt(3, 9) },
    ]);

    await expect(page).toHaveTitle(TEXT.fr.pageTitle);
    expect(await singleThemeOf(page)).toBe("brand");
    await expect(page.getByText(TEXT.fr.timeZoneNote, { exact: true })).toHaveCount(1);

    const upcoming = rowsOf(page, TEXT.fr.upcoming);
    await expect(upcoming).toHaveCount(3);
    const upcomingIds = await upcoming.evaluateAll((links) =>
      links.map((link) => link.dataset.appointmentId),
    );
    expect(upcomingIds).toEqual([tomorrow, cancelledLater, later]);
    const past = rowsOf(page, TEXT.fr.past);
    expect(await past.evaluateAll((links) => links.map((link) => link.dataset.appointmentId))).toEqual([
      recent,
      oldCancelled,
    ]);
    await expect(page.locator(`[data-appointment-id="${other}"]`)).toHaveCount(0);

    // Chaque ligne est un seul lien, lu en entier ; métier absent : rien après le nom.
    await expect(upcoming.nth(0)).toHaveAccessibleName(
      /^Salma Idrissi, Professeure de mathématiques, \S+\s\d{1,2}\s\S+(\s\d{4})? à 11\sh\s15, visio, réservé$/,
    );
    await expect(upcoming.nth(1)).toHaveAccessibleName(
      /^Karim Alaoui, \S+\s\d{1,2}\s\S+(\s\d{4})? à 8\sh\s30, sur place, annulé$/,
    );
    await expect(past.nth(1)).toHaveAccessibleName(/, visio, annulé$/);
    await expect(past.nth(0)).toHaveAccessibleName(/, sur place, passé$/);
    // Jour toujours en entier : jamais « aujourd'hui » ni « demain ».
    await expect(page.locator("main")).not.toContainText(/aujourd'hui|demain/i);
    // Annulé à venir : jour barré, « Annulé » jamais barré.
    const cancelledRow = upcoming.nth(1);
    await expect(cancelledRow.locator("[data-when]")).toHaveCSS("text-decoration-line", "line-through");
    await expect(cancelledRow.locator('[data-status="cancelled"]')).not.toHaveCSS(
      "text-decoration-line",
      "line-through",
    );
    await expect(cancelledRow.locator('[data-status="cancelled"]')).toHaveText("Annulé");
    await expect(past.nth(0).locator("[data-status]")).toHaveText("Passé");

    // « Votre compte » : le numéro prouvé, « Se déconnecter » ; ni ajout ni suppression dans ce ticket.
    const account = page.getByRole("region", { name: TEXT.fr.account });
    await expect(account.getByText(TEXT.fr.phone)).toBeVisible();
    await expect(account.locator("[data-account-phone]")).toHaveAttribute("dir", "ltr");
    await expect(account.getByRole("button", { name: TEXT.fr.logout })).toBeVisible();

    expect(await blockingAxeViolations(page)).toEqual([]);
    expect(await layoutProblems(page)).toEqual([]);
  });

  test("CA3 : une ligne ouvre C4 dans le thème de son professionnel, mêmes actions ; un autre client : introuvable", async ({
    page,
    browser,
  }) => {
    const salma = professional("CLAY", "Salma Idrissi");
    const karim = professional("NIGHT_SAFFRON", "Karim Alaoui");
    const yasmine = professional("INK", "Yasmine Berrada");
    const ids = await signInWith(page, uniqueMobile(), [
      { slug: salma, startsAt: dayAt(2, 9), mode: "IN_PERSON" },
      { slug: karim, startsAt: dayAt(3, 9), mode: "IN_PERSON" },
      { slug: yasmine, startsAt: dayAt(4, 9), mode: "IN_PERSON" },
    ]);
    const themes = ["clay", "night-saffron", "ink"];
    for (const [index, id] of ids.entries()) {
      await page.goto(C7_PATH);
      await rowsOf(page, TEXT.fr.upcoming).nth(index).click();
      await expect(page).toHaveURL(`${C7_PATH}/${id}`);
      expect(await singleThemeOf(page)).toBe(themes[index]);
    }

    // Même contenu que C4 et lien « Mes rendez-vous » en haut.
    await expect(page.getByRole("heading", { level: 1, name: "Votre rendez-vous" })).toBeVisible();
    await expect(page).toHaveTitle("Votre rendez-vous · Yasmine Berrada");
    const back = page.getByRole("link", { name: TEXT.fr.backLabel });
    await expect(back).toHaveText(TEXT.fr.back);
    expect(await blockingAxeViolations(page)).toEqual([]);
    expect(await layoutProblems(page)).toEqual([]);

    // « Je confirme », puis « Annuler le rendez-vous » / « Oui, annuler » : mêmes fonctions que le lien du rappel.
    await expect(page.locator("[data-hydrated]")).toBeAttached();
    await page.getByRole("button", { name: "Je confirme" }).click();
    await expect(page.getByText("Merci, votre rendez-vous est confirmé.")).toBeVisible();
    expect(readAppointmentStatus(ids[2]!)).toBe("CONFIRMED");
    await page.getByRole("link", { name: "Annuler le rendez-vous" }).click();
    await page.getByRole("button", { name: "Oui, annuler" }).click();
    await expect(page.getByText(/Votre rendez-vous est annulé\./)).toBeVisible();
    expect(readAppointmentStatus(ids[2]!)).toBe("CANCELLED");

    // Retour à la liste : la ligne y reste, annulée, jusqu'à son heure de fin.
    await back.click();
    await expect(page).toHaveURL(C7_PATH);
    await expect(rowsOf(page, TEXT.fr.upcoming).nth(2).locator("[data-status]")).toHaveText("Annulé");

    // Un autre client connecté qui tape l'adresse : « introuvable » ; une adresse mal formée aussi.
    const otherContext = await browser.newContext({ locale: "fr-FR" });
    const other = await otherContext.newPage();
    await useOwnClientIp(other);
    await signInAsClient(other, uniqueMobile());
    expect((await other.goto(`${C7_PATH}/${ids[0]}`))?.status()).toBe(404);
    expect((await other.goto(`${C7_PATH}/pas-un-identifiant`))?.status()).toBe(404);
    await otherContext.close();
  });

  test("« Visio ouverte » pendant la fenêtre ; la ligne ouvre C4, « Rejoindre la visio » ouvre C5", async ({
    page,
  }) => {
    const salma = professional("CLAY", "Salma Idrissi");
    const [open, cancelled] = await signInWith(page, uniqueMobile(), [
      { slug: salma, startsAt: new Date(Date.now() - 10 * 60_000), mode: "VIDEO" },
      {
        slug: professional("INK", "Omar"),
        startsAt: new Date(Date.now() - 5 * 60_000),
        mode: "VIDEO",
        status: "CANCELLED",
      },
    ]);
    const openRow = page.locator(`[data-appointment-id="${open}"]`);
    await expect(openRow.locator("[data-video-open]")).toHaveText(TEXT.fr.videoOpen);
    await expect(openRow).toHaveAccessibleName(/, réservé, visio ouverte$/);
    await expect(page.locator(`[data-appointment-id="${cancelled}"] [data-video-open]`)).toHaveCount(0);

    await openRow.click();
    await expect(page).toHaveURL(`${C7_PATH}/${open}`);
    await expect(page.locator("[data-hydrated]")).toBeAttached();
    await page.getByRole("button", { name: "Rejoindre la visio" }).click();
    await expect(page).toHaveURL(/\/visio\/[\w-]+$/);
  });

  test("passés par lots de 20 : « Voir les rendez-vous plus anciens », focus sur la première ligne ajoutée", async ({
    page,
  }) => {
    const slugs = ["CLAY", "NIGHT_SAFFRON", "INK", "CLAY", "INK"].map((theme, index) =>
      professional(theme as ProfessionalTheme, `Professionnel ${index + 1}`),
    );
    // 100 rendez-vous chez 5 professionnels : 5 à venir, 95 passés.
    await signInWith(
      page,
      uniqueMobile(),
      Array.from({ length: 100 }, (_, index) => ({
        slug: slugs[index % 5]!,
        startsAt: index < 5 ? dayAt(index + 1, 9) : dayAt(-index, 9),
      })),
    );
    await expect(rowsOf(page, TEXT.fr.upcoming)).toHaveCount(5);
    await expect(rowsOf(page, TEXT.fr.past)).toHaveCount(20);
    await page.getByRole("link", { name: TEXT.fr.morePast }).click();
    await expect(page).toHaveURL(`${C7_PATH}?n=40`);
    await expect(rowsOf(page, TEXT.fr.past)).toHaveCount(40);
    await expect(rowsOf(page, TEXT.fr.past).nth(20)).toBeFocused();
    await page.goto(`${C7_PATH}?n=100`);
    await expect(rowsOf(page, TEXT.fr.past)).toHaveCount(95);
    await expect(page.getByRole("link", { name: TEXT.fr.morePast })).toHaveCount(0);
  });

  test("état vide, puis « Se déconnecter » sans confirmation : C6, et C7 redemande la connexion", async ({
    page,
  }) => {
    await signInAsClient(page, uniqueMobile());
    await expect(page.getByText(TEXT.fr.empty)).toBeVisible();
    await expect(page.getByText(TEXT.fr.emptyHint)).toBeVisible();
    await expect(page.getByText(TEXT.fr.timeZoneNote)).toHaveCount(0);
    expect(await blockingAxeViolations(page)).toEqual([]);

    await page.getByRole("button", { name: TEXT.fr.logout }).click();
    await expect(page).toHaveURL(CLIENT_LOGIN_PATH);
    await page.goto(C7_PATH);
    await expect(page).toHaveURL(`${CLIENT_LOGIN_PATH}?retour=${encodeURIComponent(C7_PATH)}`);
  });

  for (const width of [320, 1280]) {
    test(`arabe, ${width} px et police à 200 % : rien de coupé, textes de droite à gauche`, async ({
      page,
      baseURL,
    }) => {
      await page.setViewportSize({ width, height: 800 });
      const long = professional(
        "NIGHT_SAFFRON",
        "Centre de soutien scolaire Les Jardins de la Réussite, Fès",
        "Cours particuliers de mathématiques et de physique-chimie pour collégiens",
      );
      const ids = await signInWith(page, uniqueMobile(), [
        { slug: long, startsAt: dayAt(2, 10), mode: "IN_PERSON", status: "CONFIRMED" },
        { slug: professional("INK", "عمر"), startsAt: dayAt(3, 16.75), status: "CANCELLED" },
        { slug: long, startsAt: dayAt(-3, 10) },
      ]);
      // Connexion en français (aide commune), puis la page en arabe.
      await page.context().addCookies([{ name: "NEXT_LOCALE", value: "ar", url: baseURL ?? "" }]);
      await page.goto(C7_PATH);
      await expect(page).toHaveTitle(TEXT.ar.pageTitle);
      await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
      await expect(page.getByRole("heading", { level: 1, name: TEXT.ar.title })).toBeVisible();
      await expect(page.getByText(TEXT.ar.timeZoneNote, { exact: true })).toHaveCount(1);
      await expect(rowsOf(page, TEXT.ar.upcoming)).toHaveCount(2);
      expect(await blockingAxeViolations(page)).toEqual([]);
      expect(await layoutProblems(page)).toEqual([]);
      await page.addStyleTag({ content: "html { font-size: 200% !important; }" });
      expect(await layoutProblems(page)).toEqual([]);

      await page.goto(`${C7_PATH}/${ids[0]}`);
      expect(await singleThemeOf(page)).toBe("night-saffron");
      await expect(page.getByRole("link", { name: TEXT.ar.backLabel })).toHaveText(TEXT.ar.back);
      expect(await blockingAxeViolations(page)).toEqual([]);
      await page.addStyleTag({ content: "html { font-size: 200% !important; }" });
      expect(await layoutProblems(page)).toEqual([]);
    });
  }
});
