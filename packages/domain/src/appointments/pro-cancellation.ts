/**
 * Annulation d'un rendez-vous par le professionnel, depuis l'écran P6 (ticket 018, CA2 et CA3).
 *
 * Le domaine permet encore d'annuler pendant la séance (ticket 004) ; l'écran ne le propose pas : plus de bouton
 * « Annuler » dès l'heure de début (recette PO du ticket 004, S-023). Le message d'annulation n'est plus envoyé
 * après le début (règle 5.2) : un client qui attend ne serait pas prévenu.
 */
import type { ExistingReminder } from "../reminders/reminder-schedule";
import {
  type AppointmentStatusInput,
  type CancelledBy,
  getEffectiveStatus,
  hasStarted,
} from "./appointment-status";
import { type CancellationPlan, planCancellation } from "./cancellation";

/** Ce que l'écran P6 lit d'un rendez-vous pour choisir ses actions. */
export interface ProAppointmentStateInput extends AppointmentStatusInput {
  cancelledBy: CancelledBy | null;
}

/** Ce que l'écran P6 montre à l'instant `now`. */
export interface ProAppointmentState {
  /** « Annuler le rendez-vous » proposé : réservé ou confirmé, et l'heure de début pas encore atteinte. */
  canCancel: boolean;
  /** Séance en cours (début atteint, fin pas encore) d'un rendez-vous non annulé : phrase `started`. */
  isInProgress: boolean;
  /** Heure de fin atteinte d'un rendez-vous non annulé : étiquette « Passé ». */
  isPast: boolean;
}

function isActive(status: AppointmentStatusInput["status"]): boolean {
  return status === "BOOKED" || status === "CONFIRMED";
}

/** Actions et mentions de l'écran P6 à l'instant `now`. */
export function getProAppointmentState(
  appointment: ProAppointmentStateInput,
  now: Date,
): ProAppointmentState {
  const isPast = getEffectiveStatus(appointment, now) === "COMPLETED";
  const isStillActive = isActive(appointment.status) && !isPast;
  const started = hasStarted(appointment, now);
  return {
    canCancel: isStillActive && !started,
    isInProgress: isStillActive && started,
    isPast,
  };
}

/** Raison d'un refus d'annuler depuis P6. */
export type ProCancellationRefusal =
  /** Déjà annulé par le professionnel (double envoi) : même effet qu'une annulation réussie. */
  | "ALREADY_CANCELLED_BY_PROFESSIONAL"
  /** Annulé par le client entre l'ouverture de l'écran et l'appui sur « Oui ». */
  | "CANCELLED_BY_CLIENT"
  /** Heure de début atteinte (commencé ou passé) entre-temps. */
  | "STARTED";

export type ProCancellationDecision =
  { isAllowed: true; plan: CancellationPlan } | { isAllowed: false; reason: ProCancellationRefusal };

/**
 * Décide l'annulation demandée sur P6 à l'instant `now`, d'après l'état **relu** du rendez-vous (dans la même
 * transaction que l'écriture) : annulé → refus (et l'auteur de l'annulation dit lequel) ; heure de début atteinte →
 * refus ; sinon le plan de `planCancellation` (rappels à sauter, message d'annulation à créer).
 */
export function decideProCancellation(
  appointment: ProAppointmentStateInput,
  now: Date,
  reminders: readonly ExistingReminder[],
): ProCancellationDecision {
  if (appointment.status === "CANCELLED") {
    return {
      isAllowed: false,
      reason:
        appointment.cancelledBy === "PROFESSIONAL"
          ? "ALREADY_CANCELLED_BY_PROFESSIONAL"
          : "CANCELLED_BY_CLIENT",
    };
  }
  if (!getProAppointmentState(appointment, now).canCancel) return { isAllowed: false, reason: "STARTED" };
  const result = planCancellation(appointment, "PROFESSIONAL", now, reminders);
  // Réservé ou confirmé et pas commencé : la transition est toujours permise (garde de type seulement).
  if (!result.isAllowed) return { isAllowed: false, reason: "STARTED" };
  return { isAllowed: true, plan: result.plan };
}
