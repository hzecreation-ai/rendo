import { randomUUID } from "node:crypto";
import { expect, type Page, test } from "@playwright/test";
import { addClientWithAppointments, createProfessionalProfile, readJson, runSql } from "./helpers/database";
import { signIn, useOwnClientIp } from "./helpers/pro-login";

// Ticket 048 : captures pour la validation du porteur : encadré « Supprimer ce client » réaffiché après un refus
// (une réservation est arrivée entre l'affichage et « Oui »), avec la ligne `proClient.deleteConfirm.changed` et les
// nouveaux nombres ; thème A en français et en arabe, sur téléphone et sur ordinateur ; 320 px avec la police à
// 200 %. « Avant » : le même encadré avant l'envoi. Ne tournent que si `CAPTURES_DIR` est donné (dossier ignoré par
// Git, par ex. `docs/captures/048`) :
// `CAPTURES_DIR=… pnpm exec playwright test captures-048 --project=chromium-phone --project=chromium-desktop` depuis
// `e2e/`, le site construit.
const capturesDir = process.env.CAPTURES_DIR;

type Locale = "fr" | "ar";

const DAY_MS = 86_400_000;
const todayStart = Math.floor(Date.now() / DAY_MS) * DAY_MS;
const at = (offset: number, hour: number) => new Date(todayStart + offset * DAY_MS + hour * 3_600_000);

const NAMES: Record<Locale, string> = { fr: "Youssef El Idrissi", ar: "يوسف الإدريسي" };

test.describe("captures du ticket 048", () => {
  test.skip(!capturesDir, "captures seulement sur demande (CAPTURES_DIR)");
  test.skip(({ browserName }) => browserName !== "chromium", "captures dans Chromium");
  test.describe.configure({ timeout: 300_000 });

  const device = (isMobile: boolean) => (isMobile ? "telephone" : "ordinateur");

  async function shoot(page: Page, name: string) {
    await page.evaluate(() => document.fonts.ready);
    await page.screenshot({ path: `${capturesDir}/${name}.png`, fullPage: true });
  }

  /** Professionnel en thème A avec un client : 12 rendez-vous, dont 2 à venir. Rend l'identifiant de la fiche. */
  async function prepare(page: Page, locale: Locale, baseURL: string | undefined): Promise<string> {
    await useOwnClientIp(page);
    const email = await signIn(page);
    createProfessionalProfile(email, "CLAY", `nadia-tazi-${randomUUID().slice(0, 4)}`);
    addClientWithAppointments(email, { name: NAMES[locale], phone: "+212661234567" }, [
      ...Array.from({ length: 9 }, (_, index) => ({
        startsAt: at(-7 * (index + 1), 16),
        status: "CONFIRMED" as const,
      })),
      { startsAt: at(-3, 16), status: "CANCELLED", cancelledBy: "CLIENT" },
      { startsAt: at(1, 16), status: "CONFIRMED" },
      { startsAt: at(8, 16) },
    ]);
    await page.context().addCookies([{ name: "NEXT_LOCALE", value: locale, url: baseURL! }]);
    return readJson<string>(
      `SELECT c."id" FROM "Client" c JOIN "Professional" p ON p."id" = c."professionalId" ` +
        `JOIN "User" u ON u."id" = p."userId" WHERE u."email" = '${email}'`,
    );
  }

  /** Réservation arrivée pendant que l'encadré est ouvert. */
  function bookMeanwhile(clientId: string): void {
    const startsAt = at(4, 10);
    const endsAt = new Date(startsAt.getTime() + 3_600_000);
    runSql(
      `INSERT INTO "Appointment" ("id", "professionalId", "clientId", "startsAt", "endsAt", "mode", "status", ` +
        `"clientTimeZone", "bookedName") SELECT gen_random_uuid(), c."professionalId", c."id", ` +
        `'${startsAt.toISOString()}'::timestamptz, '${endsAt.toISOString()}'::timestamptz, 'VIDEO', 'BOOKED', ` +
        `'Africa/Casablanca', c."displayName" FROM "Client" c WHERE c."id" = '${clientId}';`,
    );
  }

  for (const locale of ["fr", "ar"] as const) {
    test(`Argile, ${locale} : encadré avant l'envoi, puis réaffiché avec la ligne`, async ({
      page,
      isMobile,
      baseURL,
    }) => {
      const id = await prepare(page, locale, baseURL);
      await page.goto(`/pro/clients/${id}`);
      const trigger = page.locator("[data-delete-trigger]");
      await expect(trigger).toHaveAttribute("data-hydrated", "");
      await trigger.click();
      await expect(page.locator("[data-delete-confirm]")).toBeVisible();
      await shoot(page, `p8-confirmation-avant-A-argile-${locale}-${device(isMobile)}`);
      bookMeanwhile(id);
      await page.locator("[data-delete-confirm] button[type=submit]").click();
      await expect(page.locator("[data-delete-changed]")).toBeVisible();
      await shoot(page, `p8-confirmation-nombres-changes-A-argile-${locale}-${device(isMobile)}`);
    });
  }

  test("320 px, police à 200 %, ligne du refus, fr et ar", async ({ page, isMobile, baseURL }) => {
    test.skip(!isMobile, "téléphone seulement");
    await page.setViewportSize({ width: 320, height: 640 });
    for (const locale of ["fr", "ar"] as const) {
      const id = await prepare(page, locale, baseURL);
      bookMeanwhile(id);
      await page.goto(`/pro/clients/${id}?supprimer&verifier=1`);
      await page.addStyleTag({ content: "html { font-size: 200% !important; }" });
      await expect(page.locator("[data-delete-changed]")).toBeVisible();
      await shoot(page, `p8-confirmation-nombres-changes-police-200-320px-A-argile-${locale}-telephone`);
      await page.context().clearCookies();
    }
  });
});
