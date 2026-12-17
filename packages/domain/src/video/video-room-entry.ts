/**
 * Entrée dans la salle de visio d'un rendez-vous (ticket 022-b ; ADR 003 ; architecture, parties 6.1, 8.2 et 9.3).
 *
 * Règles pures, sans base ni réseau : qui entre (rôle et nom affiché), quand (fenêtre d'accès du ticket 004),
 * si la salle a encore de la place, et combien de minutes-participant compter à la sortie d'une personne.
 */
import type { AppointmentMode, AppointmentStatus } from "../appointments/appointment-status";
import { DEFAULT_VIDEO_ACCESS_SETTINGS, type VideoAccessSettings, checkVideoAccess } from "./video-access";

/** Deux personnes au plus dans une salle : le professionnel et son client (ADR 003). */
export const VIDEO_ROOM_CAPACITY = 2;

/**
 * Rôle dans la salle, qui sert aussi d'**identité** dans le jeton d'accès (CA3) : jamais un numéro de téléphone,
 * une adresse ni un identifiant de la base. Une même identité qui revient (reconnexion, autre onglet) remplace sa
 * connexion précédente : c'est ce qui permet de revenir après une coupure de réseau.
 */
export type VideoRole = "professional" | "client";

export const VIDEO_ROLES: readonly VideoRole[] = ["professional", "client"];

/**
 * Raison d'un refus d'entrer, rendue à l'écran C5 (ticket 022-c), qui la traduit ; aucun texte visible ici.
 * - `LINK_INVALID` : lien personnel inconnu, expiré ou d'un autre usage (sans dire lequel : ticket 021-b, CA3) ;
 * - `NOT_FOUND` : rendez-vous inconnu ou d'un autre professionnel (sans dire lequel) ;
 * - `NOT_VIDEO` : rendez-vous sur place ;
 * - `CANCELLED` : rendez-vous annulé ;
 * - `TOO_EARLY` : l'accès n'est pas encore ouvert (avec l'heure d'ouverture) ;
 * - `ENDED` : l'accès est fermé (fin du rendez-vous + 30 minutes) ;
 * - `ROOM_FULL` : deux autres personnes sont déjà dans la salle.
 */
export type VideoEntryRefusal =
  "LINK_INVALID" | "NOT_FOUND" | "NOT_VIDEO" | "CANCELLED" | "TOO_EARLY" | "ENDED" | "ROOM_FULL";

/** Ce que la décision d'entrée doit savoir du rendez-vous. */
export interface VideoEntryAppointment {
  startsAt: Date;
  endsAt: Date;
  mode: AppointmentMode;
  status: AppointmentStatus;
}

export type VideoEntryTimingCheck =
  | { isAllowed: true; opensAt: Date; closesAt: Date }
  | {
      isAllowed: false;
      reason: "NOT_VIDEO" | "CANCELLED" | "TOO_EARLY" | "ENDED";
      opensAt: Date;
      closesAt: Date;
    };

/**
 * Le rendez-vous permet-il d'entrer maintenant ? Visio, non annulé, fenêtre ouverte (ticket 004, CA5).
 * La fermeture empêche d'**entrer** ou de **revenir** ; elle ne coupe pas une séance en cours (décision du PO du
 * 2026-12-14) : rien ici ne met quelqu'un dehors.
 */
export function checkVideoEntryTiming(
  appointment: VideoEntryAppointment,
  now: Date,
  settings: VideoAccessSettings = DEFAULT_VIDEO_ACCESS_SETTINGS,
): VideoEntryTimingCheck {
  const check = checkVideoAccess(appointment, now, settings);
  const { opensAt, closesAt } = check;
  if (check.isOpen) return { isAllowed: true, opensAt, closesAt };
  const reason = check.reason === "CLOSED" ? "ENDED" : check.reason;
  return { isAllowed: false, reason, opensAt, closesAt };
}

/**
 * Reste-t-il une place pour ce rôle ? Une identité déjà présente revient (sa connexion est remplacée) ; une autre
 * n'entre que s'il y a moins de deux personnes (CA2). `presentIdentities` : identités vues par le serveur de visio.
 */
export function hasRoomForRole(presentIdentities: readonly string[], role: VideoRole): boolean {
  const others = new Set(presentIdentities.filter((identity) => identity !== role));
  return others.size < VIDEO_ROOM_CAPACITY;
}

/** Plus longue présence comptée d'un seul tenant : au-delà, l'heure d'entrée reçue est jugée fausse. */
export const MAX_VIDEO_PRESENCE_MIN = 24 * 60;

/**
 * Minutes-participant d'une présence dans la salle (CA4), de l'entrée à la sortie d'une personne : arrondies à la
 * minute **supérieure** (une présence de 10 secondes compte 1 minute), comme une facturation à la minute
 * entamée [hypothèse, à comparer au relevé de LiveKit pendant le pilote]. Chaque reconnexion est une nouvelle
 * présence : des déconnexions répétées peuvent donc compter un peu plus que le temps réel (une minute au plus par
 * présence), jamais moins. Heures absentes, inversées ou incohérentes : 0 ; plus de 24 heures : plafonné.
 */
export function countVideoParticipantMinutes(joinedAt: Date | undefined, leftAt: Date): number {
  if (!joinedAt) return 0;
  const durationMs = leftAt.getTime() - joinedAt.getTime();
  if (!Number.isFinite(durationMs) || durationMs <= 0) return 0;
  return Math.min(Math.ceil(durationMs / 60_000), MAX_VIDEO_PRESENCE_MIN);
}
