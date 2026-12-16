/**
 * Lettres réellement dessinables par une police `ttf`/`otf`, lues dans sa table `cmap` (ticket 017, revue + QA du
 * 2026-12-16, bloquant). Le moteur d'image de Next.js va chercher chez Google Fonts toute lettre absente de la
 * police fournie, en envoyant le texte dans l'adresse, et aucune option ne permet de l'en empêcher : on ne lui
 * donne donc jamais une lettre que la police n'a pas. Lecture faite à la main, sans bibliothèque.
 */

/** Tranche de points de code `[début, fin]` qui ont un dessin (glyphe différent de 0). */
type CodePointRange = readonly [start: number, end: number];

function readFormat4(view: DataView, offset: number): CodePointRange[] {
  const segmentCount = view.getUint16(offset + 6) / 2;
  const endCodes = offset + 14;
  const startCodes = endCodes + segmentCount * 2 + 2;
  const deltas = startCodes + segmentCount * 2;
  const rangeOffsets = deltas + segmentCount * 2;
  const ranges: CodePointRange[] = [];
  for (let segment = 0; segment < segmentCount; segment += 1) {
    const end = view.getUint16(endCodes + segment * 2);
    const start = view.getUint16(startCodes + segment * 2);
    const delta = view.getInt16(deltas + segment * 2);
    const rangeOffsetPosition = rangeOffsets + segment * 2;
    const rangeOffset = view.getUint16(rangeOffsetPosition);
    for (let codePoint = start; codePoint <= end && codePoint !== 0xffff; codePoint += 1) {
      let glyph: number;
      if (rangeOffset === 0) {
        glyph = (codePoint + delta) & 0xffff;
      } else {
        const glyphPosition = rangeOffsetPosition + rangeOffset + (codePoint - start) * 2;
        const raw = glyphPosition + 2 <= view.byteLength ? view.getUint16(glyphPosition) : 0;
        glyph = raw === 0 ? 0 : (raw + delta) & 0xffff;
      }
      if (glyph !== 0) ranges.push([codePoint, codePoint]);
    }
  }
  return ranges;
}

function readFormat12(view: DataView, offset: number): CodePointRange[] {
  const groupCount = view.getUint32(offset + 12);
  const ranges: CodePointRange[] = [];
  for (let group = 0; group < groupCount; group += 1) {
    const position = offset + 16 + group * 12;
    const start = view.getUint32(position);
    const end = view.getUint32(position + 4);
    const firstGlyph = view.getUint32(position + 8);
    // Le glyphe 0 (« lettre absente ») ne compte pas.
    ranges.push([firstGlyph === 0 ? start + 1 : start, end]);
  }
  return ranges;
}

/** Points de code qu'une police sait dessiner ; police illisible → aucune lettre (on ne dessine rien). */
export function readFontCoverage(data: ArrayBuffer): (codePoint: number) => boolean {
  const covered = new Set<number>();
  try {
    const view = new DataView(data);
    const tableCount = view.getUint16(4);
    let cmapOffset = -1;
    for (let table = 0; table < tableCount; table += 1) {
      const record = 12 + table * 16;
      const tag = String.fromCharCode(
        view.getUint8(record),
        view.getUint8(record + 1),
        view.getUint8(record + 2),
        view.getUint8(record + 3),
      );
      if (tag === "cmap") cmapOffset = view.getUint32(record + 8);
    }
    if (cmapOffset < 0) return () => false;
    const subtableCount = view.getUint16(cmapOffset + 2);
    for (let subtable = 0; subtable < subtableCount; subtable += 1) {
      const record = cmapOffset + 4 + subtable * 8;
      const platform = view.getUint16(record);
      const encoding = view.getUint16(record + 2);
      const offset = cmapOffset + view.getUint32(record + 4);
      // Tables Unicode seulement : Windows (3, 1 ou 10) et Unicode (0).
      if (!(platform === 0 || (platform === 3 && (encoding === 1 || encoding === 10)))) continue;
      const format = view.getUint16(offset);
      const ranges =
        format === 4 ? readFormat4(view, offset) : format === 12 ? readFormat12(view, offset) : [];
      for (const [start, end] of ranges) {
        for (let codePoint = start; codePoint <= end; codePoint += 1) covered.add(codePoint);
      }
    }
  } catch {
    return () => false;
  }
  return (codePoint) => covered.has(codePoint);
}

const coverageOfFont = new WeakMap<ArrayBuffer, (codePoint: number) => boolean>();

/** Vrai si chaque caractère du texte (espaces comprises) a un dessin dans chacune des polices données. */
export function fontsCoverText(fonts: readonly { data: ArrayBuffer }[], text: string): boolean {
  if (fonts.length === 0) return false;
  return fonts.every(({ data }) => {
    let covers = coverageOfFont.get(data);
    if (!covers) {
      covers = readFontCoverage(data);
      coverageOfFont.set(data, covers);
    }
    return [...text].every((character) => covers(character.codePointAt(0)!));
  });
}
