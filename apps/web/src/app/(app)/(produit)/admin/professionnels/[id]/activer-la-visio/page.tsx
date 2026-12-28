import { randomUUID } from "node:crypto";
import { forAdmin, getDb } from "@rdv/db";
import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { cache } from "react";
import { readRecordForAction } from "../../../../../../../admin/action-flow";
import { toActionTexts } from "../../../../../../../admin/action-texts";
import { adminVideoPath, adminRecordResultPath } from "../../../../../../../admin/admin-address";
import { ADMIN_TEXTS } from "../../../../../../../admin/admin-texts";
import { ReasonForm } from "../../../../../../../admin/reason-form";
import { toVideoPreview } from "../../../../../../../admin/video-flow";
import { requireAdmin } from "../../../../../../../server/admin-guard";
import { readSubscriptionConfig } from "../../../../../../../server/subscription-config";
import { renewCodeAction } from "../../../verification/actions";
import { ActionScreen, actionMetadata } from "../action-screen";
import { activateVideoAction } from "../actions";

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
  return actionMetadata(record, ADMIN_TEXTS.video.action);
}

/** « Activer la visio » (ticket 059-n, CA9 ; maquettes A3-t et A3-u). */
export default async function AdminActivateVideoPage({ params }: { params: Params }) {
  await requireAdmin("READ");
  const { id } = await params;
  const { record, now } = await readScreen(id);
  if (record === null) notFound();
  const preview = record === "FAILED" ? null : toVideoPreview(record, now);
  if (record !== "FAILED" && preview === null) redirect(adminRecordResultPath(id, "CHANGED"));
  const { video, reason } = ADMIN_TEXTS;
  return (
    <ActionScreen id={id} record={record} title={video.action} path={adminVideoPath(id)}>
      <ReasonForm
        initialState={{
          status: "IDLE",
          values: { reason: "" },
          errors: {},
          preview,
          submissionKey: randomUUID(),
        }}
        texts={{ ...toActionTexts(video.action), reason: reason.label, reasonHelp: video.reasonHelp }}
        action={activateVideoAction.bind(null, id)}
        codeAction={renewCodeAction}
      />
    </ActionScreen>
  );
}
