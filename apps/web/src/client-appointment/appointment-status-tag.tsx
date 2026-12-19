import type { ComponentType, SVGProps } from "react";
import { CheckIcon, ClockIcon, CrossIcon, DotsIcon } from "../components/ui/icons";
import type { ClientAppointmentTag } from "./client-appointment-view";

/**
 * Étiquette de statut de la carte de C4 (ticket 021-e ; maquette, partie 7) : mêmes couleurs communes que l'agenda
 * (ambre « Réservé », vert « Confirmé », gris « Annulé » et « Passé »), toujours avec le mot et une icône : rien ne
 * dépend de la couleur seule. Lue comme du texte par le lecteur d'écran.
 */
const TAG_STYLES: Record<
  ClientAppointmentTag,
  { classes: string; Icon: ComponentType<SVGProps<SVGSVGElement>> }
> = {
  booked: { classes: "bg-pending-bg text-pending", Icon: DotsIcon },
  confirmed: { classes: "bg-success-bg text-success", Icon: CheckIcon },
  cancelled: { classes: "bg-cancelled-bg text-cancelled", Icon: CrossIcon },
  past: { classes: "bg-cancelled-bg text-cancelled", Icon: ClockIcon },
};

/** Classes communes des étiquettes (statut, « Visio ouverte » de C7). */
export const TAG_BASE_CLASSES =
  "inline-flex items-center gap-1 rounded-tag px-2.5 py-0.5 text-small leading-normal font-semibold";

/**
 * L'étiquette seule, sans paragraphe autour : aussi sur chaque ligne de C7 « Mes rendez-vous » (ticket 027-b, mêmes
 * mots et mêmes couleurs que C4). `iconClassName` : quand masquer l'icône (très grande police).
 */
export function AppointmentStatusBadge({
  tag,
  label,
  iconClassName = "@max-[20em]:hidden",
}: {
  tag: ClientAppointmentTag;
  label: string;
  iconClassName?: string;
}) {
  const { classes, Icon } = TAG_STYLES[tag];
  return (
    <span data-status={tag} className={`${TAG_BASE_CLASSES} ${classes}`}>
      <Icon className={`size-[1.1em] shrink-0 stroke-2 ${iconClassName}`} />
      {label}
    </span>
  );
}

export function AppointmentStatusTag({ tag, label }: { tag: ClientAppointmentTag; label: string }) {
  return (
    <p>
      <AppointmentStatusBadge tag={tag} label={label} />
    </p>
  );
}
