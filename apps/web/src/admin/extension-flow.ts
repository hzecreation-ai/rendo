import type { AdminProfessionalRecord } from "@rdv/db";
import { parseExtensionDays, previewExtension } from "@rdv/domain";
import {
  type ActionOutcome,
  type AdminActionDependencies,
  type SentAction,
  freeTextError,
  readRecordForAction,
  submitAction,
  toActionPreview,
} from "./action-flow";
import type { ActionPreview, ExtensionField, ExtensionState } from "./action-state";
import { formatAdminDate } from "./admin-format";
import { ADMIN_TEXTS } from "./admin-texts";
import { toSecondaryActions } from "./professional-record-view";

/** « Prolonger » (ticket 059-n ; besoin US-A6) : des jours offerts, sans montant ni e-mail. */

/** Aperçu, ou `null` tant que le nombre de jours n'est pas valable ou si l'action n'est pas possible. */
export function toExtensionPreview(
  record: AdminProfessionalRecord,
  typedDays: string,
  now: Date,
): ActionPreview | null {
  const days = parseExtensionDays(typedDays);
  const { status: before, facts } = record;
  if (days === null || before.dueOn === null || !toSecondaryActions(record).includes("EXTEND")) return null;
  const after = previewExtension(facts, days, now);
  if (after.dueOn === null) return null;
  const { payment, extend, status } = ADMIN_TEXTS;
  const newDate = formatAdminDate(after.dueOn);
  return toActionPreview(before, after, {
    sentence: payment.preview(formatAdminDate(before.dueOn), newDate, status[after.state]),
    submitText: extend.submit(newDate),
  });
}

/** Aperçu demandé par l'écran quand le nombre de jours change. Fiche absente ou illisible : aucun. */
export async function previewExtensionEffect(
  dependencies: AdminActionDependencies,
  professionalId: string,
  { days }: { days: string },
): Promise<ActionPreview | null> {
  const record = await readRecordForAction(dependencies, professionalId);
  return record === null || record === "FAILED" ? null : toExtensionPreview(record, days, dependencies.now);
}

/** Prolonge, ou dit pourquoi rien n'est enregistré. Un envoi répété rend la première réponse. */
export async function submitExtension(
  dependencies: AdminActionDependencies,
  professionalId: string,
  sent: SentAction<ExtensionField>,
): Promise<ActionOutcome<ExtensionState>> {
  const { reason } = sent.values;
  const days = parseExtensionDays(sent.values.days);
  return submitAction(dependencies, professionalId, sent, {
    errors: {
      days: days === null ? ADMIN_TEXTS.extend.error.days : undefined,
      reason: freeTextError(reason, { isRequired: true }),
    },
    toPreview: (record) =>
      toSecondaryActions(record).includes("EXTEND")
        ? toExtensionPreview(record, sent.values.days, dependencies.now)
        : "IMPOSSIBLE",
    save: () =>
      dependencies.admin.grantExtension(dependencies, professionalId, {
        submissionKey: sent.submissionKey,
        shownEffect: sent.shownEffect,
        days: days!,
        reason,
      }),
  });
}
