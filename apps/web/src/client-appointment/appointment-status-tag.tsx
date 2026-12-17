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

export function AppointmentStatusTag({ tag, label }: { tag: ClientAppointmentTag; label: string }) {
  const { classes, Icon } = TAG_STYLES[tag];
  return (
    <p>
      <span
        data-status={tag}
        className={`inline-flex items-center gap-1 rounded-tag px-2.5 py-0.5 text-small leading-normal font-semibold ${classes}`}
      >
        <Icon className="size-[1.1em] shrink-0 stroke-2 @max-[20em]:hidden" />
        {label}
      </span>
    </p>
  );
}
