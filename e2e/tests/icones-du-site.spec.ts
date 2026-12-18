import { randomUUID } from "node:crypto";
import { type APIRequestContext, type BrowserContext, expect, type Page, test } from "@playwright/test";
import {
  addWeeklyAvailability,
  createBookableProfessional,
  createManagedAppointment,
  createProfessionalProfile,
  type ProfessionalTheme,
} from "./helpers/database";
import { signIn, useOwnClientIp } from "./helpers/pro-login";

// Ticket 053 : icône de Rendo dans l'onglet (icon.svg, favicon.ico 16 et 32 px) et sur l'écran d'accueil d'un
// iPhone (apple-icon.png, 180 × 180). Même icône sur toutes les pages, dans les deux langues et quel que soit le
// thème du professionnel ; servie sans passer par la page `[slug]`.

type Locale = "fr" | "ar";

/** Adresse déclarée par la page, sans le `?…` que Next.js ajoute pour le cache. */
type DeclaredIcons = { icons: string[]; appleIcons: string[] };

async function declaredIcons(page: Page): Promise<DeclaredIcons> {
  const hrefsOf = (selector: string) =>
    page
      .locator(selector)
      .evaluateAll((links) => links.map((link) => new URL((link as HTMLLinkElement).href).pathname));
  return {
    icons: await hrefsOf('head link[rel="icon"]'),
    appleIcons: await hrefsOf('head link[rel="apple-touch-icon"]'),
  };
}

/** Chaque page déclare les mêmes icônes du produit (CA1, CA2, CA4). */
async function expectProductIcons(page: Page, label: string) {
  const { icons, appleIcons } = await declaredIcons(page);
  expect(icons.sort(), label).toEqual(["/favicon.ico", "/icon.svg"]);
  expect(appleIcons, label).toEqual(["/apple-icon.png"]);
}

async function useLocale(context: BrowserContext, baseURL: string | undefined, locale: Locale) {
  await context.addCookies([{ name: "NEXT_LOCALE", value: locale, url: baseURL! }]);
}

async function expectServed(request: APIRequestContext, path: string, contentType: RegExp) {
  const response = await request.get(path);
  expect(response.status(), path).toBe(200);
  expect(response.headers()["content-type"], path).toMatch(contentType);
  return response.body();
}

test.describe("adresses des icônes (CA3, CA5)", () => {
  test("icon.svg, favicon.ico et apple-icon.png répondent 200 avec le bon type", async ({ request }) => {
    const svg = (await expectServed(request, "/icon.svg", /^image\/svg\+xml/)).toString("utf8");
    expect(svg).toContain('fill="#F6F1E9"');
    expect(svg).toContain('stroke="#5B2A63"');
    const ico = await expectServed(request, "/favicon.ico", /^image\/(x-icon|vnd\.microsoft\.icon)/);
    expect(ico.readUInt16LE(4)).toBe(2);
    const png = await expectServed(request, "/apple-icon.png", /^image\/png/);
    expect([png.readUInt32BE(16), png.readUInt32BE(20)]).toEqual([180, 180]);
  });
});

test.describe("chaque page déclare l'icône de Rendo (CA1, CA2, CA4)", () => {
  for (const locale of ["fr", "ar"] as const) {
    test(`${locale} : présentation, connexion, page publique, rendez-vous du client, introuvable`, async ({
      page,
      context,
      baseURL,
    }) => {
      await useLocale(context, baseURL, locale);
      const slug = `icone-${randomUUID().slice(0, 8)}`;
      createBookableProfessional({ slug, theme: "NIGHT_SAFFRON", ranges: [] });
      const token = createManagedAppointment({
        slug,
        startsAt: new Date(Date.now() + 3 * 86_400_000),
        locale,
      });
      const paths = [
        locale === "fr" ? "/" : "/ar",
        "/pro/connexion",
        `/${slug}`,
        `/rdv/${token}`,
        `/adresse-inconnue-${randomUUID()}`,
      ];
      for (const path of paths) {
        await page.goto(path);
        await expect(page.locator("html"), path).toHaveAttribute("lang", locale);
        await expectProductIcons(page, path);
      }
    });
  }

  for (const theme of ["CLAY", "INK"] as const satisfies ProfessionalTheme[]) {
    test(`espace du professionnel, thème ${theme} : même icône`, async ({ page }) => {
      await useOwnClientIp(page);
      const email = await signIn(page);
      createProfessionalProfile(email, theme, `icone-${randomUUID().slice(0, 8)}`);
      addWeeklyAvailability(email);
      for (const path of ["/pro", "/pro/clients", "/pro/reglages"]) {
        await page.goto(path);
        await expect(page.locator("[data-theme]").first(), path).toBeVisible();
        await expectProductIcons(page, path);
      }
    });
  }
});
