import { randomUUID } from "node:crypto";
import { type Browser, expect, type Page, test } from "@playwright/test";
import {
  addAppointments,
  addWeeklyAvailability,
  appointmentIdOf,
  createAccessLinkFor,
  createBookableProfessional,
  createManagedAppointment,
  createProfessionalProfile,
  type ProfessionalTheme,
} from "./helpers/database";
import { type MediaAnswer, simulateMediaAnswer } from "./helpers/media";
import { signIn, useOwnClientIp } from "./helpers/pro-login";

// Ticket 022-c : captures pour la validation du porteur : écran C5 « Visio » (entrée, salle seul, salle à deux,
// caméra refusée, tout refusé, « Vous avez quitté la visio »), dans les trois thèmes, en français et en arabe,
// sur téléphone et sur ordinateur, et 320 px avec la police à 200 %. Deuxième serveur (`@video-on` : interrupteur
// `VIDEO_VISIBLE` allumé, serveur LiveKit local), Chromium (caméra et micro simulés : une mire et un bip).
// Ne tournent que si `CAPTURES_DIR` est donné (dossier hors du dépôt Git, par ex. `docs/captures/022-c`, ignoré) :
// `CAPTURES_DIR=… pnpm exec playwright test captures-022c --project=chromium-phone-views-off
// --project=chromium-desktop-views-off` depuis `e2e/`, le site construit et la base prête comme pour `pnpm test:e2e`.
const capturesDir = process.env.CAPTURES_DIR;

type Locale = "fr" | "ar";

const MINUTE_MS = 60_000;

const THEMES: Array<[ProfessionalTheme, string]> = [
  ["CLAY", "A-argile"],
  ["NIGHT_SAFFRON", "B-nuit-et-safran"],
  ["INK", "C-encre"],
];

const PROS: Record<ProfessionalTheme, Record<Locale, { name: string; profession: string }>> = {
  CLAY: {
    fr: { name: "Nadia Tazi", profession: "Professeure de mathématiques" },
    ar: { name: "نادية التازي", profession: "أستاذة الرياضيات" },
  },
  NIGHT_SAFFRON: {
    fr: { name: "Karim Alaoui", profession: "Coach sportif" },
    ar: { name: "كريم العلوي", profession: "مدرب رياضي" },
  },
  INK: {
    fr: { name: "Yasmine Berrada", profession: "Coach en orientation" },
    ar: { name: "ياسمين برادة", profession: "مدربة في التوجيه" },
  },
};

const ENTER = { fr: "Entrer dans la visio", ar: "الدخول إلى الفيديو" } as const;
const CONTROLS = { fr: "Commandes de la visio", ar: "أزرار مكالمة الفيديو" } as const;

/** Lien « rejoindre la visio » d'un rendez-vous commencé il y a 5 minutes. */
function prepare(theme: ProfessionalTheme, locale: Locale): string {
  const slug = `c5-cap-${randomUUID().slice(0, 8)}`;
  const pro = PROS[theme][locale];
  createBookableProfessional({ slug, displayName: pro.name, profession: pro.profession, theme, ranges: [] });
  return createManagedAppointment({
    slug,
    startsAt: new Date(Date.now() - 5 * MINUTE_MS),
    mode: "VIDEO",
    purpose: "JOIN_VIDEO",
    locale,
  });
}

test.describe("captures du ticket 022-c @video-on", () => {
  test.skip(!capturesDir, "captures seulement sur demande (CAPTURES_DIR)");
  test.skip(({ browserName }) => browserName !== "chromium", "captures dans Chromium");
  test.describe.configure({ timeout: 300_000 });

  const device = (isMobile: boolean) => (isMobile ? "telephone" : "ordinateur");

  async function newPage(
    browser: Browser,
    baseURL: string | undefined,
    isMobile: boolean,
    answer: MediaAnswer,
    locale: Locale,
  ): Promise<Page> {
    const context = await browser.newContext({
      baseURL,
      ...(isMobile ? { viewport: { width: 375, height: 812 }, isMobile: true, hasTouch: true } : {}),
    });
    await simulateMediaAnswer(context, answer);
    await context.addCookies([{ name: "NEXT_LOCALE", value: locale, url: baseURL! }]);
    const page = await context.newPage();
    await useOwnClientIp(page);
    return page;
  }

  async function shoot(page: Page, name: string, fullPage = true) {
    await page.evaluate(() => document.fonts.ready);
    // La mire simulée bouge : une courte pause pour que l'image soit à l'écran.
    await page.waitForTimeout(800);
    await page.screenshot({ path: `${capturesDir}/${name}.png`, fullPage });
  }

  async function openEntry(page: Page, token: string, locale: Locale) {
    await page.goto(`/visio/${token}`);
    await expect(page.getByRole("button", { name: ENTER[locale] })).toBeEnabled({ timeout: 15_000 });
  }

  // Entrée (planche 1a) : trois thèmes, fr et ar, téléphone et ordinateur.
  for (const locale of ["fr", "ar"] as const) {
    test(`entrée, trois thèmes, ${locale}`, async ({ browser, baseURL, isMobile }) => {
      for (const [theme, set] of THEMES) {
        const page = await newPage(browser, baseURL, isMobile, "granted", locale);
        await openEntry(page, prepare(theme, locale), locale);
        await shoot(page, `entree-${set}-${locale}-${device(isMobile)}`);
        await page.context().close();
      }
    });
  }

  test("refus et salle seul", async ({ browser, baseURL, isMobile }) => {
    const suffix = device(isMobile);
    // Caméra refusée, micro accordé (1c).
    let page = await newPage(browser, baseURL, isMobile, "cameraDenied", "fr");
    await page.goto(`/visio/${prepare("CLAY", "fr")}`);
    await expect(page.getByRole("main").getByRole("alert")).toBeVisible({ timeout: 15_000 });
    await shoot(page, `etat-camera-refusee-A-argile-fr-${suffix}`);
    await page.context().close();

    // Micro et caméra refusés (1d), arabe.
    page = await newPage(browser, baseURL, isMobile, "allDenied", "ar");
    await page.goto(`/visio/${prepare("INK", "ar")}`);
    await expect(page.getByRole("main").getByRole("alert")).toBeVisible({ timeout: 15_000 });
    await shoot(page, `etat-tout-refuse-C-encre-ar-${suffix}`);
    await page.context().close();

    // Dans la salle, seul (2a), fr et ar ; puis « Vous avez quitté la visio » (4a).
    for (const locale of ["fr", "ar"] as const) {
      page = await newPage(browser, baseURL, isMobile, "granted", locale);
      await openEntry(page, prepare("NIGHT_SAFFRON", locale), locale);
      await page.getByRole("button", { name: ENTER[locale] }).click();
      const controls = page.getByRole("group", { name: CONTROLS[locale] });
      await expect(controls).toBeVisible({ timeout: 30_000 });
      await shoot(page, `salle-seul-${locale}-${suffix}`, false);
      await controls.getByRole("button").nth(2).click();
      await expect(page.getByRole("heading", { level: 1 })).toBeFocused();
      await shoot(page, `etat-quitte-B-nuit-et-safran-${locale}-${suffix}`);
      await page.context().close();
    }
  });

  for (const locale of ["fr", "ar"] as const) {
    test(`salle à deux (2b), vue du client et du professionnel, ${locale}`, async ({
      browser,
      baseURL,
      isMobile,
    }) => {
      const suffix = device(isMobile);
      const proContext = await browser.newContext({ baseURL });
      await simulateMediaAnswer(proContext, "granted");
      const proPage = await proContext.newPage();
      await useOwnClientIp(proPage);
      const email = await signIn(proPage);
      // Langue posée après la connexion : l'aide de connexion des tests lit les libellés français.
      await proContext.addCookies([{ name: "NEXT_LOCALE", value: locale, url: baseURL! }]);
      createProfessionalProfile(email, "CLAY", `cap-${randomUUID()}`);
      addWeeklyAvailability(email);
      const clientName = locale === "fr" ? "Youssef El Idrissi" : "يوسف الإدريسي";
      addAppointments(email, [
        { name: clientName, startsAt: new Date(Date.now() - 5 * MINUTE_MS), mode: "VIDEO" },
      ]);
      const appointmentId = appointmentIdOf(email, clientName);
      const token = createAccessLinkFor(appointmentId, "JOIN_VIDEO");

      await proPage.goto(`/pro/rendez-vous/${appointmentId}/visio`);
      await expect(proPage.getByRole("button", { name: ENTER[locale] })).toBeEnabled({ timeout: 15_000 });
      await shoot(proPage, `entree-professionnel-A-argile-${locale}-ordinateur`);
      await proPage.getByRole("button", { name: ENTER[locale] }).click();
      const proControls = proPage.getByRole("group", { name: CONTROLS[locale] });
      await expect(proControls).toBeVisible({ timeout: 30_000 });

      const clientPage = await newPage(browser, baseURL, isMobile, "granted", locale);
      await openEntry(clientPage, token, locale);
      await clientPage.getByRole("button", { name: ENTER[locale] }).click();
      await expect(clientPage.getByRole("group", { name: CONTROLS[locale] })).toBeVisible({
        timeout: 30_000,
      });
      // Les deux images sont arrivées (une vidéo par image de l'autre, nommée).
      await expect(clientPage.locator("video[aria-label]").first()).toBeVisible({ timeout: 30_000 });
      await expect(proPage.locator("video[aria-label]").first()).toBeVisible({ timeout: 30_000 });
      // Le professionnel coupe son micro : le client le voit sur l'étiquette du nom.
      await proControls.getByRole("button").first().click();
      await shoot(clientPage, `salle-a-deux-client-${locale}-${suffix}`, false);
      await shoot(proPage, `salle-a-deux-professionnel-${locale}-ordinateur`, false);
      // Le professionnel raccroche : sa page « Vous avez quitté la visio » ; le client voit son départ.
      await proControls.getByRole("button").nth(2).click();
      await expect(proPage.getByRole("heading", { level: 1 })).toBeFocused();
      await shoot(proPage, `etat-quitte-professionnel-A-argile-${locale}-ordinateur`);
      await shoot(clientPage, `salle-autre-parti-client-${locale}-${suffix}`, false);
      await clientPage.context().close();
      await proContext.close();
    });
  }

  test("police à 200 % et 320 px, fr et ar", async ({ browser, baseURL, isMobile }) => {
    test.skip(!isMobile, "téléphone seulement");
    for (const locale of ["fr", "ar"] as const) {
      const page = await newPage(browser, baseURL, isMobile, "granted", locale);
      await page.setViewportSize({ width: 320, height: 640 });
      await openEntry(page, prepare("CLAY", locale), locale);
      await page.addStyleTag({ content: "html { font-size: 200% !important; }" });
      await shoot(page, `etat-320px-police-200-entree-A-argile-${locale}-telephone`);
      await page.getByRole("button", { name: ENTER[locale] }).click();
      await expect(page.getByRole("group", { name: CONTROLS[locale] })).toBeVisible({ timeout: 30_000 });
      await page.addStyleTag({ content: "html { font-size: 200% !important; }" });
      await shoot(page, `etat-320px-police-200-salle-A-argile-${locale}-telephone`, false);
      await page.context().close();
    }
  });
});
