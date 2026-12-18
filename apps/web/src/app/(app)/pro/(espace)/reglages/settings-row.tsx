import { ProgressLink } from "../../../../../navigation/progress-link";
import type { ComponentType, ReactNode, SVGProps } from "react";
import { NextIcon } from "../../../../../components/ui/icons";

/*
 * Ligne de réglage (ticket 020 ; maquette P9, critère 7) : icône au début, libellé, valeur actuelle dessous, flèche
 * au bout. Les lignes des tickets suivants (Votre compte 034, Thème 032-z, Notifications 024, Connexion par
 * WhatsApp 040-c, Confidentialité 037) prennent ce composant, sans changer la mise en page.
 *
 * Largeurs mesurées sur la liste (`@container/settings`, posé par l'écran) : sous 20 em (police à 200 %, 320 px),
 * les icônes du début et la flèche du bout disparaissent (toute la ligne reste un lien) et les marges se resserrent :
 * les mots gardent la place de tenir entiers, les textes passent sur plusieurs lignes.
 */

/** Classes communes d'une ligne (lien ou bouton) : 64 px de haut au moins, toute la ligne se touche. */
export const SETTINGS_ROW_CLASSES =
  "flex min-h-16 w-full items-center gap-4 px-4.5 py-3 text-start text-text hover:bg-primary-soft " +
  "focus-visible:-outline-offset-4 @max-[20em]/settings:gap-2 @max-[20em]/settings:px-3";

/** Icône du début, décorative, masquée quand la place manque. */
export const SETTINGS_ROW_ICON_CLASSES = "@max-[20em]/settings:hidden";

/** Valeur ou précision sous le libellé. */
export const SETTINGS_ROW_VALUE_CLASSES =
  "text-message text-text-muted hyphens-auto [overflow-wrap:anywhere]";

export interface SettingsRowProps {
  href: string;
  Icon: ComponentType<SVGProps<SVGSVGElement>>;
  label: string;
  /** Valeur actuelle (« Jours, heures… », adresse du lien), lue avec le libellé. */
  value?: ReactNode;
}

/** Ligne qui ouvre un sous-écran des Réglages. */
export function SettingsRow({ href, Icon, label, value }: SettingsRowProps) {
  return (
    <ProgressLink href={href} className={SETTINGS_ROW_CLASSES}>
      <Icon className={`text-primary-text ${SETTINGS_ROW_ICON_CLASSES}`} />
      <SettingsRowText label={label} value={value} />
      <NextIcon className="text-text-muted rtl:-scale-x-100 @max-[20em]/settings:hidden" />
    </ProgressLink>
  );
}

/** Libellé et valeur d'une ligne. */
export function SettingsRowText({ label, value }: { label: string; value?: ReactNode }) {
  return (
    <span className="flex min-w-0 flex-1 flex-col">
      <span className="font-semibold hyphens-auto [overflow-wrap:anywhere]">{label}</span>
      {value ? <span className={SETTINGS_ROW_VALUE_CLASSES}>{value}</span> : null}
    </span>
  );
}

/** Liste encadrée d'un groupe de lignes, séparées par un trait. */
export function SettingsList({ children }: { children: ReactNode }) {
  return (
    <ul className="divide-y divide-border overflow-hidden rounded-card border border-border bg-surface shadow-card">
      {children}
    </ul>
  );
}

/** Groupe de lignes avec son titre (`h2`). */
export function SettingsGroup({ id, title, children }: { id: string; title: string; children: ReactNode }) {
  return (
    <section aria-labelledby={id} className="flex flex-col gap-2">
      <h2 id={id} className="px-1 text-message font-semibold text-text-muted">
        {title}
      </h2>
      <SettingsList>{children}</SettingsList>
    </section>
  );
}
