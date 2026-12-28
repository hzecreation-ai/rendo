import { randomUUID } from "node:crypto";
import type { AdminProfessionalRecord } from "@rdv/db";
import {
  SUBSCRIPTION_PLANS,
  SUBSCRIPTION_TIME_ZONE,
  type SubscriptionPlan,
  checkPaymentAmount,
  checkReceivedOn,
  doesCloseVideoOnly,
  formatAgendaDate,
  getCalendarDay,
  isSubscriptionMonths,
  parseAgendaDate,
  parseAmountCentimes,
  previewPayment,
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
import type { ActionPreview, ActionStatus, PaymentField, PaymentState } from "./action-state";
import { formatAdminDate } from "./admin-format";
import { ADMIN_TEXTS } from "./admin-texts";

/**
 * « Noter un paiement » (ticket 059-m ; besoins US-A4 et US-A5). Le serveur calcule l'aperçu avec les fonctions de
 * `@rdv/domain`, contrôle la saisie, puis enregistre si l'effet est toujours celui qui a été montré.
 */

type PaymentValues = Record<PaymentField, string>;
type PreviewInput = Pick<PaymentValues, "plan" | "months" | "receivedOn">;

const PAYMENT_METHODS = ["BANK_TRANSFER", "CASH"] as const;

/** Formulaire à l'arrivée : ni formule, ni durée, ni moyen ; reçu aujourd'hui. */
export function toInitialPaymentState({ facts }: AdminProfessionalRecord, now: Date): PaymentState {
  return {
    status: "IDLE",
    values: {
      plan: "",
      months: "",
      amount: "",
      method: "",
      receivedOn: formatAgendaDate(getCalendarDay(now, SUBSCRIPTION_TIME_ZONE)),
      note: "",
    },
    errors: {},
    preview: null,
    submissionKey: randomUUID(),
    isManuallySuspended: facts.isManuallySuspended,
  };
}

function parseChoices({ plan, months, receivedOn }: PreviewInput) {
  return {
    plan: SUBSCRIPTION_PLANS.find((choice): choice is SubscriptionPlan => choice === plan) ?? null,
    months: isSubscriptionMonths(Number(months)) ? (Number(months) as 1 | 12) : null,
    receivedOn: parseAgendaDate(receivedOn),
  };
}

const AMOUNT_ERRORS = {
  amountInvalid: ADMIN_TEXTS.payment.error.amount,
  amountUnreadable: ADMIN_TEXTS.payment.error.amountFormat,
  amountTooHigh: ADMIN_TEXTS.payment.error.amountTooHigh,
};

const RECEIVED_ON_ERRORS = {
  dateInvalid: ADMIN_TEXTS.payment.error.date,
  dateInFuture: ADMIN_TEXTS.payment.error.future,
  dateBeforeAccount: ADMIN_TEXTS.payment.error.tooEarly,
};

function receivedOnError(
  receivedOn: number | null,
  { createdAt }: AdminProfessionalRecord,
  now: Date,
): string | undefined {
  if (receivedOn === null) return RECEIVED_ON_ERRORS.dateInvalid;
  const problem = checkReceivedOn(receivedOn, createdAt, now);
  return problem ? RECEIVED_ON_ERRORS[problem] : undefined;
}

/** Aperçu, ou `null` tant que la formule, la durée ou la date manque ou n'est pas valable. */
export function toPaymentPreview(
  record: AdminProfessionalRecord,
  input: PreviewInput,
  now: Date,
): ActionPreview | null {
  const { plan, months, receivedOn } = parseChoices(input);
  const { status: before, facts } = record;
  if (plan === null || months === null || receivedOn === null || before.dueOn === null) return null;
  if (before.state === "DELETING" || receivedOnError(receivedOn, record, now)) return null;
  const after = previewPayment(facts, { plan, months, receivedOn }, now);
  if (after.dueOn === null) return null;
  const { payment, status } = ADMIN_TEXTS;
  return toActionPreview(before, after, {
    sentence: payment.preview(
      formatAdminDate(before.dueOn),
      formatAdminDate(after.dueOn),
      status[after.state],
    ),
    warnings: doesCloseVideoOnly(before, after) ? [payment.videoCloses] : [],
    infos: [],
  });
}

/** Aperçu demandé par l'écran quand un choix change. Fiche absente ou illisible : aucun. */
export async function previewPaymentEffect(
  dependencies: AdminActionDependencies,
  professionalId: string,
  input: PreviewInput,
): Promise<ActionPreview | null> {
  const record = await readRecordForAction(dependencies, professionalId);
  return record === null || record === "FAILED" ? null : toPaymentPreview(record, input, dependencies.now);
}

function findErrors(
  values: PaymentValues,
  record: AdminProfessionalRecord,
  now: Date,
): PaymentState["errors"] {
  const { error } = ADMIN_TEXTS.payment;
  const { plan, months, receivedOn } = parseChoices(values);
  const amountProblem = checkPaymentAmount(values.amount);
  const errors: PaymentState["errors"] = {
    plan: plan === null ? error.plan : undefined,
    months: months === null ? error.duration : undefined,
    amount: amountProblem === null ? undefined : AMOUNT_ERRORS[amountProblem],
    method: PAYMENT_METHODS.some((method) => method === values.method) ? undefined : error.method,
    receivedOn: receivedOnError(receivedOn, record, now),
    note: freeTextError(values.note, { isRequired: false }),
  };
  return Object.fromEntries(Object.entries(errors).filter(([, text]) => text !== undefined));
}

/** Enregistre le paiement, ou dit pourquoi il ne l'est pas. Un envoi répété rend la première réponse. */
export async function submitPayment(
  dependencies: AdminActionDependencies,
  professionalId: string,
  sent: { values: PaymentValues; shownEffect: string; submissionKey: string },
): Promise<ActionOutcome<PaymentState>> {
  const { admin, now } = dependencies;
  const { values, shownEffect, submissionKey } = sent;
  const record = await readRecordForAction(dependencies, professionalId);
  if (record === null) return { kind: "NOT_FOUND" };

  const toForm = (
    status: ActionStatus,
    known: AdminProfessionalRecord | "FAILED",
    changes: Partial<PaymentState> = {},
  ): ActionOutcome<PaymentState> => ({
    kind: "FORM",
    state: {
      status,
      values,
      errors: {},
      preview: known === "FAILED" ? null : toPaymentPreview(known, values, now),
      submissionKey,
      isManuallySuspended: known !== "FAILED" && known.facts.isManuallySuspended,
      ...changes,
    },
  });
  if (record === "FAILED") return toForm("FAILED", record);

  const errors = findErrors(values, record, now);
  if (Object.keys(errors).length > 0) return toForm("INVALID", record, { errors });
  // Envoyé avant l'arrivée de l'aperçu : rien ne s'enregistre sans que l'effet ait été montré.
  if (shownEffect === "" && record.status.dueOn !== null && record.status.state !== "DELETING") {
    return toForm("PREVIEWED", record);
  }

  const { plan, months, receivedOn } = parseChoices(values);
  try {
    const { targetId } = await admin.recordPayment(dependencies, professionalId, {
      submissionKey,
      shownEffect,
      plan: plan!,
      months: months!,
      amountCentimes: parseAmountCentimes(values.amount)!,
      method: PAYMENT_METHODS.find((method) => method === values.method)!,
      receivedOn: receivedOn!,
      note: values.note,
    });
    return { kind: "SAVED", targetId };
  } catch (error) {
    const refused = refusalOf(error);
    const closing = refused && closingOutcomeOf(refused.refusal);
    if (closing) return closing;
    // Clé déjà prise par une autre saisie : un premier envoi, dont la réponse s'est perdue, a été enregistré.
    const isKeyTaken = refused?.field === "submissionKey";
    if (refused?.refusal !== "SITUATION_CHANGED" && !isKeyTaken) return toForm("FAILED", record);
    const current = await readRecordForAction(dependencies, professionalId);
    if (current === null) return { kind: "NOT_FOUND" };
    return toForm("CHANGED", current, isKeyTaken ? { submissionKey: randomUUID() } : {});
  }
}
