import { LogoSymbol } from "../landing/logo-symbol";

/**
 * Logo complet de Rendo : symbole « jour entouré » suivi du nom (docs/design/logo.md, décision 29). Un seul
 * composant pour tout le site : page de présentation, pages communes et espace du professionnel (BUG-005).
 *
 * Toujours dans ses propres couleurs et polices (`styles/themes/logo.css` : `--logo-mark`, `--logo-text`, Fraunces
 * ou Noto Naskh Arabic selon la langue), jamais celles d'un thème : il est posé tel quel sur le fond du thème du
 * professionnel. La taille suit celle du texte autour (`em`) : le symbole fait 1,6 fois la hauteur du texte, jamais
 * moins de 24 px ; le nom ne passe jamais à la ligne.
 *
 * Ni lien ni nom accessible ici : l'élément qui l'entoure s'en charge (lien vers l'accueil ou vers l'agenda, simple
 * texte dans la mise en route). Le symbole est caché au lecteur d'écran ; en arabe il est au début de la ligne,
 * donc à droite, et n'est jamais retourné.
 *
 * `name` : la clé `product.name` (« Rendo », « روندو »).
 */
export function ProductLogo({ name, className }: { name: string; className?: string }) {
  return (
    <span className={`product-logo inline-flex items-center gap-[0.55em] ${className ?? ""}`}>
      <LogoSymbol
        data-logo-mark=""
        className="product-logo-mark size-[1.6em] min-h-[24px] min-w-[24px] flex-none"
      />
      <span data-logo-name="" className="whitespace-nowrap">
        {name}
      </span>
    </span>
  );
}
