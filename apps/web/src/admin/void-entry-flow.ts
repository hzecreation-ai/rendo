import type { AdminProfessionalRecord } from "@rdv/db";
import {
  doesCloseBookings,
  doesCloseVideoOnly,
  mayDatedNoticeFollow,
  previewVoidLastEntry,
} from "@rdv/domain";
import {
  type ActionOutcome,
  type AdminActionDependencies,
  closingOutcomeOf,
  freeTextError,
  readRecordForAction,
  refusalOf,
  toActionPreview,
} from "./action-flow";
import type { ActionPreview, ActionStatus, VoidState } from "./action-state";
import { formatAdminDate } from "./admin-format";
import { ADMIN_TEXTS } from "./admin-texts";

/** « Annuler cette ligne » (ticket 059-m ; besoin US-A5) : la dernière ligne valable du registre, et elle seule. */

/** Effet de l'annulation de `entryId`, ou `null` si cette ligne n'est pas, ou plus, celle qui s'annule. */
export function toVoidPreview(
  { status: before, facts, voidableEntryId, entries }: AdminProfessionalRecord,
  entryId: string,
  now: Date,
): ActionPreview | null {
  if (voidableEntryId === null || voidableEntryId !== entryId) return null;
  const after = previewVoidLastEntry(facts, now);
  if (after === null || after.dueOn === null) return null;
  const { cancelEntry, status } = ADMIN_TEXTS;
  const isActivation = entries.find(({ id }) => id === entryId)?.kind === "VIDEO_ACTIVATED";
  return toActionPreview(before, after, {
    sentence: isActivation
      ? cancelEntry.dueUnchanged(status[after.state])
      : cancelEntry.preview(formatAdminDate(after.dueOn), status[after.state]),
    warnings: [
      ...(doesCloseBookings(before, after) ? [cancelEntry.suspends] : []),
      ...(doesCloseVideoOnly(before, after) ? [cancelEntry.videoCloses] : []),
    ],
    infos: mayDatedNoticeFollow(after, now) ? [cancelEntry.emailMayFollow] : [],
  });
}

/** Annule la ligne, ou dit pourquoi elle ne l'est pas. Déjà annulée (double envoi) : la fiche à jour. */
export async function submitVoidEntry(
  dependencies: AdminActionDependencies,
  professionalId: string,
  entryId: string,
  sent: { values: VoidState["values"]; shownEffect: string; submissionKey: string },
): Promise<ActionOutcome<VoidState>> {
  const { admin, now } = dependencies;
  const { values, shownEffect, submissionKey } = sent;

  const showForm = async (
    status: ActionStatus,
    errors: VoidState["errors"] = {},
  ): Promise<ActionOutcome<VoidState>> => {
    const record = await readRecordForAction(dependencies, professionalId);
    if (record === null) return { kind: "NOT_FOUND" };
    const preview = record === "FAILED" ? null : toVoidPreview(record, entryId, now);
    // Une autre ligne a été notée, ou celle-ci annulée : il n'y a plus rien à montrer ici.
    if (record !== "FAILED" && preview === null) return { kind: "SITUATION_CHANGED" };
    return {
      kind: "FORM",
      state: { status: preview === null ? "FAILED" : status, values, errors, preview, submissionKey },
    };
  };

  const reasonError = freeTextError(values.reason, { isRequired: true });
  if (reasonError) return showForm("INVALID", { reason: reasonError });
  try {
    const { targetId } = await admin.voidLastEntry(dependencies, professionalId, {
      entryId,
      reason: values.reason,
      shownEffect,
    });
    return { kind: "SAVED", targetId };
  } catch (error) {
    const refused = refusalOf(error);
    const closing = refused && closingOutcomeOf(refused.refusal);
    if (closing) return closing;
    return showForm(refused?.refusal === "SITUATION_CHANGED" ? "CHANGED" : "FAILED");
  }
}
