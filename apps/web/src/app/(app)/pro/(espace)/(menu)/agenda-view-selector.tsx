import type { AgendaView } from "@rdv/domain";
import type { MouseEventHandler } from "react";

export interface AgendaViewItem {
  view: AgendaView;
  label: string;
  /** Route qui retient le choix puis rouvre l'agenda (sans JavaScript, ADR 008, point 2). */
  href: string;
  /** Avec JavaScript : choix retenu par l'action serveur, période chargée sans recharger. */
  onClick: MouseEventHandler<HTMLAnchorElement>;
}

/**
 * Sélecteur Jour / Semaine / Mois (maquette P5, parties 2.1 et 7 ; ADR 008, point 2). Construit au ticket 016-a,
 * rendu quand l'interrupteur `AGENDA_VIEWS_VISIBLE` est allumé (par défaut depuis le 016-c). Trois vrais liens `<a>`,
 * jamais `<Link>` : un préchargement poserait le cookie sans clic. L'affichage en cours porte `aria-current="true"`
 * et l'allure de l'entrée active du menu (fond doux, contour, gras), pas celle d'un bouton plein.
 */
export function AgendaViewSelector({
  label,
  current,
  items,
  className,
}: {
  label: string;
  current: AgendaView;
  items: AgendaViewItem[];
  className?: string;
}) {
  return (
    <nav aria-label={label} className={className}>
      <ul className="flex flex-wrap gap-0.5 rounded-slot border-[1.5px] border-border-input bg-surface p-0.5">
        {items.map((item) => (
          <li key={item.view} className="flex flex-auto">
            <a
              href={item.href}
              onClick={item.onClick}
              aria-current={item.view === current ? "true" : undefined}
              className="inline-flex min-h-12 flex-1 items-center justify-center rounded-slot px-4 text-center leading-tight text-text aria-[current=true]:bg-primary-soft aria-[current=true]:font-semibold aria-[current=true]:text-primary-text aria-[current=true]:shadow-[inset_0_0_0_2px_var(--color-primary-text)]"
            >
              {item.label}
            </a>
          </li>
        ))}
      </ul>
    </nav>
  );
}
