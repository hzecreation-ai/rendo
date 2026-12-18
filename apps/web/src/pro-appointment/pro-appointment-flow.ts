import type { ProCancellationOutcome } from "@rdv/db";
import type { Locale } from "@rdv/domain";

/**
 * Règles de l'écran P6 « Rendez-vous » (ticket 018) qui ne dépendent ni de React ni de la base : adresses, message
 * montré après l'appui sur « Oui », et textes de la confirmation selon l'interrupteur `REMINDERS_VISIBLE`.
 */

/** Adresse de l'écran P6 d'un rendez-vous ; `fromClient` : ouvert depuis la fiche du client (ticket 019). */
export function proAppointmentPath(appointmentId: string, fromClient = false): string {
  const path = `/pro/rendez-vous/${encodeURIComponent(appointmentId)}`;
  return fromClient ? `${path}?${FROM_PARAM}=${FROM_CLIENT_VALUE}` : path;
}

/**
 * Paramètre de l'adresse de P6 qui dit d'où il a été ouvert (ticket 019, décision du PO du 2026-12-18) :
 * `?depuis=client` depuis une fiche client P8, dont le lien de retour ramène alors à cette fiche. Porté par
 * l'adresse (et non par l'historique du navigateur) : il vaut aussi pour un lien ouvert dans un nouvel onglet.
 */
export const FROM_PARAM = "depuis";
export const FROM_CLIENT_VALUE = "client";

/** Vrai si P6 a été ouvert depuis une fiche client (`?depuis=client`). */
export function isOpenedFromClient(params: Readonly<Record<string, string | string[] | undefined>>): boolean {
  const value = params[FROM_PARAM];
  return (Array.isArray(value) ? value[0] : value) === FROM_CLIENT_VALUE;
}

/** Ajoute un paramètre à une adresse qui en a peut-être déjà (`?` ou `&`). */
export function withParam(path: string, param: string): string {
  return `${path}${path.includes("?") ? "&" : "?"}${param}`;
}

/** Entrée du professionnel dans la visio d'un rendez-vous (écran C5, ticket 022-c ; bouton de P6 au ticket 022-d). */
export function proVideoPath(appointmentId: string): string {
  return `${proAppointmentPath(appointmentId)}/visio`;
}

/** Fiche du client (écran P8, ticket 019). */
export function proClientPath(clientId: string): string {
  return `/pro/clients/${encodeURIComponent(clientId)}`;
}

/** Paramètre de l'adresse qui ouvre la confirmation sans JavaScript (`?annuler`, maquette P6, partie 2.3). */
export const CONFIRM_PARAM = "annuler";

/** Paramètre posé après l'appui sur « Oui » : ce qui s'est passé. */
export const OUTCOME_PARAM = "issue";

/** Message montré en haut de P6 après l'appui sur « Oui ». */
export type CancelNotice = "done" | "alreadyCancelled" | "started";

const NOTICE_OF_OUTCOME: Record<Exclude<ProCancellationOutcome, "NOT_FOUND">, CancelNotice> = {
  CANCELLED: "done",
  // Double envoi : même effet, même message qu'une annulation réussie.
  ALREADY_CANCELLED_BY_PROFESSIONAL: "done",
  CANCELLED_BY_CLIENT: "alreadyCancelled",
  STARTED: "started",
};

/**
 * Adresse où renvoyer après l'appui sur « Oui » (redirection, aussi sans JavaScript) : l'écran P6 du rendez-vous,
 * avec ce qui s'est passé. Introuvable : l'écran P6 lui-même, qui dit « introuvable ».
 */
export function pathAfterCancellation(
  appointmentId: string,
  outcome: ProCancellationOutcome,
  fromClient = false,
): string {
  const path = proAppointmentPath(appointmentId, fromClient);
  if (outcome === "NOT_FOUND") return path;
  return withParam(path, `${OUTCOME_PARAM}=${NOTICE_OF_OUTCOME[outcome]}`);
}

/** Ce que l'écran sait du rendez-vous au moment de choisir le message. */
export interface NoticeContext {
  isCancelledByProfessional: boolean;
  isCancelledByClient: boolean;
  /** « Annuler » n'est plus proposé alors que le rendez-vous n'est pas annulé (heure de début atteinte). */
  hasStartedWithoutCancellation: boolean;
}

/**
 * Message à montrer d'après le paramètre de l'adresse, **seulement s'il dit vrai** sur l'état relu : une adresse
 * gardée en favori ou tapée à la main ne fait jamais dire « Rendez-vous annulé » d'un rendez-vous qui ne l'est pas.
 */
export function readCancelNotice(
  param: string | string[] | undefined,
  context: NoticeContext,
): CancelNotice | null {
  const value = Array.isArray(param) ? param[0] : param;
  if (value === "done" && context.isCancelledByProfessional) return "done";
  if (value === "alreadyCancelled" && context.isCancelledByClient) return "alreadyCancelled";
  if (value === "started" && context.hasStartedWithoutCancellation) return "started";
  return null;
}

/** Vrai si la confirmation doit s'ouvrir d'emblée (`?annuler` dans l'adresse, sans JavaScript). */
export function isConfirmRequested(params: Readonly<Record<string, string | string[] | undefined>>): boolean {
  return params[CONFIRM_PARAM] !== undefined;
}

/** Textes de la confirmation d'annulation (S-046 : aucune promesse d'envoi si le message ne part pas). */
export interface CancelConfirmContent {
  textKey: "text" | "textNoMessage";
  /** Aperçu du message exact (bulle) ; seulement si l'interrupteur est allumé. */
  showPreview: boolean;
  /** Langue de l'aperçu : celle du rendez-vous, sinon celle de la page. */
  previewLocale: Locale;
  /** Le message part dans une autre langue que celle de la page : `previewOtherLanguage`. */
  isPreviewInOtherLanguage: boolean;
  /** Un message précédent est en échec : `failedWarning`, seulement si l'interrupteur est allumé. */
  showFailedWarning: boolean;
}

export function cancelConfirmContent(input: {
  remindersVisible: boolean;
  hasFailedMessage: boolean;
  appointmentLocale: Locale | null;
  pageLocale: Locale;
}): CancelConfirmContent {
  const previewLocale = input.appointmentLocale ?? input.pageLocale;
  return {
    textKey: input.remindersVisible ? "text" : "textNoMessage",
    showPreview: input.remindersVisible,
    previewLocale,
    isPreviewInOtherLanguage: input.remindersVisible && previewLocale !== input.pageLocale,
    showFailedWarning: input.remindersVisible && input.hasFailedMessage,
  };
}

/** Message après l'annulation : l'envoi annoncé (jamais la réception), ou « Pensez à prévenir {client} vous-même ». */
export function cancelDoneKey(remindersVisible: boolean): "cancelDone" | "cancelDoneNoMessage" {
  return remindersVisible ? "cancelDone" : "cancelDoneNoMessage";
}
