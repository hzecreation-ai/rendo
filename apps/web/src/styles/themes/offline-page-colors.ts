/**
 * Couleurs de la page « hors ligne » (ticket 023 ; maquette `site-installable.md`, parties 2.1 et 7 ; ADR 009).
 * La page est écrite dans le code du service worker et s'affiche sans réseau : elle ne charge aucune feuille de
 * style du site et ne peut pas lire les variables CSS. Ses couleurs sont donc recopiées ici, une seule fois.
 *
 * Elles doivent rester égales aux jetons de l'identité du produit (`brand.css`), de l'encadré gris commun
 * (`common.css`, `--color-cancelled…`, celui de `common.offline`) et du logo (`logo.css`) : test
 * `offline-page-colors.test.ts`.
 */
export const OFFLINE_PAGE_COLORS = {
  /** `--color-bg` (brand) : crème, aussi couleur de la barre du téléphone. */
  background: "#f6f1e9",
  /** `--color-text`. */
  text: "#2a1830",
  /** `--color-text-muted`. */
  textMuted: "#5e4f63",
  /** `--color-primary` : bouton « Réessayer » et dessin. */
  primary: "#5b2a63",
  /** `--color-primary-hover`. */
  primaryHover: "#45204b",
  /** `--color-on-primary`. */
  onPrimary: "#ffffff",
  /** `--color-border` : filets de l'en-tête et entre les deux langues. */
  border: "#e3dacd",
  /** `--color-border-input` : petit cercle en pointillé du dessin. */
  borderInput: "#8e8293",
  /** `--color-disabled-bg` et `--color-disabled-text` : bouton « Nouvel essai… ». */
  disabledBackground: "#ece6ee",
  disabledText: "#6e6072",
  /** `--color-focus`. */
  focus: "#5b2a63",
  /** `--color-cancelled-bg` et `--color-cancelled` (common.css) : encadré gris « Toujours pas de connexion ». */
  noticeBackground: "#ececef",
  noticeBorder: "#4f4f5a",
  /** `--logo-mark` et `--logo-text` (logo.css). */
  logoMark: "#5b2a63",
  logoText: "#2a1830",
} as const;
