import { randomUUID } from "node:crypto";
import { forAdmin, getDb } from "@rdv/db";
import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { cache } from "react";
import { readRecordForAction } from "../../../../../../../admin/action-flow";
import { toActionTexts } from "../../../../../../../admin/action-texts";
import {
  VOID_ENTRY_PARAM,
  adminRecordPath,
  adminRecordResultPath,
  adminVoidEntryPath,
} from "../../../../../../../admin/admin-address";
import { ADMIN_TITLE_CLASSES, BackLink, LoadError } from "../../../../../../../admin/admin-parts";
import { ADMIN_TEXTS } from "../../../../../../../admin/admin-texts";
import { toVoidableItem } from "../../../../../../../admin/professional-record-view";
import { ReasonForm } from "../../../../../../../admin/reason-form";
import { CARD_CLASSES } from "../../../../../../../admin/status-tag";
import { toVoidPreview } from "../../../../../../../admin/void-entry-flow";
import { CrossIcon } from "../../../../../../../components/ui/icons";
import { requireAdmin } from "../../../../../../../server/admin-guard";
import { readSubscriptionConfig } from "../../../../../../../server/subscription-config";
import { AdminFrame } from "../../../admin-frame";
import { renewCodeAction } from "../../../verification/actions";
import { voidEntryAction } from "../actions";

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
  if (record === null) notFound();
  const { pageTitle, cancelEntry } = ADMIN_TEXTS;
  return {
    title: record === "FAILED" ? pageTitle.list : pageTitle.action(cancelEntry.action, record.displayName),
    robots: { index: false, follow: false },
  };
}

/** « Annuler cette ligne » (ticket 059-m ; maquette A3-i). Seule la dernière ligne valable a cet écran. */
export default async function AdminVoidEntryPage({
  params,
  searchParams,
}: {
  params: Params;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  await requireAdmin("READ");
  const { id } = await params;
  const { record, now } = await readScreen(id);
  if (record === null) notFound();
  const sentEntryId = (await searchParams)[VOID_ENTRY_PARAM];
  const entryId = typeof sentEntryId === "string" ? sentEntryId : "";
  const { cancelEntry, reason, list } = ADMIN_TEXTS;
  if (record === "FAILED") {
    return (
      <AdminFrame current="list" isNarrow>
        <BackLink href={adminRecordPath(id)}>{list.title}</BackLink>
        <h1 className={ADMIN_TITLE_CLASSES}>{cancelEntry.action}</h1>
        <LoadError href={adminVoidEntryPath(id, encodeURIComponent(entryId))} />
      </AdminFrame>
    );
  }
  const preview = toVoidPreview(record, entryId, now);
  const entry = record.entries.find((line) => line.id === entryId);
  if (preview === null || !entry) redirect(adminRecordResultPath(id, "CHANGED"));
  const item = toVoidableItem(entry);
  return (
    <AdminFrame current="list" isNarrow>
      <BackLink href={adminRecordPath(id)}>
        <bdi dir="auto">{record.displayName}</bdi>
      </BackLink>
      <h1 className={ADMIN_TITLE_CLASSES}>{cancelEntry.action}</h1>
      <div className={`${CARD_CLASSES} flex flex-col gap-1 p-5`} data-entry="">
        <p className="text-small text-text-muted">{item.dateText}</p>
        <p className="font-semibold">{item.title}</p>
        {item.lines.map((line) => (
          <p key={line}>{line}</p>
        ))}
        {item.dueText === null ? null : <p>{item.dueText}</p>}
      </div>
      <ReasonForm
        initialState={{
          status: "IDLE",
          values: { reason: "" },
          errors: {},
          preview,
          submissionKey: randomUUID(),
        }}
        texts={{ ...toActionTexts(cancelEntry.submit), reason: reason.label }}
        action={voidEntryAction.bind(null, id, entryId)}
        codeAction={renewCodeAction}
        isDanger
        icon={<CrossIcon />}
      />
    </AdminFrame>
  );
}
