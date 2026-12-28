import { randomUUID } from "node:crypto";
import { forAdmin, getDb } from "@rdv/db";
import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { cache } from "react";
import { readRecordForAction } from "../../../../../../../admin/action-flow";
import { toActionTexts } from "../../../../../../../admin/action-texts";
import { adminExtendPath, adminRecordResultPath } from "../../../../../../../admin/admin-address";
import { ADMIN_TEXTS } from "../../../../../../../admin/admin-texts";
import { ExtensionForm } from "../../../../../../../admin/extension-form";
import { toSecondaryActions } from "../../../../../../../admin/professional-record-view";
import { requireAdmin } from "../../../../../../../server/admin-guard";
import { readSubscriptionConfig } from "../../../../../../../server/subscription-config";
import { renewCodeAction } from "../../../verification/actions";
import { ActionScreen, actionMetadata } from "../action-screen";
import { extendAction, previewExtensionAction } from "../actions";

type Params = Promise<{ id: string }>;

/** Une fois par requête (titre de l'onglet et page). */
const readScreen = cache((id: string) => {
  const now = new Date();
  const opening = readSubscriptionConfig(process.env, now);
  return readRecordForAction({ admin: forAdmin(getDb()), opening, now }, id);
});

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  await requireAdmin("READ");
  const record = await readScreen((await params).id);
  return actionMetadata(record, ADMIN_TEXTS.extend.action);
}

/** « Prolonger » (ticket 059-n, CA1 ; maquette A3-i). Absent avant l'ouverture et pendant une suspension à la main. */
export default async function AdminExtendPage({ params }: { params: Params }) {
  await requireAdmin("READ");
  const { id } = await params;
  const record = await readScreen(id);
  if (record === null) notFound();
  if (record !== "FAILED" && !toSecondaryActions(record).includes("EXTEND")) {
    redirect(adminRecordResultPath(id, "CHANGED"));
  }
  const { extend, reason } = ADMIN_TEXTS;
  return (
    <ActionScreen id={id} record={record} title={extend.action} path={adminExtendPath(id)}>
      <ExtensionForm
        initialState={{
          status: "IDLE",
          values: { days: "", reason: "" },
          errors: {},
          preview: null,
          submissionKey: randomUUID(),
        }}
        // Sans nombre de jours, le bouton n'a pas encore de date à porter.
        texts={{ ...toActionTexts(extend.action), days: extend.days, reason: reason.label }}
        action={extendAction.bind(null, id)}
        previewAction={previewExtensionAction.bind(null, id)}
        codeAction={renewCodeAction}
      />
    </ActionScreen>
  );
}
