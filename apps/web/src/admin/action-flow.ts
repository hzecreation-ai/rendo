import {
  type AdminActionRefusal,
  AdminActionRefusedError,
  type AdminProfessionalRecord,
  type AdminScope,
  type SubscriptionOpening,
} from "@rdv/db";
import {
  SUBSCRIPTION_TEXT_MAX_LENGTH,
  type SubscriptionStatus,
  cleanSubscriptionText,
  getShownEffectKey,
} from "@rdv/domain";
import { describeAuthError } from "../auth/auth-journal";
import { planText } from "./action-labels";
import type { ActionPreview } from "./action-state";
import { ADMIN_TEXTS } from "./admin-texts";

/**
 * Pièces communes aux actions de la fiche (ticket 059-m ; reprises par le 059-n) : l'effet montré avant d'enregistrer,
 * et ce que devient chaque refus du serveur.
 */

export interface AdminActionDependencies {
  /** Donné par l'action serveur, après sa garde. */
  admin: AdminScope;
  actorUserId: string;
  opening: SubscriptionOpening;
  now: Date;
}

export type ActionOutcome<State> =
  /** Enregistré, maintenant ou par un premier envoi identique. */
  | { kind: "SAVED"; targetId: string }
  /** Rien à refaire : la fiche à jour suffit (annulation déjà faite). */
  | { kind: "UP_TO_DATE" }
  /** L'action n'est plus possible : la fiche montre la nouvelle situation et le dit. */
  | { kind: "SITUATION_CHANGED" }
  | { kind: "NOT_FOUND" }
  /** Le même écran, avec la saisie gardée. */
  | { kind: "FORM"; state: State };

/**
 * Effet montré : la phrase de l'échéance et de l'état, puis la formule, comme sur la fiche. `after` est calculé par
 * `@rdv/domain` ; son empreinte repart avec l'action.
 */
export function toActionPreview(
  before: SubscriptionStatus,
  after: SubscriptionStatus,
  texts: Pick<ActionPreview, "sentence" | "warnings" | "infos">,
): ActionPreview {
  return { shownEffect: getShownEffectKey(before, after), planText: planText(after), ...texts };
}

/** Erreur d'un texte libre, dite à côté du champ. Le serveur la recontrôle en enregistrant. */
export function freeTextError(typed: string, { isRequired }: { isRequired: boolean }): string | undefined {
  const text = cleanSubscriptionText(typed);
  if (text === null) return isRequired ? ADMIN_TEXTS.reason.required : undefined;
  return text.length > SUBSCRIPTION_TEXT_MAX_LENGTH
    ? ADMIN_TEXTS.error.textTooLong(SUBSCRIPTION_TEXT_MAX_LENGTH)
    : undefined;
}

/** Nom du refus, ou `null` pour une panne, alors notée au journal du serveur. */
export function refusalOf(error: unknown): AdminActionRefusedError | null {
  if (error instanceof AdminActionRefusedError) return error;
  console.error("Administration : lecture ou action impossible.", describeAuthError([error]));
  return null;
}

/** Refus qui ferment l'écran de l'action, quelle qu'elle soit. */
export function closingOutcomeOf(
  refusal: AdminActionRefusal,
): Exclude<ActionOutcome<never>, { kind: "SAVED" | "FORM" }> | null {
  switch (refusal) {
    case "NOT_FOUND":
      return { kind: "NOT_FOUND" };
    case "ALREADY_VOIDED":
      return { kind: "UP_TO_DATE" };
    case "DELETING":
    case "NOT_OPEN":
    case "NOT_LAST_ENTRY":
      return { kind: "SITUATION_CHANGED" };
    default:
      return null;
  }
}

/** Fiche relue ; `"FAILED"` : lecture impossible, déjà notée au journal. */
export async function readRecordForAction(
  { admin, opening, now }: Pick<AdminActionDependencies, "admin" | "opening" | "now">,
  professionalId: string,
): Promise<AdminProfessionalRecord | null | "FAILED"> {
  try {
    return await admin.findProfessional(professionalId, { opening, now });
  } catch (error) {
    refusalOf(error);
    return "FAILED";
  }
}
