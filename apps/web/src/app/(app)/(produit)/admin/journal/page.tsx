import { type AdminJournalCursor, forAdmin, getDb } from "@rdv/db";
import type { Metadata } from "next";
import { ADMIN_JOURNAL_PATH } from "../../../../../admin/admin-address";
import { ADMIN_TITLE_CLASSES, LoadError, Quote } from "../../../../../admin/admin-parts";
import { ADMIN_TEXTS } from "../../../../../admin/admin-texts";
import {
  type JournalItem,
  type JournalView,
  readJournalCursor,
  toJournalView,
} from "../../../../../admin/journal-view";
import { CARD_CLASSES } from "../../../../../admin/status-tag";
import { describeAuthError } from "../../../../../auth/auth-journal";
import { buttonClassName } from "../../../../../components/ui/button";
import { OfflineNotice } from "../../../../../pro-clients/list-helpers";
import { requireAdmin } from "../../../../../server/admin-guard";
import { AdminFrame } from "../admin-frame";

export async function generateMetadata(): Promise<Metadata> {
  await requireAdmin("READ");
  return { title: ADMIN_TEXTS.pageTitle.journal, robots: { index: false, follow: false } };
}

/** Lecture d'une page du journal ; `null` si elle a échoué (état « erreur »). */
async function readJournal(cursor: AdminJournalCursor | null): Promise<JournalView | null> {
  try {
    return toJournalView(await forAdmin(getDb()).listActions(cursor));
  } catch (error) {
    console.error("Administration : journal illisible.", describeAuthError([error]));
    return null;
  }
}

/**
 * Écran A4 « Journal » (ticket 059-l ; maquette validée le 2026-12-28, décision 58) : toutes les actions, accès compris,
 * les plus récentes d'abord, par pages. Lecture seule : le nom ouvre la fiche.
 */
export default async function AdminJournalPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  await requireAdmin("READ");
  const view = await readJournal(readJournalCursor(await searchParams));
  const { shared, journal } = ADMIN_TEXTS;
  return (
    <AdminFrame current="journal">
      <h1 className={ADMIN_TITLE_CLASSES}>{journal.title}</h1>
      <OfflineNotice text={shared.offline} />
      {view === null ? (
        <LoadError href={ADMIN_JOURNAL_PATH} />
      ) : view.items.length === 0 ? (
        <p className={`${CARD_CLASSES} p-5`}>{journal.empty}</p>
      ) : (
        <>
          <ol aria-label={journal.title} className={`${CARD_CLASSES} divide-y divide-border`}>
            {view.items.map((item) => (
              <JournalRow key={item.key} item={item} />
            ))}
          </ol>
          {view.newerHref === null && view.olderHref === null ? null : (
            <div className="flex flex-wrap gap-3">
              {view.newerHref === null ? null : (
                <a href={view.newerHref} className={buttonClassName({ variant: "secondary" })}>
                  {journal.newer}
                </a>
              )}
              {view.olderHref === null ? null : (
                <a href={view.olderHref} className={buttonClassName({ variant: "secondary" })}>
                  {journal.older}
                </a>
              )}
            </div>
          )}
        </>
      )}
    </AdminFrame>
  );
}

function JournalRow({ item }: { item: JournalItem }) {
  const { professional } = item;
  return (
    <li className="grid grid-cols-[minmax(0,1fr)] gap-x-6 gap-y-1 px-4 py-3.5 @min-[48em]/admin:grid-cols-[12em_13em_minmax(0,1fr)] @min-[48em]/admin:px-5">
      <p className="text-message text-text-muted">{item.momentText}</p>
      <p className="font-semibold">{item.title}</p>
      <div className="flex flex-col gap-1 empty:hidden">
        {professional === null ? null : professional.href === null ? (
          <p>{professional.name}</p>
        ) : (
          <a
            href={professional.href}
            className="inline-flex min-h-12 items-center self-start font-semibold text-primary-text underline underline-offset-[3px] @min-[48em]/admin:-mt-3"
          >
            <bdi dir="auto">{professional.name}</bdi>
          </a>
        )}
        {item.changes.map((text) => (
          <p key={text}>{text}</p>
        ))}
        {item.quote === null ? null : <Quote text={item.quote} />}
      </div>
    </li>
  );
}
