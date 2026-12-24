import type { Locator, Page } from "@playwright/test";
import { enlargeText } from "./page-checks";

// BUG-021 (règle du designer du 19/12/2026, maquette « Éléments de base », partie 4) : mesures de la disposition
// d'un encadré `Message` (racine : fond, trait et rôle ; enfant unique en `flex` : icône, puis colonne de texte).

export interface MessageLayout {
  /** Mots du texte posés sur plus d'une ligne (coupés au milieu). */
  brokenWords: string[];
  longestWord: string;
  /** Largeur du mot le plus long, mesurée sur une copie en `white-space: nowrap` dans la même police. */
  longestWordWidth: number;
  /** Largeur de la colonne de texte de l'encadré. */
  columnWidth: number;
  /** Icône au-dessus du texte, ou à côté. */
  iconPlacement: "above" | "beside" | "other";
  /** Icône au début de la ligne : contre le bord gauche en français, contre le bord droit en arabe. */
  isIconAtLineStart: boolean;
  /** Marge intérieure de l'encadré du côté du trait et du côté opposé (px). */
  paddingStart: number;
  paddingEnd: number;
  /** Écart entre l'icône et le texte (px), quand ils sont côte à côte. */
  iconGap: number;
  /** Distance entre l'encadré et les bords de la fenêtre, au début et à la fin de la ligne (px). */
  marginStart: number;
  marginEnd: number;
}

/**
 * Mesure l'encadré. Un « mot » est une suite de caractères entre deux espaces ordinaires, ponctuation comprise (les
 * espaces insécables ne séparent pas) ; un mot à trait d'union compte comme deux mots, coupés après le trait.
 * Un mot tient sur une ligne quand tous les rectangles d'un `Range` posé sur lui ont le même haut (à moins d'une
 * demi-hauteur de rectangle près : deux lignes diffèrent d'une hauteur de ligne entière, et une police de secours
 * pour la ponctuation peut décaler le haut de quelques pixels).
 */
export async function messageLayout(box: Locator): Promise<MessageLayout> {
  return box.evaluate((root) => {
    // Icône et colonne repérées sans dépendre de l'imbrication (la contre-épreuve mesure aussi l'ancien `Message`,
    // où la racine elle-même est la ligne `flex`) : l'icône est le premier `svg`, la colonne son voisin.
    const icon = root.querySelector("svg") as Element;
    const inner = icon.parentElement as HTMLElement;
    const column = icon.nextElementSibling as HTMLElement;
    const isRtl = getComputedStyle(root).direction === "rtl";

    // Texte de la colonne, avec la position de chaque caractère dans son nœud.
    const walker = document.createTreeWalker(column, NodeFilter.SHOW_TEXT);
    const positions: { node: Text; offset: number }[] = [];
    let text = "";
    for (let node = walker.nextNode() as Text | null; node; node = walker.nextNode() as Text | null) {
      for (let offset = 0; offset < node.data.length; offset += 1) positions.push({ node, offset });
      text += node.data;
    }
    const words: { start: number; end: number }[] = [];
    for (const match of text.matchAll(/[^ \t\n\r-]+-?|-/g)) {
      words.push({ start: match.index, end: match.index + match[0].length });
    }

    const brokenWords: string[] = [];
    let longestWord = "";
    let longestWordWidth = 0;
    for (const { start, end } of words) {
      const word = text.slice(start, end);
      const first = positions[start]!;
      const last = positions[end - 1]!;
      const range = document.createRange();
      range.setStart(first.node, first.offset);
      range.setEnd(last.node, last.offset + 1);
      const rects = [...range.getClientRects()].filter((rect) => rect.width > 0 && rect.height > 0);
      if (rects.length > 0) {
        const tolerance = Math.min(...rects.map((rect) => rect.height)) / 2;
        const tops = rects.map((rect) => rect.top);
        if (Math.max(...tops) - Math.min(...tops) >= tolerance) brokenWords.push(word);
      }
      // Copie du mot sur une seule ligne, dans la police de l'élément qui le porte.
      const copy = document.createElement("span");
      copy.style.whiteSpace = "nowrap";
      copy.textContent = word;
      first.node.parentElement!.append(copy);
      const width = copy.getBoundingClientRect().width;
      copy.remove();
      if (width > longestWordWidth) {
        longestWordWidth = width;
        longestWord = word;
      }
    }

    const rootBox = root.getBoundingClientRect();
    const innerBox = inner.getBoundingClientRect();
    const iconBox = icon.getBoundingClientRect();
    const columnBox = column.getBoundingClientRect();
    const isAbove = iconBox.bottom <= columnBox.top + 0.5;
    const isBeside = isRtl ? iconBox.left >= columnBox.right - 0.5 : iconBox.right <= columnBox.left + 0.5;
    const style = getComputedStyle(root);
    const viewportWidth = document.documentElement.clientWidth;
    return {
      brokenWords,
      longestWord,
      longestWordWidth,
      columnWidth: columnBox.width,
      iconPlacement: isAbove ? "above" : isBeside ? "beside" : "other",
      isIconAtLineStart: isRtl
        ? Math.abs(iconBox.right - innerBox.right) <= 1
        : Math.abs(iconBox.left - innerBox.left) <= 1,
      paddingStart: parseFloat(isRtl ? style.paddingRight : style.paddingLeft),
      paddingEnd: parseFloat(isRtl ? style.paddingLeft : style.paddingRight),
      iconGap: parseFloat(getComputedStyle(inner).columnGap),
      marginStart: isRtl ? viewportWidth - rootBox.right : rootBox.left,
      marginEnd: isRtl ? rootBox.left : viewportWidth - rootBox.right,
    } satisfies MessageLayout;
  });
}

/** Police du navigateur à 200 % (1 rem = 32 px), comme les autres tests de police agrandie (`enlargeText`). */
export async function enlargeFont(page: Page): Promise<void> {
  await enlargeText(page);
}

/**
 * Critère 1 du BUG-021 (320 px, police à 200 %) : aucun mot coupé, colonne au moins aussi large que le mot le plus
 * long, icône au-dessus du texte et au début de la ligne. Renvoie les écarts constatés (liste vide : conforme).
 */
export function narrowProblems(layout: MessageLayout): string[] {
  const problems: string[] = [];
  if (layout.brokenWords.length > 0) problems.push(`mots coupés : ${layout.brokenWords.join(" | ")}`);
  if (layout.columnWidth + 0.5 < layout.longestWordWidth) {
    problems.push(
      `colonne de ${layout.columnWidth.toFixed(1)} px < « ${layout.longestWord} » (${layout.longestWordWidth.toFixed(1)} px)`,
    );
  }
  if (layout.iconPlacement !== "above") problems.push(`icône ${layout.iconPlacement}, attendue au-dessus`);
  if (!layout.isIconAtLineStart) problems.push("icône hors du début de la ligne");
  return problems;
}

/**
 * Critère 2 du BUG-021 (police normale) : icône à côté du texte, marges de l'écran `screenMargin` (20 px sur C6,
 * 16 px sur P2 et P9), marges intérieures de 14 px, écart icône-texte de 10 px : les valeurs de `develop`.
 */
export function normalProblems(layout: MessageLayout, screenMargin: number): string[] {
  const problems: string[] = [];
  const near = (value: number, expected: number) => Math.abs(value - expected) <= 0.5;
  if (layout.iconPlacement !== "beside") problems.push(`icône ${layout.iconPlacement}, attendue à côté`);
  if (!near(layout.paddingStart, 14) || !near(layout.paddingEnd, 14)) {
    problems.push(`marges intérieures ${layout.paddingStart} / ${layout.paddingEnd} px, attendues 14 px`);
  }
  if (!near(layout.iconGap, 10)) problems.push(`écart icône-texte ${layout.iconGap} px, attendu 10 px`);
  if (!near(layout.marginStart, screenMargin) || !near(layout.marginEnd, screenMargin)) {
    problems.push(
      `marges de l'écran ${layout.marginStart} / ${layout.marginEnd} px, attendues ${screenMargin} px`,
    );
  }
  return problems;
}
