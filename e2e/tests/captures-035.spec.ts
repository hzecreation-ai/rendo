import { randomUUID } from "node:crypto";
import { expect, type Page, test } from "@playwright/test";
import {
  addClientWithAppointments,
  type ClientAppointmentSpec,
  createProfessionalProfile,
  type ProfessionalTheme,
  readJson,
} from "./helpers/database";
import { signIn, useOwnClientIp } from "./helpers/pro-login";

// Ticket 035 : captures pour la validation du porteur (CA7) : « Supprimer ce client » sur la fiche P8, encadré de
// confirmation (avec et sans rendez-vous à venir), message sur P7 après la suppression ; thème A en français et en
// arabe, sur téléphone et sur ordinateur ; encadré dans les thèmes B et C ; 320 px avec la police à 200 %. Ne
// tournent que si `CAPTURES_DIR` est donné (dossier ignoré par Git, par ex. `docs/captures/035`) :
// `CAPTURES_DIR=… pnpm exec playwright test captures-035 --project=chromium-phone --project=chromium-desktop` depuis
// `e2e/`, le site construit.
const capturesDir = process.env.CAPTURES_DIR;

type Locale = "fr" | "ar";

const DAY_MS = 86_400_000;
const todayStart = Math.floor(Date.now() / DAY_MS) * DAY_MS;
const at = (offset: number, hour: number) => new Date(todayStart + offset * DAY_MS + hour * 3_600_000);

const NAMES: Record<Locale, { first: string; second: string }> = {
  fr: { first: "Youssef El Idrissi", second: "Hind Berrada" },
  ar: { first: "يوسف الإدريسي", second: "هند برادة" },
};

/** Youssef : 12 rendez-vous dont 2 à venir ; Hind : 2 rendez-vous, aucun à venir (maquette, planches 3a et 3b). */
function sampleClients(
  locale: Locale,
): { name: string; phone: string; appointments: ClientAppointmentSpec[] }[] {
  return [
    {
      name: NAMES[locale].first,
      phone: "+212661234567",
      appointments: [
        ...Array.from({ length: 9 }, (_, index) => ({
          startsAt: at(-7 * (index + 1), 16),
          status: "CONFIRMED" as const,
        })),
        { startsAt: at(-3, 16), status: "CANCELLED", cancelledBy: "CLIENT" },
        { startsAt: at(1, 16), status: "CONFIRMED" },
        { startsAt: at(8, 16) },
      ],
    },
    {
      name: NAMES[locale].second,
      phone: "+212612345678",
      appointments: [
        { startsAt: at(-14, 18), status: "CONFIRMED" },
        { startsAt: at(-5, 18), status: "CANCELLED", cancelledBy: "PROFESSIONAL" },
      ],
    },
    {
      name: "Imane Chraïbi",
      phone: "+212633333333",
      appointments: [{ startsAt: at(2, 10) }],
    },
  ];
}

test.describe("captures du ticket 035", () => {
  test.skip(!capturesDir, "captures seulement sur demande (CAPTURES_DIR)");
  test.skip(({ browserName }) => browserName !== "chromium", "captures dans Chromium");
  test.describe.configure({ timeout: 300_000 });

  const device = (isMobile: boolean) => (isMobile ? "telephone" : "ordinateur");

  async function shoot(page: Page, name: string) {
    await page.evaluate(() => document.fonts.ready);
    await page.screenshot({ path: `${capturesDir}/${name}.png`, fullPage: true });
  }

  async function prepare(
    page: Page,
    options: { theme: ProfessionalTheme; locale: Locale; baseURL?: string },
  ): Promise<string> {
    await useOwnClientIp(page);
    const email = await signIn(page);
    createProfessionalProfile(email, options.theme, `nadia-tazi-${randomUUID().slice(0, 4)}`);
    for (const client of sampleClients(options.locale)) {
      addClientWithAppointments(email, { name: client.name, phone: client.phone }, client.appointments);
    }
    await page.context().addCookies([{ name: "NEXT_LOCALE", value: options.locale, url: options.baseURL! }]);
    return email;
  }

  function clientIdOf(email: string, phone: string): string {
    return readJson<string>(
      `SELECT c."id" FROM "Client" c JOIN "Professional" p ON p."id" = c."professionalId" ` +
        `JOIN "User" u ON u."id" = p."userId" WHERE u."email" = '${email}' AND c."phoneE164" = '${phone}'`,
    );
  }

  /** Ouvre l'encadré sur place (React prêt). */
  async function openConfirm(page: Page) {
    const trigger = page.locator("[data-delete-trigger]");
    await expect(trigger).toHaveAttribute("data-hydrated", "");
    await trigger.click();
    await expect(page.locator("[data-delete-confirm]")).toBeVisible();
  }

  for (const locale of ["fr", "ar"] as const) {
    test(`Argile, ${locale} : fiche, encadrés, message sur P7`, async ({ page, isMobile, baseURL }) => {
      const email = await prepare(page, { theme: "CLAY", locale, baseURL });
      const first = clientIdOf(email, "+212661234567");
      await page.goto(`/pro/clients/${first}`);
      await expect(page.locator("[data-delete-trigger]")).toBeVisible();
      await shoot(page, `p8-bouton-supprimer-A-argile-${locale}-${device(isMobile)}`);
      await openConfirm(page);
      await shoot(page, `p8-confirmation-a-venir-A-argile-${locale}-${device(isMobile)}`);
      await page.goto(`/pro/clients/${clientIdOf(email, "+212612345678")}`);
      await openConfirm(page);
      await shoot(page, `p8-confirmation-sans-a-venir-A-argile-${locale}-${device(isMobile)}`);
      await page.goto(`/pro/clients/${first}`);
      await openConfirm(page);
      await page.locator("[data-delete-confirm] button[type=submit]").click();
      await expect(page.locator("[data-client-deleted]")).toBeVisible();
      await shoot(page, `p7-apres-suppression-A-argile-${locale}-${device(isMobile)}`);
    });
  }

  test("encadré dans les thèmes B et C, fr", async ({ page, isMobile, baseURL }) => {
    for (const [theme, set] of [
      ["NIGHT_SAFFRON", "B-nuit-et-safran"],
      ["INK", "C-encre"],
    ] as const) {
      const email = await prepare(page, { theme, locale: "fr", baseURL });
      await page.goto(`/pro/clients/${clientIdOf(email, "+212661234567")}`);
      await shoot(page, `p8-bouton-supprimer-${set}-fr-${device(isMobile)}`);
      await openConfirm(page);
      await shoot(page, `p8-confirmation-a-venir-${set}-fr-${device(isMobile)}`);
      await page.context().clearCookies();
    }
  });

  test("320 px, police à 200 %, encadré ouvert, fr et ar", async ({ page, isMobile, baseURL }) => {
    test.skip(!isMobile, "téléphone seulement");
    await page.setViewportSize({ width: 320, height: 640 });
    for (const locale of ["fr", "ar"] as const) {
      const email = await prepare(page, { theme: "CLAY", locale, baseURL });
      await page.goto(`/pro/clients/${clientIdOf(email, "+212661234567")}`);
      await page.addStyleTag({ content: "html { font-size: 200% !important; }" });
      await openConfirm(page);
      await shoot(page, `p8-confirmation-police-200-320px-A-argile-${locale}-telephone`);
      await page.context().clearCookies();
    }
  });
});
