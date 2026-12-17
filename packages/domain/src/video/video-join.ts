/**
 * Boutons « Rejoindre la visio » des écrans C4 (client), P6 (professionnel) et étiquette « Visio ouverte » de
 * l'agenda P5 (ticket 022-d ; maquette `c5-visio.md`, partie 2.5, validée le 2026-12-17, décision 46).
 *
 * Règle pure, sans base ni réseau : pour un rendez-vous en visio non annulé,
 * - avant l'ouverture de la fenêtre d'accès (15 min avant le début) : on annonce l'heure d'ouverture ;
 * - pendant la fenêtre (jusqu'à 30 min après la fin) : « Rejoindre la visio » est l'action principale ;
 * - après la fenêtre : plus rien.
 * Rendez-vous sur place ou annulé : rien. L'interrupteur `VIDEO_VISIBLE` est lu par l'appelant.
 */
import type { AppointmentMode, AppointmentStatus } from "../appointments/appointment-status";
import { getCalendarDay } from "../slots/zoned-time";
import { DEFAULT_VIDEO_ACCESS_SETTINGS, type VideoAccessSettings, checkVideoAccess } from "./video-access";

export type VideoJoinState =
  /**
   * Fenêtre pas encore ouverte : `opensAt` à annoncer ; `msUntilOpen` et `msUntilClose` pour la mise à jour de la
   * page (redemandée à l'ouverture, et pas au-delà de la fermeture).
   */
  | { kind: "OPENS_LATER"; opensAt: Date; msUntilOpen: number; msUntilClose: number }
  /** Fenêtre ouverte : « Rejoindre la visio ». */
  | { kind: "OPEN"; closesAt: Date };

export interface VideoJoinAppointment {
  startsAt: Date;
  endsAt: Date;
  mode: AppointmentMode;
  status: AppointmentStatus;
}

/** État du bouton « Rejoindre la visio » à l'instant `now`, ou `null` quand il n'y a rien à montrer. */
export function getVideoJoinState(
  appointment: VideoJoinAppointment,
  now: Date,
  settings: VideoAccessSettings = DEFAULT_VIDEO_ACCESS_SETTINGS,
): VideoJoinState | null {
  const check = checkVideoAccess(appointment, now, settings);
  if (check.isOpen) return { kind: "OPEN", closesAt: check.closesAt };
  if (check.reason === "TOO_EARLY") {
    return {
      kind: "OPENS_LATER",
      opensAt: check.opensAt,
      msUntilOpen: check.opensAt.getTime() - now.getTime(),
      msUntilClose: check.closesAt.getTime() - now.getTime(),
    };
  }
  return null;
}

/**
 * L'ouverture tombe-t-elle un autre jour que le début (rendez-vous entre 00 h 00 et 00 h 14, fuseau `timeZone`) ?
 * La phrase dit alors « la veille » (revue + QA du 022-d, M1), sinon l'heure seule prêterait à confusion.
 */
export function isVideoOpeningDayBefore(
  appointment: { startsAt: Date },
  opensAt: Date,
  timeZone: string,
): boolean {
  return getCalendarDay(opensAt, timeZone) !== getCalendarDay(appointment.startsAt, timeZone);
}
