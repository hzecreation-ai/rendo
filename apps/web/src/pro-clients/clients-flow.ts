import { CLIENT_HISTORY_PAGE_SIZE, CLIENTS_PAGE_SIZE, MAX_CLIENT_SEARCH_LENGTH } from "@rdv/domain";
import { proClientPath } from "../pro-appointment/pro-appointment-flow";

/**
 * Adresses des écrans P7 « Vos clients » et P8 « Fiche d'un client » (ticket 019), sans React ni base. La recherche
 * et le nombre de lignes affichées sont dans l'adresse : la page marche sans JavaScript (formulaire GET, liens), et
 * le serveur ne garde rien de la recherche (décision du PO du 2026-12-18).
 */

/**
 * Écran P7 « Vos clients » ; la fiche d'un client (P8) est en dessous, `/pro/clients/{id}`. Défini ici (et repris
 * par `auth/paths.ts`) : ce fichier sert aussi dans le navigateur, qui ne doit rien importer de la base.
 */
export const PRO_CLIENTS_PATH = "/pro/clients";

/** Recherche tapée sur P7 (`?q=`). */
export const SEARCH_PARAM = "q";

/** Nombre de lignes affichées (`?n=`) : « Voir plus de clients » sur P7, « Voir les rendez-vous plus anciens » sur P8. */
export const SHOWN_PARAM = "n";

/** Première valeur d'un paramètre d'adresse (une valeur, plusieurs, ou rien). */
export function firstParam(value: string | string[] | undefined): string {
  return (Array.isArray(value) ? value[0] : value) ?? "";
}

/** Recherche telle que tapée, débarrassée des espaces autour (montrée dans `proClients.noResult`). */
export function searchTextOf(value: string | string[] | undefined): string {
  return firstParam(value).trim().slice(0, MAX_CLIENT_SEARCH_LENGTH);
}

/** Adresse de P7 avec sa recherche et son nombre de clients affichés (absents quand ils valent le défaut). */
export function clientsHref({
  query = "",
  shown = CLIENTS_PAGE_SIZE,
}: { query?: string; shown?: number } = {}): string {
  const params = new URLSearchParams();
  if (query.trim() !== "") params.set(SEARCH_PARAM, query.trim());
  if (shown > CLIENTS_PAGE_SIZE) params.set(SHOWN_PARAM, String(shown));
  const search = params.toString();
  return search ? `${PRO_CLIENTS_PATH}?${search}` : PRO_CLIENTS_PATH;
}

/** Adresse de P8 avec le nombre de rendez-vous de l'historique affichés. */
export function clientHref(clientId: string, shown = CLIENT_HISTORY_PAGE_SIZE): string {
  const path = proClientPath(clientId);
  return shown > CLIENT_HISTORY_PAGE_SIZE ? `${path}?${SHOWN_PARAM}=${shown}` : path;
}
