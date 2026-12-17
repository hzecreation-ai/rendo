import { randomUUID } from "node:crypto";
import { type Browser, expect, type Page, test, type WebSocketRoute } from "@playwright/test";
import {
  addAppointments,
  addWeeklyAvailability,
  appointmentIdOf,
  createBookableProfessional,
  createManagedAppointment,
  createProfessionalProfile,
  type ProfessionalTheme,
} from "./helpers/database";
import { simulateMediaAnswer } from "./helpers/media";
import { signIn, useOwnClientIp } from "./helpers/pro-login";

// Ticket 022-e : captures pour la validation du porteur : écran C5 quand quelque chose ne va pas (navigateur qui
// ne convient pas, trop tôt, terminé, annulé, déjà deux personnes, service indisponible, reconnexion, connexion
// coupée, visio ouverte sur un autre appareil), dans les trois thèmes, en français et en arabe, sur téléphone et
// sur ordinateur, et 320 px avec la police à 200 %. Les captures avant / après du CA5 (étiquette du nom collée à
// l'image) sont celles de `captures-022c.spec.ts` (`salle-a-deux-client-fr-telephone`, `salle-seul-ar-telephone`).
// Ne tournent que si `CAPTURES_DIR` est donné, comme `captures-022c` (même commande, avec `captures-022`).
const capturesDir = process.env.CAPTURES_DIR;

type Locale = "fr" | "ar";

const MINUTE_MS = 60_000;
const INSTAGRAM_USER_AGENT =
  "Mozilla/5.0 (Linux; Android 14; Pixel 7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile " +
  "Safari/537.36 Instagram 357.0.0.25.101 Android (34/14; 420dpi; 1080x2400; Google; Pixel 7)";

const SET: Record<ProfessionalTheme, string> = {
  CLAY: "A-argile",
  NIGHT_SAFFRON: "B-nuit-et-safran",
  INK: "C-encre",
};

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

function prepare(
  theme: ProfessionalTheme,
  locale: Locale,
  options: { startsAt?: Date; status?: "CANCELLED"; linkExpiresAt?: Date } = {},
): string {
  const slug = `c5e-cap-${randomUUID().slice(0, 8)}`;
  const pro = PROS[theme][locale];
  createBookableProfessional({ slug, displayName: pro.name, profession: pro.profession, theme, ranges: [] });
  return createManagedAppointment({
    slug,
    startsAt: options.startsAt ?? new Date(Date.now() - 5 * MINUTE_MS),
    mode: "VIDEO",
    purpose: "JOIN_VIDEO",
    locale,
    status: options.status,
    cancelledBy: options.status ? "PROFESSIONAL" : undefined,
    linkExpiresAt: options.linkExpiresAt,
  });
}

test.describe("captures du ticket 022-e @video-on", () => {
  test.skip(!capturesDir, "captures seulement sur demande (CAPTURES_DIR)");
  test.skip(({ browserName }) => browserName !== "chromium", "captures dans Chromium");
  test.describe.configure({ timeout: 300_000 });

  const device = (isMobile: boolean) => (isMobile ? "telephone" : "ordinateur");

  async function newPage(
    browser: Browser,
    baseURL: string | undefined,
    isMobile: boolean,
    locale: Locale,
    userAgent?: string,
  ): Promise<Page> {
    const context = await browser.newContext({
      baseURL,
      ...(isMobile ? { viewport: { width: 375, height: 812 }, isMobile: true, hasTouch: true } : {}),
      ...(userAgent ? { userAgent } : {}),
      permissions: ["clipboard-read", "clipboard-write"],
    });
    await simulateMediaAnswer(context, "granted");
    await context.addCookies([{ name: "NEXT_LOCALE", value: locale, url: baseURL! }]);
    const page = await context.newPage();
    await useOwnClientIp(page);
    return page;
  }

  async function shoot(page: Page, name: string, fullPage = true) {
    await page.evaluate(() => document.fonts.ready);
    await page.waitForTimeout(800);
    await page.screenshot({ path: `${capturesDir}/${name}.png`, fullPage });
  }

  for (const locale of ["fr", "ar"] as const) {
    test(`pages d'erreur avant la salle, ${locale}`, async ({ browser, baseURL, isMobile }) => {
      const suffix = `${locale}-${device(isMobile)}`;
      // Navigateur intégré (4d), avec « Lien copié » ; thème A.
      let page = await newPage(browser, baseURL, isMobile, locale, INSTAGRAM_USER_AGENT);
      await page.goto(`/visio/${prepare("CLAY", locale)}`);
      await page.getByRole("button").last().click();
      await expect(page.getByRole("main").getByRole("status")).not.toBeEmpty();
      await shoot(page, `etat-navigateur-integre-${SET.CLAY}-${suffix}`);
      await page.context().close();

      // Trop tôt (4e), trois thèmes.
      for (const theme of ["CLAY", "NIGHT_SAFFRON", "INK"] as const) {
        page = await newPage(browser, baseURL, isMobile, locale);
        await page.goto(
          `/visio/${prepare(theme, locale, { startsAt: new Date(Date.now() + 20 * 60 * MINUTE_MS) })}`,
        );
        await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
        await shoot(page, `etat-trop-tot-${SET[theme]}-${suffix}`);
        await page.context().close();
      }

      // Terminé (4f), thème C ; annulé (4g), thème B.
      page = await newPage(browser, baseURL, isMobile, locale);
      await page.goto(
        `/visio/${prepare("INK", locale, {
          startsAt: new Date(Date.now() - 3 * 60 * MINUTE_MS),
          linkExpiresAt: new Date(Date.now() + 60 * MINUTE_MS),
        })}`,
      );
      await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
      await shoot(page, `etat-termine-${SET.INK}-${suffix}`);
      await page.context().close();

      page = await newPage(browser, baseURL, isMobile, locale);
      await page.goto(`/visio/${prepare("NIGHT_SAFFRON", locale, { status: "CANCELLED" })}`);
      await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
      await shoot(page, `etat-annule-${SET.NIGHT_SAFFRON}-${suffix}`);
      await page.context().close();

      // Déjà deux personnes (4i) et service indisponible (sous le bouton), réponses simulées ; thème A.
      page = await newPage(browser, baseURL, isMobile, locale);
      await page.route("**/api/visio/entree", (route) =>
        route.fulfill({ status: 503, json: { ok: false, reason: "VIDEO_UNAVAILABLE" } }),
      );
      await page.goto(`/visio/${prepare("CLAY", locale)}`);
      await page.getByRole("button", { name: ENTER[locale] }).click();
      await expect(page.getByRole("main").getByRole("alert")).toBeVisible();
      await shoot(page, `etat-service-indisponible-${SET.CLAY}-${suffix}`);
      await page.unroute("**/api/visio/entree");
      await page.route("**/api/visio/entree", (route) =>
        route.fulfill({ status: 409, json: { ok: false, reason: "ROOM_FULL" } }),
      );
      await page.getByRole("button", { name: ENTER[locale] }).click();
      await expect(page.getByRole("heading", { level: 1 })).toBeFocused();
      await shoot(page, `etat-salle-pleine-${SET.CLAY}-${suffix}`);
      await page.context().close();
    });
  }

  test("terminé et annulé côté professionnel", async ({ browser, baseURL, isMobile }) => {
    test.skip(isMobile, "ordinateur seulement");
    const context = await browser.newContext({ baseURL });
    const page = await context.newPage();
    await useOwnClientIp(page);
    const email = await signIn(page);
    createProfessionalProfile(email, "CLAY", `cap-${randomUUID()}`);
    addWeeklyAvailability(email);
    addAppointments(email, [
      { name: "Client terminé", startsAt: new Date(Date.now() - 3 * 60 * MINUTE_MS), mode: "VIDEO" },
      { name: "Client trop tôt", startsAt: new Date(Date.now() + 2 * 60 * MINUTE_MS), mode: "VIDEO" },
      {
        name: "Client annulé",
        startsAt: new Date(Date.now() + 60 * MINUTE_MS),
        mode: "VIDEO",
        status: "CANCELLED",
        cancelledBy: "CLIENT",
      },
    ]);
    for (const [name, file] of [
      ["Client terminé", "etat-termine-professionnel-A-argile-fr-ordinateur"],
      ["Client trop tôt", "etat-trop-tot-professionnel-A-argile-fr-ordinateur"],
      ["Client annulé", "etat-annule-professionnel-A-argile-fr-ordinateur"],
    ] as const) {
      await page.goto(`/pro/rendez-vous/${appointmentIdOf(email, name)}/visio`);
      await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
      await shoot(page, file);
    }
    await context.close();
  });

  test("dans la salle : reconnexion, connexion coupée, autre appareil", async ({
    browser,
    baseURL,
    isMobile,
  }) => {
    test.setTimeout(300_000);
    const suffix = device(isMobile);
    for (const locale of ["fr", "ar"] as const) {
      const page = await newPage(browser, baseURL, isMobile, locale);
      let isCut = false;
      const open: WebSocketRoute[] = [];
      await page.routeWebSocket(
        (url) => url.pathname.startsWith("/rtc"),
        (socket) => {
          if (isCut) {
            void socket.close({ code: 1006 }).catch(() => undefined);
            return;
          }
          socket.connectToServer();
          open.push(socket);
        },
      );
      const token = prepare("CLAY", locale);
      await page.goto(`/visio/${token}`);
      await page.getByRole("button", { name: ENTER[locale] }).click();
      await expect(page.getByRole("group", { name: CONTROLS[locale] })).toBeVisible({ timeout: 30_000 });
      isCut = true;
      for (const socket of open.splice(0)) void socket.close({ code: 1006 }).catch(() => undefined);
      await expect(page.locator("[data-reconnecting]")).toBeVisible({ timeout: 15_000 });
      await shoot(page, `salle-reconnexion-${locale}-${suffix}`, false);
      await expect(page.getByRole("heading", { level: 1 })).toBeFocused({ timeout: 60_000 });
      await shoot(page, `salle-connexion-coupee-${locale}-${suffix}`, false);
      isCut = false;

      // Le même lien ouvert ailleurs : cette page laisse la place.
      await page.getByRole("button").last().click();
      await expect(page.getByRole("group", { name: CONTROLS[locale] })).toBeVisible({ timeout: 30_000 });
      const other = await newPage(browser, baseURL, false, locale);
      await other.goto(`/visio/${token}`);
      await other.getByRole("button", { name: ENTER[locale] }).click();
      await expect(page.getByRole("heading", { level: 1 })).toBeFocused({ timeout: 30_000 });
      await shoot(page, `etat-autre-appareil-${SET.CLAY}-${locale}-${suffix}`);
      await other.context().close();
      await page.context().close();
    }
  });

  test("police à 200 % et 320 px, fr et ar", async ({ browser, baseURL, isMobile }) => {
    test.skip(!isMobile, "téléphone seulement");
    for (const locale of ["fr", "ar"] as const) {
      let page = await newPage(browser, baseURL, isMobile, locale);
      await page.setViewportSize({ width: 320, height: 640 });
      await page.goto(
        `/visio/${prepare("CLAY", locale, { startsAt: new Date(Date.now() + 20 * 60 * MINUTE_MS) })}`,
      );
      await page.addStyleTag({ content: "html { font-size: 200% !important; }" });
      await shoot(page, `etat-320px-police-200-trop-tot-A-argile-${locale}-telephone`);
      await page.context().close();

      page = await newPage(browser, baseURL, isMobile, locale, INSTAGRAM_USER_AGENT);
      await page.setViewportSize({ width: 320, height: 640 });
      await page.goto(`/visio/${prepare("CLAY", locale)}`);
      await page.addStyleTag({ content: "html { font-size: 200% !important; }" });
      await shoot(page, `etat-320px-police-200-navigateur-integre-A-argile-${locale}-telephone`);
      await page.context().close();
    }
  });
});
