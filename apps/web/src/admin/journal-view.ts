import type { AdminJournalAction, AdminJournalCursor, AdminJournalPage } from "@rdv/db";
import { dueChangeText, entryLabel, hasDueChanged, videoActivationText } from "./action-labels";
import {
  ADMIN_JOURNAL_PATH,
  JOURNAL_NEWER_PARAM,
  JOURNAL_OLDER_PARAM,
  adminRecordPath,
} from "./admin-address";
import { formatAdminMoment } from "./admin-format";
import { ADMIN_TEXTS } from "./admin-texts";

/** Ligne du journal (écran A4, ticket 059-l), prête à afficher. */
export interface JournalItem {
  key: string;
  momentText: string;
  title: string;
  /** `href` : `null` pour un compte effacé. `null` tout court pour un accès à l'administration. */
  professional: { name: string; href: string | null } | null;
  /** Échéance puis état, avant et après, seulement s'ils ont changé ; formule, pour une activation de la visio. */
  changes: string[];
  quote: string | null;
}

export interface JournalView {
  items: JournalItem[];
  newerHref: string | null;
  olderHref: string | null;
}

export function toJournalView({ actions, hasNewer, hasOlder }: AdminJournalPage): JournalView {
  const first = actions[0];
  const last = actions.at(-1);
  return {
    items: actions.map(toJournalItem),
    newerHref: hasNewer && first ? `${ADMIN_JOURNAL_PATH}?${JOURNAL_NEWER_PARAM}=${first.id}` : null,
    olderHref: hasOlder && last ? `${ADMIN_JOURNAL_PATH}?${JOURNAL_OLDER_PARAM}=${last.id}` : null,
  };
}

/** Page demandée dans l'adresse ; `null` : la première. Un identifiant illisible est écarté par la lecture. */
export function readJournalCursor(
  query: Record<string, string | string[] | undefined>,
): AdminJournalCursor | null {
  const olderThan = query[JOURNAL_OLDER_PARAM];
  const newerThan = query[JOURNAL_NEWER_PARAM];
  if (typeof olderThan === "string") return { olderThan };
  if (typeof newerThan === "string") return { newerThan };
  return null;
}

function toJournalItem(action: AdminJournalAction): JournalItem {
  const { status, journal } = ADMIN_TEXTS;
  const { professional, isAccountErased, statusBefore, statusAfter } = action;
  const dueText = hasDueChanged(action) ? dueChangeText(action) : null;
  const statusText =
    statusBefore !== null && statusAfter !== null && statusBefore !== statusAfter
      ? `${status[statusBefore]} → ${status[statusAfter]}`
      : null;
  return {
    key: action.id,
    momentText: formatAdminMoment(action.occurredAt),
    title: actionLabel(action),
    professional: professional
      ? { name: professional.displayName, href: adminRecordPath(professional.id) }
      : isAccountErased
        ? { name: journal.erasedAccount, href: null }
        : null,
    changes: [videoChangeText(action), dueText, statusText].filter((text) => text !== null),
    quote: isAccountErased ? null : action.reason,
  };
}

function videoChangeText({ kind, entry }: AdminJournalAction): string | null {
  if (kind === "VIDEO_ACTIVATED") return videoActivationText({ isVoided: false });
  if (kind === "ENTRY_VOIDED" && entry?.kind === "VIDEO_ACTIVATED")
    return videoActivationText({ isVoided: true });
  return null;
}

function actionLabel({ kind, entry }: AdminJournalAction): string {
  const { entry: texts } = ADMIN_TEXTS;
  switch (kind) {
    case "PAYMENT_RECORDED":
      return entryLabel({
        kind: "PAYMENT",
        plan: entry?.plan ?? null,
        months: entry?.months ?? null,
        days: null,
      });
    case "EXTENSION_GRANTED":
      return entryLabel({ kind: "EXTENSION", plan: null, months: null, days: entry?.days ?? null });
    case "VIDEO_ACTIVATED":
      return texts.videoActivated;
    case "ENTRY_VOIDED":
      return texts.voided;
    case "SUSPENDED":
      return texts.suspension;
    case "REACTIVATED":
      return texts.reactivation;
    case "ACCESS_GRANTED":
      return texts.accessOpened;
    case "CODE_REFUSED":
      return texts.codeRefused;
    case "SECOND_FACTOR_SET_UP":
      return texts.secondFactorSet;
  }
}
