import type { AdminProfessionalRecord } from "@rdv/db";
import {
  getReactivationEffectKey,
  isBookingOpen,
  mayDatedNoticeFollow,
  previewReactivation,
  previewSuspension,
} from "@rdv/domain";
import {
  type ActionOutcome,
  type AdminActionDependencies,
  type SentAction,
  freeTextError,
  submitAction,
  toActionPreview,
} from "./action-flow";
import type { ActionPreview, ReactivateState, ReasonField, ReasonState } from "./action-state";
import { formatAdminDate } from "./admin-format";
import { ADMIN_TEXTS } from "./admin-texts";
import { toSecondaryActions } from "./professional-record-view";

/** « Suspendre » et « Réactiver » (ticket 059-n ; besoins US-A7 et US-A8), même avant l'ouverture de l'abonnement. */

/** Effet d'une suspension, ou `null` si le compte est déjà suspendu à la main ou en suppression. */
export function toSuspensionPreview(record: AdminProfessionalRecord, now: Date): ActionPreview | null {
  if (!toSecondaryActions(record).includes("SUSPEND")) return null;
  return toActionPreview(record.status, previewSuspension(record.facts, now), {
    intro: ADMIN_TEXTS.suspend.effect,
  });
}

/** Suspend, ou dit pourquoi rien n'est enregistré. Déjà suspendu (double envoi) : la fiche à jour. */
export async function submitSuspension(
  dependencies: AdminActionDependencies,
  professionalId: string,
  sent: SentAction<ReasonField>,
): Promise<ActionOutcome<ReasonState>> {
  const { reason } = sent.values;
  const outcome = await submitAction(dependencies, professionalId, sent, {
    errors: { reason: freeTextError(reason, { isRequired: true }) },
    toPreview: (record) => toSuspensionPreview(record, dependencies.now) ?? "IMPOSSIBLE",
    save: () =>
      dependencies.admin.suspend(dependencies, professionalId, { reason, shownEffect: sent.shownEffect }),
  });
  // Cet écran ne dit ni l'échéance ni l'état : seule la fiche montre ce qui a changé.
  return outcome.kind === "FORM" && outcome.state.status === "CHANGED"
    ? { kind: "SITUATION_CHANGED" }
    : outcome;
}

/** Effet d'une réactivation, ou `null` si le compte n'est pas suspendu à la main. */
export function toReactivationPreview(record: AdminProfessionalRecord, now: Date): ActionPreview | null {
  if (!toSecondaryActions(record).includes("REACTIVATE")) return null;
  const after = previewReactivation(record.facts, now);
  const { reactivate, record: texts } = ADMIN_TEXTS;
  const willReopen = isBookingOpen(after.state);
  const mayEmailFollow = mayDatedNoticeFollow(after, now);
  return toActionPreview(record.status, after, {
    shownEffect: getReactivationEffectKey(record.status, after, now),
    // Avant l'ouverture, aucune échéance.
    intro: after.dueOn === null ? null : texts.dueDate(formatAdminDate(after.dueOn)),
    warnings: willReopen ? [] : [reactivate.stillUnpaid],
    infos: mayEmailFollow
      ? [...(willReopen ? [reactivate.effect] : []), reactivate.emailMayFollow]
      : [`${reactivate.effect} ${reactivate.noEmail}`],
  });
}

/** Réactive, ou dit pourquoi rien n'est enregistré. Déjà réactivé (double envoi) : la fiche à jour. */
export async function submitReactivation(
  dependencies: AdminActionDependencies,
  professionalId: string,
  sent: SentAction<never>,
): Promise<ActionOutcome<ReactivateState>> {
  return submitAction(dependencies, professionalId, sent, {
    errors: {},
    toPreview: (record) => toReactivationPreview(record, dependencies.now) ?? "IMPOSSIBLE",
    save: () =>
      dependencies.admin.reactivate(dependencies, professionalId, { shownEffect: sent.shownEffect }),
  });
}
