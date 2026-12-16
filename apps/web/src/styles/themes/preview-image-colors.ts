import type { ThemeSet } from "./theme-sets";

/**
 * Couleurs et arrondis de l'image d'aperçu du lien d'un professionnel (ticket 017, CA2 bis ; maquette
 * `apercu-du-lien.md`, partie 5). L'image est dessinée sans feuille de style : elle ne peut pas lire les
 * variables CSS. Les couleurs doivent rester égales aux jetons du thème (test `preview-image-colors.test.ts`).
 * Arrondis : ceux de la planche, à l'échelle de l'image (pastille de 300 px, créneaux de 60 px de haut).
 */
export interface PreviewImagePalette {
  /** `--color-bg`. */
  background: string;
  /** `--color-avatar-bg` et `--color-avatar-text`. */
  avatarBackground: string;
  avatarText: string;
  /** Bord des formes de créneaux : `--color-border-input`. */
  slotBorder: string;
  /** Fond des formes de créneaux : blanc (`--color-surface` des trois thèmes). */
  slotBackground: string;
  /** Forme pleine : `--color-primary`. */
  slotFilled: string;
  /** « rendo.ma » : `--color-text-muted`. */
  siteText: string;
  /** Filet de 16 px en haut (Nuit et safran : `--color-accent`), ou rien. */
  topBand: string | null;
  /** Arrondi de la pastille de 300 px (Argile 144 px, Nuit et safran rond, Encre 48 px). */
  avatarRadius: string;
  /** Arrondi des formes de créneaux de 192 × 60 px. */
  slotRadius: string;
}

export type ProfessionalThemeSet = Exclude<ThemeSet, "brand">;

export const PREVIEW_IMAGE_PALETTES: Record<ProfessionalThemeSet, PreviewImagePalette> = {
  clay: {
    background: "#fbf6f1",
    avatarBackground: "#f6e3da",
    avatarText: "#a63d1f",
    slotBorder: "#9a8478",
    slotBackground: "#ffffff",
    slotFilled: "#a63d1f",
    siteText: "#6b5348",
    topBand: null,
    avatarRadius: "144px",
    slotRadius: "999px",
  },
  "night-saffron": {
    background: "#f7f7fb",
    avatarBackground: "#ecebfb",
    avatarText: "#3a35a8",
    slotBorder: "#8c8aa3",
    slotBackground: "#ffffff",
    slotFilled: "#3a35a8",
    siteText: "#55536e",
    topBand: "#e8a317",
    avatarRadius: "50%",
    slotRadius: "48px",
  },
  ink: {
    background: "#ffffff",
    avatarBackground: "#16161d",
    avatarText: "#ffffff",
    slotBorder: "#8a8a93",
    slotBackground: "#ffffff",
    slotFilled: "#16161d",
    siteText: "#5c5c66",
    topBand: null,
    avatarRadius: "48px",
    slotRadius: "24px",
  },
};
