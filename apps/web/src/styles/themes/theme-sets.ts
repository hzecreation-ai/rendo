/**
 * Les quatre jeux de valeurs (ADR 007) : les trois thèmes du professionnel et l'identité du produit.
 * Identifiants du CSS (`data-theme="…"`), un fichier `styles/themes/<identifiant>.css` par jeu.
 * `brand` n'est jamais proposé dans le menu « Thème ».
 */
export const THEME_SETS = ["clay", "night-saffron", "ink", "brand"] as const;

export type ThemeSet = (typeof THEME_SETS)[number];

/** Thème d'un nouveau professionnel, et thème affiché si la valeur reçue est illisible (themes.md, partie 8). */
export const DEFAULT_THEME_SET: ThemeSet = "clay";

export function isThemeSet(value: unknown): value is ThemeSet {
  return typeof value === "string" && (THEME_SETS as readonly string[]).includes(value);
}

/** Jeu du CSS de chaque thème enregistré pour un professionnel (énumération `Theme` de la base, ADR 007). */
const THEME_SET_OF_PROFESSIONAL_THEME: Readonly<Record<string, ThemeSet>> = {
  CLAY: "clay",
  NIGHT_SAFFRON: "night-saffron",
  INK: "ink",
};

/**
 * Jeu à afficher pour le thème enregistré d'un professionnel ; valeur illisible ou absente : thème A
 * « Argile » (themes.md, partie 8). Ne renvoie jamais `brand`, réservé au produit.
 */
export function professionalThemeSet(theme: unknown): ThemeSet {
  return (
    (typeof theme === "string" && Object.hasOwn(THEME_SET_OF_PROFESSIONAL_THEME, theme)
      ? THEME_SET_OF_PROFESSIONAL_THEME[theme]
      : undefined) ?? DEFAULT_THEME_SET
  );
}

/**
 * Couleur de la barre du navigateur sur téléphone (`theme-color`) : le fond de page de chaque jeu
 * (themes.md, partie 5). Doit rester égale à `--color-bg` du fichier CSS du jeu (test `theme-tokens.test.ts`) :
 * la balise `<meta>` ne peut pas lire une variable CSS.
 */
export const BROWSER_BAR_COLORS: Record<ThemeSet, string> = {
  clay: "#fbf6f1",
  "night-saffron": "#f7f7fb",
  ink: "#ffffff",
  brand: "#f6f1e9",
};
