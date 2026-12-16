import { DAY_MS, type CalendarDay, getCalendarDay, zonedWallTimeToInstant } from "../slots/zoned-time";

// Jour du calendrier d'un instant dans un fuseau : l'agenda en a besoin hors du paquet (aujourd'hui, jour d'un
// rendez-vous, ADR 008, point 4).
export { getCalendarDay, type CalendarDay };

/**
 * Agenda du professionnel (écran P5, ticket 016 ; ADR 008) : quel affichage et quel jour montrer, et adresse de
 * chaque lien de l'agenda. Fonctions pures, appelées par le serveur (premier rendu, route de l'agenda) comme par
 * le navigateur (liens après une navigation) : une seule règle des deux côtés.
 */

/** Les trois affichages de l'agenda (décision 40), dans l'ordre du sélecteur. */
export const AGENDA_VIEWS = ["day", "week", "month"] as const;

export type AgendaView = (typeof AGENDA_VIEWS)[number];

/** Adresse de l'agenda (accueil de l'espace du professionnel). */
export const AGENDA_PATH = "/pro";

/** Années acceptées dans `?date=` (ADR 008, point 3) : au-delà, la date est ignorée. */
const FIRST_AGENDA_YEAR = 2020;
const LAST_AGENDA_YEAR = 2099;

const ISO_DAY_PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/;

export function isAgendaView(value: unknown): value is AgendaView {
  return typeof value === "string" && (AGENDA_VIEWS as readonly string[]).includes(value);
}

/**
 * Lit `?date=AAAA-MM-JJ` : une vraie date du calendrier (pas de 31 février), années 2020 à 2099. Rend le jour, ou
 * `null` (paramètre absent, mal formé, hors des années permises) : l'agenda montre alors aujourd'hui, sans erreur.
 */
export function parseAgendaDate(value: unknown): CalendarDay | null {
  if (typeof value !== "string") return null;
  const match = ISO_DAY_PATTERN.exec(value);
  if (!match) return null;
  const [year, month, day] = [Number(match[1]), Number(match[2]), Number(match[3])];
  if (year < FIRST_AGENDA_YEAR || year > LAST_AGENDA_YEAR) return null;
  const candidate = Date.UTC(year, month - 1, day);
  const check = new Date(candidate);
  if (check.getUTCMonth() !== month - 1 || check.getUTCDate() !== day) return null;
  return candidate;
}

/** Jour du calendrier écrit `AAAA-MM-JJ` (adresse, échanges entre le serveur et le navigateur). */
export function formatAgendaDate(day: CalendarDay): string {
  return new Date(day).toISOString().slice(0, 10);
}

export interface AgendaRequestInput {
  /** `?view=` de l'adresse (n'importe quelle valeur). */
  viewParam: unknown;
  /** `?date=` de l'adresse (n'importe quelle valeur). */
  dateParam: unknown;
  /** Valeur du cookie `agendaView` (choix fait au sélecteur sur cet appareil), ou rien. */
  storedView: unknown;
  /** Téléphone (classe d'appareil lue par le serveur dans les en-têtes, ADR 008, point 1). */
  isMobileDevice: boolean;
  /** Interrupteur `AGENDA_VIEWS_VISIBLE` : faux, l'agenda est toujours en « Jour ». */
  viewsVisible: boolean;
  /** Aujourd'hui, dans le fuseau du professionnel. */
  today: CalendarDay;
}

export interface AgendaRequest {
  view: AgendaView;
  /** Jour regardé : celui de l'adresse s'il est valide, sinon aujourd'hui. */
  day: CalendarDay;
}

/**
 * Affichage et jour à montrer (S-034 ; ADR 008, point 1). Interrupteur éteint : toujours « Jour », `view` et cookie
 * ignorés. Allumé : `view` valide de l'adresse, sinon le choix retenu sur cet appareil, sinon « Jour » sur téléphone
 * et « Semaine » ailleurs. Le jour : celui de l'adresse, sinon aujourd'hui (jamais le dernier jour regardé).
 */
export function resolveAgendaRequest(input: AgendaRequestInput): AgendaRequest {
  const day = parseAgendaDate(input.dateParam) ?? input.today;
  if (!input.viewsVisible) return { view: "day", day };
  if (isAgendaView(input.viewParam)) return { view: input.viewParam, day };
  if (isAgendaView(input.storedView)) return { view: input.storedView, day };
  return { view: input.isMobileDevice ? "day" : "week", day };
}

/**
 * Adresse d'un lien de l'agenda (flèches, « Aujourd'hui », « Voir ce jour », sélecteur ; ADR 008, point 3), seule
 * fonction qui les écrit. Interrupteur éteint : `/pro?date=…` ; allumé : `/pro?view=…&date=…`. Sans jour
 * (« Aujourd'hui ») : pas de date, pour qu'un rechargement le lendemain montre le nouveau jour.
 */
export function buildAgendaHref(input: {
  view: AgendaView;
  day: CalendarDay | null;
  viewsVisible: boolean;
}): string {
  const params = new URLSearchParams();
  if (input.viewsVisible) params.set("view", input.view);
  if (input.day !== null) params.set("date", formatAgendaDate(input.day));
  const query = params.toString();
  return query ? `${AGENDA_PATH}?${query}` : AGENDA_PATH;
}

/**
 * Période suivante (`step` = 1) ou précédente (`step` = -1) : un jour, une semaine, un mois (le même numéro de
 * jour, ramené au dernier jour du mois s'il n'existe pas : 31 janvier → 28 février).
 */
export function shiftAgendaDay(view: AgendaView, day: CalendarDay, step: 1 | -1): CalendarDay {
  if (view === "day") return day + step * DAY_MS;
  if (view === "week") return day + step * 7 * DAY_MS;
  const date = new Date(day);
  const targetMonth = date.getUTCMonth() + step;
  const lastDayOfTarget = new Date(Date.UTC(date.getUTCFullYear(), targetMonth + 1, 0)).getUTCDate();
  return Date.UTC(date.getUTCFullYear(), targetMonth, Math.min(date.getUTCDate(), lastDayOfTarget));
}

/**
 * Jours couverts par la période qui contient `day` : `[first, end)` en jours du calendrier. Jour : ce jour ;
 * semaine : du lundi au dimanche (S-035) ; mois : du 1er au 1er du mois suivant.
 */
export function getAgendaPeriod(
  view: AgendaView,
  day: CalendarDay,
): { first: CalendarDay; end: CalendarDay } {
  if (view === "day") return { first: day, end: day + DAY_MS };
  if (view === "week") {
    const daysSinceMonday = (new Date(day).getUTCDay() + 6) % 7;
    const first = day - daysSinceMonday * DAY_MS;
    return { first, end: first + 7 * DAY_MS };
  }
  const date = new Date(day);
  return {
    first: Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), 1),
    end: Date.UTC(date.getUTCFullYear(), date.getUTCMonth() + 1, 1),
  };
}

/**
 * Instants de début et de fin (exclue) de la période qui contient `day`, dans le fuseau du professionnel (ADR 006 et
 * 008) : de minuit local du premier jour à minuit local du lendemain du dernier. Filtre sur l'heure de début.
 */
export function getAgendaInstantRange(
  view: AgendaView,
  day: CalendarDay,
  timeZone: string,
): { from: Date; to: Date } {
  const { first, end } = getAgendaPeriod(view, day);
  return { from: zonedWallTimeToInstant(first, 0, timeZone), to: zonedWallTimeToInstant(end, 0, timeZone) };
}
