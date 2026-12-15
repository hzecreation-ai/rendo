import type { ReactNode } from "react";
import { BROWSER_BAR_COLORS, type ThemeSet } from "../styles/themes/theme-sets";

export interface ThemeScopeProps {
  /** Jeu de valeurs à appliquer : thème du professionnel concerné, ou `brand` (identité du produit). */
  theme: ThemeSet;
  className?: string;
  children: ReactNode;
}

/**
 * Applique un thème à une partie de page (ADR 007, ticket 032-a) : pose `data-theme` et la couleur de la barre
 * du navigateur (`theme-color`), que React place dans `<head>`. Composant serveur, sans aucun script : le HTML
 * reçu porte déjà le bon thème, la page ne clignote pas d'un thème à l'autre. Un seul `ThemeScope` par page.
 */
export function ThemeScope({ theme, className, children }: ThemeScopeProps) {
  return (
    <div data-theme={theme} className={className}>
      <meta name="theme-color" content={BROWSER_BAR_COLORS[theme]} />
      {children}
    </div>
  );
}
