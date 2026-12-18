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

// Ticket 019 : captures pour la validation du porteur (CA7) : écrans P7 « Vos clients » et P8 « Fiche d'un client »
// dans les trois thèmes, en français et en arabe, sur téléphone et sur ordinateur ; état « aucun client », recherche
// sans résultat, 320 px avec la police à 200 %. Ne tournent que si `CAPTURES_DIR` est donné (dossier ignoré par Git,
// par ex. `docs/captures/019`) : `CAPTURES_DIR=… pnpm exec playwright test captures-019 --project=chromium-phone
// --project=chromium-desktop` depuis `e2e/`, le site construit.
const capturesDir = process.env.CAPTURES_DIR;

type Locale = "fr" | "ar";

const DAY_MS = 86_400_000;
const todayStart = Math.floor(Date.now() / DAY_MS) * DAY_MS;
const at = (offset: number, hour: number) => new Date(todayStart + offset * DAY_MS + hour * 3_600_000);

const THEMES: Array<[ProfessionalTheme, string]> = [
  ["CLAY", "A-argile"],
  ["NIGHT_SAFFRON", "B-nuit-et-safran"],
  ["INK", "C-encre"],
];

/** Clients d'exemple de la maquette (noms fictifs). */
function sampleClients(
  locale: Locale,
): { name: string; phone: string; appointments: ClientAppointmentSpec[] }[] {
  const first = locale === "ar" ? "يوسف الإدريسي" : "Youssef El Idrissi";
  const family = locale === "ar" ? "ياسمين العلوي" : "Yasmine Alaoui";
  return [
    {
      name: first,
      phone: "+212661234567",
      appointments: [
        ...Array.from({ length: 8 }, (_, index) => ({
          startsAt: at(-7 * (index + 1), 16),
          status: "CONFIRMED" as const,
        })),
        { startsAt: at(-3, 16), status: "CANCELLED", cancelledBy: "CLIENT" },
        { startsAt: at(1, 16), status: "CONFIRMED" },
        { startsAt: at(8, 16) },
      ],
    },
    {
      name: "Imane Chraïbi",
      phone: "+212612345678",
      appointments: [{ startsAt: at(1, 18) }, { startsAt: at(-14, 18), status: "CONFIRMED" }],
    },
    {
      name: family,
      phone: "+212633333333",
      appointments: [
        { startsAt: at(5, 10), name: "Adam", mode: "IN_PERSON" },
        { startsAt: at(-6, 10), status: "CONFIRMED", mode: "IN_PERSON" },
      ],
    },
    {
      name: "Salma Bennani",
      phone: "+212644444444",
      appointments: [{ startsAt: at(0, 7), status: "CONFIRMED" }],
    },
    {
      name: "Rachid El Amrani",
      phone: "+212655555555",
      appointments: [{ startsAt: at(-12, 11), status: "CANCELLED", cancelledBy: "PROFESSIONAL" }],
    },
    {
      name: "Abdelkader Benjelloun El Fassi, cabinet de traduction Atlas",
      phone: "+33645129870",
      appointments: [{ startsAt: at(-300, 9), status: "CONFIRMED" }],
    },
  ];
}

test.describe("captures du ticket 019", () => {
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
    options: { theme: ProfessionalTheme; locale: Locale; baseURL?: string; withClients?: boolean },
  ): Promise<string> {
    await useOwnClientIp(page);
    const email = await signIn(page);
    createProfessionalProfile(email, options.theme, `nadia-tazi-${randomUUID().slice(0, 4)}`);
    if (options.withClients !== false) {
      for (const client of sampleClients(options.locale)) {
        addClientWithAppointments(email, { name: client.name, phone: client.phone }, client.appointments);
      }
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

  for (const locale of ["fr", "ar"] as const) {
    test(`P7 et P8, trois thèmes, ${locale}`, async ({ page, isMobile, baseURL }) => {
      for (const [theme, set] of THEMES) {
        const email = await prepare(page, { theme, locale, baseURL });
        await page.goto("/pro/clients");
        await expect(page.locator("#p7-list [data-list-row]")).toHaveCount(6);
        await shoot(page, `p7-liste-${set}-${locale}-${device(isMobile)}`);
        await page.goto(`/pro/clients/${clientIdOf(email, "+212633333333")}`);
        await expect(page.locator("h1")).toBeVisible();
        await shoot(page, `p8-fiche-${set}-${locale}-${device(isMobile)}`);
        await page.context().clearCookies();
      }
    });
  }

  test("états : aucun client, recherche sans résultat, fiche avec historique, Argile", async ({
    page,
    isMobile,
    baseURL,
  }) => {
    for (const locale of ["fr", "ar"] as const) {
      await prepare(page, { theme: "CLAY", locale, baseURL, withClients: false });
      await page.goto("/pro/clients");
      await expect(page.locator("h2")).toBeVisible();
      await shoot(page, `p7-vide-A-argile-${locale}-${device(isMobile)}`);
      await page.context().clearCookies();
    }
    const email = await prepare(page, { theme: "CLAY", locale: "fr", baseURL });
    await page.goto("/pro/clients?q=Karim");
    await expect(page.locator("main [aria-live=polite]")).toHaveText("Aucun résultat");
    await shoot(page, `p7-recherche-sans-resultat-A-argile-fr-${device(isMobile)}`);
    await page.goto("/pro/clients?q=chraibi");
    await expect(page.locator("main [aria-live=polite]")).toHaveText("1 résultat");
    await shoot(page, `p7-recherche-A-argile-fr-${device(isMobile)}`);
    await page.goto(`/pro/clients/${clientIdOf(email, "+212661234567")}`);
    await expect(page.locator("h1")).toBeVisible();
    await shoot(page, `p8-historique-A-argile-fr-${device(isMobile)}`);
    await page.goto(`/pro/clients/${randomUUID()}`);
    await expect(page.locator("h1")).toBeVisible();
    await shoot(page, `p8-introuvable-A-argile-fr-${device(isMobile)}`);
  });

  test("320 px, police à 200 %, fr et ar", async ({ page, isMobile, baseURL }) => {
    test.skip(!isMobile, "téléphone seulement");
    await page.setViewportSize({ width: 320, height: 640 });
    for (const locale of ["fr", "ar"] as const) {
      const email = await prepare(page, { theme: "NIGHT_SAFFRON", locale, baseURL });
      await page.goto("/pro/clients");
      await page.addStyleTag({ content: "html { font-size: 200% !important; }" });
      await shoot(page, `p7-police-200-320px-B-nuit-et-safran-${locale}-telephone`);
      await page.goto(`/pro/clients/${clientIdOf(email, "+33645129870")}`);
      await page.addStyleTag({ content: "html { font-size: 200% !important; }" });
      await shoot(page, `p8-police-200-320px-B-nuit-et-safran-${locale}-telephone`);
      await page.context().clearCookies();
    }
  });
});
