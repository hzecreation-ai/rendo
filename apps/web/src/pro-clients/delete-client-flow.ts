import { proClientPath } from "../pro-appointment/pro-appointment-flow";
import { PRO_CLIENTS_PATH } from "./clients-flow";

/**
 * Règles de « Supprimer ce client » (ticket 035 ; maquette P8, partie 2.2) qui ne dépendent ni de React ni de la base :
 * paramètres d'adresse, contenu de l'encadré de confirmation, et témoin du message montré ensuite sur P7.
 */

/** Paramètre de l'adresse de P8 qui ouvre la confirmation sans JavaScript (`?supprimer`, maquette P8, CA 7). */
export const DELETE_CONFIRM_PARAM = "supprimer";

/** Vrai si la confirmation doit s'ouvrir d'emblée (`?supprimer` dans l'adresse). */
export function isDeleteConfirmRequested(
  params: Readonly<Record<string, string | string[] | undefined>>,
): boolean {
  return params[DELETE_CONFIRM_PARAM] !== undefined;
}

/** Paramètre posé sur P7 après la suppression : montrer `proClient.deleted` (si le témoin est là). */
export const DELETED_PARAM = "supprime";

/** Adresse de P7 après « Oui, supprimer ce client » (redirection, aussi sans JavaScript). */
export const PATH_AFTER_DELETION = `${PRO_CLIENTS_PATH}?${DELETED_PARAM}=1`;

/** Vrai si l'adresse de P7 annonce une suppression (`?supprime=1`). */
export function isDeletionAnnounced(
  params: Readonly<Record<string, string | string[] | undefined>>,
): boolean {
  const value = params[DELETED_PARAM];
  return (Array.isArray(value) ? value[0] : value) === "1";
}

/**
 * Témoin qui porte le nom de la fiche supprimée jusqu'à P7, pour `proClient.deleted`. Jamais dans l'adresse : elle
 * reste dans l'historique du navigateur, et la fiche doit disparaître. `HttpOnly`, limité à `/pro/clients`, une
 * minute seulement (le temps de la redirection, même sur un réseau lent).
 */
export const DELETED_CLIENT_COOKIE = "rdv_client_deleted";

/** Une minute : le message n'a de sens que juste après la suppression. */
const DELETED_CLIENT_COOKIE_MAX_AGE_S = 60;

/** Longueur gardée du nom (une fiche porte au plus 60 caractères ; une valeur trafiquée est coupée). */
const MAX_DELETED_NAME_LENGTH = 60;

/** `Secure` quand le site est servi en HTTPS (même règle que le cookie `agendaView`). */
export function deletedClientCookieOptions(isSecure: boolean) {
  return {
    path: PRO_CLIENTS_PATH,
    maxAge: DELETED_CLIENT_COOKIE_MAX_AGE_S,
    httpOnly: true,
    sameSite: "lax" as const,
    secure: isSecure,
  };
}

/**
 * Nom à montrer dans `proClient.deleted` : seulement si l'adresse l'annonce et que le témoin est là (sinon rien,
 * par exemple après le second envoi d'un double appui, ou une adresse gardée en favori).
 */
export function readDeletedClientName(announced: boolean, cookieValue: string | undefined): string | null {
  if (!announced || cookieValue === undefined) return null;
  const name = cookieValue.trim().slice(0, MAX_DELETED_NAME_LENGTH);
  return name === "" ? null : name;
}

/** Ce que dit l'encadré de confirmation (maquette P8, CA 8 ; règle [P] S-058 du PO). */
export interface DeleteConfirmContent {
  /** Tous les rendez-vous effacés, annulés compris (`deleteConfirm.effect`). */
  totalCount: number;
  /** Rendez-vous à venir supprimés ; un rendez-vous déjà commencé n'en fait pas partie. */
  upcomingCount: number;
  /** Lignes `deleteConfirm.upcoming` et `deleteConfirm.noMessage` : seulement s'il y a des rendez-vous à venir. */
  hasUpcoming: boolean;
}

export function deleteConfirmContent(counts: {
  upcoming: number;
  past: number;
  cancelled: number;
}): DeleteConfirmContent {
  return {
    totalCount: counts.upcoming + counts.past + counts.cancelled,
    upcomingCount: counts.upcoming,
    hasUpcoming: counts.upcoming > 0,
  };
}

/** Route qui efface le témoin du message, appelée par P7 une fois le message affiché (revue + QA du 035). */
export const CLEAR_DELETED_CLIENT_PATH = "/api/pro/clients/message-supprime";

/** Adresse de P7 sans l'annonce `supprime` (les autres paramètres restent) : recharger ne remontre pas le message. */
export function withoutDeletionAnnounce(search: string): string {
  const params = new URLSearchParams(search);
  params.delete(DELETED_PARAM);
  const rest = params.toString();
  return rest ? `${PRO_CLIENTS_PATH}?${rest}` : PRO_CLIENTS_PATH;
}

/*
 * Ticket 048 : nombre de rendez-vous à venir revérifié au moment du « Oui ». S'il a augmenté (une réservation est
 * arrivée entre l'affichage et l'envoi), rien n'est supprimé et la fiche se réaffiche, encadré ouvert, avec les
 * nouveaux nombres et `proClient.deleteConfirm.changed` (aussi sans JavaScript, par une redirection).
 */

/** Paramètre posé sur P8 quand la suppression a été refusée parce que les nombres ont changé. */
export const DELETE_CHANGED_PARAM = "verifier";

/** Adresse de P8 après un refus : encadré ouvert (`?supprimer`) et ligne « Un rendez-vous vient d'être réservé. ». */
export function pathAfterDeleteChanged(clientId: string): string {
  return `${proClientPath(clientId)}?${DELETE_CONFIRM_PARAM}&${DELETE_CHANGED_PARAM}=1`;
}

/** Vrai si l'adresse de P8 annonce un refus pour nombres changés (`?verifier=1`). */
export function isDeleteChangedAnnounced(
  params: Readonly<Record<string, string | string[] | undefined>>,
): boolean {
  const value = params[DELETE_CHANGED_PARAM];
  return (Array.isArray(value) ? value[0] : value) === "1";
}

/** Adresse de P8 sans l'annonce `verifier` (le reste est gardé) : recharger ne remontre pas la ligne. */
export function withoutDeleteChangedAnnounce(pathname: string, search: string): string {
  const params = new URLSearchParams(search);
  params.delete(DELETE_CHANGED_PARAM);
  // `?supprimer` n'a pas de valeur : on la garde telle quelle plutôt que « supprimer= ».
  const rest = params
    .toString()
    .replace(new RegExp(`(^|&)${DELETE_CONFIRM_PARAM}=(?=&|$)`), `$1${DELETE_CONFIRM_PARAM}`);
  return rest ? `${pathname}?${rest}` : pathname;
}

/**
 * Nombre de rendez-vous à venir annoncé par l'encadré, envoyé avec « Oui » (lié par la page). Une valeur qui n'est
 * pas un entier positif ou nul vaut 0 : le moindre rendez-vous à venir bloque alors la suppression (le plus prudent).
 */
export function readShownUpcomingCount(value: unknown): number {
  return typeof value === "number" && Number.isSafeInteger(value) && value >= 0 ? value : 0;
}
