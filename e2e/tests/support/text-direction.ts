import type { Locator, Page } from "@playwright/test";

// Mesures du sens d'écriture à l'écran (BUG-034, BUG-035) : la position réelle des caractères, pas le balisage.

/** Un signe de ponctuation qui suit un mot latin ou un nombre, et sa place par rapport à lui. */
export interface PunctuationMark {
  /** Fin du texte jusqu'au signe compris (« … لا يطلبها Rendo. »). */
  text: string;
  /** Le signe est du côté où la phrase continue : à gauche en arabe, à droite en français. */
  isAfterWord: boolean;
  /** Le signe est sur la ligne du mot. */
  isOnSameLine: boolean;
}

/**
 * Signes de ponctuation visibles qui suivent une lettre latine, un chiffre ou une parenthèse fermante, dans tous les
 * textes de `scope`. Le sens attendu est celui de la langue du texte (`lang` le plus proche) : un message français
 * montré dans une page arabe se lit de gauche à droite. Le signe est cherché dans le bloc entier, même s'il est dans un
 * autre élément que le mot (`<bdi>`) ou après un caractère invisible d'isolement (U+2066 à U+2069).
 */
export async function punctuationAfterLatin(scope: Locator): Promise<PunctuationMark[]> {
  await scope.page().evaluate(() => document.fonts.ready);
  return scope.evaluate((root) => {
    type Char = { node: Text; offset: number };
    const blocks = new Map<Element, { text: string; chars: Char[] }>();
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    for (let node = walker.nextNode() as Text | null; node; node = walker.nextNode() as Text | null) {
      let block = node.parentElement!;
      while (["inline", "contents"].includes(getComputedStyle(block).display) && block.parentElement) {
        block = block.parentElement;
      }
      const entry = blocks.get(block) ?? { text: "", chars: [] };
      for (let offset = 0; offset < node.data.length; offset += 1) entry.chars.push({ node, offset });
      entry.text += node.data;
      blocks.set(block, entry);
    }
    const rectOf = ({ node, offset }: Char) => {
      const range = document.createRange();
      range.setStart(node, offset);
      range.setEnd(node, offset + 1);
      return range.getClientRects()[0];
    };
    const marks: { text: string; isAfterWord: boolean; isOnSameLine: boolean }[] = [];
    for (const { text, chars } of blocks.values()) {
      for (const match of text.matchAll(/[A-Za-z0-9)][\u2066-\u2069]*[.,:;،؛…](?![A-Za-z0-9/@])/g)) {
        const word = rectOf(chars[match.index]!);
        const markIndex = match.index + match[0].length - 1;
        const mark = rectOf(chars[markIndex]!);
        const lang = chars[match.index]!.node.parentElement!.closest("[lang]")?.getAttribute("lang");
        if (!word || !mark || !word.width || !mark.width) continue; // texte caché
        const overlap = Math.min(word.bottom, mark.bottom) - Math.max(word.top, mark.top);
        marks.push({
          text: text.slice(Math.max(0, match.index - 30), markIndex + 1),
          isAfterWord: lang === "ar" ? mark.right <= word.left + 1 : mark.left >= word.right - 1,
          isOnSameLine: overlap > Math.min(word.height, mark.height) / 2,
        });
      }
    }
    return marks;
  });
}

/** Signes affichés du mauvais côté de leur mot, un texte chacun ; liste vide : tout est à sa place. */
export async function misplacedPunctuation(page: Page): Promise<string[]> {
  const marks = await punctuationAfterLatin(page.locator("body"));
  return marks.filter((mark) => mark.isOnSameLine && !mark.isAfterWord).map(({ text }) => text);
}

/** Signes partis sur une autre ligne que leur mot. */
export async function orphanPunctuation(page: Page): Promise<string[]> {
  const marks = await punctuationAfterLatin(page.locator("body"));
  return marks.filter((mark) => !mark.isOnSameLine).map(({ text }) => text);
}

/** Nombre de lignes occupées à l'écran par le texte d'un élément. */
export async function lineCountOf(element: Locator): Promise<number> {
  await element.page().evaluate(() => document.fonts.ready);
  return element.evaluate((node) => {
    const range = document.createRange();
    range.selectNodeContents(node);
    const middles: number[] = [];
    for (const rect of range.getClientRects()) {
      const middle = (rect.top + rect.bottom) / 2;
      if (rect.width > 0 && !middles.some((other) => Math.abs(other - middle) < rect.height / 2)) {
        middles.push(middle);
      }
    }
    return middles.length;
  });
}
