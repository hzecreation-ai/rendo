import { randomUUID } from "node:crypto";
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
import type { ActionPreview, ActionState, ActionStatus } from "./action-state";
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
  /** Rien à refaire : la fiche à jour suffit (annulation, suspension ou réactivation déjà faite). */
  | { kind: "UP_TO_DATE" }
  /** L'action n'est plus possible : la fiche montre la nouvelle situation et le dit. */
  | { kind: "SITUATION_CHANGED" }
  | { kind: "NOT_FOUND" }
  /** Le même écran, avec la saisie gardée. */
  | { kind: "FORM"; state: State };

/**
 * Effet montré. `sentence` : la phrase de l'échéance et de l'état, suivie de la formule, comme sur la fiche ; `intro` :
 * l'effet dit d'une phrase, sans formule. `after` est calculé par `@rdv/domain` ; son empreinte repart avec l'action.
 */
export function toActionPreview(
  before: SubscriptionStatus,
  after: SubscriptionStatus,
  texts: Partial<Omit<ActionPreview, "shownEffect" | "planText">>,
): ActionPreview {
  return {
    shownEffect: getShownEffectKey(before, after),
    intro: null,
    sentence: null,
    planText: texts.sentence ? planText(after) : null,
    warnings: [],
    infos: [],
    submitText: null,
    ...texts,
  };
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
    case "ALREADY_SUSPENDED":
    case "NOT_SUSPENDED":
      return { kind: "UP_TO_DATE" };
    case "DELETING":
    case "NOT_OPEN":
    case "NOT_LAST_ENTRY":
    case "SUSPENDED_MANUALLY":
    case "VIDEO_NOT_ACTIVATABLE":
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

/** Saisie d'un formulaire envoyé, avec l'effet qu'il montrait et sa clé. */
export interface SentAction<Field extends string> {
  values: Record<Field, string>;
  shownEffect: string;
  submissionKey: string;
}

/**
 * Déroulé commun des actions sans autre contrôle que leurs champs : annuler une ligne (059-m), prolonger, suspendre,
 * réactiver, activer la visio (059-n). Enregistre, ou dit pourquoi rien ne l'est, saisie gardée.
 */
export async function submitAction<Field extends string>(
  dependencies: AdminActionDependencies,
  professionalId: string,
  { values, shownEffect, submissionKey }: SentAction<Field>,
  action: {
    errors: ActionState<Field>["errors"];
    /** Effet d'après cette fiche ; `null` : la saisie ne le permet pas ; `"IMPOSSIBLE"` : l'action n'a plus lieu d'être. */
    toPreview: (record: AdminProfessionalRecord) => ActionPreview | null | "IMPOSSIBLE";
    save: () => Promise<{ targetId: string }>;
  },
): Promise<ActionOutcome<ActionState<Field>>> {
  const showForm = async (
    status: ActionStatus,
    changes: Partial<Pick<ActionState<Field>, "errors" | "submissionKey">> = {},
  ): Promise<ActionOutcome<ActionState<Field>>> => {
    const record = await readRecordForAction(dependencies, professionalId);
    if (record === null) return { kind: "NOT_FOUND" };
    const preview = record === "FAILED" ? null : action.toPreview(record);
    if (preview === "IMPOSSIBLE") return { kind: "SITUATION_CHANGED" };
    return {
      kind: "FORM",
      state: {
        status: record === "FAILED" ? "FAILED" : status,
        values,
        errors: {},
        preview,
        submissionKey,
        ...changes,
      },
    };
  };

  const errors = Object.fromEntries(
    Object.entries(action.errors).filter(([, text]) => text !== undefined),
  ) as ActionState<Field>["errors"];
  if (Object.keys(errors).length > 0) return showForm("INVALID", { errors });
  // Envoyé avant l'arrivée de l'aperçu : rien ne s'enregistre sans que l'effet ait été montré.
  if (shownEffect === "") return showForm("PREVIEWED");
  try {
    const { targetId } = await action.save();
    return { kind: "SAVED", targetId };
  } catch (error) {
    const refused = refusalOf(error);
    const closing = refused && closingOutcomeOf(refused.refusal);
    if (closing) return closing;
    // Clé déjà prise par une autre saisie : un premier envoi, dont la réponse s'est perdue, a été enregistré.
    if (refused?.field === "submissionKey") return showForm("CHANGED", { submissionKey: randomUUID() });
    return showForm(refused?.refusal === "SITUATION_CHANGED" ? "CHANGED" : "FAILED");
  }
}
