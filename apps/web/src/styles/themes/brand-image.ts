/**
 * Couleurs de l'image d'aperçu du lien du produit (ticket 033, CA6 ; docs/design/logo.md : « logo crème sur
 * fond prune »). L'image est dessinée au moment de la construction, sans feuille de style : elle ne peut pas
 * lire les variables CSS. Doivent rester égales à `--color-primary` et `--color-bg` de `brand.css`
 * (test `brand-image.test.ts`).
 */
export const BRAND_PREVIEW_COLORS = {
  background: "#5b2a63",
  mark: "#f6f1e9",
} as const;
