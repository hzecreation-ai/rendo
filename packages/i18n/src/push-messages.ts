import { type CalendarDateParts, calendarDateWords } from "./calendar";
import type { AppLocale } from "./locales";
import { MESSAGES } from "./messages";

/**
 * Texte des notifications envoyées au professionnel (ticket 024 ; maquette `notifications.md`, partie 2.3 ; textes
 * fixés par le PO le 2026-12-19, clés `push.*`). Le serveur écrit tout le texte : le téléphone ne calcule aucune
 * heure (architecture, partie 6.2).
 *
 * - Titre = ce qui s'est passé ; ligne = `{client} · {when}`.
 * - `{when}` = **toujours la date entière** (« mardi 22 décembre à 14 h 30 »), jamais « aujourd'hui » ni « demain »
 *   (décision du PO, S-062) : une notification peut arriver en retard ou rester des heures sur l'écran.
 * - Jamais le numéro du client, son métier ni le mode du rendez-vous (S-061) : ils ne sont même pas des entrées ici.
 */

/** Ce qu'un client vient de faire. */
export type ProPushEvent = "BOOKED" | "CONFIRMED" | "CANCELLED";

export interface ProPushText {
  title: string;
  body: string;
}

export interface ProPushVariables {
  /** Nom tapé par le client pour ce rendez-vous (`bookedName`), entier. */
  clientName: string;
  /** Date du rendez-vous dans le fuseau du professionnel (heure du Maroc). */
  date: CalendarDateParts;
  /** Heure de début, déjà écrite (« 14 h 30 » / « 14:30 »), sans mention du fuseau (décision 26). */
  time: string;
}

/** Début et fin d'isolement (FSI … PDI) : un nom latin garde son sens d'écriture dans une ligne arabe. */
const FIRST_STRONG_ISOLATE = "\u2068";
const POP_DIRECTIONAL_ISOLATE = "\u2069";

const TITLE_KEYS: Record<ProPushEvent, "booked" | "confirmed" | "cancelled"> = {
  BOOKED: "booked",
  CONFIRMED: "confirmed",
  CANCELLED: "cancelled",
};

/** Remplace les `{nom}` d'un texte ; une valeur n'est jamais relue (aucun `$` ni `{` interprété dedans). */
function fill(template: string, values: Readonly<Record<string, string>>): string {
  return template.replace(/\{(\w+)\}/g, (match: string, name: string) => values[name] ?? match);
}

/** « mardi 22 décembre à 14 h 30 » / « الثلاثاء 22 دجنبر على الساعة 14:30 ». */
export function formatPushWhen(locale: AppLocale, date: CalendarDateParts, time: string): string {
  return fill(MESSAGES[locale].push.when, { ...calendarDateWords(date, locale), time });
}

/** Titre et ligne d'une notification, dans la langue du professionnel. */
export function buildProPushText(
  locale: AppLocale,
  event: ProPushEvent,
  variables: ProPushVariables,
): ProPushText {
  const { push } = MESSAGES[locale];
  // En arabe, le nom (souvent en lettres latines) est isolé ; en français, il est recopié tel quel.
  const client =
    locale === "ar"
      ? `${FIRST_STRONG_ISOLATE}${variables.clientName}${POP_DIRECTIONAL_ISOLATE}`
      : variables.clientName;
  return {
    title: push[TITLE_KEYS[event]].title,
    body: fill(push.body, { client, when: formatPushWhen(locale, variables.date, variables.time) }),
  };
}

/** Notification d'essai affichée à l'activation, par le téléphone lui-même (`push.test.*`). */
export function buildTestPushText(locale: AppLocale): ProPushText {
  const { test } = MESSAGES[locale].push;
  return { title: test.title, body: test.body };
}
