/**
 * Choix du modèle WhatsApp d'un message lié à un rendez-vous (ADR 004 ; ticket 004, CA6).
 *
 * Tant que la visio n'est pas rendue visible (interrupteur `VIDEO_VISIBLE`, faux par défaut, ticket 022-z),
 * un rendez-vous en visio reçoit lui aussi `rappel_sur_place` : ce modèle ne parle donc jamais du lieu.
 */
import type { AppointmentMode } from "../appointments/appointment-status";
import type { ReminderKind } from "./reminder-schedule";

/** Langues des modèles WhatsApp (français et arabe dès le lancement). */
export type MessageLocale = "fr" | "ar";

export type WhatsAppTemplateName = "rappel_visio" | "rappel_sur_place" | "annulation_par_le_professionnel";

/** Valeur par défaut de l'interrupteur `VIDEO_VISIBLE` : la visio reste cachée. */
export const DEFAULT_IS_VIDEO_VISIBLE = false;

export interface ReminderTemplateInput {
  kind: ReminderKind;
  mode: AppointmentMode;
  /** Langue du rendez-vous. */
  locale: MessageLocale;
}

export interface ReminderTemplate {
  templateName: WhatsAppTemplateName;
  locale: MessageLocale;
}

/** Modèle et langue du message à envoyer. */
export function selectReminderTemplate(
  input: ReminderTemplateInput,
  isVideoVisible: boolean = DEFAULT_IS_VIDEO_VISIBLE,
): ReminderTemplate {
  return { templateName: selectTemplateName(input, isVideoVisible), locale: input.locale };
}

function selectTemplateName(input: ReminderTemplateInput, isVideoVisible: boolean): WhatsAppTemplateName {
  if (input.kind === "CANCELLED_BY_PROFESSIONAL") return "annulation_par_le_professionnel";
  return input.mode === "VIDEO" && isVideoVisible ? "rappel_visio" : "rappel_sur_place";
}
