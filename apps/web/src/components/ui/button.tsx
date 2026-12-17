import type { ButtonHTMLAttributes, Ref } from "react";

/**
 * `cancel` : « Annuler le rendez-vous », contour framboise, jamais plein (`themes.md`, partie 4) ;
 * `danger` : « Oui, annuler », framboise plein, seul à l'étape de confirmation (écran C4, ticket 021-e).
 */
export type ButtonVariant = "primary" | "secondary" | "cancel" | "danger";

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  /**
   * `primary` : l'unique action principale de l'écran ; `secondary` : action d'appoint ; `cancel` : annuler un
   * rendez-vous, à contour framboise, jamais plein (themes.md, partie 4 ; ticket 018) ; `danger` : la confirmation
   * de cette annulation, framboise plein, le seul bouton plein de ce genre.
   */
  variant?: ButtonVariant;
  /** Envoi en cours : le libellé dit ce qui se passe, un second appui ne fait rien. */
  isLoading?: boolean;
  /** Libellé pendant l'envoi (« Enregistrement… »), déjà traduit. */
  loadingLabel?: string;
  /** Pleine largeur (bouton principal en bas d'un écran de téléphone). */
  isBlock?: boolean;
  /** Accès au bouton (pour y placer le focus). */
  ref?: Ref<HTMLButtonElement>;
}

const VARIANT_CLASSES: Record<ButtonVariant, string> = {
  primary: "border-transparent bg-primary text-on-primary hover:bg-primary-hover",
  secondary: "border-border-input bg-surface text-text hover:border-primary hover:bg-primary-soft",
  cancel: "border-danger bg-surface text-danger hover:bg-danger-bg",
  danger: "border-transparent bg-danger text-on-danger hover:bg-danger-hover",
};

const BASE_CLASSES =
  "min-h-13 items-center justify-center gap-2 rounded-button border-2 px-[clamp(0.75rem,5vw,1.5rem)] py-2 " +
  "max-w-full [overflow-wrap:anywhere] " +
  "text-center font-semibold leading-tight cursor-pointer " +
  "disabled:cursor-not-allowed disabled:border-transparent disabled:bg-disabled-bg disabled:text-disabled-text " +
  "aria-busy:cursor-progress";

/**
 * Classes du bouton de base, pour un lien qui en a l'allure (« Partager sur WhatsApp », écran P4, ticket 011 :
 * un lien, car il ouvre WhatsApp).
 */
export function buttonClassName({
  variant = "primary",
  isBlock = false,
}: { variant?: ButtonVariant; isBlock?: boolean } = {}): string {
  return [BASE_CLASSES, isBlock ? "flex w-full" : "inline-flex", VARIANT_CLASSES[variant]].join(" ");
}

/**
 * Bouton de base (ticket 007 ; maquette « Éléments de base », partie 4) : 52 px de haut au moins,
 * couleurs du thème seulement. Utilisable dans un composant serveur ou client.
 * En cours d'envoi, le bouton devient un simple `type="button"` sans action : un second appui ne renvoie rien,
 * sans JavaScript ; il reste atteignable au clavier et annoncé « occupé » (`aria-busy`).
 */
export function Button({
  variant = "primary",
  isLoading = false,
  loadingLabel,
  isBlock = false,
  type = "button",
  className,
  onClick,
  children,
  ...props
}: ButtonProps) {
  return (
    <button
      {...props}
      type={isLoading ? "button" : type}
      onClick={isLoading ? undefined : onClick}
      aria-busy={isLoading || undefined}
      aria-disabled={isLoading || props["aria-disabled"] || undefined}
      className={`${buttonClassName({ variant, isBlock })} ${className ?? ""}`}
    >
      {isLoading ? (
        <>
          <Spinner />
          {loadingLabel ?? children}
        </>
      ) : (
        children
      )}
    </button>
  );
}

/** Rond qui tourne pendant un envoi ; immobile si le téléphone demande moins d'animations. */
export function Spinner() {
  return (
    <span
      aria-hidden="true"
      className="inline-block size-[1.1em] shrink-0 rounded-full border-2 border-current border-e-transparent motion-safe:animate-spin"
    />
  );
}
