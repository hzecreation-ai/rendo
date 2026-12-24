import { expect, type Page, test } from "@playwright/test";
import { blockingAxeViolations } from "./support/page-checks";

// BUG-036 : l'aide commune `blockingAxeViolations` elle-même, sur de petites pages écrites ici. Elle échoue par une
// ligne claire quand la page montre du texte et qu'axe n'a lu aucun contraste, et remet tout en place après l'analyse.

const NOTHING_READ = "color-contrast : aucun contraste lu (1 à vérifier à la main)";
/** Texte posé sur un dégradé : axe ne peut pas conclure. */
const UNREADABLE_TEXT = '<p style="background: linear-gradient(#fff, #eee)">Texte sur un dégradé</p>';
const SR_ONLY =
  "position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); white-space: nowrap";
const HIDDEN_TEXT = `<p style="${SR_ONLY}">Pour lecteur d'écran</p>`;

async function showPage(page: Page, main: string) {
  await page.setContent(
    `<!doctype html><html lang="fr"><head><title>Essai</title></head><body><main>${main}</main></body></html>`,
  );
}

/** Bande décorative comme celle de C1, et repère sur la fonction d'origine du canevas. */
async function showPageWithBand(page: Page, bandColor = "#fff") {
  await showPage(
    page,
    `<style>.band::before { content: ""; position: absolute; inset: 0 0 auto; height: 56px; background: ${bandColor} }</style>` +
      '<div class="band before:h-14"><p style="margin-top: 80px">Texte lisible</p><a href="#a" style="position: absolute; top: 9px; color: #222">Lien</a></div>',
  );
  await page.evaluate(() => {
    Object.assign(window, { originalGetImageData: CanvasRenderingContext2D.prototype.getImageData });
  });
}

/** État laissé dans la page par l'aide : fonction du canevas, bande, styles ajoutés, trace sur `window`. */
function leftovers(page: Page) {
  return page.evaluate(() => ({
    isCanvasRestored:
      CanvasRenderingContext2D.prototype.getImageData ===
      (window as Window & { originalGetImageData?: unknown }).originalGetImageData,
    bandContent: getComputedStyle(document.querySelector(".band")!, "::before").content,
    bandChildren: document.querySelector(".band")!.children.length,
    headStyles: document.head.querySelectorAll("style").length,
    hasTrace: "restoreContrastSetup" in window,
  }));
}

const CLEAN = { isCanvasRestored: true, bandContent: '""', bandChildren: 2, headStyles: 0, hasTrace: false };

test("BUG-036 : texte visible, aucun contraste lu : échec par une ligne claire", async ({ page }) => {
  await showPage(page, UNREADABLE_TEXT);
  expect(await blockingAxeViolations(page)).toEqual([NOTHING_READ]);
  // Un élément caché, rangé par axe parmi les réussites sans rien mesurer, ne compte pas comme une lecture.
  await showPage(page, UNREADABLE_TEXT + HIDDEN_TEXT);
  expect(await blockingAxeViolations(page)).toEqual([NOTHING_READ]);
});

test("BUG-036 : exception écrite dans l'appel, pour cet échec seulement", async ({ page }) => {
  const options = { noReadableContrastReason: "texte posé sur un dégradé, écrit pour ce test" };
  await showPage(page, UNREADABLE_TEXT);
  expect(await blockingAxeViolations(page, options)).toEqual([]);
  await showPage(page, `${UNREADABLE_TEXT}<p style="color: #ddd">Texte trop clair</p>`);
  expect((await blockingAxeViolations(page, options)).join()).toMatch(/^color-contrast : p/);
});

for (const [name, main] of [
  ["page sans texte", ""],
  ["texte réservé aux lecteurs d'écran", HIDDEN_TEXT],
  ["texte caché", '<p hidden>Un</p><p style="visibility: hidden">Deux</p><p style="opacity: 0">Trois</p>'],
  ["bouton désactivé", "<button disabled>Continuer</button>"],
  [
    "champs désactivés et leurs libellés",
    '<label for="a">Nom</label><input id="a" disabled><label>Ville <input disabled></label>' +
      '<span id="b">Métier</span><input aria-labelledby="b" disabled>',
  ],
  ["signes sans lettre ni chiffre", "<p>· — ·</p>"],
] as const) {
  test(`BUG-036 : rien à examiner, pas d'échec : ${name}`, async ({ page }) => {
    await showPage(page, main);
    expect(await blockingAxeViolations(page)).toEqual([]);
  });
}

test("BUG-036 : un texte posé sur la bande du haut est comparé à la bande, pas au fond de la page", async ({
  page,
}) => {
  await showPageWithBand(page, "#444");
  expect(await blockingAxeViolations(page)).toEqual(["color-contrast : a"]);
});

test("BUG-036 : tout est remis en place après l'analyse", async ({ page }) => {
  await showPageWithBand(page);
  expect(await leftovers(page)).toEqual(CLEAN);
  expect(await blockingAxeViolations(page)).toEqual([]);
  expect(await leftovers(page)).toEqual(CLEAN);
});

test("BUG-036 : tout est remis en place même si l'analyse échoue", async ({ page, context }) => {
  await showPageWithBand(page);
  // Axe termine son analyse dans un onglet vierge : l'empêcher de l'ouvrir la fait échouer après la mise en place.
  let duringAnalysis: Awaited<ReturnType<typeof leftovers>> | undefined;
  context.newPage = async () => {
    duringAnalysis = await leftovers(page);
    throw new Error("analyse interrompue par le test");
  };
  await expect(blockingAxeViolations(page)).rejects.toThrow("analyse interrompue par le test");
  expect(duringAnalysis).toEqual({
    isCanvasRestored: false,
    bandContent: "none",
    bandChildren: 3,
    headStyles: 1,
    hasTrace: true,
  });
  expect(await leftovers(page)).toEqual(CLEAN);
});
