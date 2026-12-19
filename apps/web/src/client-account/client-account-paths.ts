import { CLIENT_HISTORY_PAGE_SIZE } from "@rdv/domain";
import { CLIENT_HOME_PATH } from "../auth/paths";
import { type ClientAppointmentNotice, withNoticeParam } from "../client-appointment/client-appointment-view";
import { SHOWN_PARAM } from "../pro-clients/clients-flow";

/**
 * Adresses de l'écran C7 « Mes rendez-vous » et de C4 ouvert depuis C7 (ticket 027-b ; avis de l'architecte du
 * 2026-12-19, parties 1 et 4), sans React ni base : ce fichier sert aussi dans le navigateur.
 */

/** Nombre de rendez-vous passés affichés (`?n=`), même paramètre et même règle que l'historique de P8. */
export const CLIENT_APPOINTMENTS_SHOWN_PARAM = SHOWN_PARAM;

/** Adresse de C7 avec le nombre de rendez-vous passés affichés (absent quand il vaut le défaut, 20). */
export function clientAppointmentsHref(shown = CLIENT_HISTORY_PAGE_SIZE): string {
  return shown > CLIENT_HISTORY_PAGE_SIZE
    ? `${CLIENT_HOME_PATH}?${CLIENT_APPOINTMENTS_SHOWN_PARAM}=${shown}`
    : CLIENT_HOME_PATH;
}

/** Adresse de C4 ouvert depuis C7 (`/mes-rendez-vous/{id}`), avec le message à montrer au retour d'un envoi. */
export function clientAccountAppointmentPath(
  appointmentId: string,
  notice: ClientAppointmentNotice | null = null,
): string {
  return withNoticeParam(`${CLIENT_HOME_PATH}/${encodeURIComponent(appointmentId)}`, notice);
}

/** Confirmation d'annulation ouverte sans JavaScript (`?annuler`), comme `/rdv/{jeton}?annuler`. */
export function clientAccountCancelConfirmPath(appointmentId: string): string {
  return `${clientAccountAppointmentPath(appointmentId)}?annuler`;
}

/** Sous-écran « Ajouter votre numéro WhatsApp » de C7 (ticket 027-d ; avis de l'architecte du 2026-12-19, partie 1). */
export const CLIENT_ADD_PHONE_PATH = `${CLIENT_HOME_PATH}/ajouter-numero`;

/** Retour à C7 après un ajout réussi (`?ajout=numero`) : message vert en haut de la liste, qui reçoit le focus. */
export const CLIENT_ADDED_PARAM = "ajout";
export const CLIENT_ADDED_PHONE_VALUE = "numero";

/** C7 après l'ajout du numéro (ticket 027-d). */
export const CLIENT_APPOINTMENTS_AFTER_PHONE_ADDED_PATH = `${CLIENT_HOME_PATH}?${CLIENT_ADDED_PARAM}=${CLIENT_ADDED_PHONE_VALUE}`;
