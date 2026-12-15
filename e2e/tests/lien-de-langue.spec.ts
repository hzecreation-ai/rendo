import { type BrowserContext, expect, test } from "@playwright/test";
import { layoutProblems } from "./support/page-checks";

// Ticket 032-b, CA10 et CA11, sur la page d'exemple interne (les quatre jeux par `?theme=…`).
const PAGE_PATH = "/exemples/elements-de-base";
const THEME_SETS = ["clay", "night-saffron", "ink", "brand"] as const;
const LOCALES = ["fr", "ar"] as const;
type Locale = (typeof LOCALES)[number];

/** Pile de la police du système (`--font-system`, common.css), sans guillemets ni espaces. */
const SYSTEM_FONT = 'system-ui,"Segoe UI",Tahoma,"Noto Sans Arabic",Arial,sans-serif';
const normalizeFontFamily = (value: string) => value.replace(/["'\s]/g, "");

/** Libellé du lien de langue : le nom de l'autre langue, écrit dans cette langue. */
const OTHER_LANGUAGE: Record<Locale, { label: string; lang: Locale }> = {
  fr: { label: "العربية", lang: "ar" },
  ar: { label: "Français", lang: "fr" },
};

async function useLocale(context: BrowserContext, baseURL: string | undefined, locale: Locale) {
  await context.addCookies([{ name: "NEXT_LOCALE", value: locale, url: baseURL! }]);
}

test.describe("nom de l'autre langue en police du système (CA10)", () => {
  for (const locale of LOCALES) {
    test(`${locale} : « ${OTHER_LANGUAGE[locale].label} » dans la police du système, dans les quatre jeux`, async ({
      page,
      context,
      baseURL,
    }) => {
      await useLocale(context, baseURL, locale);
      for (const theme of THEME_SETS) {
        await page.goto(`${PAGE_PATH}?theme=${theme}`);
        const link = page.getByRole("link", { name: OTHER_LANGUAGE[locale].label });
        const fontFamily = await link.evaluate((element) => getComputedStyle(element).fontFamily);
        expect(normalizeFontFamily(fontFamily), theme).toBe(normalizeFontFamily(SYSTEM_FONT));
        // Le reste du lien ne change pas : langue annoncée, graisse, soulignement, zone à toucher.
        await expect(link, theme).toHaveAttribute("lang", OTHER_LANGUAGE[locale].lang);
        await expect(link, theme).toHaveAttribute("hreflang", OTHER_LANGUAGE[locale].lang);
        await expect(link, theme).toHaveCSS("font-weight", "600");
        await expect(link, theme).toHaveCSS("text-decoration-line", "underline");
        const box = await link.boundingBox();
        expect(box!.height, theme).toBeGreaterThanOrEqual(48);
        expect(box!.width, theme).toBeGreaterThanOrEqual(48);
      }
    });
  }

  test.describe("polices téléchargées", () => {
    test.skip(({ browserName, isMobile }) => browserName !== "chromium" || !isMobile, "mesure dans Chromium");

    for (const theme of ["clay", "night-saffron"] as const) {
      test(`« ${theme} » en français : un seul fichier de police, aucun fichier arabe`, async ({
        page,
        context,
        baseURL,
      }) => {
        await useLocale(context, baseURL, "fr");
        const fontFiles: string[] = [];
        page.on("response", (response) => {
          if (response.request().resourceType() === "font") fontFiles.push(response.url());
        });
        await page.goto(`${PAGE_PATH}?theme=${theme}`);
        await page.evaluate(() => document.fonts.ready);
        await page.waitForLoadState("networkidle");
        expect(fontFiles).toHaveLength(1);
        // Aucune police chargée ne couvre l'alphabet arabe (U+0600…).
        const arabicFaces = await page.evaluate(() =>
          [...document.fonts]
            .filter((face) => face.status === "loaded" && /U\+6[0-9A-F]{2}/i.test(face.unicodeRange))
            .map((face) => `${face.family} ${face.unicodeRange}`),
        );
        expect(arabicFaces).toEqual([]);
      });
    }
  });
});

test.describe("chargement en cours (CA11)", () => {
  for (const locale of LOCALES) {
    test(`${locale} : 320 px, police à 200 %, Nuit et safran : les points de suspension ne sont jamais seuls`, async ({
      page,
      context,
      baseURL,
    }) => {
      await useLocale(context, baseURL, locale);
      await page.setViewportSize({ width: 320, height: 640 });
      await page.goto(`${PAGE_PATH}?theme=night-saffron`);
      await page.addStyleTag({ content: "html { font-size: 200% !important; }" });
      await page.evaluate(() => document.fonts.ready);
      expect(await layoutProblems(page)).toEqual([]);

      const status = page.getByRole("status").filter({ hasText: "…" });
      // Texte lu inchangé (les liants sans largeur de l'arabe ne se lisent pas).
      expect(await status.evaluate((element) => element.textContent!.replaceAll("\u200d", ""))).toBe(
        locale === "fr" ? "Chargement…" : "جارٍ التحميل…",
      );
      // Ligne du « … » = ligne du caractère visible qui le précède.
      const lines = await status.evaluate((element) => {
        const walker = document.createTreeWalker(element, NodeFilter.SHOW_TEXT);
        const characters: Array<{ node: Text; offset: number }> = [];
        for (let node = walker.nextNode() as Text | null; node; node = walker.nextNode() as Text | null) {
          for (let offset = 0; offset < node.data.length; offset += 1) {
            if (!/[\s‍]/.test(node.data[offset]!)) characters.push({ node, offset });
          }
        }
        const lineOf = ({ node, offset }: { node: Text; offset: number }) => {
          const range = document.createRange();
          range.setStart(node, offset);
          range.setEnd(node, offset + 1);
          const rect = range.getBoundingClientRect();
          return Math.round(rect.top + rect.height / 2);
        };
        const ellipsis = characters.at(-1)!;
        const before = characters.at(-2)!;
        return {
          ellipsis: lineOf(ellipsis),
          before: lineOf(before),
          text: ellipsis.node.data[ellipsis.offset],
        };
      });
      expect(lines.text).toBe("…");
      expect(Math.abs(lines.ellipsis - lines.before)).toBeLessThan(8);
    });
  }
});
