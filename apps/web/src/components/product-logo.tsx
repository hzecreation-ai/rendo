import type { AppLocale } from "@rdv/i18n";
import { LogoSymbol } from "../landing/logo-symbol";
import { ProductWordmark } from "./product-wordmark";

/**
 * Logo complet de Rendo : symbole « jour entouré » suivi du nom (docs/design/logo.md, décision 29). Un seul
 * composant pour tout le site : page de présentation, pages communes et espace du professionnel (BUG-005).
 *
 * Toujours dans ses propres couleurs (`styles/themes/logo.css` : `--logo-mark`, `--logo-text`), jamais celles d'un
 * thème : il est posé tel quel sur le fond du thème du professionnel. Il n'utilise aucune police : le nom est dessiné
 * en tracés (`ProductWordmark`, ADR 007, complément du 2026-12-16). La taille suit celle du texte autour (`em`) : le
 * symbole fait 1,6 fois la taille du texte, jamais moins de 24 px.
 *
 * Le nom reste lisible par la machine (texte caché à l'écran, clé `product.name`) : utile là où le logo n'est pas un
 * lien (en-tête de la mise en route). Un lien autour garde son propre nom accessible (vers l'accueil ou vers
 * l'agenda). Le symbole et le dessin du nom sont cachés au lecteur d'écran ; en arabe le symbole est au début de la
 * ligne, donc à droite, et rien n'est retourné.
 *
 * `name` : la clé `product.name` (« Rendo », « روندو ») ; `locale` : la langue de la page (variante du dessin).
 */
export function ProductLogo({
  name,
  locale,
  className,
}: {
  name: string;
  locale: AppLocale;
  className?: string;
}) {
  return (
    <span className={`product-logo inline-flex items-center gap-[0.55em] ${className ?? ""}`}>
      <LogoSymbol
        data-logo-mark=""
        className="product-logo-mark size-[1.6em] min-h-[24px] min-w-[24px] flex-none"
      />
      <ProductWordmark locale={locale} className="flex-none" />
      <span className="sr-only">{name}</span>
    </span>
  );
}
