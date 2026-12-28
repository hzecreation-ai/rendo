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
  type SentAction,
  freeTextError,
  submitAction,
  toActionPreview,
} from "./action-flow";
import type { ActionPreview, ReasonField, ReasonState } from "./action-state";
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
  sent: SentAction<ReasonField>,
): Promise<ActionOutcome<ReasonState>> {
  const { reason } = sent.values;
  return submitAction(dependencies, professionalId, sent, {
    errors: { reason: freeTextError(reason, { isRequired: true }) },
    // Une autre ligne a été notée, ou celle-ci annulée : il n'y a plus rien à montrer ici.
    toPreview: (record) => toVoidPreview(record, entryId, dependencies.now) ?? "IMPOSSIBLE",
    save: () =>
      dependencies.admin.voidLastEntry(dependencies, professionalId, {
        entryId,
        reason,
        shownEffect: sent.shownEffect,
      }),
  });
}
