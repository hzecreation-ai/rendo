import type { HTMLAttributes, ReactNode } from "react";
import type { ThemeSet } from "../styles/themes/theme-sets";

export interface ThemePreviewScopeProps extends HTMLAttributes<HTMLDivElement> {
  /** Thème de l'aperçu (jamais `brand` dans le menu « Thème »). */
  theme: ThemeSet;
  children: ReactNode;
}

/**
 * Aperçu d'un thème à l'intérieur d'une page (menu « Thème », écran P10, ticket 032-z, CA1) : pose `data-theme`
 * sur un bloc pour que son contenu soit dessiné dans ce thème, avec `data-theme-preview`. Différences avec
 * `ThemeScope`, qui reste le seul jeu de la page :
 * - pas de couleur de barre du navigateur (`theme-color`) : la page garde celle de son thème ;
 * - le fond de `<html>` ne suit pas l'aperçu (`:root:has(…:not([data-theme-preview]))` dans les fichiers de thème).
 * Composant sans script : utilisable côté serveur comme côté navigateur.
 */
export function ThemePreviewScope({ theme, children, ...props }: ThemePreviewScopeProps) {
  return (
    <div {...props} data-theme={theme} data-theme-preview="">
      {children}
    </div>
  );
}
