import AxeBuilder from "@axe-core/playwright";
import { errors, expect, type Locator, type Page } from "@playwright/test";

// Vérifications communes aux tests d'écran (tickets 007 et 032-a).

/**
 * Attente maximale du titre de la page avant l'analyse axe (BUG-028). Au-delà, l'analyse se fait quand même :
 * un titre vraiment absent reste signalé par la règle « document-title ».
 */
const TITLE_WAIT_MS = 5_000;

/**
 * Attend que le document ait un titre non vide (BUG-028). Les métadonnées des pages à `generateMetadata` asynchrone
 * arrivent en flux après le contenu (Next 16) : après la redirection d'une action serveur (navigation côté client),
 * la nouvelle page est affichée un court instant sans `<title>`. Sans titre au bout du délai, on n'échoue pas ici.
 */
async function waitForDocumentTitle(page: Page): Promise<void> {
  try {
    await page.waitForFunction(() => document.title.trim() !== "", undefined, {
      polling: 50,
      timeout: TITLE_WAIT_MS,
    });
  } catch (error) {
    if (!(error instanceof errors.TimeoutError)) throw error;
  }
}

/** Fonction de remise en place, gardée dans la page le temps de l'analyse (`judgeAllContrasts`). */
type ContrastWindow = Window & { restoreContrastSetup?: () => void };

/**
 * Fait examiner par axe des contrastes qu'il laisse de côté sans rien signaler (BUG-036), sans toucher à ses règles :
 * - textes arabes en Plex Sans Arabic (« Encre ») et dans les polices de l'identité du produit : leurs lettres liées
 *   les font prendre pour des polices d'icônes (`isIconLigature`). Le dessin de comparaison est rendu toujours
 *   identique, donc aucun texte n'est écarté ; aucun écran ne se sert d'un canevas ;
 * - C1 sur ordinateur : la bande décorative du haut (`::before`) empêche axe de conclure pour toute la page. Un vrai
 *   élément, de même place et de mêmes couleurs, la remplace : le lien de langue reste comparé à sa bande.
 * À défaire après l'analyse par `restoreContrastSetup` : des specs continuent leur parcours ou prennent des captures.
 */
async function judgeAllContrasts(page: Page): Promise<void> {
  await page.evaluate(() => {
    const originalGetImageData = CanvasRenderingContext2D.prototype.getImageData;
    CanvasRenderingContext2D.prototype.getImageData = (
      _x: number,
      _y: number,
      width: number,
      height: number,
    ) => {
      const image = new ImageData(Math.max(1, Math.floor(width)), Math.max(1, Math.floor(height)));
      image.data.fill(255);
      return image;
    };
    const style = document.createElement("style");
    const bandSelector = '[class*="before:h-14"]';
    style.textContent = `${bandSelector}::before { content: none !important; }`;
    const bands = [...document.querySelectorAll(bandSelector)].flatMap((owner) => {
      const pseudo = getComputedStyle(owner, "::before");
      if (pseudo.content === "none") return []; // Téléphone : pas de bande.
      const band = document.createElement("div");
      for (const property of [
        "position",
        "top",
        "left",
        "width",
        "height",
        "box-sizing",
        "background-color",
        "border-bottom-color",
        "border-bottom-style",
        "border-bottom-width",
      ]) {
        band.style.setProperty(property, pseudo.getPropertyValue(property));
      }
      owner.prepend(band);
      return [band];
    });
    document.head.append(style);
    (window as ContrastWindow).restoreContrastSetup = () => {
      CanvasRenderingContext2D.prototype.getImageData = originalGetImageData;
      style.remove();
      bands.forEach((band) => band.remove());
      delete (window as ContrastWindow).restoreContrastSetup;
    };
  });
}

/** Défait `judgeAllContrasts`. Sans effet si la page a été remplacée entre-temps : la nouvelle n'a rien à défaire. */
async function restoreContrastSetup(page: Page): Promise<void> {
  await page.evaluate(() => (window as ContrastWindow).restoreContrastSetup?.());
}

/**
 * La page montre-t-elle au moins un texte dont axe devrait lire le contraste (BUG-036) ? Lu dans la page, sans passer
 * par axe. Ne comptent pas les textes qu'axe ignore à bon droit : cachés, réservés aux lecteurs d'écran, sans lettre
 * ni chiffre, contrôles désactivés et leurs libellés.
 */
async function hasTextToExamine(page: Page): Promise<boolean> {
  return page.evaluate(() => {
    const disabledSelector = ':disabled, [aria-disabled="true"], [inert]';
    const isIgnored = (element: Element) => {
      if (element.closest(`${disabledSelector}, option, script, style, noscript`)) return true;
      if (element.closest("label")?.control?.matches(disabledSelector)) return true;
      const labelId = element.closest("[id]")?.id;
      const labelled = labelId
        ? document.querySelectorAll(`[aria-labelledby~="${CSS.escape(labelId)}"]`)
        : [];
      return labelled.length > 0 && [...labelled].every((control) => control.matches(disabledSelector));
    };
    /** Une partie du texte dépasse un pixel de côté, une fois coupée par ses conteneurs (`sr-only` : 1 × 1 px). */
    const isPainted = (text: Text, parent: Element) => {
      const range = document.createRange();
      range.selectNodeContents(text);
      return [...range.getClientRects()].some((rect) => {
        let left = Math.max(rect.left, -window.scrollX);
        let top = Math.max(rect.top, -window.scrollY);
        let { right, bottom } = rect;
        for (let box: Element | null = parent; box && box !== document.body; box = box.parentElement) {
          if (getComputedStyle(box).overflow === "visible") continue;
          const clip = box.getBoundingClientRect();
          left = Math.max(left, clip.left);
          top = Math.max(top, clip.top);
          right = Math.min(right, clip.right);
          bottom = Math.min(bottom, clip.bottom);
        }
        return right - left > 1 && bottom - top > 1;
      });
    };
    const texts = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    while (texts.nextNode()) {
      const text = texts.currentNode as Text;
      const parent = text.parentElement;
      if (!parent || !/[\p{L}\p{N}]/u.test(text.data) || isIgnored(parent)) continue;
      if (!parent.checkVisibility({ opacityProperty: true, visibilityProperty: true })) continue;
      if (isPainted(text, parent)) return true;
    }
    return false;
  });
}

type AxeResults = Awaited<ReturnType<AxeBuilder["analyze"]>>;

/** Éléments rangés par axe dans cette liste pour la règle des contrastes. */
const contrastNodesOf = (rules: AxeResults["passes"]) =>
  rules.filter((rule) => rule.id === "color-contrast").flatMap((rule) => rule.nodes);

/**
 * Axe a-t-il lu au moins un contraste ? Une réussite ne compte qu'avec un contraste mesuré : axe range aussi parmi les
 * réussites des éléments cachés, sans rien mesurer. « À vérifier à la main » (`incomplete`) ne compte pas.
 */
function hasReadContrast(results: AxeResults): boolean {
  return (
    contrastNodesOf(results.violations).length > 0 ||
    contrastNodesOf(results.passes).some((node) =>
      node.any.some((check) => typeof check.data?.contrastRatio === "number"),
    )
  );
}

export type AxeCheckOptions = {
  /**
   * Raison pour laquelle aucun contraste de cet écran ne peut être lu (texte posé sur une vidéo, par exemple). À
   * n'écrire que dans l'appel concerné : jamais de liste d'écrans ici.
   */
  noReadableContrastReason?: string;
};

/**
 * Violations axe critiques ou sérieuses, avec les éléments concernés. L'analyse attend d'abord le titre de la page
 * (BUG-028), sans désactiver aucune règle. Une ligne de plus si la page montre du texte et qu'axe n'a lu aucun
 * contraste (BUG-036) : une analyse muette ne passe plus pour une réussite. Limite : une lecture partielle (un nom en
 * lettres latines lu, tout l'arabe sauté) n'est pas vue ici, mais par les tests « BUG-036 » de
 * `axe-tous-les-ecrans.spec.ts`.
 */
export async function blockingAxeViolations(page: Page, options: AxeCheckOptions = {}): Promise<string[]> {
  await waitForDocumentTitle(page);
  const isContrastExpected = !options.noReadableContrastReason && (await hasTextToExamine(page));
  let results: AxeResults;
  try {
    await judgeAllContrasts(page);
    results = await new AxeBuilder({ page }).analyze();
  } finally {
    await restoreContrastSetup(page);
  }
  const problems = results.violations
    .filter((violation) => violation.impact === "critical" || violation.impact === "serious")
    .map(
      (violation) => `${violation.id} : ${violation.nodes.map((node) => node.target.join(" ")).join(", ")}`,
    );
  if (isContrastExpected && !hasReadContrast(results)) {
    const toCheckByHand = contrastNodesOf(results.incomplete).length;
    problems.push(`color-contrast : aucun contraste lu (${toCheckByHand} à vérifier à la main)`);
  }
  return problems;
}

/**
 * Paires d'éléments visibles qui se chevauchent (texte superposé), et débordement horizontal de la page.
 * `scrollerSelector` : zone qui défile de côté exprès (bande de jours de C1, ticket 014) ; ses éléments peuvent
 * sortir de l'écran : pour eux, seul le texte qui déborde de sa propre boîte est vérifié.
 */
export async function layoutProblems(page: Page, scrollerSelector?: string): Promise<string[]> {
  return page.evaluate((scrollerSelector) => {
    const problems: string[] = [];
    const root = document.documentElement;
    if (root.scrollWidth > root.clientWidth + 1) {
      problems.push(`défilement horizontal : ${root.scrollWidth} > ${root.clientWidth}`);
    }
    const selector = "main h1, main h2, main p, main label, main input, main button, main a, main [role]";
    const scroller = scrollerSelector ? document.querySelector(scrollerSelector) : null;
    const isInScroller = (element: HTMLElement) => Boolean(scroller?.contains(element));
    const elements = [...new Set(document.querySelectorAll<HTMLElement>(selector))].filter(
      (element) => element.getClientRects().length > 0,
    );
    const describe = (element: HTMLElement) =>
      `${element.tagName.toLowerCase()}#${element.id || ""} « ${(element.textContent ?? "").trim().slice(0, 30)} »`;
    for (const element of elements) {
      const box = element.getBoundingClientRect();
      const isCut = box.right > root.clientWidth + 1 || box.left < -1;
      if (isCut && !isInScroller(element)) problems.push(`coupé : ${describe(element)}`);
      // Texte qui déborde de sa propre boîte (libellé trop long pour son bouton) ; un champ défile, lui.
      if (element.tagName !== "INPUT" && element.scrollWidth > element.clientWidth + 1) {
        problems.push(`texte qui déborde : ${describe(element)}`);
      }
    }
    for (let i = 0; i < elements.length; i += 1) {
      for (let j = i + 1; j < elements.length; j += 1) {
        const a = elements[i]!;
        const b = elements[j]!;
        if (a.contains(b) || b.contains(a) || isInScroller(a) || isInScroller(b)) continue;
        const boxA = a.getBoundingClientRect();
        const boxB = b.getBoundingClientRect();
        const overlapX = Math.min(boxA.right, boxB.right) - Math.max(boxA.left, boxB.left);
        const overlapY = Math.min(boxA.bottom, boxB.bottom) - Math.max(boxA.top, boxB.top);
        if (overlapX > 1 && overlapY > 1) problems.push(`superposés : ${describe(a)} / ${describe(b)}`);
      }
    }
    return problems;
  }, scrollerSelector);
}

/**
 * Une page défile exprès sous une barre du bas fixée (`ActionBar`, ticket 059-m) : la mesure se fait barre remise à sa
 * place, sinon tout ce qui passe dessous compterait comme superposé.
 */
export async function withBarInFlow(
  page: Page,
  measure: (page: Page) => Promise<string[]>,
): Promise<string[]> {
  const style = await page.addStyleTag({ content: "main .sticky { position: static !important; }" });
  const problems = await measure(page);
  await style.evaluate((element) => (element as Element).remove());
  return problems;
}

/**
 * Un seul jeu par page (ticket 032-b, CA12) : un seul élément `data-theme` (donc aucun imbriqué) et une seule
 * couleur de barre du navigateur. Renvoie le jeu de la page. Les aperçus du menu « Thème » (`data-theme-preview`,
 * ticket 032-z) ne comptent pas : ils ne changent ni la barre ni le fond.
 */
export async function singleThemeOf(page: Page): Promise<string> {
  const { themes, barColors } = await page.evaluate(() => ({
    themes: [...document.querySelectorAll("[data-theme]:not([data-theme-preview])")].map((element) =>
      element.getAttribute("data-theme"),
    ),
    barColors: document.querySelectorAll('meta[name="theme-color"]').length,
  }));
  if (themes.length !== 1 || barColors !== 1) {
    throw new Error(`un seul jeu attendu : data-theme ${JSON.stringify(themes)}, theme-color × ${barColors}`);
  }
  return themes[0]!;
}

/** Fond de `<html>` : celui qu'on voit en tirant la page au-delà de son bord (ticket 032-b, CA12). */
export async function pageBackground(page: Page): Promise<string> {
  return page.evaluate(() => getComputedStyle(document.documentElement).backgroundColor);
}

/** Police du navigateur à 200 % (1 rem = 32 px). */
export const LARGE_TEXT_CSS = "html { font-size: 200% !important; }";

/**
 * Police du navigateur à 200 %, puis attente que la page ait réagi (BUG-027). La barre du bas des écrans qui
 * utilisent `useIsBarSticky` (P2, P3, P4, P6, C2, C4…) n'est fixée que si l'écran fait au moins 30 em de haut ; à
 * 200 %, elle cesse de l'être, mais seulement après la notification de son `ResizeObserver` et le rendu React qui
 * suit. Mesurer la page aussitôt après l'ajout du style, c'est parfois mesurer la barre encore fixée, posée sur le
 * contenu. Ici, un second `ResizeObserver` créé après celui de la page est notifié dans le même tour, après lui
 * (ordre de création), donc après le rendu React, que `useSyncExternalStore` fait aussitôt (microtâche). Sa première
 * notification arrive toujours, même si la taille de la page ne change pas : pas d'attente sans fin.
 */
export async function enlargeText(page: Page): Promise<void> {
  await page.evaluate(async (css) => {
    const style = document.createElement("style");
    style.textContent = css;
    document.head.append(style);
    await new Promise<void>((resolve) => {
      const observer = new ResizeObserver(() => {
        observer.disconnect();
        resolve();
      });
      observer.observe(document.documentElement);
    });
  }, LARGE_TEXT_CSS);
}

/** Numéros des vérifications du champ de numéro (BUG-033) : avec « +212 » fixe, puis dans un champ simple. */
const PREFIXED_NUMBER = { typed: "06 12 34 56 78", grouped: "6 12 34 56 78" } as const;
const PLAIN_NUMBERS = ["+212 6 12 34 56 78", "+33 6 12 34 56 78"] as const;

/**
 * Police large présente sur chaque système (Verdana : Windows et macOS ; DejaVu Sans : Linux, dont la CI) : chiffres de
 * 0,636 em, contre 0,54 à 0,62 em pour les polices des thèmes et des téléphones. Elle remplace celle de la page.
 */
const WIDE_FONT_CSS = '* { font-family: Verdana, "DejaVu Sans" !important; }';

/**
 * Défauts de `layoutProblems` à 320 px dans cette police large, à 100 % puis à 200 % : les polices du système n'ont pas
 * la même largeur partout, un mot qui tient ici peut dépasser sur un autre téléphone. La page est remise en état après.
 */
export async function wideFontProblems(page: Page): Promise<string[]> {
  const viewport = page.viewportSize();
  await page.setViewportSize({ width: 320, height: 740 });
  const problems: string[] = [];
  for (const [size, css] of [
    ["100 %", WIDE_FONT_CSS],
    ["200 %", WIDE_FONT_CSS + LARGE_TEXT_CSS],
  ] as const) {
    const style = await page.addStyleTag({ content: css });
    problems.push(...(await layoutProblems(page)).map((problem) => `${size} : ${problem}`));
    await style.evaluate((element) => (element as Element).remove());
  }
  if (viewport) await page.setViewportSize(viewport);
  return problems;
}

/**
 * Largeur de référence d'un numéro, en em, dans cette police large : elle ne dépend pas des polices du poste. Avec elle,
 * la réserve est vérifiée partout, même là où aucune des deux polices n'est installée.
 */
function wideTextEm(value: string): number {
  return [...value].reduce((sum, char) => sum + (char === "+" ? 0.838 : char === " " ? 0.352 : 0.636), 0);
}

/**
 * Mise en page d'un champ de numéro (BUG-033). La largeur du texte est mesurée dans un `span` temporaire qui reprend
 * l'écriture du champ : `scrollWidth` d'un `input` varie selon le navigateur. `prefix` : l'indicatif fixe placé avant
 * le champ dans le même cadre (P1, P2, P9), ou `null`.
 */
async function phoneFieldLayout(field: Locator) {
  return field.evaluate(async (element) => {
    await document.fonts.ready;
    const input = element as HTMLInputElement;
    const style = getComputedStyle(input);
    const sample = document.createElement("span");
    sample.textContent = input.value;
    sample.dir = "ltr";
    Object.assign(sample.style, {
      position: "fixed",
      top: "0",
      left: "0",
      visibility: "hidden",
      whiteSpace: "pre",
      fontFamily: style.fontFamily,
      fontSize: style.fontSize,
      fontWeight: style.fontWeight,
      fontStyle: style.fontStyle,
      fontVariantNumeric: style.fontVariantNumeric,
      fontFeatureSettings: style.fontFeatureSettings,
      letterSpacing: style.letterSpacing,
    });
    document.body.append(sample);
    const textWidth = sample.getBoundingClientRect().width;
    sample.remove();

    const box = input.getBoundingClientRect();
    const paddingLeft = parseFloat(style.paddingLeft);
    const paddingRight = parseFloat(style.paddingRight);
    // Défilement possible du champ : le navigateur dit lui-même s'il coupe le numéro.
    const scrollBefore = input.scrollLeft;
    input.scrollLeft = 10_000;
    const hiddenWidth = input.scrollLeft;
    input.scrollLeft = scrollBefore;
    const frame = input.parentElement!;
    const prefixElement = frame.querySelector<HTMLElement>(":scope > span[aria-hidden=true]");
    const prefixStyle = prefixElement && getComputedStyle(prefixElement);
    const prefixBox = prefixElement?.getBoundingClientRect();
    const frameBox = frame.getBoundingClientRect();
    return {
      value: input.value,
      textWidth,
      // Jamais `clientWidth` : sur un `input`, Chromium en retire déjà les marges intérieures, WebKit non.
      availableWidth:
        box.width -
        parseFloat(style.borderLeftWidth) -
        parseFloat(style.borderRightWidth) -
        paddingLeft -
        paddingRight,
      hiddenWidth,
      letterSpacing: parseFloat(style.letterSpacing) || 0,
      isAlignedRight: style.textAlign === "right" || style.textAlign === "end",
      fontSize: parseFloat(style.fontSize),
      paddingLeft,
      paddingRight,
      box: { top: box.top, bottom: box.bottom, left: box.left, height: box.height },
      /** Où commence le premier chiffre, dans un champ aligné à gauche. */
      textLeft: box.left + parseFloat(style.borderLeftWidth) + paddingLeft,
      prefix:
        prefixElement && prefixStyle && prefixBox
          ? {
              text: prefixElement.textContent,
              top: prefixBox.top,
              bottom: prefixBox.bottom,
              right: prefixBox.right,
              textLeft: prefixBox.left + parseFloat(prefixStyle.paddingLeft),
              dividerWidth: parseFloat(prefixStyle.borderRightWidth),
              frame: { top: frameBox.top, bottom: frameBox.bottom, height: frameBox.height },
            }
          : null,
    };
  });
}

/** Écarts à la règle du BUG-033 pour la valeur affichée ; `isLarge` : police à 200 % (1 rem = 32 px). */
async function phoneFieldProblems(field: Locator, isLarge: boolean): Promise<string[]> {
  const layout = await phoneFieldLayout(field);
  const { prefix, box } = layout;
  const problems: string[] = [];
  const check = (isOk: boolean, problem: string) => {
    if (!isOk) problems.push(`« ${layout.value} » : ${problem}`);
  };
  const isNear = (a: number, b: number) => Math.abs(a - b) <= 1;
  check(
    layout.textWidth <= layout.availableWidth + 0.5,
    `coupé, ${layout.textWidth.toFixed(1)} px de texte pour ${layout.availableWidth.toFixed(1)} px`,
  );
  check(layout.hiddenWidth <= 1, `le champ défile de ${layout.hiddenWidth} px`);
  // Réserve : le numéro tient aussi dans une police large (police de secours, police choisie sur le téléphone).
  const wideWidth = wideTextEm(layout.value) * layout.fontSize + layout.value.length * layout.letterSpacing;
  check(
    wideWidth <= layout.availableWidth,
    `sans réserve, ${wideWidth.toFixed(1)} px en police large pour ${layout.availableWidth.toFixed(1)} px`,
  );
  // Marge du côté où commence le numéro ; l'autre, vide, est réduite à 200 % pour la réserve.
  const [startPadding, freePadding] = layout.isAlignedRight
    ? [layout.paddingRight, layout.paddingLeft]
    : [layout.paddingLeft, layout.paddingRight];
  check(startPadding === 14, `marge de ${startPadding} px du côté du numéro, pas 14`);
  check(freePadding === (isLarge ? 4 : 14), `marge de ${freePadding} px du côté libre`);
  check(box.height >= 48, `ligne de saisie de ${box.height} px de haut`);
  if (!isLarge) {
    check(layout.fontSize === 16, `texte de ${layout.fontSize} px, pas 16`);
    check(isNear(prefix ? prefix.frame.height : box.height, 52), "le champ ne fait plus 52 px de haut");
  } else if (prefix) check(layout.fontSize === 32, `texte de ${layout.fontSize} px, pas 32`);
  else {
    check(layout.fontSize >= 22 && layout.fontSize <= 32, `texte de ${layout.fontSize} px, pas de 22 à 32`);
  }
  if (!prefix) return problems;
  check(prefix.text === "+212", `indicatif « ${prefix.text} »`);
  check(
    prefix.top >= prefix.frame.top && box.bottom <= prefix.frame.bottom + 0.5,
    "« +212 » ou le numéro sort du cadre",
  );
  if (isLarge) {
    check(prefix.bottom <= box.top + 0.5, "« +212 » n'est pas au-dessus du numéro");
    check(prefix.dividerWidth === 0, "trait à côté de « +212 »");
    check(isNear(prefix.textLeft, layout.textLeft), "« +212 » et le premier chiffre ne sont pas alignés");
  } else {
    check(prefix.right <= box.left + 0.5 && isNear(prefix.top, box.top), "« +212 » n'est pas sur la ligne");
    check(prefix.dividerWidth > 0, "trait à droite de « +212 » absent");
  }
  return problems;
}

/**
 * BUG-033, CA1 à CA6 : le numéro se lit en entier dans son champ, à 320 et 360 px, police normale puis à 200 %, et la
 * disposition d'ordinateur ne change pas. Avec « +212 » fixe : pendant la saisie (« 06… ») puis regroupé à la sortie
 * du champ. Sans lui : numéros marocain et étranger, jamais modifiés. Rend les écarts, avec ceux de la page
 * (`layoutProblems`, axe) à 200 %. La page doit être hydratée ; elle garde à la fin la police à 200 % et large.
 */
export async function phoneFieldProblemsAtAllSizes(
  page: Page,
  field: Locator,
  { hasPrefix }: { hasPrefix: boolean },
): Promise<string[]> {
  const problems: string[] = [];
  const numbers = hasPrefix
    ? [{ typed: PREFIXED_NUMBER.typed, left: PREFIXED_NUMBER.grouped }]
    : PLAIN_NUMBERS.map((number) => ({ typed: number, left: number }));
  for (const [width, isLarge] of [
    [1280, false],
    [360, false],
    [320, false],
    [360, true],
    [320, true],
  ] as const) {
    await page.setViewportSize({ width, height: 740 });
    if (isLarge && width === 360) await enlargeText(page);
    const found: string[] = [];
    for (const { typed, left } of numbers) {
      await field.fill(typed);
      found.push(...(await phoneFieldProblems(field, isLarge)));
      await field.blur();
      const value = await field.inputValue();
      if (value !== left) found.push(`« ${value} » au lieu de « ${left} » à la sortie du champ`);
      found.push(...(await phoneFieldProblems(field, isLarge)));
    }
    if (isLarge) found.push(...(await layoutProblems(page)));
    problems.push(...found.map((problem) => `${width} px${isLarge ? ", police à 200 %" : ""}, ${problem}`));
  }
  problems.push(...(await blockingAxeViolations(page)));

  // Police large réellement affichée, à 200 % : le numéro tient encore, à 320 comme à 360 px.
  await page.evaluate((css) => {
    const style = document.createElement("style");
    style.textContent = css;
    document.head.append(style);
  }, WIDE_FONT_CSS);
  for (const width of [320, 360]) {
    await page.setViewportSize({ width, height: 740 });
    for (const { typed } of numbers) {
      await field.fill(typed);
      const found = await phoneFieldProblems(field, true);
      problems.push(...found.map((problem) => `${width} px, police à 200 % et large, ${problem}`));
    }
  }
  return problems;
}

/**
 * En-têtes de sécurité attendus sur **toute** réponse du site, page ou données (architecture, partie 9.3 ; ticket
 * 029-d, CA6). `headers` : ceux d'une réponse de Playwright (noms en minuscules).
 */
export function expectSecurityHeaders(headers: Record<string, string>): void {
  expect(headers["content-security-policy"]).toContain("default-src 'self'");
  expect(headers["content-security-policy"]).toContain("frame-ancestors 'none'");
  expect(headers["x-content-type-options"]).toBe("nosniff");
  expect(headers["referrer-policy"]).toBe("strict-origin-when-cross-origin");
  expect(headers["strict-transport-security"]).toBe("max-age=63072000");
  expect(headers["x-powered-by"]).toBeUndefined();
}

/**
 * Heures (« 14 h 15 », « 09:00 ») et mots de `main` affichés sur deux lignes, donc coupés au milieu (BUG-059). Un mot
 * coupé avec un trait d'union (`hyphens: auto`) est accepté ; une heure, jamais. `within` : seulement dans ces éléments.
 */
export async function splitTexts(page: Page, within = "main"): Promise<string[]> {
  return page.evaluate((within) => {
    const found: string[] = [];
    const walker = document.createTreeWalker(document.querySelector("main")!, NodeFilter.SHOW_TEXT);
    const range = document.createRange();
    for (let node = walker.nextNode(); node; node = walker.nextNode()) {
      const parent = node.parentElement!;
      if (!parent.closest(within)) continue;
      if (parent.closest("option, script, style") || parent.getClientRects().length === 0) continue;
      const areWordsHyphenated = getComputedStyle(parent).hyphens === "auto";
      const text = node.textContent ?? "";
      for (const [kind, pattern] of [
        ["heure", /\d{1,2}\sh(?:\s\d{2}(?!\d))?|\d{1,2}:\d{2}/g],
        ["mot", /[\p{L}\p{M}\p{N}]+/gu],
      ] as const) {
        if (kind === "mot" && areWordsHyphenated) continue;
        for (const match of text.matchAll(pattern)) {
          range.setStart(node, match.index);
          range.setEnd(node, match.index + match[0].length);
          const middles = [...range.getClientRects()]
            .filter(({ width }) => width > 0)
            .map(({ top, height }) => top + height / 2);
          const lineHeight = range.getBoundingClientRect().height / Math.max(1, middles.length);
          if (middles.length > 1 && Math.max(...middles) - Math.min(...middles) > lineHeight / 2) {
            found.push(`${kind} coupé : « ${match[0]} » dans « ${text.trim().slice(0, 60)} »`);
          }
        }
      }
    }
    return found;
  }, within);
}
