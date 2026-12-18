import { randomUUID } from "node:crypto";
import { expect, type Page, test } from "@playwright/test";
import { addClientWithAppointments, createProfessionalProfile } from "./helpers/database";
import { signIn, useOwnClientIp } from "./helpers/pro-login";

// Ticket 046 : captures pour la recette (barre de chargement visible), P7 → P8 avec un réseau ralenti, fr et ar,
// téléphone et ordinateur, dans les trois thèmes ; le trait est figé au quart de son passage.
// Ne tournent que si `CAPTURES_DIR` est donné (dossier hors du dépôt Git, par ex. `docs/captures/046`, ignoré) :
// `CAPTURES_DIR=… pnpm exec playwright test captures-046 --project=chromium-phone --project=chromium-desktop`
// depuis `e2e/`, le site construit et la base prête comme pour `pnpm test:e2e`.
const capturesDir = process.env.CAPTURES_DIR;

const DAY_MS = 86_400_000;
const THEMES = [
  ["CLAY", "A-argile"],
  ["NIGHT_SAFFRON", "B-nuit-et-safran"],
  ["INK", "C-encre"],
] as const;

function at(offset: number, hour: number): Date {
  return new Date(Math.floor(Date.now() / DAY_MS) * DAY_MS + offset * DAY_MS + hour * 3_600_000);
}

/** Les réponses des écrans (RSC, hors préchargement) ne partent jamais : la barre reste affichée. */
async function holdScreens(page: Page) {
  await page.route(
    (url) => url.pathname.startsWith("/pro"),
    async (route) => {
      const headers = route.request().headers();
      if (headers["rsc"] === "1" && !headers["next-router-prefetch"]) return;
      await route.continue();
    },
  );
}

test.describe("captures du ticket 046", () => {
  test.skip(!capturesDir, "captures seulement sur demande (CAPTURES_DIR)");
  test.skip(({ browserName }) => browserName !== "chromium", "captures dans Chromium");

  for (const locale of ["fr", "ar"] as const) {
    for (const [theme, themeName] of THEMES) {
      test(`${locale}, ${themeName} : barre visible pendant l'ouverture d'une fiche`, async ({
        page,
        baseURL,
        isMobile,
      }) => {
        await useOwnClientIp(page);
        const email = await signIn(page);
        createProfessionalProfile(email, theme, `e2e-046-${randomUUID().slice(0, 8)}`);
        addClientWithAppointments(email, { name: "Imane Chraïbi" }, [{ startsAt: at(1, 18) }]);
        addClientWithAppointments(email, { name: "Youssef El Idrissi" }, [
          { startsAt: at(2, 16) },
          { startsAt: at(-7, 9) },
        ]);
        if (locale === "ar") {
          await page.context().addCookies([{ name: "NEXT_LOCALE", value: "ar", url: baseURL! }]);
        }
        await page.goto("/pro/clients");
        await expect(page.locator("[data-nav-progress-status]")).toHaveAttribute("data-ready", "");
        await page.evaluate(() => document.fonts.ready);
        await holdScreens(page);
        await page.locator("#p7-list [data-list-row]").first().click();
        const trait = page.locator("[data-nav-progress-trait]");
        await expect(trait).toBeVisible();
        await trait.evaluate((element) => {
          const [animation] = element.getAnimations();
          animation?.pause();
          if (animation) animation.currentTime = 300;
        });
        // Souris hors de la ligne : pas de survol sur la capture.
        await page.mouse.move(0, (page.viewportSize()?.height ?? 800) - 1);
        const device = isMobile ? "telephone" : "ordinateur";
        await page.screenshot({ path: `${capturesDir}/barre-${themeName}-${locale}-${device}.png` });
      });
    }
  }
});
