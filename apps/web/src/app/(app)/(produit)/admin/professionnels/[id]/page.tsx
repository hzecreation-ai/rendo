import { forAdmin, getDb } from "@rdv/db";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { cache } from "react";
import { readRecordForAction } from "../../../../../../admin/action-flow";
import { ActionResultNotice } from "../../../../../../admin/action-result-notice";
import { ActionBar } from "../../../../../../admin/action-bar";
import {
  ACTION_RESULT_PARAM,
  ADMIN_HOME_PATH,
  adminExtendPath,
  adminPaymentPath,
  adminReactivatePath,
  adminRecordPath,
  adminSuspendPath,
  adminVideoPath,
  adminVoidEntryPath,
  parseActionResult,
} from "../../../../../../admin/admin-address";
import { ADMIN_TITLE_CLASSES, BackLink, LoadError, Quote } from "../../../../../../admin/admin-parts";
import { ADMIN_TEXTS } from "../../../../../../admin/admin-texts";
import {
  type CounterRow,
  type HistoryItem,
  type SecondaryAction,
  toProfessionalRecordView,
} from "../../../../../../admin/professional-record-view";
import { CARD_CLASSES, StatusTag, Tag } from "../../../../../../admin/status-tag";
import { type ButtonVariant, buttonClassName } from "../../../../../../components/ui/button";
import { CrossIcon, PauseIcon, VideoIcon } from "../../../../../../components/ui/icons";
import { Message } from "../../../../../../components/ui/message";
import { OfflineNotice } from "../../../../../../pro-clients/list-helpers";
import { requireAdmin } from "../../../../../../server/admin-guard";
import { readSubscriptionConfig } from "../../../../../../server/subscription-config";
import { AdminFrame } from "../../admin-frame";

type Params = Promise<{ id: string }>;

const SECTION_TITLE_CLASSES = "font-heading text-subtitle font-semibold";

/**
 * Lecture de la fiche, une fois par requête (titre de l'onglet et page). `null` : identifiant inconnu ou mal formé, ou
 * compte effacé depuis. `"FAILED"` : lecture impossible.
 */
const readRecord = cache((id: string) => {
  const now = new Date();
  const opening = readSubscriptionConfig(process.env, now);
  return readRecordForAction({ admin: forAdmin(getDb()), opening, now }, id);
});

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  await requireAdmin("READ");
  const record = await readRecord((await params).id);
  if (record === null) notFound();
  const { pageTitle } = ADMIN_TEXTS;
  return {
    title: record === "FAILED" ? pageTitle.list : pageTitle.record(record.displayName),
    robots: { index: false, follow: false },
  };
}

/**
 * Écran A3 « Fiche d'un professionnel » (ticket 059-l ; maquette validée le 2026-12-28, décision 58) : la situation,
 * les e-mails non partis ou non confirmés, l'historique, les coordonnées et les compteurs. Les actions s'ouvrent chacune
 * dans son écran (059-m, 059-n). Aucun lien vers l'espace du professionnel (CA8).
 */
export default async function AdminRecordPage({
  params,
  searchParams,
}: {
  params: Params;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  await requireAdmin("READ");
  const { id } = await params;
  const record = await readRecord(id);
  if (record === null) notFound();
  const { shared, list, history, payment, error } = ADMIN_TEXTS;
  const result = parseActionResult((await searchParams)[ACTION_RESULT_PARAM]);
  const view = record === "FAILED" ? null : toProfessionalRecordView(record);
  return (
    <AdminFrame current="list">
      <BackLink href={ADMIN_HOME_PATH}>{list.title}</BackLink>
      {view === null ? (
        <LoadError href={adminRecordPath(id)} />
      ) : (
        <>
          <h1 className={ADMIN_TITLE_CLASSES}>
            <bdi dir="auto">{view.situation.name}</bdi>
          </h1>
          {result === null ? null : (
            <ActionResultNotice
              variant={result === "SAVED" ? "success" : "warning"}
              pathAfterReload={adminRecordPath(id)}
            >
              {result === "SAVED" ? shared.saved : error.changed}
            </ActionResultNotice>
          )}
          <OfflineNotice text={shared.offline} />
          {/* Au téléphone, la carte s'efface de la mise en page : la barre du bas se place à la fin de l'écran. */}
          <div className="contents @min-[48em]/admin:flex @min-[48em]/admin:flex-wrap @min-[48em]/admin:items-center @min-[48em]/admin:justify-between @min-[48em]/admin:gap-5 @min-[48em]/admin:rounded-card @min-[48em]/admin:border @min-[48em]/admin:border-border @min-[48em]/admin:bg-surface @min-[48em]/admin:p-5 @min-[48em]/admin:shadow-card">
            <div
              className={`${CARD_CLASSES} flex flex-col gap-2 p-5 @min-[48em]/admin:border-0 @min-[48em]/admin:p-0 @min-[48em]/admin:shadow-none`}
            >
              <p>
                <StatusTag state={view.situation.state} text={view.situation.statusText} />
              </p>
              {view.situation.dueText === null ? null : (
                <p className="text-[1.125rem] leading-snug font-semibold">{view.situation.dueText}</p>
              )}
              {view.situation.planText === null ? null : <p>{view.situation.planText}</p>}
              {view.situation.suspensionText === null ? null : <p>{view.situation.suspensionText}</p>}
            </div>
            <div className="contents @min-[48em]/admin:flex @min-[48em]/admin:flex-wrap @min-[48em]/admin:gap-3">
              {view.canRecordPayment ? (
                <ActionBar>
                  <a
                    href={adminPaymentPath(id)}
                    className={`${buttonClassName()} w-full @min-[48em]/admin:w-auto`}
                  >
                    {payment.action}
                  </a>
                </ActionBar>
              ) : null}
              {view.secondaryActions.length === 0 ? null : (
                <div className="flex flex-wrap gap-3 @min-[48em]/admin:contents">
                  {view.secondaryActions.map((action) => (
                    <SecondaryActionLink key={action} action={action} id={id} />
                  ))}
                </div>
              )}
            </div>
          </div>
          {view.notice === null ? null : <Message variant="info">{view.notice}</Message>}
          {view.failedEmails.length === 0 ? null : (
            <Message variant="error">
              {view.failedEmails.map(({ key, text }) => (
                <p key={key}>{text}</p>
              ))}
            </Message>
          )}
          {view.unconfirmedEmails.length === 0 ? null : (
            <Message variant="warning">
              {view.unconfirmedEmails.map(({ key, text }) => (
                <p key={key}>{text}</p>
              ))}
            </Message>
          )}
          <div className="grid grid-cols-[minmax(0,1fr)] items-start gap-6 @min-[56em]/admin:grid-cols-[minmax(0,1fr)_22em]">
            <section aria-labelledby="admin-history" className="flex flex-col gap-4">
              <h2 id="admin-history" className={SECTION_TITLE_CLASSES}>
                {history.title}
              </h2>
              {view.history.length === 0 ? (
                <p className={`${CARD_CLASSES} p-5`}>{history.empty}</p>
              ) : (
                <ol aria-labelledby="admin-history" className={`${CARD_CLASSES} divide-y divide-border`}>
                  {view.history.map((item) => (
                    <HistoryRow
                      key={item.key}
                      item={item}
                      voidPath={item.isVoidable ? adminVoidEntryPath(id, item.key) : null}
                    />
                  ))}
                </ol>
              )}
            </section>
            <div className="flex flex-col gap-4">
              <dl className={`${CARD_CLASSES} grid gap-3 p-5`}>
                {view.details.map(({ label, value, note }) => (
                  <div key={label}>
                    <dt className="text-small text-text-muted">{label}</dt>
                    <dd className="font-semibold">
                      <bdi dir="auto">{value}</bdi>
                      {note === null ? null : (
                        <span className="text-small font-normal text-text-muted"> {note}</span>
                      )}
                    </dd>
                  </div>
                ))}
              </dl>
              <CountersTable rows={view.counters} />
            </div>
          </div>
        </>
      )}
    </AdminFrame>
  );
}

/** « Suspendre » reste à contour ici : il n'est plein que sur son écran (maquette, partie 3). */
const SECONDARY_ACTIONS: Record<
  SecondaryAction,
  { text: string; toPath: (id: string) => string; variant: ButtonVariant; Icon?: typeof PauseIcon }
> = {
  ACTIVATE_VIDEO: {
    text: ADMIN_TEXTS.video.action,
    toPath: adminVideoPath,
    variant: "secondary",
    Icon: VideoIcon,
  },
  EXTEND: { text: ADMIN_TEXTS.extend.action, toPath: adminExtendPath, variant: "secondary" },
  SUSPEND: { text: ADMIN_TEXTS.suspend.action, toPath: adminSuspendPath, variant: "cancel", Icon: PauseIcon },
  REACTIVATE: { text: ADMIN_TEXTS.reactivate.action, toPath: adminReactivatePath, variant: "secondary" },
};

function SecondaryActionLink({ action, id }: { action: SecondaryAction; id: string }) {
  const { text, toPath, variant, Icon } = SECONDARY_ACTIONS[action];
  return (
    // `flex-wrap` : très agrandi, le texte passe sous l'icône au lieu d'être coupé dans un mot.
    <a
      href={toPath(id)}
      className={`${buttonClassName({ variant })} flex-auto flex-wrap no-underline @min-[48em]/admin:flex-none`}
    >
      {Icon ? <Icon /> : null}
      {text}
    </a>
  );
}

/**
 * Ligne annulée : « Noté le… » et « Annulé le… » sont lus avant elle, car le trait seul ne se lit pas ; ce que
 * l'annulation a changé vient après.
 */
function HistoryRow({ item, voidPath }: { item: HistoryItem; voidPath: string | null }) {
  const { voided } = item;
  const struck = voided ? "text-text-muted line-through" : undefined;
  const date = <span className="text-small text-text-muted">{item.dateText}</span>;
  return (
    <li className="flex flex-col gap-1 px-4 py-4 @min-[48em]/admin:px-5">
      {voided ? (
        <p className="flex flex-wrap items-center gap-x-2 gap-y-1">
          {date} <Tag classes="bg-cancelled-bg text-cancelled" Icon={CrossIcon} text={voided.dateText} />
        </p>
      ) : (
        <p>{date}</p>
      )}
      <p className={`font-semibold ${struck ?? ""}`}>{item.title}</p>
      {item.lines.map((line) => (
        <p key={line} className={struck}>
          {line}
        </p>
      ))}
      {item.dueText === null ? null : <p className={struck}>{item.dueText}</p>}
      {item.quote === null ? null : <Quote text={item.quote} className={struck} />}
      {voided?.lines.map((line) => (
        <p key={line}>{line}</p>
      ))}
      {voided?.dueText ? <p>{voided.dueText}</p> : null}
      {voided?.quote ? <Quote text={voided.quote} /> : null}
      {voidPath === null ? null : (
        <p>
          <a
            href={voidPath}
            className="inline-flex min-h-12 items-center font-semibold text-primary-text underline underline-offset-[3px]"
          >
            {ADMIN_TEXTS.cancelEntry.action}
          </a>
        </p>
      )}
    </li>
  );
}

const CELL_CLASSES = "px-1 py-2 @max-[15em]/counters:block @max-[15em]/counters:py-0.5";

/**
 * Compteurs. Dans une carte étroite (police agrandie), les cellules passent l'une sous l'autre, avec leur en-tête ; les
 * rôles écrits gardent le tableau aux lecteurs d'écran, que `display: block` leur retirerait.
 */
function CountersTable({ rows }: { rows: CounterRow[] }) {
  const { shared, record } = ADMIN_TEXTS;
  return (
    <div className={`${CARD_CLASSES} p-5`}>
      <div className="@container/counters">
        <table role="table" className="w-full border-collapse @max-[15em]/counters:block">
          <caption className="sr-only">{record.countersCaption}</caption>
          <thead role="rowgroup" className="@max-[15em]/counters:hidden">
            <tr role="row" className="border-b border-border">
              <td role="cell" />
              {[shared.thisMonth, shared.allTime].map((label) => (
                <th
                  key={label}
                  role="columnheader"
                  scope="col"
                  className="px-1 py-2 text-end text-small font-normal text-text-muted @min-[19em]/counters:whitespace-nowrap"
                >
                  {label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody role="rowgroup" className="divide-y divide-border @max-[15em]/counters:block">
            {rows.map(({ label, thisMonth, allTime }) => (
              <tr key={label} role="row" className="@max-[15em]/counters:block @max-[15em]/counters:py-2">
                <th role="rowheader" scope="row" className={`${CELL_CLASSES} text-start font-normal`}>
                  {label}
                </th>
                {[
                  { header: shared.thisMonth, value: thisMonth },
                  { header: shared.allTime, value: allTime },
                ].map(({ header, value }) => (
                  <td
                    key={header}
                    role="cell"
                    className={`${CELL_CLASSES} text-end font-semibold tabular-nums @max-[15em]/counters:text-start`}
                  >
                    <span className="hidden font-normal text-text-muted @max-[15em]/counters:inline">
                      {header}{" "}
                    </span>
                    {value}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
