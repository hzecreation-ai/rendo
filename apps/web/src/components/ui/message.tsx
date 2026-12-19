import type { ReactNode, Ref } from "react";
import { AlertIcon, InfoIcon, OfflineIcon, SuccessIcon } from "./icons";

export type MessageVariant = "info" | "success" | "error" | "offline";

const VARIANTS: Record<
  MessageVariant,
  { boxClasses: string; iconClasses: string; role: "status" | "alert" | undefined; Icon: typeof InfoIcon }
> = {
  // Une précision : fond doux du thème, trait et icône de la couleur de marque.
  info: {
    boxClasses: "border-primary-text bg-primary-soft",
    iconClasses: "text-primary-text",
    role: undefined,
    Icon: InfoIcon,
  },
  // Après une action réussie : annoncé poliment par le lecteur d'écran.
  success: {
    boxClasses: "border-success bg-success-bg",
    iconClasses: "text-success",
    role: "status",
    Icon: SuccessIcon,
  },
  // Échec d'une action : annoncé tout de suite par le lecteur d'écran.
  error: {
    boxClasses: "border-danger bg-danger-bg",
    iconClasses: "text-danger",
    role: "alert",
    Icon: AlertIcon,
  },
  // Hors ligne (maquette P1, état 3h) : gris neutre, annoncé poliment ; disparaît au retour du réseau.
  offline: {
    boxClasses: "border-cancelled bg-cancelled-bg",
    iconClasses: "text-cancelled",
    role: "status",
    Icon: OfflineIcon,
  },
};

/**
 * Message encadré (maquette « Éléments de base », partie 4) : trait de 4 px au début (à droite en arabe),
 * icône, et texte de la couleur normale, plus lisible qu'un texte coloré. La couleur n'est jamais seule :
 * l'icône et les mots portent le sens.
 */
export function Message({
  variant,
  children,
  ref,
  role: roleOverride,
  Icon: IconOverride,
}: {
  variant: MessageVariant;
  children: ReactNode;
  /** Annonce imposée (par ex. `alert` pour un encadré d’information lu dès l'arrivée, ticket 014, R2). */
  role?: "status" | "alert";
  /** Pour donner le focus au message (ticket 014 : « créneau pris », lu dès l'arrivée) ; le rend focalisable. */
  ref?: Ref<HTMLDivElement>;
  /** Icône imposée (par ex. la cloche barrée des notifications bloquées, ticket 024) ; sinon celle du genre. */
  Icon?: typeof InfoIcon;
}) {
  const { boxClasses, iconClasses, role, Icon: variantIcon } = VARIANTS[variant];
  const Icon = IconOverride ?? variantIcon;
  return (
    <div
      ref={ref}
      tabIndex={ref ? -1 : undefined}
      role={roleOverride ?? role}
      className={`flex items-start gap-2.5 rounded-lg border-s-4 px-3.5 py-3 text-message text-text ${boxClasses}`}
    >
      <Icon className={`mt-[0.15em] ${iconClasses}`} />
      <div className="min-w-0">{children}</div>
    </div>
  );
}
