import { formatAgendaDay } from "../agenda/agenda-appointments";
import { getAgendaInstantRange } from "../agenda/agenda-request";
import type { Locale } from "../locale/locale";
import { type CalendarDay, DAY_MS, getCalendarDay } from "../slots/zoned-time";
import { toWesternDigits } from "../text/western-digits";

/**
 * Écrans P7 « Vos clients » et P8 « Fiche d'un client » (ticket 019 ; maquettes `p7-clients.md` et
 * `p8-fiche-client.md`). Règles des nombres fixées par le PO le 2026-12-18 (S-057) :
 * - période = mois civil à l'heure du professionnel (heure du Maroc) ; « depuis le début » sans borne ;
 * - grand nombre = rendez-vous **non annulés** dont le début tombe dans la période, passés et à venir ;
 * - « à venir » = début après maintenant ; « passé » = non annulé déjà commencé (`COMPLETED` calculé) ;
 * - annulés (par le client ou par le professionnel) comptés à part, rattachés au mois de leur début.
 * `NO_SHOW` n'est jamais produit en V1 : il compte comme un rendez-vous non annulé, sans jamais être montré.
 * Fonctions pures.
 */

/** Rendez-vous comptés sur une période. */
export interface PeriodTotals {
  /** Non annulés dont le début tombe dans la période (grand nombre). */
  count: number;
  /** Parmi eux, ceux qui commencent après maintenant. */
  upcoming: number;
  /** Annulés dont le début tombe dans la période (à part). */
  cancelled: number;
}

/** Trois cases de « Vos rendez-vous » (P7). */
export interface ClientTotals {
  thisMonth: PeriodTotals;
  lastMonth: PeriodTotals;
  allTime: PeriodTotals;
}

/** Bornes `[from, to)` d'une période, en instants. */
export interface InstantPeriod {
  from: Date;
  to: Date;
}

/**
 * Mois en cours et mois dernier, de minuit local du 1er à minuit local du 1er du mois suivant, dans le fuseau du
 * professionnel (ADR 006 et 008 : jamais `AT TIME ZONE` en SQL).
 */
export function getMonthPeriods(
  now: Date,
  timeZone: string,
): { thisMonth: InstantPeriod; lastMonth: InstantPeriod } {
  const today = getCalendarDay(now, timeZone);
  const date = new Date(today);
  const firstOfMonth = Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), 1);
  return {
    thisMonth: getAgendaInstantRange("month", today, timeZone),
    lastMonth: getAgendaInstantRange("month", firstOfMonth - DAY_MS, timeZone),
  };
}

/** Un client de la liste P7, avec ce que la requête a compté sur ses rendez-vous. */
export interface ClientActivity {
  id: string;
  displayName: string;
  phoneE164: string;
  /** Rendez-vous non annulés, depuis le début. */
  activeCount: number;
  /** Rendez-vous annulés, depuis le début. */
  cancelledCount: number;
  /** Début du premier rendez-vous non annulé qui commence après maintenant. */
  nextStartsAt: Date | null;
  /** Début du dernier rendez-vous non annulé déjà commencé. */
  lastStartedAt: Date | null;
  /** Début du dernier rendez-vous annulé, à venir ou non (ordre de la liste). */
  lastCancelledStartsAt: Date | null;
  /** Début du dernier rendez-vous annulé déjà commencé (ligne « Dernier » ; ticket 047). */
  lastPastCancelledStartsAt: Date | null;
}

/**
 * Ce que la ligne d'un client montre (décision du PO du 2026-12-18, précisée au ticket 047) : « Prochain » s'il a un
 * rendez-vous non annulé à venir ; sinon « Dernier » (dernier non annulé déjà commencé, à défaut le dernier annulé
 * **déjà commencé**) ; rien s'il n'a aucun rendez-vous, ou que des annulés à venir : « Dernier » ne montre jamais une
 * date à venir.
 */
export type ClientLineMoment = { kind: "next"; at: Date } | { kind: "last"; at: Date } | null;

export function clientLineMomentOf(client: ClientActivity): ClientLineMoment {
  if (client.nextStartsAt) return { kind: "next", at: client.nextStartsAt };
  const last = client.lastStartedAt ?? client.lastPastCancelledStartsAt;
  return last ? { kind: "last", at: last } : null;
}

/** Vrai si le client n'a que des rendez-vous annulés (étiquette grise `proClients.cancelledOnly`). */
export function isCancelledOnlyClient(client: ClientActivity): boolean {
  return client.activeCount === 0 && client.cancelledCount > 0;
}

function compareText(a: string, b: string): number {
  return a < b ? -1 : a > b ? 1 : 0;
}

/**
 * Ordre de la liste P7 (CA4 de la maquette) : les clients qui ont un rendez-vous à venir d'abord, le plus proche en
 * premier ; puis les autres, du dernier rendez-vous le plus récent au plus ancien ; puis ceux sans aucun rendez-vous.
 * À égalité : nom, puis identifiant (comparaison de chaînes simple, indépendante de la langue : ordre toujours le
 * même d'un chargement à l'autre).
 */
export function sortClientActivities<T extends ClientActivity>(clients: readonly T[]): T[] {
  // Classement d'après le début, même à venir, du dernier annulé (CA3 du ticket 047 : ordre inchangé), et non
  // d'après la date montrée sur la ligne.
  const rankOf = (client: T): [number, number] => {
    if (client.nextStartsAt) return [0, client.nextStartsAt.getTime()];
    const last = client.lastStartedAt ?? client.lastCancelledStartsAt;
    if (last) return [1, -last.getTime()];
    return [2, 0];
  };
  return [...clients].sort((a, b) => {
    const [groupA, timeA] = rankOf(a);
    const [groupB, timeB] = rankOf(b);
    return (
      groupA - groupB || timeA - timeB || compareText(a.displayName, b.displayName) || compareText(a.id, b.id)
    );
  });
}

// --- Recherche --------------------------------------------------------------------------------------

/**
 * Texte ramené à une forme de comparaison : minuscules, sans accents ni signes diacritiques (« Chraïbi » →
 * « chraibi »), sans voyelles brèves arabes (tashkil), formes de l'alif ramenées à « ا », « ى » à « ي », « ة » à
 * « ه », tatweel retiré, espaces réduites.
 */
export function normalizeSearchText(text: string): string {
  return text
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .replace(/\u0640/g, "")
    .replace(/[\u0622\u0623\u0625\u0671]/g, "\u0627")
    .replace(/\u0649/g, "\u064A")
    .replace(/\u0629/g, "\u0647")
    .toLocaleLowerCase("fr")
    .replace(/\s+/g, " ")
    .trim();
}

/** Recherche tapée sur P7, prête à comparer. */
export interface ClientSearch {
  /** Texte normalisé (vide : pas de recherche). */
  text: string;
  /** Chiffres, si la recherche n'est faite que de chiffres (et d'espaces, « + », tirets, points, parenthèses). */
  digits: string | null;
}

/** Longueur maximale gardée d'une recherche (au-delà, rien ne peut correspondre à un nom ou à un numéro). */
export const MAX_CLIENT_SEARCH_LENGTH = 100;

export function parseClientSearch(raw: unknown): ClientSearch {
  const value = typeof raw === "string" ? toWesternDigits(raw).slice(0, MAX_CLIENT_SEARCH_LENGTH) : "";
  const text = normalizeSearchText(value);
  const isPhoneLike = /^[\d\s+().-]+$/.test(text) && /\d/.test(text);
  return { text, digits: isPhoneLike ? text.replace(/\D/g, "") : null };
}

export function isEmptyClientSearch(search: ClientSearch): boolean {
  return search.text === "";
}

/**
 * Le client correspond-il à la recherche ? Par le nom (morceau du nom, sans majuscules ni accents, en lettres
 * arabes comme latines) ou, pour une recherche faite de chiffres, par les chiffres du numéro (« 612345 ») ; un
 * numéro tapé à la marocaine (« 0612… ») est aussi cherché sans son zéro de tête.
 */
export function matchesClientSearch(
  client: { displayName: string; phoneE164: string },
  search: ClientSearch,
): boolean {
  if (isEmptyClientSearch(search)) return true;
  if (search.digits !== null) {
    const phoneDigits = client.phoneE164.replace(/\D/g, "");
    const withoutTrunkZero = search.digits.replace(/^0+/, "");
    return (
      phoneDigits.includes(search.digits) ||
      (withoutTrunkZero !== "" && phoneDigits.includes(withoutTrunkZero))
    );
  }
  return normalizeSearchText(client.displayName).includes(search.text);
}

// --- Pages de la liste ------------------------------------------------------------------------------

/** Clients affichés d'un coup sur P7, puis ajoutés par « Voir plus de clients ». */
export const CLIENTS_PAGE_SIZE = 50;

/** Rendez-vous de l'historique affichés d'un coup sur P8, puis ajoutés par « Voir les rendez-vous plus anciens ». */
export const CLIENT_HISTORY_PAGE_SIZE = 20;

/**
 * Nombre de lignes à afficher, lu dans l'adresse (`?n=`) : un multiple de la taille de page, au moins une page,
 * borné à 10 000 pour qu'une adresse trafiquée ne demande pas une liste sans fin.
 */
export function readShownCount(raw: unknown, pageSize: number): number {
  const value = Array.isArray(raw) ? raw[0] : raw;
  const parsed = typeof value === "string" && /^\d{1,6}$/.test(value) ? Number(value) : pageSize;
  const pages = Math.max(1, Math.ceil(parsed / pageSize));
  return Math.min(pages * pageSize, 10_000);
}

// --- Dates des lignes -------------------------------------------------------------------------------

/** Jour relatif d'un instant vu depuis maintenant, dans le fuseau du professionnel. */
export type RelativeDay = "today" | "tomorrow" | null;

export function relativeDayOf(instant: Date, now: Date, timeZone: string): RelativeDay {
  const day = getCalendarDay(instant, timeZone);
  const today = getCalendarDay(now, timeZone);
  if (day === today) return "today";
  if (day === today + DAY_MS) return "tomorrow";
  return null;
}

/**
 * Jour en toutes lettres comme dans l'agenda (« mercredi 16 décembre »), avec l'année quand elle n'est pas celle
 * d'aujourd'hui (« lundi 2 mars 2026 »).
 */
export function formatClientDay(day: CalendarDay, today: CalendarDay, locale: Locale): string {
  const text = formatAgendaDay(day, locale);
  const year = new Date(day).getUTCFullYear();
  return year === new Date(today).getUTCFullYear() ? text : `${text} ${year}`;
}

/** Un rendez-vous compte-t-il comme « à venir » (non annulé, début après maintenant) ? */
export function isUpcomingAppointment(appointment: { startsAt: Date; status: string }, now: Date): boolean {
  return appointment.status !== "CANCELLED" && appointment.startsAt.getTime() > now.getTime();
}
