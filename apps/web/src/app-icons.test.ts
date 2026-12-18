import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { CREAM, ICON_VARIANTS, PLUM, iconSvg, packIco } from "../scripts/build-icons.mjs";

/**
 * Ticket 053 : icônes de Rendo servies par les conventions de fichiers de Next.js (`app/icon.svg`,
 * `app/favicon.ico`, `app/apple-icon.png`), refaites par `scripts/build-icons.mjs`.
 */
const APP_DIR = path.join(import.meta.dirname, "app");
const PNG_SIGNATURE = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);

/** Largeur, hauteur et type de couleur d'un PNG (bloc IHDR). */
function pngHeader(png: Buffer) {
  expect(png.subarray(0, 8).equals(PNG_SIGNATURE)).toBe(true);
  return { width: png.readUInt32BE(16), height: png.readUInt32BE(20) };
}

/** Images contenues dans un `.ico` : taille annoncée et contenu. */
function icoImages(ico: Buffer) {
  expect(ico.readUInt16LE(0)).toBe(0);
  expect(ico.readUInt16LE(2)).toBe(1);
  return Array.from({ length: ico.readUInt16LE(4) }, (_, index) => {
    const entry = 6 + 16 * index;
    const byteLength = ico.readUInt32LE(entry + 8);
    const offset = ico.readUInt32LE(entry + 12);
    return { size: ico.readUInt8(entry), png: ico.subarray(offset, offset + byteLength) };
  });
}

describe("icônes de Rendo (ticket 053)", () => {
  it("icon.svg est le dessin simplifié du script, prune sur carré crème, sans couleur de thème (CA1, CA4)", () => {
    const svg = readFileSync(path.join(APP_DIR, "icon.svg"), "utf8");
    expect(svg).toBe(iconSvg(ICON_VARIANTS.tab32));
    expect(svg).toContain(`fill="${CREAM}"`);
    expect(svg).toContain(`stroke="${PLUM}"`);
    expect(svg).not.toMatch(/currentColor|var\(/);
  });

  it("favicon.ico contient les PNG de 16 et 32 px (CA1, CA3)", () => {
    const images = icoImages(readFileSync(path.join(APP_DIR, "favicon.ico")));
    expect(images.map(({ size }) => size)).toEqual([16, 32]);
    for (const { size, png } of images) {
      expect(pngHeader(png)).toEqual({ width: size, height: size });
    }
  });

  it("les petites tailles ont un trait plus épais et un point plus gros que le symbole (logo.md)", () => {
    for (const variant of [ICON_VARIANTS.tab16, ICON_VARIANTS.tab32]) {
      expect(variant.strokeWidth).toBeGreaterThan(5);
      expect(variant.dotRadius).toBeGreaterThan(5.5);
      expect(variant.background).toBe(CREAM);
    }
    expect(ICON_VARIANTS.tab16.strokeWidth).toBeGreaterThanOrEqual(ICON_VARIANTS.tab32.strokeWidth);
  });

  it("apple-icon.png fait 180 × 180, sur fond plein prune sans coins transparents (CA2)", () => {
    expect(pngHeader(readFileSync(path.join(APP_DIR, "apple-icon.png")))).toEqual({
      width: 180,
      height: 180,
    });
    const svg = iconSvg(ICON_VARIANTS.homeScreen);
    expect(svg).toContain(`<rect width="64" height="64" rx="0" fill="${PLUM}"/>`);
  });

  it("packIco annonce chaque image à sa place", () => {
    const png = Buffer.from("png");
    const ico = packIco([
      { size: 16, png },
      { size: 32, png },
    ]);
    expect(icoImages(ico)).toEqual([
      { size: 16, png },
      { size: 32, png },
    ]);
  });
});
