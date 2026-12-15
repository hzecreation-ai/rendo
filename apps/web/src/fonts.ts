import {
  Cairo,
  Fraunces,
  IBM_Plex_Sans,
  IBM_Plex_Sans_Arabic,
  Noto_Naskh_Arabic,
  Readex_Pro,
} from "next/font/google";

/*
 * Polices des trois thèmes et de l'identité du produit (ADR 007, ticket 032-a).
 * Toutes sont téléchargées à la construction du site et servies par notre site (aucune requête vers Google),
 * sous licence libre OFL (vérifié le 15/12/2026 dans les fiches du dépôt google/fonts).
 * - `preload: false` : le préchargement de Next.js se fait par route, pas par thème ; il chargerait toutes les
 *   familles. Sans lui, le navigateur ne télécharge que la famille utilisée par le texte affiché.
 * - `display: "swap"` : le texte s'affiche tout de suite avec la police du téléphone, puis bascule.
 * - Chaque famille est exposée dans une variable CSS (`--font-cairo`…) ; le jeu de valeurs de chaque thème
 *   (`styles/themes/*.css`) la branche sur `--font-body` ou `--font-heading`.
 * - Next.js déclare tous les alphabets de chaque famille (chacun dans son fichier, avec sa plage de caractères
 *   `unicode-range`) ; `subsets` ne règle que le préchargement, désactivé ici. Le navigateur ne télécharge que
 *   les fichiers des caractères affichés : une page en français ne prend que le latin, une page en arabe
 *   surtout l'arabe (mesures dans le ticket 032-a).
 */

/** Thème A « Argile » : latin et arabe, 400 et 600. */
export const cairo = Cairo({
  subsets: ["latin", "arabic"],
  weight: ["400", "600"],
  display: "swap",
  preload: false,
  variable: "--font-cairo",
});

/** Thème B « Nuit et safran » : latin et arabe, 400 et 600. */
export const readexPro = Readex_Pro({
  subsets: ["latin", "arabic"],
  weight: ["400", "600"],
  display: "swap",
  preload: false,
  variable: "--font-readex",
});

/** Thème C « Encre », pages en français (Plex Sans n'a pas de lettres arabes) : 400 et 600. */
export const plexSans = IBM_Plex_Sans({
  subsets: ["latin"],
  weight: ["400", "600"],
  display: "swap",
  preload: false,
  variable: "--font-plex",
});

/**
 * Thème C « Encre », pages en arabe : 400 et 600. Elle contient aussi les lettres latines de Plex Sans :
 * chiffres et noms latins d'une page arabe n'ont pas besoin d'une seconde famille.
 */
export const plexSansArabic = IBM_Plex_Sans_Arabic({
  subsets: ["arabic"],
  weight: ["400", "600"],
  display: "swap",
  preload: false,
  variable: "--font-plex-arabic",
});

/** Identité du produit, grands titres d'une page en français : une seule graisse (identite-du-produit.md). */
export const fraunces = Fraunces({
  subsets: ["latin"],
  weight: ["600"],
  display: "swap",
  preload: false,
  variable: "--font-fraunces",
});

/** Identité du produit, grands titres d'une page en arabe : une seule graisse. */
export const notoNaskhArabic = Noto_Naskh_Arabic({
  subsets: ["arabic"],
  weight: ["600"],
  display: "swap",
  preload: false,
  variable: "--font-naskh-arabic",
});

/**
 * Classes qui déclarent les variables de toutes les familles, à poser sur `<html>` d'une mise en page racine
 * dont les pages peuvent prendre n'importe quel thème ou l'identité du produit. Déclarer une famille ne la
 * télécharge pas : seule celle du jeu affiché part (test e2e `themes.spec.ts`).
 */
export const ALL_FONT_VARIABLES = [cairo, readexPro, plexSans, plexSansArabic, fraunces, notoNaskhArabic]
  .map((font) => font.variable)
  .join(" ");
