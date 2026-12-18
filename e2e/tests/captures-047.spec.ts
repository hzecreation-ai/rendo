import { randomUUID } from "node:crypto";
import { expect, test } from "@playwright/test";
import {
  addClientWithAppointments,
  type ClientAppointmentSpec,
  createProfessionalProfile,
} from "./helpers/database";
import { signIn, useOwnClientIp } from "./helpers/pro-login";

// Ticket 047 : captures avant/après de P7 « Vos clients » pour des clients qui n'ont que des annulés (à venir, plus
// tard aujourd'hui, ou à venir et déjà commencés), Argile, fr et ar, téléphone et ordinateur. Ne tournent que si
// `CAPTURES_DIR` est donné (dossier ignoré par Git, par ex. `docs/captures/047`) : `CAPTURES_DIR=… pnpm exec
// playwright test captures-047 --project=chromium-phone --project=chromium-desktop` depuis `e2e/`, le site construit.
const capturesDir = process.env.CAPTURES_DIR;
const prefix = process.env.CAPTURES_PREFIX ?? "apres";

const DAY_MS = 86_400_000;
const todayStart = Math.floor(Date.now() / DAY_MS) * DAY_MS;
const at = (offset: number, hour: number) => new Date(todayStart + offset * DAY_MS + hour * 3_600_000);

function sampleClients(
  locale: "fr" | "ar",
): { name: string; phone: string; appointments: ClientAppointmentSpec[] }[] {
  return [
    {
      name: locale === "ar" ? "كريم التازي" : "Karim Tahiri",
      phone: "+212644444441",
      appointments: [{ startsAt: at(3, 10), status: "CANCELLED", cancelledBy: "CLIENT" }],
    },
    {
      name: locale === "ar" ? "ليلى برادة" : "Leila Berrada",
      phone: "+212644444442",
      appointments: [
        { startsAt: at(2, 10), status: "CANCELLED", cancelledBy: "CLIENT" },
        { startsAt: at(-5, 10), status: "CANCELLED", cancelledBy: "PROFESSIONAL" },
      ],
    },
    {
      name: locale === "ar" ? "عمر بنعلي" : "Omar Benali",
      phone: "+212644444443",
      appointments: [
        { startsAt: new Date(Date.now() + 30 * 60_000), status: "CANCELLED", cancelledBy: "CLIENT" },
      ],
    },
    {
      name: locale === "ar" ? "سناء الإدريسي" : "Sanaa Idrissi",
      phone: "+212644444444",
      appointments: [{ startsAt: at(-6, 9), status: "CONFIRMED" }],
    },
  ];
}

test.describe("captures du ticket 047", () => {
  test.skip(!capturesDir, "captures seulement sur demande (CAPTURES_DIR)");
  test.skip(({ browserName }) => browserName !== "chromium", "captures dans Chromium");
  test.describe.configure({ timeout: 120_000 });

  for (const locale of ["fr", "ar"] as const) {
    test(`P7, que des annulés, Argile, ${locale}`, async ({ page, isMobile, baseURL }) => {
      await useOwnClientIp(page);
      const email = await signIn(page);
      createProfessionalProfile(email, "CLAY", `nadia-tazi-${randomUUID().slice(0, 4)}`);
      for (const client of sampleClients(locale)) {
        addClientWithAppointments(email, { name: client.name, phone: client.phone }, client.appointments);
      }
      await page.context().addCookies([{ name: "NEXT_LOCALE", value: locale, url: baseURL! }]);
      await page.goto("/pro/clients");
      await expect(page.locator("#p7-list [data-list-row]")).toHaveCount(4);
      await page.evaluate(() => document.fonts.ready);
      const device = isMobile ? "telephone" : "ordinateur";
      await page.screenshot({
        path: `${capturesDir}/${prefix}-p7-annules-A-argile-${locale}-${device}.png`,
        fullPage: true,
      });
    });
  }
});
