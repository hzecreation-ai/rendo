/**
 * Fin de validité d'un lien personnel de rendez-vous (`/rdv/{jeton}`, `/visio/{jeton}`) : ticket 021-b, CA3.
 *
 * Un lien expire à la fin de la fenêtre d'accès du rendez-vous (ticket 004, CA5) : 30 minutes après la fin du
 * rendez-vous avec les réglages par défaut. Même règle pour les deux usages (`MANAGE` et `JOIN_VIDEO`) : après
 * cette heure, il n'y a plus rien à rejoindre ni à annuler. Le lien est refusé à partir de cet instant (compris).
 */
import {
  DEFAULT_VIDEO_ACCESS_SETTINGS,
  getVideoAccessWindow,
  type VideoAccessSettings,
} from "../video/video-access";

interface AppointmentTiming {
  startsAt: Date;
  endsAt: Date;
}

/** Instant à partir duquel un lien personnel de ce rendez-vous n'ouvre plus rien. */
export function getAccessLinkExpiresAt(
  appointment: AppointmentTiming,
  settings: VideoAccessSettings = DEFAULT_VIDEO_ACCESS_SETTINGS,
): Date {
  return getVideoAccessWindow(appointment, settings).closesAt;
}

/** Le lien est-il encore valide à cet instant ? (refusé à partir de `expiresAt`, compris) */
export function isAccessLinkValid(expiresAt: Date, now: Date): boolean {
  return now.getTime() < expiresAt.getTime();
}
