import { randomUUID } from "node:crypto";
import { forAdmin, getDb } from "@rdv/db";
import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { cache } from "react";
import { readRecordForAction } from "../../../../../../../admin/action-flow";
import { toActionTexts } from "../../../../../../../admin/action-texts";
import { adminReactivatePath, adminRecordResultPath } from "../../../../../../../admin/admin-address";
import { ADMIN_TEXTS } from "../../../../../../../admin/admin-texts";
import { ReactivateForm } from "../../../../../../../admin/reactivate-form";
import { toReactivationPreview } from "../../../../../../../admin/suspension-flow";
import { requireAdmin } from "../../../../../../../server/admin-guard";
import { readSubscriptionConfig } from "../../../../../../../server/subscription-config";
import { renewCodeAction } from "../../../verification/actions";
import { ActionScreen, actionMetadata } from "../action-screen";
import { reactivateAction } from "../actions";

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
  return actionMetadata(record, ADMIN_TEXTS.reactivate.action);
}

/** « Réactiver » (ticket 059-n, CA4 ; maquette A3-k) : seulement pour une suspension à la main. */
export default async function AdminReactivatePage({ params }: { params: Params }) {
  await requireAdmin("READ");
  const { id } = await params;
  const { record, now } = await readScreen(id);
  if (record === null) notFound();
  const preview = record === "FAILED" ? null : toReactivationPreview(record, now);
  if (record !== "FAILED" && preview === null) redirect(adminRecordResultPath(id, "CHANGED"));
  const { reactivate } = ADMIN_TEXTS;
  return (
    <ActionScreen id={id} record={record} title={reactivate.action} path={adminReactivatePath(id)}>
      <ReactivateForm
        initialState={{
          status: "IDLE",
          values: {},
          errors: {},
          preview,
          submissionKey: randomUUID(),
        }}
        texts={toActionTexts(reactivate.action)}
        action={reactivateAction.bind(null, id)}
        codeAction={renewCodeAction}
      />
    </ActionScreen>
  );
}
