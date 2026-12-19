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
// Ticket 025 (appli Android) : image de l'écran de démarrage de l'appli (maquette `site-installable.md`, partie 2.3,
// décision 52) : le symbole au centre et le nom « Rendo » dessous, en tracés, sur fond transparent (le crème vient du
// réglage `backgroundColor` de l'appli). Un SVG et un PNG par densité d'écran, dans `apps/android/splash/` ; le script
// de fabrication de l'appli (`apps/android/fabriquer.sh`) les met à la place de l'image que Bubblewrap tire de l'icône.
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
/** Encre prune du nom (`--logo-text`, logo.md). */
export const INK = "#2A1830";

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

/** Symbole (trait et point) d'une variante, dans un groupe qui place le carré de 64 du dessin. */
function symbolGroup(transform, { strokeWidth, dotRadius, ink }) {
  return [
    `<g transform="${transform}">`,
    `<path d="${LOOP_PATH}" fill="none" stroke="${ink}" stroke-width="${strokeWidth}" stroke-linecap="round" stroke-linejoin="round"/>`,
    `<circle cx="${DOT.cx}" cy="${DOT.cy}" r="${dotRadius}" fill="${ink}"/>`,
    "</g>",
  ];
}

/** SVG d'une variante, dans un carré de 64. */
export function iconSvg(variant) {
  const { scale, background, cornerRadius } = variant;
  const dx = round(32 - DRAWING_CENTER.x * scale);
  const dy = round(32 - DRAWING_CENTER.y * scale);
  return [
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">',
    ...(background === null
      ? []
      : [`<rect width="64" height="64" rx="${cornerRadius}" fill="${background}"/>`]),
    ...symbolGroup(`translate(${dx} ${dy}) scale(${scale})`, variant),
    "</svg>",
    "",
  ].join("\n");
}

/**
 * Nom « Rendo » en tracés (Fraunces 600) : le même que `WORDMARKS.fr` de `src/components/product-wordmark.tsx`
 * (vérifié par `src/app-icons.test.ts` ; le script, lancé seul par Node, ne lit pas de fichier `.tsx`). Unités :
 * 1/1000 d'em, axe vertical vers le bas.
 */
export const SPLASH_WORDMARK = {
  d: "M680 519Q680 567 658 606Q637 645 597 671Q558 697 503 707Q483 711 466 715Q449 719 431 722Q414 725 392 725Q361 725 333 720Q305 716 281 708Q258 700 240 688L243 643Q257 653 276 660Q296 668 318 671Q341 675 366 675Q439 675 479 636Q520 597 520 521Q520 464 496 419Q472 375 428 350Q384 325 325 325L281 325L281 895Q281 906 287 913Q292 920 303 923L338 930Q350 934 354 940Q359 946 359 955Q359 978 329 978L82 978Q67 978 59 972Q52 966 52 955Q52 936 73 930L102 923Q114 920 120 913Q127 906 127 895L127 362Q127 351 120 344Q114 337 102 333L73 327Q52 320 52 301Q52 290 59 284Q67 278 82 278L331 278Q443 278 521 309Q599 340 639 394Q680 448 680 519ZM391 704L543 687L672 894Q682 909 691 917Q701 925 718 930Q733 934 739 940Q744 946 744 955Q744 966 736 972Q729 978 713 978L500 978Q471 978 471 955Q471 949 474 944Q478 940 485 936L500 932Q511 928 512 921Q514 914 506 901L391 704ZM1247 683Q1247 709 1232 723Q1217 738 1188 738L876 738L876 700L1081 700Q1106 700 1106 677Q1106 611 1082 576Q1058 542 1018 542Q987 542 963 561Q939 580 925 615Q912 651 912 701Q912 797 957 846Q1002 894 1078 894Q1122 894 1155 877Q1188 859 1207 827Q1216 817 1221 813Q1226 810 1232 810Q1240 810 1243 817Q1247 824 1247 834Q1245 876 1217 912Q1189 948 1141 969Q1094 991 1032 991Q960 991 904 961Q848 931 816 877Q784 824 784 752Q784 676 814 618Q845 559 901 526Q958 493 1036 493Q1103 493 1150 517Q1198 542 1222 584Q1247 627 1247 683ZM1518 527L1518 898Q1518 914 1522 921Q1527 928 1536 931L1554 936Q1570 943 1570 956Q1570 978 1542 978L1349 978Q1335 978 1328 973Q1322 967 1322 958Q1322 950 1326 945Q1330 940 1340 936L1360 931Q1369 928 1373 921Q1377 914 1377 898L1377 612Q1377 599 1373 593Q1370 588 1361 586L1335 584Q1326 582 1322 578Q1318 573 1318 566Q1318 558 1322 553Q1327 548 1341 543L1434 509Q1453 502 1464 499Q1476 496 1486 496Q1502 496 1510 504Q1518 513 1518 527ZM1503 639L1480 615L1499 598Q1563 540 1610 516Q1657 493 1699 493Q1763 493 1802 534Q1842 575 1842 644L1842 897Q1842 913 1846 921Q1851 928 1861 931L1878 936Q1888 940 1892 945Q1897 950 1897 958Q1897 967 1890 973Q1884 978 1870 978L1676 978Q1648 978 1648 956Q1648 943 1664 936L1683 931Q1693 928 1697 920Q1701 913 1701 897L1701 665Q1701 621 1680 599Q1658 577 1622 577Q1600 577 1574 588Q1549 598 1523 621L1503 639ZM2324 895L2319 892L2319 351Q2319 338 2315 333Q2312 327 2303 326L2277 324Q2268 321 2264 317Q2260 312 2260 305Q2260 297 2264 292Q2269 287 2283 282L2376 248Q2395 241 2406 238Q2418 235 2428 235Q2444 235 2452 243Q2460 252 2460 267L2460 898Q2460 914 2464 921Q2469 928 2478 931L2497 936Q2506 939 2511 944Q2515 950 2515 958Q2515 967 2508 973Q2502 978 2488 978L2384 978Q2358 978 2341 961Q2324 945 2324 918L2324 895ZM1959 755Q1959 675 1991 616Q2023 557 2077 525Q2132 493 2199 493Q2259 493 2305 521Q2351 549 2381 602L2346 631Q2322 590 2291 570Q2260 550 2225 550Q2191 550 2164 570Q2137 590 2121 632Q2106 674 2106 739Q2106 800 2121 840Q2136 880 2162 900Q2188 920 2222 920Q2258 920 2290 898Q2321 876 2348 831L2370 860Q2331 921 2279 956Q2227 991 2165 991Q2106 991 2059 960Q2013 930 1986 877Q1959 824 1959 755ZM2846 493Q2923 493 2982 525Q3040 556 3073 612Q3106 669 3106 743Q3106 814 3072 870Q3038 926 2979 958Q2919 991 2841 991Q2764 991 2705 959Q2647 927 2614 870Q2581 814 2581 741Q2581 669 2615 613Q2649 558 2708 525Q2768 493 2846 493ZM2881 938Q2915 933 2936 907Q2957 881 2962 835Q2968 789 2956 724Q2945 660 2923 618Q2901 576 2871 558Q2841 539 2806 545Q2771 551 2750 577Q2730 603 2724 649Q2719 695 2731 760Q2742 824 2764 865Q2786 907 2816 926Q2846 944 2881 938Z",
  /** Bords du dessin, lus dans le tracé : de « R » (x 52) à « o » (x 3106) ; haut du « d » (y 235). */
  left: 52,
  right: 3106,
  top: 235,
  /** Ligne de base et haut des capitales (« R » : y 278 à 978). */
  baseline: 978,
  capTop: 278,
};

/**
 * Écran de démarrage de l'appli Android (maquette `site-installable.md`, partie 2.3) : carré de 320 × 320 dp, fond
 * transparent. Le symbole a le dessin de l'icône masquable (`installMaskable` : même trait, même point), à la taille
 * où Android 12 et plus le montre quand il dessine son propre écran juste avant (`symbolBoxDp`) : il ne « saute » pas
 * d'un écran à l'autre. Calcul : l'icône adaptative de 108 dp y est montrée sur 240 dp (documentation d'Android) ;
 * Bubblewrap y pose l'icône masquable avec une marge de 8,5 dp de chaque côté (91 dp sur 108) ; le carré du dessin y
 * occupe 0,62 de l'icône. Milieu du dessin au centre exact. Le nom, centré en largeur : capitales de 30 dp, haut des
 * lettres 24 dp sous le symbole.
 */
export const SPLASH = {
  sizeDp: 320,
  symbolBoxDp: 0.62 * 240 * (91 / 108),
  capHeightDp: 30,
  gapDp: 24,
};

/** Bas du dessin du symbole (trait et point compris), en unités du carré de 64, lu sur la boucle. */
export function symbolBottom({ strokeWidth, dotRadius }) {
  const numbers = LOOP_PATH.match(/[\d.]+/g).map(Number);
  let bottom = DOT.cy + dotRadius;
  // Segments « C » : point de départ (2 nombres) puis trois points (6 nombres) par segment.
  for (let start = 0; start + 8 <= numbers.length; start += 6) {
    const ys = [numbers[start + 1], numbers[start + 3], numbers[start + 5], numbers[start + 7]];
    for (let step = 0; step <= 100; step += 1) {
      const t = step / 100;
      const u = 1 - t;
      const y = u ** 3 * ys[0] + 3 * u ** 2 * t * ys[1] + 3 * u * t ** 2 * ys[2] + t ** 3 * ys[3];
      bottom = Math.max(bottom, y + strokeWidth / 2);
    }
  }
  return bottom;
}

/** Place du symbole et du nom sur l'écran de démarrage, en dp (pour le SVG et les tests). */
export function splashLayout() {
  const variant = ICON_VARIANTS.installMaskable;
  const center = SPLASH.sizeDp / 2;
  const symbolScale = SPLASH.symbolBoxDp / 64;
  const symbolDx = round(center - DRAWING_CENTER.x * symbolScale);
  const symbolDy = round(center - DRAWING_CENTER.y * symbolScale);
  const symbolBottomDp = symbolDy + symbolBottom(variant) * symbolScale;
  const word = SPLASH_WORDMARK;
  const wordScale = SPLASH.capHeightDp / (word.baseline - word.capTop);
  const wordDx = round(center - ((word.left + word.right) / 2) * wordScale);
  const wordDy = round(symbolBottomDp + SPLASH.gapDp - word.top * wordScale);
  return {
    symbol: { dx: symbolDx, dy: symbolDy, scale: round(symbolScale), bottom: symbolBottomDp },
    word: {
      dx: wordDx,
      dy: wordDy,
      scale: Math.round(wordScale * 1e6) / 1e6,
      top: wordDy + word.top * wordScale,
      bottom: wordDy + word.baseline * wordScale,
      left: wordDx + word.left * wordScale,
      right: wordDx + word.right * wordScale,
    },
  };
}

/** SVG de l'écran de démarrage, dans un carré de 320 (dp). */
export function splashSvg() {
  const { symbol, word } = splashLayout();
  return [
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${SPLASH.sizeDp} ${SPLASH.sizeDp}">`,
    ...symbolGroup(
      `translate(${symbol.dx} ${symbol.dy}) scale(${symbol.scale})`,
      ICON_VARIANTS.installMaskable,
    ),
    `<path transform="translate(${word.dx} ${word.dy}) scale(${word.scale})" d="${SPLASH_WORDMARK.d}" fill="${INK}"/>`,
    "</svg>",
    "",
  ].join("\n");
}

/** Images de l'écran de démarrage, une par densité d'écran d'Android (320 dp × facteur de la densité). */
export const SPLASH_DENSITIES = [
  { folder: "drawable-mdpi", size: 320 },
  { folder: "drawable-hdpi", size: 480 },
  { folder: "drawable-xhdpi", size: 640 },
  { folder: "drawable-xxhdpi", size: 960 },
  { folder: "drawable-xxxhdpi", size: 1280 },
];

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
  const splashDir = path.join(import.meta.dirname, "..", "..", "android", "splash");
  mkdirSync(splashDir, { recursive: true });
  writeFileSync(path.join(splashDir, "splash.svg"), splashSvg());
  for (const { folder, size } of SPLASH_DENSITIES) {
    mkdirSync(path.join(splashDir, folder), { recursive: true });
    writeFileSync(path.join(splashDir, folder, "splash.png"), await renderPng(splashSvg(), size));
  }
}

if (import.meta.main) await main();
