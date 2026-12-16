import { readFile } from "node:fs/promises";
import path from "node:path";
import type { InitialsScript } from "@rdv/domain";
import type { ProfessionalThemeSet } from "../styles/themes/preview-image-colors";

/**
 * Polices de l'image d'aperçu du lien (ticket 017, question 2 à l'architecte) : fichiers `ttf` **statiques**
 * (le moteur d'image refuse le `woff2` de `next/font` et dessine une police variable dans sa graisse par
 * défaut), rangés dans `apps/web/assets/og-fonts/` avec leur licence OFL. Graisse 600 pour les initiales,
 * 400 pour « rendo.ma » ; une seule famille par image.
 *
 * Le moteur d'image irait chercher chez Google Fonts toute lettre absente des polices fournies (en envoyant le
 * texte dans l'adresse). Aucune police n'est donc jamais cherchée sur Internet : l'image d'un professionnel
 * n'est dessinée que si chaque lettre (initiales, adresse du site) est dans la table `cmap` de la police du thème
 * (`font-coverage.ts`) ; sinon, ou si le fichier manque, `PreviewFontMissingError` et l'image générique.
 */
export const PREVIEW_FONT_FAMILIES = {
  cairo: { name: "Cairo", regular: "Cairo-Regular.ttf", semiBold: "Cairo-SemiBold.ttf" },
  readexPro: { name: "Readex Pro", regular: "ReadexPro-Regular.ttf", semiBold: "ReadexPro-SemiBold.ttf" },
  plexSans: {
    name: "IBM Plex Sans",
    regular: "IBMPlexSans-Regular.ttf",
    semiBold: "IBMPlexSans-SemiBold.ttf",
  },
  plexSansArabic: {
    name: "IBM Plex Sans Arabic",
    regular: "IBMPlexSansArabic-Regular.ttf",
    semiBold: "IBMPlexSansArabic-SemiBold.ttf",
  },
  fraunces: { name: "Fraunces", regular: "Fraunces-Regular.ttf", semiBold: "Fraunces-SemiBold.ttf" },
} as const;

export type PreviewFontFamily = keyof typeof PREVIEW_FONT_FAMILIES;

/** Police passée au moteur d'image (`ImageResponse`, option `fonts`). */
export interface PreviewFont {
  name: string;
  data: ArrayBuffer;
  weight: 400 | 600;
  style: "normal";
}

/**
 * Famille de l'image d'un professionnel : celle de son thème. Encre : IBM Plex Sans Arabic pour des initiales
 * arabes, IBM Plex Sans sinon ; le choix suit l'écriture des initiales, pas la langue du professionnel.
 */
export function previewFontFamily(themeSet: ProfessionalThemeSet, script: InitialsScript): PreviewFontFamily {
  switch (themeSet) {
    case "clay":
      return "cairo";
    case "night-saffron":
      return "readexPro";
    case "ink":
      return script === "arabic" ? "plexSansArabic" : "plexSans";
  }
}

/** Les initiales demandent une police que le site n'a pas (initiales arabes sans le fichier du thème…). */
export class PreviewFontMissingError extends Error {
  constructor(family: string) {
    super(`Police de l'aperçu absente : ${family}`);
    this.name = "PreviewFontMissingError";
  }
}

/** Source des polices : les fichiers du dossier `assets/og-fonts` (et une source vide dans les tests). */
export interface PreviewFontSource {
  /** Les deux graisses de la famille, ou `null` si un fichier manque. */
  load(family: PreviewFontFamily): Promise<PreviewFont[] | null>;
}

/** Dossier des polices : `apps/web/assets/og-fonts` (le site est lancé depuis `apps/web`, construction comprise). */
export const PREVIEW_FONT_DIRECTORY = path.join(process.cwd(), "assets", "og-fonts");

async function readFontFile(directory: string, fileName: string): Promise<ArrayBuffer | null> {
  try {
    const file = await readFile(path.join(directory, fileName));
    return file.buffer.slice(file.byteOffset, file.byteOffset + file.byteLength) as ArrayBuffer;
  } catch (error) {
    if ((error as NodeJS.ErrnoException | null)?.code === "ENOENT") return null;
    throw error;
  }
}

/** Polices lues dans un dossier, une seule fois par famille et par processus. */
export function createFilePreviewFontSource(directory: string = PREVIEW_FONT_DIRECTORY): PreviewFontSource {
  const loaded = new Map<PreviewFontFamily, Promise<PreviewFont[] | null>>();
  async function loadFamily(family: PreviewFontFamily): Promise<PreviewFont[] | null> {
    const { name, regular, semiBold } = PREVIEW_FONT_FAMILIES[family];
    const [regularData, semiBoldData] = await Promise.all([
      readFontFile(directory, regular),
      readFontFile(directory, semiBold),
    ]);
    if (!regularData || !semiBoldData) return null;
    return [
      { name, data: regularData, weight: 400, style: "normal" },
      { name, data: semiBoldData, weight: 600, style: "normal" },
    ];
  }
  return {
    load(family) {
      let fonts = loaded.get(family);
      if (!fonts) {
        fonts = loadFamily(family);
        // Une lecture ratée (autre qu'un fichier absent) sera retentée à la prochaine image.
        fonts.catch(() => loaded.delete(family));
        loaded.set(family, fonts);
      }
      return fonts;
    },
  };
}

/** Aucune police : chaque famille manque (tests, et image de secours qui n'en a pas besoin). */
export const NO_PREVIEW_FONTS: PreviewFontSource = { load: async () => null };
