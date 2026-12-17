import { randomUUID } from "node:crypto";
import { expect, type Page, test } from "@playwright/test";
import {
  createBookableProfessional,
  createManagedAppointment,
  type ProfessionalTheme,
  type TestManagedAppointment,
} from "./helpers/database";

// Ticket 021-e : captures pour la validation du porteur (CA6) : écran C4 « Votre rendez-vous » dans les trois thèmes,
// en français et en arabe, sur téléphone (375 px) et sur ordinateur ; les états de la maquette (planches 1a à 1i,
// 2a, 3a, 4a, 4b) ; 320 px avec la police à 200 %. Ne tournent que si `CAPTURES_DIR` est donné (dossier hors du dépôt
// Git, par ex. `docs/captures/021-e`, ignoré par Git) :
// `CAPTURES_DIR=… pnpm exec playwright test captures-021e --project=chromium-phone --project=chromium-desktop`
// depuis `e2e/`, le site construit et la base prête comme pour `pnpm test:e2e`.
const capturesDir = process.env.CAPTURES_DIR;

type Locale = "fr" | "ar";

const HOUR_MS = 3_600_000;
const DAY_MS = 24 * HOUR_MS;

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

/** Dans deux jours, à l'heure donnée du Maroc (= UTC). */
function upcoming(hour: number, minute = 0): Date {
  const day = Math.floor(Date.now() / DAY_MS) * DAY_MS;
  return new Date(day + 2 * DAY_MS + (hour * 60 + minute) * 60_000);
}

function prepare(
  theme: ProfessionalTheme,
  locale: Locale,
  appointment: Partial<Omit<TestManagedAppointment, "slug">> = {},
  pro: { name: string; profession: string } = PROS[theme][locale],
): string {
  const slug = `c4-cap-${randomUUID().slice(0, 8)}`;
  createBookableProfessional({ slug, displayName: pro.name, profession: pro.profession, theme, ranges: [] });
  return createManagedAppointment({ startsAt: upcoming(16), locale, ...appointment, slug });
}

test.describe("captures du ticket 021-e", () => {
  test.skip(!capturesDir, "captures seulement sur demande (CAPTURES_DIR)");
  test.skip(({ browserName }) => browserName !== "chromium", "captures dans Chromium");
  test.describe.configure({ timeout: 300_000 });

  const device = (isMobile: boolean) => (isMobile ? "telephone" : "ordinateur");

  async function phoneWidth(page: Page, isMobile: boolean, width = 375) {
    if (isMobile) await page.setViewportSize({ width, height: 812 });
  }

  async function open(page: Page, token: string) {
    await page.goto(`/rdv/${token}`);
    await expect(page.locator("h1").first()).toBeVisible();
    await page.evaluate(() => document.fonts.ready);
  }

  async function shoot(page: Page, name: string) {
    await page.evaluate(() => document.fonts.ready);
    await page.screenshot({ path: `${capturesDir}/${name}.png`, fullPage: true });
  }

  // Matrice : état « réservé » (planches 1a, 1b, 2a), trois thèmes, fr et ar, téléphone et ordinateur.
  for (const locale of ["fr", "ar"] as const) {
    test(`réservé, trois thèmes, ${locale}`, async ({ page, isMobile }) => {
      await phoneWidth(page, isMobile);
      for (const [theme, set] of THEMES) {
        await open(page, prepare(theme, locale));
        await shoot(page, `reserve-${set}-${locale}-${device(isMobile)}`);
      }
    });
  }

  test("états de la maquette (1c à 1i)", async ({ page, context, isMobile }) => {
    await phoneWidth(page, isMobile);
    const suffix = device(isMobile);

    // 1c : juste après « Je confirme », Nuit et safran, visio.
    await open(page, prepare("NIGHT_SAFFRON", "fr", { mode: "VIDEO", startsAt: upcoming(8, 30) }));
    await expect(page.locator("[data-hydrated]")).toBeAttached();
    await page.getByRole("button", { name: "Je confirme" }).click();
    await expect(page.getByRole("status")).toBeVisible();
    await shoot(page, `etat-1c-confirme-B-nuit-et-safran-fr-${suffix}`);

    // 1d : confirmation d'annulation ouverte, Encre.
    await open(page, prepare("INK", "fr", { startsAt: upcoming(18) }));
    await expect(page.locator("[data-hydrated]")).toBeAttached();
    await page.getByRole("link", { name: "Annuler le rendez-vous" }).click();
    await expect(page.getByRole("heading", { level: 2 })).toBeFocused();
    await shoot(page, `etat-1d-confirmation-annulation-C-encre-fr-${suffix}`);

    // 1e : juste après l'annulation par le client, Argile.
    await page.goto("about:blank");
    await open(page, prepare("CLAY", "fr"));
    await expect(page.locator("[data-hydrated]")).toBeAttached();
    await page.getByRole("link", { name: "Annuler le rendez-vous" }).click();
    await page.getByRole("button", { name: "Oui, annuler" }).click();
    await expect(page.getByRole("status")).toBeVisible();
    await shoot(page, `etat-1e-annule-par-le-client-A-argile-fr-${suffix}`);

    // 1f : annulé par le professionnel, Encre, arabe.
    await open(
      page,
      prepare("INK", "ar", { status: "CANCELLED", cancelledBy: "PROFESSIONAL", startsAt: upcoming(10) }),
    );
    await shoot(page, `etat-1f-annule-par-le-pro-C-encre-ar-${suffix}`);

    // 1g : commencé, Argile.
    await open(
      page,
      prepare("CLAY", "fr", { status: "CONFIRMED", startsAt: new Date(Date.now() - 5 * 60_000) }),
    );
    await shoot(page, `etat-1g-commence-A-argile-fr-${suffix}`);

    // 1h : passé, lien encore valable, Argile.
    await open(page, prepare("CLAY", "fr", { startsAt: new Date(Date.now() - 70 * 60_000) }));
    await shoot(page, `etat-1h-passe-A-argile-fr-${suffix}`);

    // 1i : la demande n'a pas pu partir (hors ligne), Argile.
    await open(page, prepare("CLAY", "fr"));
    await expect(page.locator("[data-hydrated]")).toBeAttached();
    await context.setOffline(true);
    await page.getByRole("button", { name: "Je confirme" }).click();
    await expect(page.getByRole("alert").filter({ hasText: "connexion" })).toBeVisible();
    await shoot(page, `etat-1i-erreur-hors-ligne-A-argile-fr-${suffix}`);
    await context.setOffline(false);
  });

  test("lien plus valable (3a) : langue inconnue, puis français, puis arabe", async ({
    browser,
    baseURL,
    isMobile,
  }) => {
    for (const [locale, label] of [
      ["en-US", "fr-et-ar"],
      ["fr-FR", "fr"],
      ["ar-MA", "ar"],
    ] as const) {
      const context = await browser.newContext({
        baseURL,
        locale,
        viewport: isMobile ? { width: 375, height: 812 } : { width: 1280, height: 800 },
        isMobile,
      });
      const page = await context.newPage();
      await page.goto("/rdv/AAAAAAAAAAAAAAAAAAAAAA");
      await expect(page.locator("h1")).toBeVisible();
      await shoot(page, `etat-3a-lien-plus-valable-${label}-${device(isMobile)}`);
      await context.close();
    }
  });

  test("police à 200 % (4a) et 320 px (4b), fr et ar", async ({ page, isMobile }) => {
    test.skip(!isMobile, "téléphone seulement");
    const longPro = {
      fr: {
        name: "Centre de soutien scolaire Les Jardins du Savoir",
        profession: "Cours de maths et physique",
      },
      ar: { name: "مركز الدعم المدرسي حدائق النجاح بفاس", profession: "دروس خصوصية في الرياضيات والفيزياء" },
    };
    for (const locale of ["fr", "ar"] as const) {
      await page.setViewportSize({ width: 375, height: 812 });
      await open(page, prepare("CLAY", locale));
      await page.addStyleTag({ content: "html { font-size: 200% !important; }" });
      await shoot(page, `etat-4a-police-200-A-argile-${locale}-telephone`);

      await page.setViewportSize({ width: 320, height: 640 });
      await open(page, prepare("CLAY", locale, { status: "CONFIRMED", mode: "VIDEO" }, longPro[locale]));
      await shoot(page, `etat-4b-320px-nom-long-A-argile-${locale}-telephone`);
      await page.addStyleTag({ content: "html { font-size: 200% !important; }" });
      await shoot(page, `etat-4b-320px-police-200-A-argile-${locale}-telephone`);
    }
  });
});
