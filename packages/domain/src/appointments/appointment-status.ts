/**
 * Statuts d'un rendez-vous et transitions permises (architecture, partie 5.2 ; ticket 004, CA1).
 *
 * - `BOOKED` (réservé) → `CONFIRMED` (le client a appuyé sur « Je confirme ») ;
 * - `BOOKED` ou `CONFIRMED` → `CANCELLED` (par le client ou par le professionnel) ;
 * - toute autre transition est refusée ;
 * - `COMPLETED` n'est jamais enregistré : il est calculé quand l'heure de fin est passée
 *   pour un rendez-vous non annulé ;
 * - `NO_SHOW` existe dans le modèle mais n'est jamais produit en V1 (partie 13.4).
 */

export type AppointmentStatus = "BOOKED" | "CONFIRMED" | "CANCELLED" | "COMPLETED" | "NO_SHOW";

/** Mode d'un rendez-vous, recopié de la plage horaire au moment de la réservation (décision 20.4). */
export type AppointmentMode = "VIDEO" | "IN_PERSON";

/** Auteur d'une annulation. */
export type CancelledBy = "CLIENT" | "PROFESSIONAL";

/** Action demandée sur un rendez-vous. */
export type AppointmentAction = { type: "CONFIRM" } | { type: "CANCEL"; cancelledBy: CancelledBy };

/** Ce dont la logique des statuts a besoin d'un rendez-vous. */
export interface AppointmentStatusInput {
  status: AppointmentStatus;
  startsAt: Date;
  endsAt: Date;
}

/** Statuts de départ permis pour chaque action. */
const ALLOWED_SOURCE_STATUSES: Readonly<Record<AppointmentAction["type"], readonly AppointmentStatus[]>> = {
  CONFIRM: ["BOOKED"],
  CANCEL: ["BOOKED", "CONFIRMED"],
};

export type StatusTransitionResult =
  | { isAllowed: true; status: "CONFIRMED" }
  | { isAllowed: true; status: "CANCELLED"; cancelledBy: CancelledBy }
  | { isAllowed: false; reason: "TRANSITION_NOT_ALLOWED"; from: AppointmentStatus };

/**
 * Statut à montrer à un instant donné : un rendez-vous réservé ou confirmé dont l'heure de fin
 * est atteinte compte comme passé (`COMPLETED`), sans action du professionnel.
 */
export function getEffectiveStatus(
  appointment: Pick<AppointmentStatusInput, "status" | "endsAt">,
  now: Date,
): AppointmentStatus {
  const isActive = appointment.status === "BOOKED" || appointment.status === "CONFIRMED";
  if (isActive && now.getTime() >= appointment.endsAt.getTime()) return "COMPLETED";
  return appointment.status;
}

/** Vrai si l'action est permise depuis ce statut (sans tenir compte de l'heure). */
export function canTransition(from: AppointmentStatus, actionType: AppointmentAction["type"]): boolean {
  return ALLOWED_SOURCE_STATUSES[actionType].includes(from);
}

/**
 * Applique une action au statut d'un rendez-vous, à l'instant `now`.
 * Le statut de départ est le statut effectif : un rendez-vous terminé (`COMPLETED`) ne change plus.
 */
export function transitionStatus(
  appointment: Pick<AppointmentStatusInput, "status" | "endsAt">,
  action: AppointmentAction,
  now: Date,
): StatusTransitionResult {
  const from = getEffectiveStatus(appointment, now);
  if (!canTransition(from, action.type)) {
    return { isAllowed: false, reason: "TRANSITION_NOT_ALLOWED", from };
  }
  if (action.type === "CONFIRM") return { isAllowed: true, status: "CONFIRMED" };
  return { isAllowed: true, status: "CANCELLED", cancelledBy: action.cancelledBy };
}

/** Vrai si le rendez-vous a commencé à l'instant `now`. */
export function hasStarted(appointment: Pick<AppointmentStatusInput, "startsAt">, now: Date): boolean {
  return now.getTime() >= appointment.startsAt.getTime();
}
