/**
 * Fenêtre d'accès à la salle de visio (architecture 6.1 ; ADR 003 ; ticket 004, CA5).
 *
 * Validée par le PO le 2026-12-14 (`docs/sources.md`, S-006) : de 15 minutes avant le début
 * à 30 minutes après la fin ; valeurs par défaut réglables.
 * Bornes : ouverte à partir de `opensAt` (compris), fermée à partir de `closesAt` (compris).
 */
import type { AppointmentMode, AppointmentStatus } from "../appointments/appointment-status";

export interface VideoAccessSettings {
  opensBeforeStartMin: number;
  closesAfterEndMin: number;
}

export const DEFAULT_VIDEO_ACCESS_SETTINGS: VideoAccessSettings = {
  opensBeforeStartMin: 15,
  closesAfterEndMin: 30,
};

export interface VideoAccessWindow {
  opensAt: Date;
  closesAt: Date;
}

interface AppointmentTiming {
  startsAt: Date;
  endsAt: Date;
}

/** Calcule la fenêtre d'accès. Lève une `RangeError` si un réglage est négatif ou n'est pas un nombre fini. */
export function getVideoAccessWindow(
  appointment: AppointmentTiming,
  settings: VideoAccessSettings = DEFAULT_VIDEO_ACCESS_SETTINGS,
): VideoAccessWindow {
  assertMinutes(settings.opensBeforeStartMin, "opensBeforeStartMin");
  assertMinutes(settings.closesAfterEndMin, "closesAfterEndMin");
  return {
    opensAt: new Date(appointment.startsAt.getTime() - settings.opensBeforeStartMin * 60_000),
    closesAt: new Date(appointment.endsAt.getTime() + settings.closesAfterEndMin * 60_000),
  };
}

/** L'accès est-il ouvert maintenant ? (horaires seulement) */
export function isVideoAccessOpen(
  appointment: AppointmentTiming,
  now: Date,
  settings: VideoAccessSettings = DEFAULT_VIDEO_ACCESS_SETTINGS,
): boolean {
  const { opensAt, closesAt } = getVideoAccessWindow(appointment, settings);
  return now.getTime() >= opensAt.getTime() && now.getTime() < closesAt.getTime();
}

export type VideoAccessDeniedReason = "NOT_VIDEO" | "CANCELLED" | "TOO_EARLY" | "CLOSED";

export type VideoAccessCheck =
  | ({ isOpen: true } & VideoAccessWindow)
  | ({ isOpen: false; reason: VideoAccessDeniedReason } & VideoAccessWindow);

/**
 * Vérification complète pour entrer dans la salle (utilisée par le ticket 022-b) : rendez-vous en visio,
 * non annulé, fenêtre ouverte. Renvoie la fenêtre pour pouvoir afficher l'heure d'ouverture.
 */
export function checkVideoAccess(
  appointment: AppointmentTiming & { mode: AppointmentMode; status: AppointmentStatus },
  now: Date,
  settings: VideoAccessSettings = DEFAULT_VIDEO_ACCESS_SETTINGS,
): VideoAccessCheck {
  const accessWindow = getVideoAccessWindow(appointment, settings);
  if (appointment.mode !== "VIDEO") return { isOpen: false, reason: "NOT_VIDEO", ...accessWindow };
  if (appointment.status === "CANCELLED") return { isOpen: false, reason: "CANCELLED", ...accessWindow };
  if (now.getTime() < accessWindow.opensAt.getTime())
    return { isOpen: false, reason: "TOO_EARLY", ...accessWindow };
  if (now.getTime() >= accessWindow.closesAt.getTime())
    return { isOpen: false, reason: "CLOSED", ...accessWindow };
  return { isOpen: true, ...accessWindow };
}

function assertMinutes(value: number, name: string): void {
  if (!Number.isFinite(value) || value < 0) {
    throw new RangeError(`Réglage de la fenêtre de visio invalide : ${name} = ${value}`);
  }
}
