"use server";

import { forAdmin, getDb } from "@rdv/db";
import { notFound, redirect } from "next/navigation";
import type { AdminAccount } from "../../../../../../admin/admin-account";
import type { ActionOutcome, AdminActionDependencies } from "../../../../../../admin/action-flow";
import {
  type ActionPreview,
  EXTENSION_FIELDS,
  type ExtensionState,
  PAYMENT_FIELDS,
  type PaymentState,
  REASON_FIELDS,
  type ReactivateState,
  type ReasonState,
  SHOWN_EFFECT_FIELD,
  SUBMISSION_KEY_FIELD,
  keepSent,
  readValues,
} from "../../../../../../admin/action-state";
import { adminRecordPath, adminRecordResultPath } from "../../../../../../admin/admin-address";
import { previewExtensionEffect, submitExtension } from "../../../../../../admin/extension-flow";
import { previewPaymentEffect, submitPayment } from "../../../../../../admin/payment-flow";
import {
  type AdminEmailDependencies,
  sendManualSuspensionEmail,
  sendPaymentReceivedEmail,
} from "../../../../../../admin/subscription-email-sender";
import { submitReactivation, submitSuspension } from "../../../../../../admin/suspension-flow";
import { submitVideoActivation } from "../../../../../../admin/video-flow";
import { submitVoidEntry } from "../../../../../../admin/void-entry-flow";
import { getEmailSender } from "../../../../../../auth/server";
import { sentText } from "../../../../../../components/send-failure";
import { findAdminForWriting, requireAdmin } from "../../../../../../server/admin-guard";
import { readContactEmail } from "../../../../../../server/contact-email";
import { readSubscriptionConfig } from "../../../../../../server/subscription-config";

/**
 * Actions de la fiche (tickets 059-m et 059-n). Chacune passe d'abord par la garde. Celles qui enregistrent veulent un code de moins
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

function toEmailDependencies({ admin, opening }: AdminActionDependencies): AdminEmailDependencies {
  return { db: getDb(), admin, opening, contact: readContactEmail(), getSender: getEmailSender };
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
    await sendPaymentReceivedEmail(toEmailDependencies(dependencies), professionalId, outcome.targetId);
  }
  return showOutcome(outcome, professionalId);
}

export async function voidEntryAction(
  professionalId: string,
  entryId: string,
  previous: ReasonState,
  formData: FormData,
): Promise<ReasonState> {
  const account = await findAdminForWriting();
  if (!account) return keepSent(previous, REASON_FIELDS, formData, "CODE_REQUIRED");
  const outcome = await submitVoidEntry(toDependencies(account), professionalId, entryId, {
    values: readValues(REASON_FIELDS, formData),
    ...readSent(formData),
  });
  return showOutcome(outcome, professionalId);
}

/** Effet d'une prolongation, recalculé à chaque nombre de jours. N'enregistre rien. */
export async function previewExtensionAction(
  professionalId: string,
  input: { days: string },
): Promise<ActionPreview | null> {
  const account = await requireAdmin("READ");
  return previewExtensionEffect(toDependencies(account), String(professionalId), {
    days: String(input.days),
  });
}

export async function extendAction(
  professionalId: string,
  previous: ExtensionState,
  formData: FormData,
): Promise<ExtensionState> {
  const account = await findAdminForWriting();
  if (!account) return keepSent(previous, EXTENSION_FIELDS, formData, "CODE_REQUIRED");
  const outcome = await submitExtension(toDependencies(account), professionalId, {
    values: readValues(EXTENSION_FIELDS, formData),
    ...readSent(formData),
  });
  return showOutcome(outcome, professionalId);
}

export async function suspendAction(
  professionalId: string,
  previous: ReasonState,
  formData: FormData,
): Promise<ReasonState> {
  const account = await findAdminForWriting();
  if (!account) return keepSent(previous, REASON_FIELDS, formData, "CODE_REQUIRED");
  const dependencies = toDependencies(account);
  const outcome = await submitSuspension(dependencies, professionalId, {
    values: readValues(REASON_FIELDS, formData),
    ...readSent(formData),
  });
  if (outcome.kind === "SAVED") {
    await sendManualSuspensionEmail(toEmailDependencies(dependencies), professionalId, outcome.targetId);
  }
  return showOutcome(outcome, professionalId);
}

export async function reactivateAction(
  professionalId: string,
  previous: ReactivateState,
  formData: FormData,
): Promise<ReactivateState> {
  const account = await findAdminForWriting();
  if (!account) return keepSent(previous, [], formData, "CODE_REQUIRED");
  const outcome = await submitReactivation(toDependencies(account), professionalId, {
    values: {},
    ...readSent(formData),
  });
  return showOutcome(outcome, professionalId);
}

export async function activateVideoAction(
  professionalId: string,
  previous: ReasonState,
  formData: FormData,
): Promise<ReasonState> {
  const account = await findAdminForWriting();
  if (!account) return keepSent(previous, REASON_FIELDS, formData, "CODE_REQUIRED");
  const outcome = await submitVideoActivation(toDependencies(account), professionalId, {
    values: readValues(REASON_FIELDS, formData),
    ...readSent(formData),
  });
  return showOutcome(outcome, professionalId);
}
