/**
 * Couleurs de l'image d'aperçu générique du produit (ticket 017, CA3, qui remplace le dessin du ticket 033 ;
 * maquette `apercu-du-lien.md`, partie 5 « Générique ») : fond crème, symbole prune, nom « Rendo » encre,
 * « rendo.ma » en gris. L'image est dessinée sans feuille de style : elle ne peut pas lire les variables CSS.
 * Doivent rester égales à `--color-bg`, `--color-primary`, `--color-text` et `--color-text-muted` de
 * `brand.css` (test `brand-image.test.ts`).
 */
export const BRAND_PREVIEW_COLORS = {
  background: "#f6f1e9",
  mark: "#5b2a63",
  name: "#2a1830",
  siteText: "#5e4f63",
} as const;
