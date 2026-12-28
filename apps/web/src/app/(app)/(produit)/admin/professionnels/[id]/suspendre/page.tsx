import { randomUUID } from "node:crypto";
import { forAdmin, getDb } from "@rdv/db";
import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { cache } from "react";
import { readRecordForAction } from "../../../../../../../admin/action-flow";
import { toActionTexts } from "../../../../../../../admin/action-texts";
import { adminSuspendPath, adminRecordResultPath } from "../../../../../../../admin/admin-address";
import { ADMIN_TEXTS } from "../../../../../../../admin/admin-texts";
import { ReasonForm } from "../../../../../../../admin/reason-form";
import { toSuspensionPreview } from "../../../../../../../admin/suspension-flow";
import { PauseIcon } from "../../../../../../../components/ui/icons";
import { requireAdmin } from "../../../../../../../server/admin-guard";
import { readSubscriptionConfig } from "../../../../../../../server/subscription-config";
import { renewCodeAction } from "../../../verification/actions";
import { ActionScreen, actionMetadata } from "../action-screen";
import { suspendAction } from "../actions";

type Params = Promise<{ id: string }>;

/** Une fois par requête (titre de l'onglet et page), au même instant. */
const readScreen = cache(async (id: string) => {
  const now = new Date();
  const opening = readSubscriptionConfig(process.env, now);
  return { record: await readRecordForAction({ admin: forAdmin(getDb()), opening, now }, id), now };
});

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  await requireAdmin("READ");
  const { record } = await readScreen((await params).id);
  return actionMetadata(record, ADMIN_TEXTS.suspend.action);
}

/** « Suspendre » (ticket 059-n, CA2 et CA3 ; maquette A3-j), même avant l'ouverture de l'abonnement. */
export default async function AdminSuspendPage({ params }: { params: Params }) {
  await requireAdmin("READ");
  const { id } = await params;
  const { record, now } = await readScreen(id);
  if (record === null) notFound();
  const preview = record === "FAILED" ? null : toSuspensionPreview(record, now);
  if (record !== "FAILED" && preview === null) redirect(adminRecordResultPath(id, "CHANGED"));
  const { suspend, reason } = ADMIN_TEXTS;
  return (
    <ActionScreen id={id} record={record} title={suspend.action} path={adminSuspendPath(id)}>
      <ReasonForm
        initialState={{
          status: "IDLE",
          values: { reason: "" },
          errors: {},
          preview,
          submissionKey: randomUUID(),
        }}
        texts={{ ...toActionTexts(suspend.submit), reason: reason.label }}
        action={suspendAction.bind(null, id)}
        codeAction={renewCodeAction}
        isDanger
        icon={<PauseIcon />}
      />
    </ActionScreen>
  );
}
