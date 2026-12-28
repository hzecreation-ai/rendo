"use server";

import { forAdmin, getDb } from "@rdv/db";
import { notFound, redirect } from "next/navigation";
import type { AdminAccount } from "../../../../../../admin/admin-account";
import type { ActionOutcome, AdminActionDependencies } from "../../../../../../admin/action-flow";
import {
  type ActionPreview,
  PAYMENT_FIELDS,
  type PaymentState,
  SHOWN_EFFECT_FIELD,
  SUBMISSION_KEY_FIELD,
  VOID_FIELDS,
  type VoidState,
  keepSent,
  readValues,
} from "../../../../../../admin/action-state";
import { adminRecordPath, adminRecordResultPath } from "../../../../../../admin/admin-address";
import { previewPaymentEffect, submitPayment } from "../../../../../../admin/payment-flow";
import { sendPaymentReceivedEmail } from "../../../../../../admin/subscription-email-sender";
import { submitVoidEntry } from "../../../../../../admin/void-entry-flow";
import { getEmailSender } from "../../../../../../auth/server";
import { sentText } from "../../../../../../components/send-failure";
import { findAdminForWriting, requireAdmin } from "../../../../../../server/admin-guard";
import { readContactEmail } from "../../../../../../server/contact-email";
import { readSubscriptionConfig } from "../../../../../../server/subscription-config";

/**
 * Actions de la fiche (ticket 059-m). Chacune passe d'abord par la garde. Celles qui enregistrent veulent un code de moins
 * de 15 minutes ; sinon elles rendent la saisie et demandent un nouveau code, sans rien lire ni écrire.
 */

function toDependencies(account: AdminAccount): AdminActionDependencies {
  const now = new Date();
  return {
    admin: forAdmin(getDb()),
    actorUserId: account.userId,
    opening: readSubscriptionConfig(process.env, now),
    now,
  };
}

const readSent = (formData: FormData) => ({
  shownEffect: sentText(formData, SHOWN_EFFECT_FIELD),
  submissionKey: sentText(formData, SUBMISSION_KEY_FIELD),
});

/** Le même écran, ou la fiche. */
function showOutcome<State>(outcome: ActionOutcome<State>, professionalId: string): State {
  switch (outcome.kind) {
    case "FORM":
      return outcome.state;
    case "NOT_FOUND":
      return notFound();
    case "SAVED":
      return redirect(adminRecordResultPath(professionalId, "SAVED"));
    case "SITUATION_CHANGED":
      return redirect(adminRecordResultPath(professionalId, "CHANGED"));
    case "UP_TO_DATE":
      return redirect(adminRecordPath(professionalId));
  }
}

/** Effet d'un paiement, recalculé à chaque choix. N'enregistre rien : le code de la consultation suffit. */
export async function previewPaymentAction(
  professionalId: string,
  input: { plan: string; months: string; receivedOn: string },
): Promise<ActionPreview | null> {
  const account = await requireAdmin("READ");
  const { plan, months, receivedOn } = input;
  return previewPaymentEffect(toDependencies(account), String(professionalId), {
    plan: String(plan),
    months: String(months),
    receivedOn: String(receivedOn),
  });
}

export async function recordPaymentAction(
  professionalId: string,
  previous: PaymentState,
  formData: FormData,
): Promise<PaymentState> {
  const account = await findAdminForWriting();
  if (!account) return keepSent(previous, PAYMENT_FIELDS, formData, "CODE_REQUIRED");
  const dependencies = toDependencies(account);
  const outcome = await submitPayment(dependencies, professionalId, {
    values: readValues(PAYMENT_FIELDS, formData),
    ...readSent(formData),
  });
  if (outcome.kind === "SAVED") {
    await sendPaymentReceivedEmail(
      {
        db: getDb(),
        admin: dependencies.admin,
        opening: dependencies.opening,
        contact: readContactEmail(),
        getSender: getEmailSender,
      },
      professionalId,
      outcome.targetId,
    );
  }
  return showOutcome(outcome, professionalId);
}

export async function voidEntryAction(
  professionalId: string,
  entryId: string,
  previous: VoidState,
  formData: FormData,
): Promise<VoidState> {
  const account = await findAdminForWriting();
  if (!account) return keepSent(previous, VOID_FIELDS, formData, "CODE_REQUIRED");
  const outcome = await submitVoidEntry(toDependencies(account), professionalId, entryId, {
    values: readValues(VOID_FIELDS, formData),
    ...readSent(formData),
  });
  return showOutcome(outcome, professionalId);
}
