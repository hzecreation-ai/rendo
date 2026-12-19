// Icônes de Rendo servies par les conventions de fichiers de Next.js (ticket 053) : `app/icon.svg` (onglet),
// `app/favicon.ico` (16 et 32 px) et `app/apple-icon.png` (écran d'accueil d'iPhone, 180 × 180). Symbole « jour
// entouré » (docs/design/logo.md, proposition 3, décision 29), même tracé que `landing/logo-symbol.tsx`, toujours
// dans les couleurs du produit, jamais celles d'un thème.
//
// Ticket 023 (site installable) : icônes du manifeste, dans `public/icons/` : 192 et 512 px (« any »), 512 px
// « masquable » et 512 px « monochrome », chacune dans son propre fichier (logo.md, « Fichiers à livrer » ; maquette
// `site-installable.md`, partie 2.2). L'icône d'iPhone passe sur fond crème plein (maquette validée le 2026-12-19,
// décision 52, planche 2c ; le ticket 053 l'avait faite sur fond prune).
//
// Les fichiers sont versionnés : ce script ne sert qu'à les refaire quand le dessin change
// (`node scripts/build-icons.mjs` depuis `apps/web`). Les PNG sont dessinés par `next/og` (déjà installé avec
// Next.js) : aucune dépendance de plus. `src/app-icons.test.ts` vérifie que les fichiers suivent bien ce script.
import { mkdirSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import path from "node:path";

/** Couleurs du logo (`styles/themes/logo.css`, logo.md) : prune et crème. */
export const PLUM = "#5B2A63";
export const CREAM = "#F6F1E9";

/** Tracé du symbole, dans un carré de 64 (repris de `logo-symbol.tsx`). */
const LOOP_PATH =
  "M57 13C48 9.5 25 10.5 14.5 22.5C7 31.5 11 48 29 51C46 53.5 57.5 45 56 32C55 22 47.5 12.5 35 8";
const DOT = { cx: 33, cy: 31.5 };
/** Milieu du dessin (boucle et trait compris), pour le centrer dans l'icône. */
const DRAWING_CENTER = { x: 33.5, y: 30.5 };

/**
 * Dessins, du plus petit au plus grand. Petites tailles (logo.md) : dessin simplifié, trait plus épais et point
 * plus gros, sur un petit carré crème arrondi. Écran d'accueil d'iPhone : fond plein crème (sans transparence),
 * trait prune, dessin d'origine, avec de la marge (l'iPhone arrondit les coins).
 *
 * Site installable (ticket 023) :
 * - `installAny` (192 et 512, « any ») : carré crème arrondi, pour l'ordinateur (fenêtre de l'appli, menus) ;
 * - `installMaskable` (512, « maskable ») : fond crème jusqu'aux bords, dessin dans le cercle central de 66 % : le
 *   téléphone découpe l'icône (rond, carré arrondi, goutte) sans rien couper du dessin ;
 * - `installMonochrome` (512, « monochrome ») : symbole seul, sans fond ; le téléphone n'en garde que la forme et la
 *   peint à ses couleurs. Même place que dans l'icône masquable.
 * `background: null` : pas de fond (transparent).
 */
export const ICON_VARIANTS = {
  tab16: { scale: 0.86, strokeWidth: 8, dotRadius: 8.5, background: CREAM, ink: PLUM, cornerRadius: 14 },
  tab32: { scale: 0.84, strokeWidth: 7, dotRadius: 8, background: CREAM, ink: PLUM, cornerRadius: 14 },
  homeScreen: { scale: 0.72, strokeWidth: 5.5, dotRadius: 6, background: CREAM, ink: PLUM, cornerRadius: 0 },
  installAny: { scale: 0.78, strokeWidth: 5.5, dotRadius: 6, background: CREAM, ink: PLUM, cornerRadius: 12 },
  installMaskable: {
    scale: 0.62,
    strokeWidth: 6,
    dotRadius: 6.5,
    background: CREAM,
    ink: PLUM,
    cornerRadius: 0,
  },
  installMonochrome: {
    scale: 0.62,
    strokeWidth: 6,
    dotRadius: 6.5,
    background: null,
    ink: PLUM,
    cornerRadius: 0,
  },
};

/** Icônes du manifeste (ticket 023), servies depuis `public/icons/` : fichier, taille, dessin, usage. */
export const INSTALL_ICONS = [
  { file: "rendo-192.png", size: 192, variant: "installAny", purpose: "any" },
  { file: "rendo-512.png", size: 512, variant: "installAny", purpose: "any" },
  { file: "rendo-maskable-512.png", size: 512, variant: "installMaskable", purpose: "maskable" },
  { file: "rendo-monochrome-512.png", size: 512, variant: "installMonochrome", purpose: "monochrome" },
];

/** SVG d'une variante, dans un carré de 64. */
export function iconSvg(variant) {
  const { scale, strokeWidth, dotRadius, background, ink, cornerRadius } = variant;
  const dx = round(32 - DRAWING_CENTER.x * scale);
  const dy = round(32 - DRAWING_CENTER.y * scale);
  return [
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">',
    ...(background === null
      ? []
      : [`<rect width="64" height="64" rx="${cornerRadius}" fill="${background}"/>`]),
    `<g transform="translate(${dx} ${dy}) scale(${scale})">`,
    `<path d="${LOOP_PATH}" fill="none" stroke="${ink}" stroke-width="${strokeWidth}" stroke-linecap="round" stroke-linejoin="round"/>`,
    `<circle cx="${DOT.cx}" cy="${DOT.cy}" r="${dotRadius}" fill="${ink}"/>`,
    "</g>",
    "</svg>",
    "",
  ].join("\n");
}

function round(value) {
  return Math.round(value * 100) / 100;
}

/** PNG d'un SVG, à la taille donnée, dessiné par `next/og`. */
async function renderPng(svg, size) {
  const require = createRequire(import.meta.url);
  const { ImageResponse } = require("next/og");
  const { createElement } = require("react");
  const src = `data:image/svg+xml;base64,${Buffer.from(svg).toString("base64")}`;
  const image = createElement("img", { src, width: size, height: size });
  const response = new ImageResponse(image, { width: size, height: size });
  return Buffer.from(await response.arrayBuffer());
}

/** Fichier `.ico` qui contient directement des PNG (format reconnu par tous les navigateurs actuels). */
export function packIco(images) {
  const header = Buffer.alloc(6);
  header.writeUInt16LE(0, 0);
  header.writeUInt16LE(1, 2); // 1 = icône
  header.writeUInt16LE(images.length, 4);
  let offset = 6 + 16 * images.length;
  const entries = images.map(({ size, png }) => {
    const entry = Buffer.alloc(16);
    entry.writeUInt8(size >= 256 ? 0 : size, 0);
    entry.writeUInt8(size >= 256 ? 0 : size, 1);
    entry.writeUInt16LE(1, 4); // plans
    entry.writeUInt16LE(32, 6); // bits par pixel
    entry.writeUInt32LE(png.length, 8);
    entry.writeUInt32LE(offset, 12);
    offset += png.length;
    return entry;
  });
  return Buffer.concat([header, ...entries, ...images.map(({ png }) => png)]);
}

async function main() {
  const appDir = path.join(import.meta.dirname, "..", "src", "app");
  writeFileSync(path.join(appDir, "icon.svg"), iconSvg(ICON_VARIANTS.tab32));
  const ico = packIco([
    { size: 16, png: await renderPng(iconSvg(ICON_VARIANTS.tab16), 16) },
    { size: 32, png: await renderPng(iconSvg(ICON_VARIANTS.tab32), 32) },
  ]);
  writeFileSync(path.join(appDir, "favicon.ico"), ico);
  writeFileSync(path.join(appDir, "apple-icon.png"), await renderPng(iconSvg(ICON_VARIANTS.homeScreen), 180));
  const installDir = path.join(import.meta.dirname, "..", "public", "icons");
  mkdirSync(installDir, { recursive: true });
  for (const { file, size, variant } of INSTALL_ICONS) {
    writeFileSync(path.join(installDir, file), await renderPng(iconSvg(ICON_VARIANTS[variant]), size));
  }
}

if (import.meta.main) await main();
