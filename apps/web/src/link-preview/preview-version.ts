import { createHash } from "node:crypto";
import type { AppLocale } from "@rdv/i18n";

/**
 * Version du dessin des images d'aperçu (ticket 017, question 3 à l'architecte) : **à augmenter quand le dessin
 * change** (couleurs, mesures, polices ajoutées ou changées), pour que les nouveaux partages prennent le nouveau
 * dessin au lieu de l'image gardée en mémoire par les messageries. **À augmenter aussi quand la règle des
 * initiales (`initialsOf`) change** : la version ne dépend que du nom, pas des initiales qu'on en tire.
 *
 * 3 (BUG-006, 2026-12-16) : nouvelle règle des initiales (article « ال » sauté, « عبد » + mot suivant, espace dès
 * qu'une initiale est arabe).
 * 4 (BUG-006, revue + QA) : ordre des initiales d'un nom mêlé selon la première lettre (« Coach كريم » : « C » à
 * gauche), allongement « ـ » retiré.
 */
export const PREVIEW_IMAGE_DESIGN_VERSION = 4;

/** Ce dont dépend l'image d'un professionnel. */
export interface PreviewVersionInput {
  displayName: string;
  /** Thème enregistré (`CLAY`, `NIGHT_SAFFRON`, `INK`). */
  theme: string;
  /** Langue du professionnel : l'image est inversée en arabe. */
  locale: AppLocale;
}

/**
 * Version de l'adresse de l'image (`/api/apercu/{slug}/{version}`, CA2 quinquies) : 10 caractères
 * hexadécimaux du SHA-256 du nom, du thème, de la langue et de la version du dessin. Elle change avec eux ; un
 * aperçu déjà partagé garde l'ancienne adresse (limite acceptée, ADR 007). Le nom n'apparaît pas dans l'adresse.
 */
export function previewImageVersion({ displayName, theme, locale }: PreviewVersionInput): string {
  return createHash("sha256")
    .update(JSON.stringify([displayName, theme, locale, PREVIEW_IMAGE_DESIGN_VERSION]))
    .digest("hex")
    .slice(0, 10);
}
