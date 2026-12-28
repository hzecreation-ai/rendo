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
  "SUBSCRIPTION_MONTHLY_PRICE_WITHOUT_VIDEO_CENTIMES",
  "SUBSCRIPTION_YEARLY_PRICE_WITHOUT_VIDEO_CENTIMES",
  "SUBSCRIPTION_MONTHLY_PRICE_WITH_VIDEO_CENTIMES",
  "SUBSCRIPTION_YEARLY_PRICE_WITH_VIDEO_CENTIMES",
  "SUBSCRIPTION_INSTRUCTIONS_FR",
  "SUBSCRIPTION_INSTRUCTIONS_AR",
] as const;

/** Formules de l'abonnement (décision 59) : sans visio, avec visio. */
export const SUBSCRIPTION_PLANS = ["WITHOUT_VIDEO", "WITH_VIDEO"] as const;
export type SubscriptionPlan = (typeof SUBSCRIPTION_PLANS)[number];

/** Montant le plus élevé d'un prix ou d'un paiement : 100 000 DH (ADR 010, partie 7). Au-delà : illisible, refusé. */
export const MAX_SUBSCRIPTION_AMOUNT_CENTIMES = 10_000_000;

/** Prix en centimes, par formule puis par durée en mois. */
export type SubscriptionPrices<Price = number> = Readonly<
  Record<SubscriptionPlan, Readonly<Record<1 | 12, Price>>>
>;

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
  pricesCentimes: SubscriptionPrices;
  /** Consignes de paiement par langue ; elles peuvent tenir sur plusieurs lignes, séparées par `\n`. */
  instructions: Readonly<Record<Locale, string>>;
}

export interface ClosedSubscriptionSettings {
  isOpen: false;
  /** Tout ce qui manque, dans l'ordre de `SUBSCRIPTION_SETTING_NAMES`. Vide : la date n'est pas encore atteinte. */
  problems: readonly SubscriptionSettingProblem[];
  /**
   * Jour d'ouverture lu, `null` s'il manque ou est illisible : annoncé par l'administration quand il est à venir
   * (ticket 059-k). Pas une ouverture : `isOpen` seul la décide.
   */
  startsOn: CalendarDay | null;
  /** Prix lisibles, `null` pour les autres : seule l'administration les affiche avant l'ouverture (ticket 059-k). */
  pricesCentimes: SubscriptionPrices<number | null>;
}

export type SubscriptionSettings = OpenSubscriptionSettings | ClosedSubscriptionSettings;

/**
 * Les sept réglages sont présents et lisibles, que la date d'ouverture soit atteinte ou à venir (ticket 059-o, CA3) :
 * les pages qui informent sur l'abonnement sont à jour avant l'ouverture. Ce n'est pas une ouverture.
 */
export function areSubscriptionSettingsComplete(settings: SubscriptionSettings): boolean {
  return settings.isOpen || settings.problems.length === 0;
}

/** Prix en centimes : chiffres seulement (ni espace, ni virgule, ni signe), de 1 à `MAX_SUBSCRIPTION_AMOUNT_CENTIMES`. */
function parsePriceCentimes(value: string): number | null {
  if (!/^[0-9]+$/.test(value)) return null;
  const price = Number(value);
  return price > 0 && price <= MAX_SUBSCRIPTION_AMOUNT_CENTIMES ? price : null;
}

/** Texte saisi chez l'hébergeur : les fins de ligne de Windows deviennent `\n`. */
function parseInstructions(value: string): string {
  return value.replace(/\r\n?/g, "\n");
}

/**
 * Lit les sept réglages. Ouvert si tous sont présents et lisibles et si la date d'ouverture est atteinte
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
  const monthlyWithoutVideo = read("SUBSCRIPTION_MONTHLY_PRICE_WITHOUT_VIDEO_CENTIMES", parsePriceCentimes);
  const yearlyWithoutVideo = read("SUBSCRIPTION_YEARLY_PRICE_WITHOUT_VIDEO_CENTIMES", parsePriceCentimes);
  const monthlyWithVideo = read("SUBSCRIPTION_MONTHLY_PRICE_WITH_VIDEO_CENTIMES", parsePriceCentimes);
  const yearlyWithVideo = read("SUBSCRIPTION_YEARLY_PRICE_WITH_VIDEO_CENTIMES", parsePriceCentimes);
  const fr = read("SUBSCRIPTION_INSTRUCTIONS_FR", parseInstructions);
  const ar = read("SUBSCRIPTION_INSTRUCTIONS_AR", parseInstructions);

  if (
    startsOn === null ||
    monthlyWithoutVideo === null ||
    yearlyWithoutVideo === null ||
    monthlyWithVideo === null ||
    yearlyWithVideo === null ||
    fr === null ||
    ar === null ||
    startsOn > today
  ) {
    return {
      isOpen: false,
      problems,
      startsOn,
      pricesCentimes: {
        WITHOUT_VIDEO: { 1: monthlyWithoutVideo, 12: yearlyWithoutVideo },
        WITH_VIDEO: { 1: monthlyWithVideo, 12: yearlyWithVideo },
      },
    };
  }
  return {
    isOpen: true,
    startsOn,
    pricesCentimes: {
      WITHOUT_VIDEO: { 1: monthlyWithoutVideo, 12: yearlyWithoutVideo },
      WITH_VIDEO: { 1: monthlyWithVideo, 12: yearlyWithVideo },
    },
    instructions: { fr, ar },
  };
}
