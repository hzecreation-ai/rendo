import type { AdminProfessionalRecord } from "@rdv/db";
import { previewVideoActivation } from "@rdv/domain";
import {
  type ActionOutcome,
  type AdminActionDependencies,
  type SentAction,
  freeTextError,
  submitAction,
  toActionPreview,
} from "./action-flow";
import type { ActionPreview, ReasonField, ReasonState } from "./action-state";
import { formatAdminDate } from "./admin-format";
import { ADMIN_TEXTS } from "./admin-texts";
import { toSecondaryActions } from "./professional-record-view";

/** « Activer la visio » (ticket 059-n, CA9 ; besoin US-A6 bis) : jusqu'à l'échéance, qui ne change pas. */

/** Effet de l'activation, ou `null` si elle n'est pas possible. */
export function toVideoPreview(record: AdminProfessionalRecord, now: Date): ActionPreview | null {
  if (!toSecondaryActions(record).includes("ACTIVATE_VIDEO")) return null;
  const { status: before, facts } = record;
  const after = previewVideoActivation(facts, now);
  if (after.dueOn === null) return null;
  const { video } = ADMIN_TEXTS;
  const date = formatAdminDate(after.dueOn);
  return toActionPreview(before, after, {
    intro: before.isVideoIncluded ? video.effectAlreadyOpen(date) : video.effect(date),
    submitText: video.submit(date),
  });
}

/** Active la visio, ou dit pourquoi rien n'est enregistré. Un envoi répété rend la première réponse. */
export async function submitVideoActivation(
  dependencies: AdminActionDependencies,
  professionalId: string,
  sent: SentAction<ReasonField>,
): Promise<ActionOutcome<ReasonState>> {
  const { reason } = sent.values;
  return submitAction(dependencies, professionalId, sent, {
    errors: { reason: freeTextError(reason, { isRequired: true }) },
    toPreview: (record) => toVideoPreview(record, dependencies.now) ?? "IMPOSSIBLE",
    save: () =>
      dependencies.admin.activateVideo(dependencies, professionalId, {
        submissionKey: sent.submissionKey,
        shownEffect: sent.shownEffect,
        reason,
      }),
  });
}
