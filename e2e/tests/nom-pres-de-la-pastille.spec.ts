import { randomUUID } from "node:crypto";
import { expect, type Page, test } from "@playwright/test";
import { createBookableProfessional, type TestRange } from "./helpers/database";
import { useOwnClientIp } from "./helpers/pro-login";

// BUG-008 : dans l'en-tête de C1 et de C2, le nom et le métier restent groupés à côté de la pastille (ou sous elle,
// sur la carte de C1 à l'ordinateur), quel que soit le sens d'écriture du nom par rapport à celui de la page. Avant
// la correction, `dir="auto"` sur le paragraphe du nom alignait un nom arabe à droite sur la page française (et un
// nom latin à gauche sur la page arabe), à l'autre bout de la bande.

const NAMES = ["نادية التازي", "Coach كريم", "Nadia Tazi"];
const PROFESSIONS: Record<string, string> = {
  "نادية التازي": "Coach",
  "Coach كريم": "مدرب",
  "Nadia Tazi": "Professeure de mathématiques",
};

/** Chaque jour, de 9 h à 12 h en visio : C2 s'ouvre sur un créneau dans trois jours. */
const EVERY_DAY: TestRange[] = [0, 1, 2, 3, 4, 5, 6].map((weekday) => ({
  weekday,
  start: "09:00",
  end: "12:00",
  mode: "VIDEO" as const,
}));

test.beforeEach(async ({ page }) => {
  await useOwnClientIp(page);
});

interface HeaderLayout {
  isRtl: boolean;
  avatar: { left: number; right: number; top: number; bottom: number } | null;
  /** Bords du début de la zone utile de l'en-tête (sans la marge intérieure), côté début de la page. */
  contentStart: number;
  /** Bord de début de chaque ligne du nom et du métier (gauche sur une page fr, droite sur une page ar). */
  lines: Array<{ text: string; start: number; top: number; bottom: number }>;
}

/** Mesure de l'en-tête du professionnel : pastille (si affichée) et bord de début de chaque ligne de texte. */
async function measureHeader(page: Page): Promise<HeaderLayout> {
  return page
    .locator("header")
    .first()
    .evaluate((header) => {
      const isRtl = getComputedStyle(document.documentElement).direction === "rtl";
      const avatarElement = header.querySelector<HTMLElement>("span[aria-hidden='true']");
      const avatarRect = avatarElement?.getBoundingClientRect();
      const avatar =
        avatarElement && avatarRect && avatarRect.width > 0
          ? { left: avatarRect.left, right: avatarRect.right, top: avatarRect.top, bottom: avatarRect.bottom }
          : null;
      const row = (avatarElement?.parentElement ?? header) as HTMLElement;
      const rowStyle = getComputedStyle(row);
      const rowRect = row.getBoundingClientRect();
      const contentStart = isRtl
        ? rowRect.right - parseFloat(rowStyle.paddingRight) - parseFloat(rowStyle.borderRightWidth)
        : rowRect.left + parseFloat(rowStyle.paddingLeft) + parseFloat(rowStyle.borderLeftWidth);
      const lines: HeaderLayout["lines"] = [];
      for (const paragraph of header.querySelectorAll("p")) {
        // Un nom mêlé (« Coach كريم ») donne un rectangle par morceau de même sens : on regroupe par ligne et on
        // garde le bord le plus proche du début de la page.
        const range = document.createRange();
        range.selectNodeContents(paragraph);
        const paragraphLines: Array<{ start: number; top: number; bottom: number }> = [];
        for (const rect of range.getClientRects()) {
          if (rect.width === 0) continue;
          const start = isRtl ? rect.right : rect.left;
          const middle = (rect.top + rect.bottom) / 2;
          const line = paragraphLines.find(({ top, bottom }) => middle > top && middle < bottom);
          if (!line) paragraphLines.push({ start, top: rect.top, bottom: rect.bottom });
          else line.start = isRtl ? Math.max(line.start, start) : Math.min(line.start, start);
        }
        for (const line of paragraphLines) lines.push({ text: paragraph.textContent ?? "", ...line });
      }
      return { isRtl, avatar, contentStart, lines };
    });
}

/**
 * Écart entre la pastille et le début de chaque ligne : à côté de la pastille (même hauteur), mesuré depuis son
 * bord de fin ; sous elle (carte de C1 à l'ordinateur), mesuré depuis son bord de début ; sans pastille (police très
 * grande), depuis le début de la zone utile de l'en-tête.
 */
function gaps(layout: HeaderLayout): Array<{ text: string; gap: number }> {
  const { isRtl, avatar, contentStart, lines } = layout;
  return lines.map(({ text, start, top, bottom }) => {
    if (!avatar) return { text, gap: Math.abs(start - contentStart) };
    // Milieu de la ligne : le rectangle du texte dépasse un peu de la ligne (hauteur de la police).
    const middle = (top + bottom) / 2;
    const isBeside = middle > avatar.top && middle < avatar.bottom;
    const from = isBeside ? (isRtl ? avatar.left : avatar.right) : isRtl ? avatar.right : avatar.left;
    return { text, gap: Math.round(isRtl ? from - start : start - from) };
  });
}

async function expectGrouped(page: Page, label: string) {
  await page.evaluate(() => document.fonts.ready);
  const layout = await measureHeader(page);
  // Nom et métier présents.
  expect(layout.lines.length, label).toBeGreaterThanOrEqual(2);
  for (const { text, gap } of gaps(layout)) {
    // Écart de la maquette : 12 px (`gap-x-3`) à côté de la pastille, 0 dessous ; jamais l'autre bout de la bande.
    expect(gap, `${label} : « ${text} »`).toBeGreaterThanOrEqual(-1);
    expect(gap, `${label} : « ${text} »`).toBeLessThan(24);
  }
}

for (const locale of ["fr", "ar"] as const) {
  for (const displayName of NAMES) {
    test(`C1 et C2 (${locale}) : « ${displayName} » et son métier restent près de la pastille`, async ({
      page,
      baseURL,
      isMobile,
    }) => {
      await page.context().addCookies([{ name: "NEXT_LOCALE", value: locale, url: baseURL! }]);
      const slug = `e2e-nom-${randomUUID().slice(0, 8)}`;
      createBookableProfessional({
        slug,
        displayName,
        profession: PROFESSIONS[displayName],
        ranges: EVERY_DAY,
      });
      const day = new Date(Date.now() + 3 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
      const sizes = isMobile
        ? [
            { width: page.viewportSize()!.width, fontSize: "100%" },
            { width: 320, fontSize: "100%" },
            { width: 320, fontSize: "200%" },
          ]
        : [{ width: page.viewportSize()!.width, fontSize: "100%" }];
      for (const { width, fontSize } of sizes) {
        await page.setViewportSize({ width, height: page.viewportSize()!.height });
        for (const [screen, path] of [
          ["C1", `/${slug}`],
          ["C2", `/${slug}/reserver?creneau=${day}T09:00Z`],
        ] as const) {
          await page.goto(path);
          await expect(page.locator("header p").first()).toHaveText(displayName);
          await page.addStyleTag({ content: `html { font-size: ${fontSize} !important; }` });
          await expectGrouped(page, `${screen}, ${width} px, ${fontSize}`);
        }
      }
    });
  }
}
