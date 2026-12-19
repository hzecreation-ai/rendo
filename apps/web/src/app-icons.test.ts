import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import {
  CREAM,
  ICON_VARIANTS,
  INK,
  INSTALL_ICONS,
  PLUM,
  SPLASH,
  SPLASH_DENSITIES,
  SPLASH_WORDMARK,
  iconSvg,
  packIco,
  splashLayout,
  splashSvg,
  symbolBottom,
} from "../scripts/build-icons.mjs";
import { WORDMARKS } from "./components/product-wordmark";

/**
 * Ticket 053 : icônes de Rendo servies par les conventions de fichiers de Next.js (`app/icon.svg`,
 * `app/favicon.ico`, `app/apple-icon.png`), refaites par `scripts/build-icons.mjs`. Ticket 023 : icônes du
 * manifeste (`public/icons/`).
 */
const APP_DIR = path.join(import.meta.dirname, "app");
const INSTALL_DIR = path.join(import.meta.dirname, "..", "public", "icons");

/** Point d'une courbe de Bézier cubique, pour `t` entre 0 et 1. */
function cubicPoint(p: number[][], t: number): number[] {
  const u = 1 - t;
  return [0, 1].map(
    (axis) =>
      u ** 3 * p[0]![axis]! +
      3 * u ** 2 * t * p[1]![axis]! +
      3 * u * t ** 2 * p[2]![axis]! +
      t ** 3 * p[3]![axis]!,
  );
}

/**
 * Plus grande distance entre le centre de l'icône (32, 32) et le bord du dessin (trait et point compris), dans le
 * carré de 64, lue dans le SVG produit par le script (`translate`, `scale`, tracé, épaisseur, point).
 */
function drawingRadius(svg: string): number {
  const [, dx, dy, scale] = /translate\(([\d.-]+) ([\d.-]+)\) scale\(([\d.]+)\)/.exec(svg)!.map(Number);
  const strokeWidth = Number(/stroke-width="([\d.]+)"/.exec(svg)![1]);
  const [, cx, cy, r] = /<circle cx="([\d.]+)" cy="([\d.]+)" r="([\d.]+)"/.exec(svg)!.map(Number);
  const numbers = /d="([^"]+)"/
    .exec(svg)![1]!
    .match(/[\d.]+/g)!
    .map(Number);
  const points: number[][] = [];
  for (let index = 0; index < numbers.length; index += 2) points.push([numbers[index]!, numbers[index + 1]!]);
  const toIcon = ([x, y]: number[]) => [dx! + scale! * x!, dy! + scale! * y!];
  const distance = ([x, y]: number[]) => Math.hypot(x! - 32, y! - 32);
  let radius = distance(toIcon([cx!, cy!])) + scale! * r!;
  for (let start = 0; start + 3 < points.length; start += 3) {
    for (let step = 0; step <= 100; step += 1) {
      const point = toIcon(cubicPoint(points.slice(start, start + 4), step / 100));
      radius = Math.max(radius, distance(point) + (scale! * strokeWidth) / 2);
    }
  }
  return radius;
}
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

  it("apple-icon.png fait 180 × 180, sur fond plein crème sans coins transparents (CA2 ; ticket 023, planche 2c)", () => {
    expect(pngHeader(readFileSync(path.join(APP_DIR, "apple-icon.png")))).toEqual({
      width: 180,
      height: 180,
    });
    const svg = iconSvg(ICON_VARIANTS.homeScreen);
    expect(svg).toContain(`<rect width="64" height="64" rx="0" fill="${CREAM}"/>`);
    expect(svg).toContain(`stroke="${PLUM}"`);
  });

  it("icônes du manifeste : PNG à la taille annoncée, dans public/icons (ticket 023, CA1)", () => {
    expect(INSTALL_ICONS.map(({ size, purpose }) => `${size} ${purpose}`)).toEqual([
      "192 any",
      "512 any",
      "512 maskable",
      "512 monochrome",
    ]);
    for (const { file, size } of INSTALL_ICONS) {
      const png = readFileSync(path.join(INSTALL_DIR, file));
      expect(pngHeader(png), file).toEqual({ width: size, height: size });
      // Type de couleur 6 : rouge, vert, bleu et transparence.
      expect(png.readUInt8(25), file).toBe(6);
    }
  });

  it("icônes « any » et masquable sur fond crème, monochrome sans fond, jamais une couleur de thème", () => {
    expect(iconSvg(ICON_VARIANTS.installAny)).toContain(`fill="${CREAM}"`);
    expect(iconSvg(ICON_VARIANTS.installMaskable)).toContain(
      `<rect width="64" height="64" rx="0" fill="${CREAM}"/>`,
    );
    const monochrome = iconSvg(ICON_VARIANTS.installMonochrome);
    expect(monochrome).not.toContain("<rect");
    for (const name of ["installAny", "installMaskable", "installMonochrome"] as const) {
      expect(iconSvg(ICON_VARIANTS[name])).not.toMatch(/currentColor|var\(/);
      expect(iconSvg(ICON_VARIANTS[name])).toContain(`stroke="${PLUM}"`);
    }
  });

  it("icônes masquable et monochrome : tout le dessin tient dans le cercle central de 66 % (logo.md)", () => {
    for (const name of ["installMaskable", "installMonochrome"] as const) {
      expect(drawingRadius(iconSvg(ICON_VARIANTS[name])), name).toBeLessThanOrEqual(0.33 * 64);
    }
    // Contre-épreuve : l'icône d'onglet, qui remplit son carré, en sort.
    expect(drawingRadius(iconSvg(ICON_VARIANTS.tab32))).toBeGreaterThan(0.33 * 64);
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

describe("écran de démarrage de l'appli Android (ticket 025 ; maquette site-installable.md, partie 2.3)", () => {
  const SPLASH_DIR = path.join(import.meta.dirname, "..", "..", "android", "splash");
  const layout = splashLayout();

  it("splash.svg est celui du script : symbole prune et nom en encre prune, sans fond ni police", () => {
    const svg = readFileSync(path.join(SPLASH_DIR, "splash.svg"), "utf8");
    expect(svg).toBe(splashSvg());
    expect(svg).toContain('viewBox="0 0 320 320"');
    expect(svg).not.toContain("<rect");
    expect(svg).not.toMatch(/<text|font-family|currentColor|var\(/);
    expect(svg).toContain(`stroke="${PLUM}"`);
    expect(svg).toContain(`fill="${INK}"`);
  });

  it("le nom est le tracé « Rendo » du logo (Fraunces 600), pas un texte", () => {
    expect(SPLASH_WORDMARK.d).toBe(WORDMARKS.fr.d);
  });

  it("symbole au centre exact, nom dessous : capitales de 30 dp, 24 dp sous le symbole, tout dans le carré", () => {
    const { symbol, word } = layout;
    // Milieu du dessin (33,5 ; 30,5 dans le carré de 64) au centre du carré de 320.
    expect(symbol.dx + 33.5 * symbol.scale).toBeCloseTo(160, 0);
    expect(symbol.dy + 30.5 * symbol.scale).toBeCloseTo(160, 0);
    expect(word.top - symbol.bottom).toBeCloseTo(SPLASH.gapDp, 0);
    expect((SPLASH_WORDMARK.baseline - SPLASH_WORDMARK.capTop) * word.scale).toBeCloseTo(30, 1);
    expect((word.left + word.right) / 2).toBeCloseTo(160, 0);
    expect(word.left).toBeGreaterThan(0);
    expect(word.right).toBeLessThan(SPLASH.sizeDp);
    expect(word.bottom).toBeLessThan(SPLASH.sizeDp);
  });

  it("même trait et même point que l'icône masquable : le symbole ne change pas d'aspect d'un écran à l'autre", () => {
    const svg = splashSvg();
    expect(svg).toContain(`stroke-width="${ICON_VARIANTS.installMaskable.strokeWidth}"`);
    expect(svg).toContain(`r="${ICON_VARIANTS.installMaskable.dotRadius}"`);
  });

  it("un PNG par densité d'écran, 320 dp × la densité, avec transparence", () => {
    expect(SPLASH_DENSITIES.map(({ folder, size }) => `${folder} ${size}`)).toEqual([
      "drawable-mdpi 320",
      "drawable-hdpi 480",
      "drawable-xhdpi 640",
      "drawable-xxhdpi 960",
      "drawable-xxxhdpi 1280",
    ]);
    for (const { folder, size } of SPLASH_DENSITIES) {
      const png = readFileSync(path.join(SPLASH_DIR, folder, "splash.png"));
      expect(pngHeader(png), folder).toEqual({ width: size, height: size });
      expect(png.readUInt8(25), folder).toBe(6);
    }
  });

  it("bas du symbole lu sur la boucle (trait compris), sous le point", () => {
    const bottom = symbolBottom(ICON_VARIANTS.installMaskable);
    expect(bottom).toBeGreaterThan(51);
    expect(bottom).toBeLessThan(57);
  });
});
