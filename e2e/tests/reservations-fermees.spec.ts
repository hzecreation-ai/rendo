import { randomUUID } from "node:crypto";
import { type APIResponse, expect, type Page } from "@playwright/test";
import {
  allOn,
  appointmentRow,
  book,
  dayIn,
  EVERY_DAY,
  fillBooking,
  type Locale,
  newClientPhone,
  slotLink,
  test,
  textOf,
  useLocale,
} from "./helpers/all-on";
import { signInAsClient } from "./helpers/client-login";
import {
  bookAppointment,
  createBookableProfessional,
  createManagedAppointment,
  type ProfessionalTheme,
  readAppointments,
  readManagedAppointment,
  type TestRange,
} from "./helpers/database";
import { useOwnClientIp } from "./helpers/pro-login";
import {
  letTrialExpire,
  payWithoutVideo,
  reactivateProfessional,
  suspendProfessional,
} from "./helpers/subscription";
import { blockingAxeViolations, enlargeText, layoutProblems, singleThemeOf } from "./support/page-checks";

// Ticket 059-i : page du client quand le professionnel ne prend plus de rendez-vous en ligne (C1), maquette
// `c1-reservations-fermees.md`. Cinquième serveur : l'abonnement y est ouvert, avec des réglages fictifs.

/** Textes exacts de l'avis du PO du 2026-12-28, partie 4. */
const TEXT = {
  fr: {
    pageTitle: (name: string) => `${name} · Prendre rendez-vous`,
    title: "Pas de nouveau rendez-vous en ligne",
    text: (name: string) => `${name} ne prend pas de nouveau rendez-vous en ligne pour le moment.`,
    existing: "Vous avez déjà un rendez-vous\u202F? Il ne change pas.",
    error: (name: string) =>
      `${name} ne prend plus de nouveau rendez-vous en ligne pour le moment. Votre réservation n'a pas été enregistrée.`,
  },
  ar: {
    pageTitle: (name: string) => `${name} · حجز موعد`,
    title: "لا مواعيد جديدة عبر الإنترنت",
    text: (name: string) => `لا يمكن حاليًا حجز موعد جديد عبر الإنترنت مع ${name}.`,
    existing: "لديكم موعد محجوز؟ لم يتغير شيء.",
    error: (name: string) => `لم يعد من الممكن حاليًا حجز موعد جديد مع ${name} عبر الإنترنت. لم يُسجَّل حجزكم.`,
  },
} as const;

const PRO_NAME = "Nadia Tazi";
const LONG_NAME = "Cabinet Exemple de traduction juridique et assermentée";
const LONG_PROFESSION = "Traductrice assermentée près la cour d'appel de Rabat";
const DATA_THEME = { CLAY: "clay", NIGHT_SAFFRON: "night-saffron", INK: "ink" } as const;
const AFTER_SUBMIT = { timeout: 15_000 };
const VIDEO_ONLY: TestRange[] = EVERY_DAY.filter(({ mode }) => mode === "VIDEO");

/** Ce qu'un client ne doit jamais pouvoir lire dans la réponse du serveur (CA2). */
const FORBIDDEN_WORDS =
  /abonn|subscription|suspendu|suspension|suspended|impay|unpaid|paiement|payment|formule|WITHOUT_VIDEO|اشتراك|الأداء|تعليق|صيغة/i;
/** Dans les scripts, communs à d'autres écrans et à React : les noms propres à l'abonnement seulement. */
const FORBIDDEN_IN_SCRIPTS =
  /abonnement|SUBSCRIPTION_|BookingClosed|isBookingOpen|isVideoIncluded|SUSPENDED|WITHOUT_VIDEO|اشتراك/;

test.describe.configure({ timeout: 90_000 });

test.beforeEach(async ({ page }) => {
  await useOwnClientIp(page);
});

function newProfessional(options: Partial<Parameters<typeof createBookableProfessional>[0]> = {}): string {
  const slug = `ferme-${randomUUID()}`;
  createBookableProfessional({ slug, displayName: PRO_NAME, ranges: EVERY_DAY, ...options });
  return slug;
}

const alertOf = (page: Page) => page.locator("main").getByRole("alert");
const slotLinks = (page: Page) => page.locator('a[href*="/reserver"]');

/** La page fermée, et rien d'autre : ni jour, ni heure, ni durée, ni bouton. */
async function expectClosedPage(page: Page, locale: Locale, name = PRO_NAME, isReturn = false) {
  const text = TEXT[locale];
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(text.title);
  await expect(page.locator("main p")).toHaveText(
    isReturn ? [text.existing] : [text.text(name), text.existing],
  );
  await expect(page).toHaveTitle(text.pageTitle(name));
  if (isReturn) await expect(alertOf(page)).toHaveText(text.error(name));
  else await expect(alertOf(page)).toHaveCount(0);
  await expect(page.locator("main").locator("a, button, input, h2, h3, time")).toHaveCount(0);
  await expect(slotLinks(page)).toHaveCount(0);
  await expect(page.getByText(/GMT|60 min|60 دقيقة/)).toHaveCount(0);
}

for (const { theme, project } of [
  { theme: "CLAY", project: "chromium-phone" },
  { theme: "NIGHT_SAFFRON", project: "webkit-phone" },
  { theme: "INK", project: "chromium-desktop" },
] as const satisfies readonly { theme: ProfessionalTheme; project: string }[]) {
  for (const locale of ["fr", "ar"] as const) {
    test(
      `page fermée, ${DATA_THEME[theme]}, ${locale} : textes, thème, liens du bas, axe, 320 px et 200 % (CA1, CA7)`,
      allOn(project),
      async ({ page, context, baseURL }) => {
        const t = textOf(locale);
        const slug = newProfessional({ theme, displayName: LONG_NAME, profession: LONG_PROFESSION });
        suspendProfessional(slug);
        await useLocale(context, baseURL, locale);
        expect((await page.goto(`/${slug}`))?.status()).toBe(200);
        await expectClosedPage(page, locale, LONG_NAME);
        expect(await singleThemeOf(page)).toBe(DATA_THEME[theme]);
        await expect(page.getByText(LONG_PROFESSION, { exact: true })).toBeVisible();
        await expect(page.locator("main svg")).toBeVisible();
        await expect(
          page.getByRole("link", { name: t("booking", "footer.myAppointments"), exact: true }),
        ).toHaveAttribute("href", "/mes-rendez-vous");
        await expect(page.getByRole("link", { name: t("common", "privacy"), exact: true })).toBeVisible();
        expect(await blockingAxeViolations(page)).toEqual([]);
        expect(await layoutProblems(page)).toEqual([]);

        await page.setViewportSize({ width: 320, height: 640 });
        await expect(page.locator("main svg")).toBeVisible();
        expect(await layoutProblems(page)).toEqual([]);
        await enlargeText(page);
        await expect(page.locator("main svg")).toBeHidden();
        expect(await layoutProblems(page)).toEqual([]);
        await page.goto(`/${slug}?erreur=creneau-indisponible`);
        await enlargeText(page);
        await expectClosedPage(page, locale, LONG_NAME, true);
        expect(await layoutProblems(page)).toEqual([]);
        expect(await blockingAxeViolations(page)).toEqual([]);
      },
    );
  }
}

test(
  "C1 et C2 lisent les réglages : fermées pour un essai fini, ouvertes pour un compte en essai (QA du 059-e, CA4)",
  allOn("chromium-phone", "webkit-desktop"),
  async ({ page, context, baseURL }) => {
    await useLocale(context, baseURL, "fr");
    const day = dayIn(3);
    const detailsPath = (slug: string) => `/${slug}/reserver?creneau=${day}T09:00Z`;
    // Aucune suspension à la main : seule la date des réglages peut fermer le premier.
    const expired = newProfessional();
    letTrialExpire(expired);
    const inTrial = newProfessional();

    await page.goto(`/${inTrial}`);
    await expect(slotLinks(page).first()).toBeVisible();
    await page.goto(detailsPath(inTrial));
    await expect(page.getByRole("button", { name: textOf("fr")("booking", "details.submit") })).toBeVisible();

    await page.goto(`/${expired}`);
    await expectClosedPage(page, "fr");
    await page.goto(detailsPath(expired));
    await expect(page).toHaveURL(`/${expired}?jour=${day}`);
    await expectClosedPage(page, "fr");
  },
);

for (const locale of ["fr", "ar"] as const) {
  test(
    `réponse du serveur, ${locale} : la même pour les deux suspensions, sans un mot sur la raison (CA2)`,
    allOn("chromium-desktop"),
    async ({ page, context, baseURL }) => {
      await useLocale(context, baseURL, locale);
      const expired = newProfessional();
      letTrialExpire(expired);
      const suspended = newProfessional();
      suspendProfessional(suspended);
      const open = newProfessional();

      const everythingSent = async (response: APIResponse) =>
        `${JSON.stringify(response.headers())}\n${await response.text()}`;
      const previewOf = async (slug: string) => {
        // Robot de WhatsApp : les balises de l'aperçu sont dans le `<head>`.
        const headers = { "User-Agent": "WhatsApp/2.23.20.0" };
        const html = await (await page.request.get(`/${slug}`, { headers })).text();
        const tags = html.split("</head>")[0]!.match(/<meta property="og:[^>]*>/g) ?? [];
        expect(tags.length).toBeGreaterThan(5);
        return tags.join("\n").replaceAll(slug, "LIEN");
      };
      const openPreview = await previewOf(open);
      const pages: string[] = [];
      for (const slug of [expired, suspended]) {
        for (const query of ["", "?erreur=creneau-indisponible", "?erreur=creneau-pris"]) {
          const sent = await everythingSent(await page.request.get(`/${slug}${query}`));
          expect(sent).toContain(TEXT[locale].title);
          expect(sent.match(FORBIDDEN_WORDS)?.[0]).toBeUndefined();
        }
        expect(await previewOf(slug)).toBe(openPreview);
        await page.goto(`/${slug}`);
        pages.push((await page.locator("body > :not(script)").first().innerHTML()).replaceAll(slug, "LIEN"));
      }
      expect(pages[0]).toBe(pages[1]);

      // Navigation sans rechargement (données de React) et scripts de la page.
      const flight = await page.request.get(`/${suspended}?_rsc=e2e`, { headers: { RSC: "1" } });
      expect(flight.headers()["content-type"]).toContain("text/x-component");
      const flightText = await everythingSent(flight);
      expect(flightText).toContain(TEXT[locale].title);
      expect(flightText.match(FORBIDDEN_WORDS)?.[0]).toBeUndefined();
      const scripts = await page
        .locator("script[src]")
        .evaluateAll((elements) => elements.map((element) => (element as HTMLScriptElement).src));
      expect(scripts.length).toBeGreaterThan(0);
      for (const src of scripts) {
        const code = await (await page.request.get(src)).text();
        expect(code.match(FORBIDDEN_IN_SCRIPTS)?.[0], src).toBeUndefined();
      }
    },
  );
}

for (const { locale, project, close } of [
  { locale: "fr", project: "chromium-phone", close: suspendProfessional },
  { locale: "ar", project: "webkit-phone", close: letTrialExpire },
  { locale: "fr", project: "webkit-desktop", close: letTrialExpire },
] as const) {
  test(
    `fermeture pendant la réservation, ${locale}, ${close.name} : retour ici avec l'erreur, qui part au rechargement (CA3)`,
    allOn(project),
    async ({ page, context, baseURL }) => {
      await useLocale(context, baseURL, locale);
      const slug = newProfessional();
      const day = dayIn(3);
      await fillBooking(page, { slug, day, time: "09:00", name: "Salma", phone: newClientPhone(), locale });
      close(slug);
      await page
        .getByRole("button", { name: textOf(locale)("booking", "details.submit"), exact: true })
        .click();
      await expect(alertOf(page)).toBeVisible(AFTER_SUBMIT);
      await expectClosedPage(page, locale, PRO_NAME, true);
      await expect(alertOf(page)).toBeFocused();
      expect(await blockingAxeViolations(page)).toEqual([]);
      expect(readAppointments(slug)).toEqual([]);
      await expect(page).toHaveURL(`/${slug}`);

      await page.reload();
      await expectClosedPage(page, locale);
      expect(readAppointments(slug)).toEqual([]);
    },
  );
}

test(
  "réouverture : créneaux de nouveau affichés au chargement suivant (CA6)",
  allOn("chromium-phone"),
  async ({ page, context, baseURL }) => {
    await useLocale(context, baseURL, "fr");
    const slug = newProfessional();
    suspendProfessional(slug);
    await page.goto(`/${slug}`);
    await expectClosedPage(page, "fr");
    reactivateProfessional(slug);
    await page.reload();
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(
      textOf("fr")("booking", "chooseSlot.title"),
    );
    await expect(slotLinks(page).first()).toBeVisible();
  },
);

test(
  "« Choisir un autre créneau », depuis « Votre rendez-vous » : la page fermée (CA5) ; clavier",
  allOn("chromium-desktop"),
  async ({ page, context, baseURL }) => {
    await useLocale(context, baseURL, "fr");
    const t = textOf("fr");
    const slug = newProfessional();
    const startsAt = new Date(`${dayIn(4)}T10:00:00Z`);
    const token = createManagedAppointment({ slug, startsAt, status: "CANCELLED", cancelledBy: "CLIENT" });
    suspendProfessional(slug);
    await page.goto(`/rdv/${token}`);
    await page.getByRole("link", { name: t("clientAppointment", "rebook"), exact: true }).click();
    await expect(page).toHaveURL(`/${slug}`);
    await expectClosedPage(page, "fr");

    // Clavier : langue, puis les deux liens du bas ; rien dans le contenu.
    await page.reload();
    const focused: string[] = [];
    for (let step = 0; step < 3; step += 1) {
      await page.keyboard.press("Tab");
      focused.push(await page.evaluate(() => document.activeElement?.textContent?.trim() ?? ""));
    }
    expect(focused).toEqual(["العربية", t("booking", "footer.myAppointments"), t("common", "privacy")]);
  },
);

test(
  "déjà réservé avant la fermeture : C3, « Votre rendez-vous » et « Mes rendez-vous » inchangés (US-C2, CA1)",
  allOn("chromium-phone"),
  async ({ page, context, baseURL }) => {
    await useLocale(context, baseURL, "fr");
    const t = textOf("fr");
    const slug = newProfessional();
    const phone = newClientPhone();
    const day = dayIn(3);
    const id = await book(page, { slug, day, time: "09:00", name: "Salma", phone, locale: "fr" });
    const token = createManagedAppointment({ slug, startsAt: new Date(`${dayIn(4)}T10:00:00Z`) });
    suspendProfessional(slug);

    // C3 rechargée, puis C2 rouverte sur la même heure : la confirmation, jamais la page fermée.
    await page.reload();
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(t("booking", "done.title"));
    await page.goto(`/${slug}/reserver?creneau=${day}T09:00Z`);
    await expect(page).toHaveURL(`/${slug}/merci`);

    await page.goto(`/rdv/${token}`);
    await page.getByRole("button", { name: t("clientAppointment", "confirm"), exact: true }).click();
    await expect(page.getByText(t("clientAppointment", "confirmed"), { exact: true })).toBeVisible();
    expect(readManagedAppointment(token).status).toBe("CONFIRMED");

    await signInAsClient(page, phone);
    await page.goto("/mes-rendez-vous");
    await expect(appointmentRow(page, id)).toContainText(PRO_NAME);
  },
);

test.describe("sans JavaScript", () => {
  test.use({ javaScriptEnabled: false });

  test(
    "page fermée, puis fermeture pendant la réservation (CA1, CA3)",
    allOn("chromium-phone"),
    async ({ page, context, baseURL }) => {
      await useLocale(context, baseURL, "fr");
      const t = textOf("fr");
      const slug = newProfessional();
      const day = dayIn(3);
      await page.goto(`/${slug}/reserver?creneau=${day}T09:00Z`);
      suspendProfessional(slug);
      await page.getByLabel(t("booking", "details.nameLabel"), { exact: true }).fill("Salma");
      await page.getByLabel(t("booking", "details.phoneLabel"), { exact: true }).fill(newClientPhone());
      await page.getByRole("button", { name: t("booking", "details.submit"), exact: true }).click();
      await expect(alertOf(page)).toBeVisible(AFTER_SUBMIT);
      await expectClosedPage(page, "fr", PRO_NAME, true);
      expect(readAppointments(slug)).toEqual([]);
      await page.goto(`/${slug}`);
      await expectClosedPage(page, "fr");
    },
  );
});

test.describe("sans visio (CA9, US-C3)", () => {
  test(
    "aucune plage sur place : page fermée, directement ou pendant une réservation",
    allOn("chromium-phone"),
    async ({ page, context, baseURL }) => {
      await useLocale(context, baseURL, "fr");
      const slug = newProfessional({ ranges: VIDEO_ONLY });
      const booking = { slug, day: dayIn(3), time: "09:00", name: "Salma", phone: newClientPhone() };
      await fillBooking(page, { ...booking, locale: "fr" });
      payWithoutVideo(slug);
      await page
        .getByRole("button", { name: textOf("fr")("booking", "details.submit"), exact: true })
        .click();
      await expect(alertOf(page)).toBeVisible(AFTER_SUBMIT);
      await expectClosedPage(page, "fr", PRO_NAME, true);
      expect(readAppointments(slug)).toEqual([]);
      await page.goto(`/${slug}`);
      await expectClosedPage(page, "fr");
    },
  );

  test(
    "des plages sur place : elles seules, « plus disponible » au retour, puis « aucun créneau libre »",
    allOn("chromium-desktop"),
    async ({ page, context, baseURL }) => {
      await useLocale(context, baseURL, "fr");
      const t = textOf("fr");
      const day = dayIn(3);
      const weekday = new Date(`${day}T00:00:00Z`).getUTCDay();
      const slug = newProfessional({
        ranges: [
          { weekday, start: "09:00", end: "10:00", mode: "VIDEO" },
          { weekday, start: "14:00", end: "15:00", mode: "IN_PERSON" },
        ],
      });
      const booking = { slug, day, time: "09:00", name: "Salma", phone: newClientPhone() };
      await fillBooking(page, { ...booking, locale: "fr" });
      payWithoutVideo(slug);
      await page.getByRole("button", { name: t("booking", "details.submit"), exact: true }).click();
      await expect(alertOf(page)).toHaveText(t("booking", "error.slotUnavailable"), AFTER_SUBMIT);
      await expect(slotLinks(page)).toHaveCount(1);
      await expect(slotLink(page, slug, day, "14:00")).toContainText(
        t("booking", "chooseSlot.mode.inPerson"),
      );
      await expect(page.getByText(t("booking", "chooseSlot.mode.video"), { exact: true })).toHaveCount(0);

      for (const offset of [3, 10, 17, 24, 31]) bookAppointment(slug, `${dayIn(offset)}T14:00:00Z`);
      await page.goto(`/${slug}`);
      await expect(page.locator("main")).toContainText(t("booking", "chooseSlot.noSlot", { name: PRO_NAME }));
      await expect(page.getByText(TEXT.fr.title)).toHaveCount(0);
    },
  );
});
