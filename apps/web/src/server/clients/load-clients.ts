import type { ClientAppointment, ClientAppointmentCounts, ProfessionalScope } from "@rdv/db";
import {
  CLIENT_HISTORY_PAGE_SIZE,
  CLIENTS_PAGE_SIZE,
  type ClientActivity,
  type ClientTotals,
  getMonthPeriods,
  isEmptyClientSearch,
  matchesClientSearch,
  parseClientSearch,
  readShownCount,
  sortClientActivities,
} from "@rdv/domain";

/** Lectures dont l'écran P7 a besoin (couche d'accès du professionnel connecté). */
export type ClientsScope = Pick<ProfessionalScope, "countAppointmentTotals" | "listClientActivities">;

/** Ce que l'écran P7 affiche. */
export interface ClientsScreen {
  totals: ClientTotals;
  /** Nombre de clients du professionnel (0 : état « Pas encore de client »). */
  clientCount: number;
  /** Une recherche est tapée : les cases du haut sont cachées, le nombre devient « n résultats ». */
  isSearching: boolean;
  /** Clients qui correspondent à la recherche (tous sans recherche). */
  matchingCount: number;
  /** Clients affichés, dans l'ordre de la liste (pages de 50). */
  clients: ClientActivity[];
}

/**
 * Données de l'écran P7 (ticket 019) : les trois cases (une requête) et la liste (une requête groupée), puis l'ordre,
 * la recherche et la page faits par `@rdv/domain`. Rien n'est gardé de la recherche.
 */
export async function loadClients(input: {
  scope: ClientsScope;
  now: Date;
  timeZone: string;
  query: unknown;
  shown: unknown;
}): Promise<ClientsScreen> {
  const search = parseClientSearch(input.query);
  const [totals, activities] = await Promise.all([
    input.scope.countAppointmentTotals(getMonthPeriods(input.now, input.timeZone), input.now),
    input.scope.listClientActivities(input.now),
  ]);
  const matching = sortClientActivities(activities).filter((client) => matchesClientSearch(client, search));
  return {
    totals,
    clientCount: activities.length,
    isSearching: !isEmptyClientSearch(search),
    matchingCount: matching.length,
    clients: matching.slice(0, readShownCount(input.shown, CLIENTS_PAGE_SIZE)),
  };
}

/** Lectures dont l'écran P8 a besoin. */
export type ClientSheetScope = Pick<
  ProfessionalScope,
  "getClient" | "countClientAppointments" | "listClientUpcomingAppointments" | "listClientHistory"
>;

/** Ce que l'écran P8 affiche. */
export interface ClientSheet {
  client: { id: string; displayName: string; phoneE164: string };
  counts: ClientAppointmentCounts;
  upcoming: ClientAppointment[];
  /** Rendez-vous de l'historique affichés (pages de 20). */
  history: ClientAppointment[];
  /** Rendez-vous de l'historique en tout : passés et annulés. */
  historyTotal: number;
}

/**
 * Données de l'écran P8 (ticket 019) ; `null` si la fiche est inconnue ou d'un autre professionnel (« introuvable »,
 * sans rien révéler). « À venir » en entier ; l'historique par pages de 20.
 */
export async function loadClientSheet(input: {
  scope: ClientSheetScope;
  clientId: string;
  now: Date;
  shown: unknown;
}): Promise<ClientSheet | null> {
  const { scope, clientId, now } = input;
  const client = await scope.getClient(clientId);
  if (!client) return null;
  const [counts, upcoming, history] = await Promise.all([
    scope.countClientAppointments(client.id, now),
    scope.listClientUpcomingAppointments(client.id, now),
    scope.listClientHistory(client.id, now, readShownCount(input.shown, CLIENT_HISTORY_PAGE_SIZE)),
  ]);
  return {
    client: { id: client.id, displayName: client.displayName, phoneE164: client.phoneE164 },
    counts,
    upcoming,
    history,
    historyTotal: counts.past + counts.cancelled,
  };
}
