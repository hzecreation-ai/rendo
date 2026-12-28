import { parseAgendaDate } from "../agenda/agenda-request";
import type { Locale } from "../locale/locale";
import type { CalendarDay } from "../slots/zoned-time";

/**
 * Réglages d'ouverture de l'abonnement (ticket 059-c ; ADR 010, partie 7) : date d'ouverture, prix et consignes de
 * paiement, saisis par le porteur chez l'hébergeur, les mêmes sur le site et sur la tâche planifiée.
 *
 * Seule lecture de ces réglages : le site et la tâche passent par elle. Elle reçoit les chaînes et ne lit pas
 * l'environnement elle-même. Une valeur illisible **ferme** l'abonnement, sans erreur : une faute de frappe ne doit
 * ni suspendre un professionnel ni couper le service.
 */
export const SUBSCRIPTION_SETTING_NAMES = [
  "SUBSCRIPTION_STARTS_ON",
  "SUBSCRIPTION_MONTHLY_PRICE_CENTIMES",
  "SUBSCRIPTION_YEARLY_PRICE_CENTIMES",
  "SUBSCRIPTION_INSTRUCTIONS_FR",
  "SUBSCRIPTION_INSTRUCTIONS_AR",
] as const;

export type SubscriptionSettingName = (typeof SUBSCRIPTION_SETTING_NAMES)[number];

/** Réglage qui empêche l'ouverture : absent (ou vide), ou illisible. Jamais sa valeur. */
export interface SubscriptionSettingProblem {
  setting: SubscriptionSettingName;
  problem: "MISSING" | "UNREADABLE";
}

export interface OpenSubscriptionSettings {
  isOpen: true;
  /** Jour de l'ouverture, au calendrier marocain. */
  startsOn: CalendarDay;
  monthlyPriceCentimes: number;
  yearlyPriceCentimes: number;
  /** Consignes de paiement par langue ; elles peuvent tenir sur plusieurs lignes, séparées par `\n`. */
  instructions: Readonly<Record<Locale, string>>;
}

export interface ClosedSubscriptionSettings {
  isOpen: false;
  /** Tout ce qui manque, dans l'ordre de `SUBSCRIPTION_SETTING_NAMES`. Vide : la date n'est pas encore atteinte. */
  problems: readonly SubscriptionSettingProblem[];
}

export type SubscriptionSettings = OpenSubscriptionSettings | ClosedSubscriptionSettings;

/** Prix en centimes : chiffres seulement (ni espace, ni virgule, ni signe), supérieur à 0. */
function parsePriceCentimes(value: string): number | null {
  if (!/^[0-9]+$/.test(value)) return null;
  const price = Number(value);
  return Number.isSafeInteger(price) && price > 0 ? price : null;
}

/** Texte saisi chez l'hébergeur : les fins de ligne de Windows deviennent `\n`. */
function parseInstructions(value: string): string {
  return value.replace(/\r\n?/g, "\n");
}

/**
 * Lit les cinq réglages. Ouvert si tous sont présents et lisibles et si la date d'ouverture est atteinte
 * (`today` compris). Les espaces autour d'une valeur sont ignorés.
 *
 * @param today jour courant au Maroc, fourni par l'appelant.
 */
export function readSubscriptionSettings(
  environment: Readonly<Record<string, string | undefined>>,
  today: CalendarDay,
): SubscriptionSettings {
  const problems: SubscriptionSettingProblem[] = [];
  function read<T>(setting: SubscriptionSettingName, parse: (value: string) => T | null): T | null {
    const value = environment[setting]?.trim() ?? "";
    const parsed = value === "" ? null : parse(value);
    if (parsed === null) problems.push({ setting, problem: value === "" ? "MISSING" : "UNREADABLE" });
    return parsed;
  }

  const startsOn = read("SUBSCRIPTION_STARTS_ON", parseAgendaDate);
  const monthlyPriceCentimes = read("SUBSCRIPTION_MONTHLY_PRICE_CENTIMES", parsePriceCentimes);
  const yearlyPriceCentimes = read("SUBSCRIPTION_YEARLY_PRICE_CENTIMES", parsePriceCentimes);
  const fr = read("SUBSCRIPTION_INSTRUCTIONS_FR", parseInstructions);
  const ar = read("SUBSCRIPTION_INSTRUCTIONS_AR", parseInstructions);

  if (
    startsOn === null ||
    monthlyPriceCentimes === null ||
    yearlyPriceCentimes === null ||
    fr === null ||
    ar === null ||
    startsOn > today
  ) {
    return { isOpen: false, problems };
  }
  return { isOpen: true, startsOn, monthlyPriceCentimes, yearlyPriceCentimes, instructions: { fr, ar } };
}
