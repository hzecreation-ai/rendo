import { getVideoJoinState } from "@rdv/domain";
import {
  type ClientAppointmentState,
  type ClientAppointmentTag,
  buildClientAppointmentView,
} from "../client-appointment/client-appointment-view";

/**
 * Ligne de l'écran C7 « Mes rendez-vous » (ticket 027-b ; maquette `c7-mes-rendez-vous.md`, parties 2.1 et 8 ;
 * règles S-069), sans rien lire ni écrire :
 * - le statut est **celui de C4** pour le même rendez-vous au même instant (mêmes mots : Réservé, Confirmé, Annulé,
 *   Passé) : « Annulé » passe toujours avant « Passé » ;
 * - jour et heure barrés pour un rendez-vous annulé (le mot « Annulé », lui, ne l'est jamais) ;
 * - « Visio ouverte » pendant la fenêtre de la visio (15 min avant le début à 30 min après la fin, décision 46), même
 *   règle que l'agenda du professionnel, seulement si l'interrupteur `VIDEO_VISIBLE` est allumé ; jamais sur un
 *   rendez-vous annulé ou sur place.
 */
export interface ClientAppointmentRowView {
  tag: ClientAppointmentTag;
  isStruckThrough: boolean;
  isVideoOpen: boolean;
}

export function buildClientAppointmentRow(
  appointment: ClientAppointmentState & { mode: "VIDEO" | "IN_PERSON" },
  now: Date,
  isVideoVisible: boolean,
): ClientAppointmentRowView {
  const video = isVideoVisible ? getVideoJoinState(appointment, now) : null;
  const view = buildClientAppointmentView(appointment, now, null, video);
  return {
    tag: view.tag,
    isStruckThrough: view.isStruckThrough,
    isVideoOpen: view.canJoinVideo,
  };
}
