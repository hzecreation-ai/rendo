import { forAdmin, getDb } from "@rdv/db";
import { SUBSCRIPTION_TIME_ZONE, formatAgendaDate, getCalendarDay } from "@rdv/domain";
import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { cache } from "react";
import { readRecordForAction } from "../../../../../../../admin/action-flow";
import { toActionTexts } from "../../../../../../../admin/action-texts";
import {
  adminPaymentPath,
  adminRecordPath,
  adminRecordResultPath,
} from "../../../../../../../admin/admin-address";
import { formatAmountInput } from "../../../../../../../admin/admin-format";
import { ADMIN_TITLE_CLASSES, BackLink, LoadError } from "../../../../../../../admin/admin-parts";
import { ADMIN_TEXTS } from "../../../../../../../admin/admin-texts";
import { toInitialPaymentState } from "../../../../../../../admin/payment-flow";
import { PaymentForm } from "../../../../../../../admin/payment-form";
import { canActOn } from "../../../../../../../admin/professional-record-view";
import { requireAdmin } from "../../../../../../../server/admin-guard";
import { readSubscriptionConfig } from "../../../../../../../server/subscription-config";
import { AdminFrame } from "../../../admin-frame";
import { renewCodeAction } from "../../../verification/actions";
import { previewPaymentAction, recordPaymentAction } from "../actions";

type Params = Promise<{ id: string }>;

/** Une fois par requête (titre de l'onglet et page), au même instant. */
const readScreen = cache(async (id: string) => {
  const now = new Date();
  const settings = readSubscriptionConfig(process.env, now);
  const record = await readRecordForAction({ admin: forAdmin(getDb()), opening: settings, now }, id);
  return { record, settings, now };
});

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  await requireAdmin("READ");
  const { record } = await readScreen((await params).id);
  if (record === null) notFound();
  const { pageTitle, payment } = ADMIN_TEXTS;
  return {
    title: record === "FAILED" ? pageTitle.list : pageTitle.action(payment.action, record.displayName),
    robots: { index: false, follow: false },
  };
}

/** « Noter un paiement » (ticket 059-m ; maquette A3-c). Absent avant l'ouverture et pour un compte en suppression. */
export default async function AdminPaymentPage({ params }: { params: Params }) {
  await requireAdmin("READ");
  const { id } = await params;
  const { record, settings, now } = await readScreen(id);
  if (record === null) notFound();
  if (record !== "FAILED" && !canActOn(record)) redirect(adminRecordResultPath(id, "CHANGED"));
  const { payment, plan, list } = ADMIN_TEXTS;
  return (
    <AdminFrame current="list" isNarrow>
      <BackLink href={adminRecordPath(id)}>
        {record === "FAILED" ? list.title : <bdi dir="auto">{record.displayName}</bdi>}
      </BackLink>
      <h1 className={ADMIN_TITLE_CLASSES}>{payment.action}</h1>
      {record === "FAILED" || !settings.isOpen ? (
        <LoadError href={adminPaymentPath(id)} />
      ) : (
        <PaymentForm
          initialState={toInitialPaymentState(record, now)}
          prices={Object.fromEntries(
            Object.entries(settings.pricesCentimes).map(([name, byMonths]) => [
              name,
              { "1": formatAmountInput(byMonths[1]), "12": formatAmountInput(byMonths[12]) },
            ]),
          )}
          firstDay={formatAgendaDate(getCalendarDay(record.createdAt, SUBSCRIPTION_TIME_ZONE))}
          lastDay={formatAgendaDate(getCalendarDay(now, SUBSCRIPTION_TIME_ZONE))}
          texts={{
            ...toActionTexts(payment.submit),
            plan: payment.plan,
            plans: plan,
            duration: payment.duration,
            months: payment.months,
            amount: payment.amount,
            methodLabel: payment.methodLabel,
            methods: payment.method,
            receivedOn: payment.receivedOnLabel,
            note: payment.note,
            noteHelp: payment.noteHelp,
            manualWarning: payment.manualWarning,
          }}
          action={recordPaymentAction.bind(null, id)}
          previewAction={previewPaymentAction.bind(null, id)}
          codeAction={renewCodeAction}
        />
      )}
    </AdminFrame>
  );
}
