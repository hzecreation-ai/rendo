import {
  DEFAULT_PROFESSIONAL_TIME_ZONE,
  type SubscriptionSettings,
  getCalendarDay,
  readSubscriptionSettings,
} from "@rdv/domain";

type Environment = Readonly<Record<string, string | undefined>>;

/** Réglages illisibles déjà signalés : une seule ligne au journal par réglage et par processus. */
const reportedSettings = new Set<string>();

/**
 * Réglages de l'abonnement vus du site (ticket 059-c ; ADR 010, partie 7), lus à chaque requête. La règle est celle
 * de `@rdv/domain`, la même que pour la tâche planifiée (`apps/jobs/src/subscription-config.ts`) ; le jour est celui
 * du Maroc. Une valeur illisible laisse l'abonnement fermé et se voit au journal, **par son nom seulement**. Un
 * réglage absent n'écrit rien : c'est l'état normal avant l'ouverture, et l'administration le nomme.
 */
export function readSubscriptionConfig(
  environment: Environment = process.env,
  now: Date = new Date(),
  warn: (message: string) => void = console.warn,
): SubscriptionSettings {
  const settings = readSubscriptionSettings(environment, getCalendarDay(now, DEFAULT_PROFESSIONAL_TIME_ZONE));
  if (settings.isOpen) return settings;
  for (const { setting, problem } of settings.problems) {
    if (problem !== "UNREADABLE" || reportedSettings.has(setting)) continue;
    reportedSettings.add(setting);
    warn(`Réglage ${setting} illisible : l'abonnement reste fermé.`);
  }
  return settings;
}
