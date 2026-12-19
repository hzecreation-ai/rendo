import type { ClientReplyResult } from "@rdv/db";
import { getEffectiveStatus, hasStarted, type ReminderReply, type VideoJoinState } from "@rdv/domain";

/**
 * Écran C4 « Votre rendez-vous » (ticket 021-e ; maquette `c4-votre-rendez-vous.md`, parties 2 et 5) : ce que
 * montre l'écran selon l'état du rendez-vous à l'instant `now`, sans rien lire ni écrire.
 */

/** Étiquette de statut de la carte. */
export type ClientAppointmentTag = "booked" | "confirmed" | "cancelled" | "past";

/** État de l'écran (une seule action principale par état, maquette partie 4). */
export type ClientAppointmentPhase =
  /** Réservé, pas commencé : « Je confirme » (plein) et « Annuler le rendez-vous ». */
  | "BOOKED"
  /** Confirmé, pas commencé : seulement « Annuler le rendez-vous ». */
  | "CONFIRMED"
  /**
   * Heure de début atteinte, pas annulé : information seulement ; ou, pour la visio, « Rejoindre la visio » jusqu'à la
   * fermeture de la fenêtre (fin + 30 min, ticket 022-d), même après l'heure de fin.
   */
  | "STARTED"
  /** Heure de fin atteinte (lien encore valable) : « Choisir un autre créneau ». */
  | "PAST"
  | "CANCELLED_BY_CLIENT"
  | "CANCELLED_BY_PRO";

/**
 * Message affiché en haut après un envoi (adresse de retour de l'action, `?fait=…` ou `?erreur=…`) :
 * - `confirmed`, `cancelled` : réussite (`role="status"`, reçoit le focus) ;
 * - `errorStarted`, `errorCancelledByPro`, `errorFailed` : erreur (`role="alert"`, focus inchangé).
 */
export type ClientAppointmentNotice =
  "confirmed" | "cancelled" | "errorStarted" | "errorCancelledByPro" | "errorFailed";

/** Ce que l'écran a besoin de savoir du rendez-vous. */
export interface ClientAppointmentState {
  status: "BOOKED" | "CONFIRMED" | "CANCELLED" | "NO_SHOW";
  cancelledBy: "CLIENT" | "PROFESSIONAL" | null;
  startsAt: Date;
  endsAt: Date;
}

export interface ClientAppointmentView {
  phase: ClientAppointmentPhase;
  tag: ClientAppointmentTag;
  /** Jour et heure barrés (rendez-vous annulé). */
  isStruckThrough: boolean;
  /** Phrase sous la carte, à l'état réservé : `clientAppointment.question`. */
  hasQuestion: boolean;
  canConfirm: boolean;
  canCancel: boolean;
  canRebook: boolean;
  /** Message d'information sous la carte : `started` ou `cancelledByPro`. */
  info: "started" | "cancelledByPro" | null;
  /** Message en haut de l'écran, seulement s'il dit vrai sur l'état lu. */
  notice: ClientAppointmentNotice | null;
  /**
   * Visio (ticket 022-d ; maquette `c5-visio.md`, partie 2.5) : avant l'ouverture, l'heure d'ouverture sous la carte ;
   * fenêtre ouverte, « Rejoindre la visio » seul bouton plein (« Je confirme » disparaît, le statut ne change pas ;
   * « Annuler » reste à contour jusqu'au début). `null` : rendez-vous sur place ou annulé, fenêtre fermée, ou
   * interrupteur `VIDEO_VISIBLE` éteint.
   */
  video: VideoJoinState | null;
  /** « Rejoindre la visio » (fenêtre ouverte). */
  canJoinVideo: boolean;
}

/** Valeurs de l'adresse de retour (`?fait=…`, `?erreur=…`), en français comme les autres adresses du site. */
const DONE_PARAMS = { confirme: "confirmed", annule: "cancelled" } as const;
const ERROR_PARAMS = {
  commence: "errorStarted",
  "annule-par-pro": "errorCancelledByPro",
  echec: "errorFailed",
} as const;

/** Paramètre de l'adresse de retour d'un message, dans l'autre sens que `parseNoticeParams`. */
const NOTICE_PARAMS: Record<ClientAppointmentNotice, string> = {
  confirmed: "fait=confirme",
  cancelled: "fait=annule",
  errorStarted: "erreur=commence",
  errorCancelledByPro: "erreur=annule-par-pro",
  errorFailed: "erreur=echec",
};

type SearchParamValue = string | string[] | undefined;

function single(value: SearchParamValue): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

/** Message demandé par l'adresse, ou `null` (valeur inconnue ignorée). */
export function parseNoticeParams(query: {
  fait?: SearchParamValue;
  erreur?: SearchParamValue;
}): ClientAppointmentNotice | null {
  const done = single(query.fait);
  if (done && Object.hasOwn(DONE_PARAMS, done)) return DONE_PARAMS[done as keyof typeof DONE_PARAMS];
  const error = single(query.erreur);
  if (error && Object.hasOwn(ERROR_PARAMS, error)) return ERROR_PARAMS[error as keyof typeof ERROR_PARAMS];
  return null;
}

/** Confirmation d'annulation ouverte par l'adresse (`?annuler`, sans JavaScript). */
export function isCancelConfirmParam(value: SearchParamValue): boolean {
  return value !== undefined;
}

/** Adresse de C4 (sans paramètre) suivie du message à montrer au retour (`?fait=…`, `?erreur=…`). */
export function withNoticeParam(path: string, notice: ClientAppointmentNotice | null): string {
  return notice ? `${path}?${NOTICE_PARAMS[notice]}` : path;
}

/** Adresse de C4 pour ce jeton, avec le message à montrer au retour. */
export function clientAppointmentPath(token: string, notice: ClientAppointmentNotice | null = null): string {
  return withNoticeParam(`/rdv/${encodeURIComponent(token)}`, notice);
}

/** Adresse de la confirmation d'annulation sans JavaScript. */
export function cancelConfirmPath(token: string): string {
  return `${clientAppointmentPath(token)}?annuler`;
}

function phaseOf(
  appointment: ClientAppointmentState,
  now: Date,
  isVideoOpen: boolean,
): ClientAppointmentPhase {
  if (appointment.status === "CANCELLED") {
    return appointment.cancelledBy === "PROFESSIONAL" ? "CANCELLED_BY_PRO" : "CANCELLED_BY_CLIENT";
  }
  // Visio dont la fenêtre est encore ouverte après l'heure de fin : on peut encore la rejoindre (maquette, 2.5).
  if (getEffectiveStatus(appointment, now) === "COMPLETED") return isVideoOpen ? "STARTED" : "PAST";
  if (hasStarted(appointment, now)) return "STARTED";
  return appointment.status === "BOOKED" ? "BOOKED" : "CONFIRMED";
}

/** Le message demandé n'est montré que s'il correspond à l'état lu (une adresse recopiée ne ment pas). */
function isNoticeTrue(
  notice: ClientAppointmentNotice,
  phase: ClientAppointmentPhase,
  isVideoOpen: boolean,
): boolean {
  switch (notice) {
    case "confirmed":
      return phase === "CONFIRMED";
    case "cancelled":
      return phase === "CANCELLED_BY_CLIENT";
    case "errorStarted":
      return phase === "STARTED";
    case "errorCancelledByPro":
      return phase === "CANCELLED_BY_PRO";
    case "errorFailed":
      // Aussi l'échec de « Rejoindre la visio » (ticket 022-d), possible tant que la fenêtre est ouverte.
      return phase === "BOOKED" || phase === "CONFIRMED" || isVideoOpen;
  }
}

/**
 * `video` : état du bouton « Rejoindre la visio » (`getVideoJoinState` du domaine), calculé par la page seulement
 * quand l'interrupteur `VIDEO_VISIBLE` est allumé ; `null` sinon.
 */
export function buildClientAppointmentView(
  appointment: ClientAppointmentState,
  now: Date,
  requestedNotice: ClientAppointmentNotice | null = null,
  video: VideoJoinState | null = null,
): ClientAppointmentView {
  const isVideoOpen = video?.kind === "OPEN";
  const phase = phaseOf(appointment, now, isVideoOpen);
  const notice =
    requestedNotice && isNoticeTrue(requestedNotice, phase, isVideoOpen) ? requestedNotice : null;
  const tag: ClientAppointmentTag =
    phase === "CANCELLED_BY_CLIENT" || phase === "CANCELLED_BY_PRO"
      ? "cancelled"
      : phase === "PAST"
        ? "past"
        : appointment.status === "CONFIRMED"
          ? "confirmed"
          : "booked";
  // Annulé par le professionnel : l'erreur « déjà annulé par {nom} » remplace l'information qui dit la même chose.
  // Visio ouverte : « La visio est ouverte. » remplace « Votre rendez-vous a commencé… » (maquette, 2.5).
  const info =
    phase === "STARTED" && notice !== "errorStarted" && !isVideoOpen
      ? "started"
      : phase === "CANCELLED_BY_PRO" && notice !== "errorCancelledByPro"
        ? "cancelledByPro"
        : null;
  return {
    phase,
    tag,
    isStruckThrough: tag === "cancelled",
    hasQuestion: phase === "BOOKED" && !isVideoOpen,
    canConfirm: phase === "BOOKED" && !isVideoOpen,
    canCancel: phase === "BOOKED" || phase === "CONFIRMED",
    canRebook: phase === "PAST" || phase === "CANCELLED_BY_CLIENT" || phase === "CANCELLED_BY_PRO",
    info,
    notice,
    video,
    canJoinVideo: isVideoOpen,
  };
}

/**
 * Message à montrer après un envoi, d'après la réponse de la fonction serveur partagée (`applyClientReply`) :
 * réussite, rendez-vous annulé par le professionnel ou commencé entre-temps. Un second envoi qui ne change rien
 * (« Je confirme » déjà confirmé, « Oui, annuler » déjà annulé par le client) redit la réussite.
 */
export function noticeAfterReply(
  reply: ReminderReply,
  result: ClientReplyResult,
): ClientAppointmentNotice | null {
  if (result.kind === "NOT_FOUND") return null;
  if (result.kind === "APPLIED") return result.status === "CONFIRMED" ? "confirmed" : "cancelled";
  switch (result.reason) {
    case "ALREADY_CONFIRMED":
      return "confirmed";
    case "APPOINTMENT_CANCELLED":
      if (result.cancelledBy === "PROFESSIONAL") return "errorCancelledByPro";
      return reply === "CANCEL" ? "cancelled" : null;
    case "APPOINTMENT_PAST":
      return reply === "CANCEL" ? "errorStarted" : null;
    case "TRANSITION_NOT_ALLOWED":
      return null;
  }
}

/** Adresse de l'écran C5 « Visio » pour un jeton `JOIN_VIDEO` (ticket 022-d : bouton « Rejoindre la visio » de C4). */
export function clientVideoPath(joinVideoToken: string): string {
  return `/visio/${encodeURIComponent(joinVideoToken)}`;
}
