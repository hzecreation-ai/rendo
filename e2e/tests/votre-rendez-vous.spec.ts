import { randomUUID } from "node:crypto";
import { expect, type Page, test } from "@playwright/test";
import {
  createBookableProfessional,
  createManagedAppointment,
  type ProfessionalTheme,
  readManagedAppointment,
  type TestManagedAppointment,
} from "./helpers/database";
import {
  blockingAxeViolations,
  enlargeText,
  expectSecurityHeaders,
  layoutProblems,
  singleThemeOf,
} from "./support/page-checks";

// Ticket 021-e : écran C4 « Votre rendez-vous », ouvert par le lien personnel du rappel (`/rdv/{jeton}`), sans
// compte (maquette `c4-votre-rendez-vous.md`). Professionnels et rendez-vous créés par les tests.

/** Textes exacts du ticket (packages/i18n/src/messages/<langue>/clientAppointment.json). */
const TEXT = {
  fr: {
    pageTitle: (name: string) => `Votre rendez-vous · ${name}`,
    title: "Votre rendez-vous",
    booked: "Réservé",
    confirmedTag: "Confirmé",
    cancelledTag: "Annulé",
    pastTag: "Passé",
    question: "Confirmez ce rendez-vous, ou annulez-le si vous n'êtes plus disponible.",
    confirm: "Je confirme",
    confirmed: "Merci, votre rendez-vous est confirmé.",
    cancel: "Annuler le rendez-vous",
    cancelQuestion: "Annuler ce rendez-vous\u202f?",
    cancelText: (name: string) =>
      `Le créneau sera libéré. L'annulation s'affichera dans l'agenda de ${name}.`,
    cancelYes: "Oui, annuler",
    cancelNo: "Non, garder le rendez-vous",
    cancelled: (name: string) =>
      `Votre rendez-vous est annulé. L'annulation s'affiche dans l'agenda de ${name}.`,
    cancelledByPro: (name: string) => `Ce rendez-vous a été annulé par ${name}.`,
    started: (name: string) =>
      `Votre rendez-vous a commencé. Il ne peut plus être annulé ici\u00a0: prévenez directement ${name}.`,
    rebook: "Choisir un autre créneau",
    actionFailed: "Votre demande n'a pas pu être envoyée. Vérifiez votre connexion, puis réessayez.",
    expiredPageTitle: "Lien plus valable · Rendo",
    expiredTitle: "Ce lien n'est plus valable",
    expiredText:
      "Les liens des rappels ne marchent plus après le rendez-vous. Pour un nouveau rendez-vous, utilisez le lien de réservation de votre professionnel.",
    oneZone: (time: string) => `${time} (heure du Maroc, GMT)`,
    inPersonNote: (name: string) => `À l'adresse convenue avec ${name}.`,
    language: "العربية",
  },
  ar: {
    pageTitle: (name: string) => `موعدكم · ${name}`,
    title: "موعدكم",
    booked: "محجوز",
    confirm: "أؤكد الموعد",
    cancel: "إلغاء الموعد",
    expiredTitle: "هذا الرابط لم يعد صالحًا",
    oneZone: (time: string) => `${time} (بتوقيت المغرب، GMT)`,
    language: "Français",
  },
} as const;

const HOUR_MS = 3_600_000;
const DAY_MS = 24 * HOUR_MS;

/** Dans deux jours (ou plus), à 16 h 00 heure du Maroc (= UTC). */
function upcomingAt16(daysAhead = 2): Date {
  const day = Math.floor(Date.now() / DAY_MS) * DAY_MS;
  return new Date(day + daysAhead * DAY_MS + 16 * HOUR_MS);
}

/** Professionnel de test et rendez-vous avec son lien `MANAGE` ; renvoie le jeton et le lien du professionnel. */
function prepare(
  options: Partial<Omit<TestManagedAppointment, "slug">> & {
    theme?: ProfessionalTheme;
    displayName?: string;
  } = {},
): { token: string; slug: string; name: string } {
  const slug = `c4-${randomUUID().slice(0, 8)}`;
  const name = options.displayName ?? "Nadia Tazi";
  createBookableProfessional({ slug, displayName: name, theme: options.theme ?? "CLAY", ranges: [] });
  const token = createManagedAppointment({ startsAt: upcomingAt16(), ...options, slug });
  return { token, slug, name };
}

/** Navigateur en français, sans cookie de langue (sauf indication contraire). */
test.use({ locale: "fr-FR" });

/** Ouvre C4 et attend que la page soit prise en main par React (sinon un clic part en envoi ou lien ordinaire). */
async function openInteractive(page: Page, token: string) {
  await page.goto(`/rdv/${token}`);
  await expect(page.locator("[data-hydrated]")).toBeAttached();
}

async function expectNoBlockingViolations(page: Page) {
  expect(await blockingAxeViolations(page)).toEqual([]);
}

test.describe("écran C4 : rendez-vous réservé", () => {
  test("carte, étiquette, heure du Maroc, phrase et deux boutons ; thème du professionnel ; non indexée", async ({
    page,
  }) => {
    const { token, name } = prepare({ theme: "INK" });
    const response = await page.goto(`/rdv/${token}`);
    expect(response?.status()).toBe(200);
    expect(response?.headers()["cache-control"]).toContain("no-store");
    expectSecurityHeaders(response?.headers() ?? {});
    await expect(page).toHaveTitle(TEXT.fr.pageTitle(name));
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", /noindex/);
    expect(await singleThemeOf(page)).toBe("ink");

    await expect(page.getByRole("heading", { level: 1, name: TEXT.fr.title })).toBeVisible();
    const card = page.getByRole("region", { name: TEXT.fr.title });
    await expect(card).toContainText(TEXT.fr.booked);
    await expect(card).toContainText(TEXT.fr.oneZone("16 h 00"));
    await expect(card).toContainText(TEXT.fr.inPersonNote(name));
    await expect(page.getByText(TEXT.fr.question)).toBeVisible();
    await expect(page.getByRole("button", { name: TEXT.fr.confirm })).toBeVisible();
    await expect(page.getByRole("link", { name: TEXT.fr.cancel })).toBeVisible();
    // Rien de la visio à l'étape 5, aucun numéro.
    await expect(page.getByText(/visio/i)).toHaveCount(0);
    await expect(page.locator("main")).not.toContainText("+212");
    expect(await layoutProblems(page)).toEqual([]);
    await expectNoBlockingViolations(page);
  });

  test("navigateur réglé sur Europe/Paris : même jour et même heure (CA4)", async ({ browser, baseURL }) => {
    const { token } = prepare();
    const texts: string[] = [];
    for (const timezoneId of ["Africa/Casablanca", "Europe/Paris", "America/Toronto"]) {
      const context = await browser.newContext({ baseURL, timezoneId, locale: "fr-FR" });
      const page = await context.newPage();
      await page.goto(`/rdv/${token}`);
      texts.push(await page.getByRole("region", { name: TEXT.fr.title }).innerText());
      await context.close();
    }
    expect(texts[1]).toBe(texts[0]);
    expect(texts[2]).toBe(texts[0]);
    // Espaces insécables de l'heure ramenées à des espaces ordinaires pour la comparaison.
    expect(texts[0]!.replace(/\s+/g, " ")).toContain(TEXT.fr.oneZone("16 h 00"));
  });

  test("« Je confirme » : message de réussite qui reçoit le focus, « Confirmé », seul « Annuler » reste", async ({
    page,
  }) => {
    const { token, name } = prepare({ mode: "VIDEO" });
    await openInteractive(page, token);
    await page.getByRole("button", { name: TEXT.fr.confirm }).click();
    const status = page.getByRole("status").filter({ hasText: TEXT.fr.confirmed });
    await expect(status).toBeVisible();
    await expect(status).toBeFocused();
    await expect(page.getByRole("region", { name: TEXT.fr.title })).toContainText(TEXT.fr.confirmedTag);
    await expect(page.getByRole("button", { name: TEXT.fr.confirm })).toHaveCount(0);
    await expect(page.getByRole("link", { name: TEXT.fr.cancel })).toBeVisible();
    await expect(page.getByText(TEXT.fr.question)).toHaveCount(0);
    const stored = readManagedAppointment(token);
    expect(stored.status).toBe("CONFIRMED");
    expect(stored.confirmedAt).not.toBeNull();
    // BUG-012 : après l'envoi, Next.js remplace la page (adresse `?fait=…`) et remet son titre un rendu plus tard
    // (métadonnées en flux, Next 16) ; le message de réussite paraît avant. Attendre le titre exact avant axe.
    await expect(page).toHaveTitle(TEXT.fr.pageTitle(name));
    await expectNoBlockingViolations(page);
  });

  test("annulation en deux temps : focus sur la question, Échap et « Non » referment, « Oui » annule", async ({
    page,
  }) => {
    const { token, slug, name } = prepare({ status: "CONFIRMED" });
    await openInteractive(page, token);
    const cancelLink = page.getByRole("link", { name: TEXT.fr.cancel });

    await cancelLink.click();
    const question = page.getByRole("heading", { level: 2, name: TEXT.fr.cancelQuestion });
    await expect(question).toBeFocused();
    await expect(page.getByText(TEXT.fr.cancelText(name))).toBeVisible();
    await expectNoBlockingViolations(page);
    await page.keyboard.press("Escape");
    await expect(question).toHaveCount(0);
    await expect(cancelLink).toBeFocused();

    await cancelLink.click();
    await page.getByRole("link", { name: TEXT.fr.cancelNo }).click();
    await expect(cancelLink).toBeFocused();
    expect(readManagedAppointment(token).status).toBe("CONFIRMED");

    await cancelLink.click();
    await page.getByRole("button", { name: TEXT.fr.cancelYes }).click();
    const status = page.getByRole("status").filter({ hasText: TEXT.fr.cancelled(name) });
    await expect(status).toBeFocused();
    await expect(page.getByRole("region", { name: TEXT.fr.title })).toContainText(TEXT.fr.cancelledTag);
    await expect(page.getByRole("link", { name: TEXT.fr.cancel })).toHaveCount(0);
    await expect(page.getByRole("link", { name: TEXT.fr.rebook })).toHaveAttribute("href", `/${slug}`);
    // BUG-012 : après l'envoi, Next.js remplace la page (adresse `?fait=…`) et remet son titre un rendu plus tard
    // (métadonnées en flux, Next 16) ; le message de réussite paraît avant. Attendre le titre exact avant axe.
    await expect(page).toHaveTitle(TEXT.fr.pageTitle(name));
    await expectNoBlockingViolations(page);

    const stored = readManagedAppointment(token);
    expect(stored.status).toBe("CANCELLED");
    expect(stored.cancelledBy).toBe("CLIENT");
    expect(stored.reminders).toEqual([
      { kind: "DAY_BEFORE", status: "SENT" },
      { kind: "HOUR_BEFORE", status: "SKIPPED" },
    ]);
  });

  test("hors ligne : l'erreur est annoncée, rien n'est envoyé, la carte et les boutons restent", async ({
    page,
    context,
  }) => {
    const { token } = prepare();
    await openInteractive(page, token);
    await context.setOffline(true);
    await page.getByRole("button", { name: TEXT.fr.confirm }).click();
    await expect(page.getByRole("alert").filter({ hasText: TEXT.fr.actionFailed })).toBeVisible();
    await expect(page.getByRole("button", { name: TEXT.fr.confirm })).toBeVisible();
    await context.setOffline(false);
    expect(readManagedAppointment(token).status).toBe("BOOKED");
    // Au retour du réseau, un nouvel appui envoie la demande.
    await page.getByRole("button", { name: TEXT.fr.confirm }).click();
    await expect(page.getByRole("status").filter({ hasText: TEXT.fr.confirmed })).toBeVisible();
  });
});

test.describe("écran C4 sans JavaScript", () => {
  test.use({ javaScriptEnabled: false });

  test("« Je confirme » puis annulation par `?annuler` et le formulaire", async ({ page }) => {
    const { token, name } = prepare();
    await page.goto(`/rdv/${token}`);
    await page.getByRole("button", { name: TEXT.fr.confirm }).click();
    await expect(page.getByText(TEXT.fr.confirmed)).toBeVisible();
    expect(readManagedAppointment(token).status).toBe("CONFIRMED");

    await page.getByRole("link", { name: TEXT.fr.cancel }).click();
    await expect(page).toHaveURL(/\?annuler$/);
    await expect(page.getByRole("heading", { level: 2, name: TEXT.fr.cancelQuestion })).toBeVisible();
    await page.getByRole("button", { name: TEXT.fr.cancelYes }).click();
    await expect(page.getByText(TEXT.fr.cancelled(name))).toBeVisible();
    expect(readManagedAppointment(token).status).toBe("CANCELLED");
  });
});

test.describe("écran C4 : rendez-vous commencé, passé, annulé par le professionnel", () => {
  test("commencé : information, aucun bouton", async ({ page }) => {
    const { token, name } = prepare({ status: "CONFIRMED", startsAt: new Date(Date.now() - 10 * 60_000) });
    await page.goto(`/rdv/${token}`);
    await expect(page.getByText(TEXT.fr.started(name))).toBeVisible();
    await expect(page.getByRole("region", { name: TEXT.fr.title })).toContainText(TEXT.fr.confirmedTag);
    await expect(page.getByRole("main").getByRole("button")).toHaveCount(0);
    await expect(page.getByRole("link", { name: TEXT.fr.cancel })).toHaveCount(0);
    await expect(page.getByRole("link", { name: TEXT.fr.rebook })).toHaveCount(0);
  });

  test("passé (lien encore valable) : « Passé » et « Choisir un autre créneau »", async ({ page }) => {
    const { token, slug } = prepare({ startsAt: new Date(Date.now() - 70 * 60_000) });
    await page.goto(`/rdv/${token}`);
    await expect(page.getByRole("region", { name: TEXT.fr.title })).toContainText(TEXT.fr.pastTag);
    await expect(page.getByRole("link", { name: TEXT.fr.rebook })).toHaveAttribute("href", `/${slug}`);
    await expect(page.getByRole("link", { name: TEXT.fr.cancel })).toHaveCount(0);
  });

  test("annulé par le professionnel : information et « Choisir un autre créneau »", async ({ page }) => {
    const { token, name } = prepare({ status: "CANCELLED", cancelledBy: "PROFESSIONAL" });
    await page.goto(`/rdv/${token}`);
    await expect(page.getByText(TEXT.fr.cancelledByPro(name))).toBeVisible();
    await expect(page.getByRole("region", { name: TEXT.fr.title })).toContainText(TEXT.fr.cancelledTag);
    await expect(page.getByRole("link", { name: TEXT.fr.rebook })).toBeVisible();
    await expectNoBlockingViolations(page);
  });
});

test.describe("écran C4 : lien plus valable (CA2)", () => {
  test("lien expiré, inconnu, mal formé ou de visio : même page, identité du produit, sans bouton d'accueil", async ({
    page,
  }) => {
    const expired = prepare({
      startsAt: new Date(Date.now() - 3 * HOUR_MS),
      linkExpiresAt: new Date(Date.now() - HOUR_MS),
    }).token;
    const video = prepare({ purpose: "JOIN_VIDEO" }).token;
    for (const token of [expired, video, "AAAAAAAAAAAAAAAAAAAAAA", "pas%20un%20jeton"]) {
      await page.goto(`/rdv/${token}`);
      await expect(page).toHaveTitle(TEXT.fr.expiredPageTitle);
      await expect(page.getByRole("heading", { level: 1, name: TEXT.fr.expiredTitle })).toBeVisible();
      await expect(page.getByText(TEXT.fr.expiredText)).toBeVisible();
      expect(await singleThemeOf(page)).toBe("brand");
      await expect(page.getByRole("main").getByRole("link")).toHaveCount(0);
      await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", /noindex/);
    }
    await expectNoBlockingViolations(page);
  });

  test.describe("langue inconnue du navigateur", () => {
    test.use({ locale: "en-US" });
    test("français puis arabe", async ({ page }) => {
      await page.goto("/rdv/AAAAAAAAAAAAAAAAAAAAAA");
      await expect(page.getByRole("heading", { level: 1, name: TEXT.fr.expiredTitle })).toBeVisible();
      await expect(page.getByRole("heading", { level: 2, name: TEXT.ar.expiredTitle })).toBeVisible();
      await expectNoBlockingViolations(page);
    });
  });
});

test.describe("écran C4 : langue (S-044)", () => {
  test("navigateur en français, rendez-vous pris en arabe : C4 en arabe, de droite à gauche", async ({
    page,
  }) => {
    const { token, name } = prepare({ locale: "ar", displayName: "نادية التازي" });
    await page.goto(`/rdv/${token}`);
    await expect(page.locator("html")).toHaveAttribute("lang", "ar");
    await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
    await expect(page).toHaveTitle(TEXT.ar.pageTitle(name));
    await expect(page.getByRole("heading", { level: 1, name: TEXT.ar.title })).toBeVisible();
    await expect(page.getByRole("region", { name: TEXT.ar.title })).toContainText(TEXT.ar.oneZone("16:00"));
    await expect(page.getByRole("button", { name: TEXT.ar.confirm })).toBeVisible();
    expect(await layoutProblems(page)).toEqual([]);
    await expectNoBlockingViolations(page);
  });

  test("avec le cookie de langue, le cookie l'emporte ; le lien de langue change la page et pose le cookie", async ({
    page,
    context,
    baseURL,
  }) => {
    const { token } = prepare({ locale: "ar" });
    await context.addCookies([{ name: "NEXT_LOCALE", value: "fr", url: baseURL! }]);
    await openInteractive(page, token);
    await expect(page.locator("html")).toHaveAttribute("lang", "fr");
    await page.getByRole("link", { name: TEXT.fr.language }).click();
    await expect(page).toHaveURL(new RegExp(`/rdv/${token}$`));
    await expect(page.locator("html")).toHaveAttribute("lang", "ar");
    await expect(page.getByRole("link", { name: TEXT.ar.language })).toBeVisible();
    const cookie = (await context.cookies()).find((item) => item.name === "NEXT_LOCALE");
    expect(cookie?.value).toBe("ar");
  });

  test("un en-tête de langue du rendez-vous envoyé par le navigateur est ignoré", async ({ page }) => {
    const { token } = prepare({ locale: "fr" });
    await page.setExtraHTTPHeaders({ "x-appointment-locale": "ar" });
    await page.goto(`/rdv/${token}`);
    await expect(page.locator("html")).toHaveAttribute("lang", "fr");
    // Revue + QA : lien inconnu, le relais ne pose rien lui-même ; seul l'effacement empêche l'arabe ici.
    await page.goto("/rdv/AAAAAAAAAAAAAAAAAAAAAA");
    await expect(page.locator("html")).toHaveAttribute("lang", "fr");
    await expect(page.getByRole("heading", { level: 1, name: TEXT.fr.expiredTitle })).toBeVisible();
  });
});

test.describe("écran C4 : petit écran et police agrandie", () => {
  test.use({ viewport: { width: 320, height: 640 } });

  for (const locale of ["fr", "ar"] as const) {
    test(`320 px, police à 200 %, nom très long, ${locale} : rien ne déborde`, async ({ page }) => {
      const { token } = prepare({
        locale,
        theme: "NIGHT_SAFFRON",
        displayName:
          locale === "ar"
            ? "مركز الدعم المدرسي حدائق النجاح بفاس"
            : "Centre de soutien scolaire Les Jardins du Savoir",
      });
      await openInteractive(page, token);
      await enlargeText(page);
      await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
      // Sous 30 em de haut, la barre du bas n'est plus fixée : attendre qu'elle ait suivi la nouvelle taille du texte.
      await expect(page.locator("[data-hydrated]")).not.toHaveClass(/\bsticky\b/);
      expect(await layoutProblems(page)).toEqual([]);
      await page.getByRole("link", { name: TEXT[locale].cancel }).click();
      expect(await layoutProblems(page)).toEqual([]);
    });
  }
});
