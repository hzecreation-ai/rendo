import type { AdminProfessionalRecord, AdminUnsentNotice } from "@rdv/db";
import { canActivateVideo, formatClientPhone } from "@rdv/domain";
import { dueChangeText, entryLabel, planText, videoActivationText } from "./action-labels";
import { formatAdminCount, formatAdminDate, formatAdminDay, formatAdminPrice } from "./admin-format";
import { ADMIN_TEXTS } from "./admin-texts";
import { type ProfessionalListItem, toProfessionalListItem } from "./professional-list-view";

type Entry = AdminProfessionalRecord["entries"][number];
type Suspension = AdminProfessionalRecord["suspensions"][number];

/** Ligne de l'historique, prête à afficher. */
export interface HistoryItem {
  key: string;
  /** Jour où la ligne a été notée ; « Noté le… » si elle est annulée. */
  dateText: string;
  title: string;
  /** Montant et moyen, date de réception ; effet d'une activation de la visio. */
  lines: string[];
  dueText: string | null;
  /** Note d'un paiement ou motif, tel que saisi. */
  quote: string | null;
  /** Ligne annulée : tout ce qui précède est barré. */
  voided: { dateText: string; lines: string[]; dueText: string | null; quote: string | null } | null;
  /** Seule ligne qui porte « Annuler cette ligne » : la dernière valable (059-m, CA8). */
  isVoidable: boolean;
}

export interface CounterRow {
  label: string;
  thisMonth: string;
  allTime: string;
}

interface UnsentEmail {
  key: string;
  text: string;
}

/** Ce que l'écran A3 montre (ticket 059-l) : rien d'un client ni d'un rendez-vous (CA8). */
export interface ProfessionalRecordView {
  situation: Pick<ProfessionalListItem, "name" | "state" | "statusText" | "dueText" | "suspensionText"> & {
    /** Formule du jour et changement à venir (CA10). */
    planText: string | null;
  };
  /** Abonnement pas ouvert, ou compte en suppression. */
  notice: string | null;
  /** « Noter un paiement » : jamais avant l'ouverture ni pour un compte en suppression (059-m, CA11). */
  canRecordPayment: boolean;
  secondaryActions: SecondaryAction[];
  failedEmails: UnsentEmail[];
  /** Résultat inconnu : peut-être partis. */
  unconfirmedEmails: UnsentEmail[];
  history: HistoryItem[];
  /** `note` : précision à côté de la valeur. */
  details: { label: string; value: string; note: string | null }[];
  counters: CounterRow[];
}

export function toProfessionalRecordView(record: AdminProfessionalRecord): ProfessionalRecordView {
  const { shared, opening, record: texts } = ADMIN_TEXTS;
  const { state, dueOn } = record.status;
  return {
    situation: {
      ...toProfessionalListItem(record),
      // Comme l'échéance : rien pour un compte en suppression.
      planText: state === "DELETING" ? null : planText(record.status),
    },
    // Sans échéance, l'abonnement n'est pas ouvert, même si une suspension à la main l'emporte dans l'état.
    notice: state === "DELETING" ? texts.deleting : dueOn === null ? opening.notOpen : null,
    canRecordPayment: canActOn(record),
    secondaryActions: toSecondaryActions(record),
    failedEmails: toUnsentEmails(record, "FAILED", texts.emailFailed),
    unconfirmedEmails: toUnsentEmails(record, "OUTCOME_UNKNOWN", texts.emailUnconfirmed),
    history: toHistory(record),
    details: [
      { label: texts.job, value: record.profession, note: null },
      { label: shared.email, value: record.email, note: null },
      // Absent seulement d'un compte ancien, d'avant le numéro obligatoire.
      ...(record.phone
        ? [
            {
              label: shared.phone,
              value: formatClientPhone(record.phone.e164),
              note: record.phone.isProven ? null : texts.phoneUnverified,
            },
          ]
        : []),
      { label: shared.language, value: texts.languages[record.locale], note: null },
      { label: texts.createdOn, value: formatAdminDay(record.createdAt), note: null },
    ],
    counters: [
      {
        label: texts.whatsAppMessages,
        thisMonth: formatAdminCount(record.usage.thisMonth.whatsAppMessages),
        allTime: formatAdminCount(record.usage.allTime.whatsAppMessages),
      },
      {
        label: texts.videoMinutes,
        thisMonth: formatAdminCount(record.usage.thisMonth.videoParticipantMinutes),
        allTime: formatAdminCount(record.usage.allTime.videoParticipantMinutes),
      },
    ],
  };
}

/** Un paiement peut être noté : abonnement ouvert, compte pas en suppression. Suspendu à la main compris. */
export const canActOn = ({ status }: Pick<AdminProfessionalRecord, "status">): boolean =>
  status.state !== "DELETING" && status.dueOn !== null;

/** Actions à contour de la fiche (ticket 059-n). */
export type SecondaryAction = "ACTIVATE_VIDEO" | "EXTEND" | "SUSPEND" | "REACTIVATE";

/**
 * Actions secondaires possibles, dans l'ordre de l'écran. Leurs propres écrans s'y fient aussi, et le serveur refuse les
 * autres (`forAdmin`). Suspendre et réactiver ne dépendent pas de l'ouverture de l'abonnement ; jamais les deux (CA5).
 */
export function toSecondaryActions(
  record: Pick<AdminProfessionalRecord, "status" | "facts">,
): SecondaryAction[] {
  if (record.status.state === "DELETING") return [];
  if (record.facts.isManuallySuspended) return ["REACTIVATE"];
  return [
    ...(canActivateVideo(record.status) ? (["ACTIVATE_VIDEO"] as const) : []),
    ...(canActOn(record) ? (["EXTEND"] as const) : []),
    "SUSPEND",
  ];
}

function toUnsentEmails(
  { unsentNotices }: AdminProfessionalRecord,
  outcome: AdminUnsentNotice["outcome"],
  sentence: (date: string | null, email: string) => string,
): UnsentEmail[] {
  return unsentNotices
    .filter((notice) => notice.outcome === outcome)
    .map(({ id, kind, lastAttemptAt }) => ({
      key: id,
      text: sentence(lastAttemptAt && formatAdminDay(lastAttemptAt), ADMIN_TEXTS.emailName[kind]),
    }));
}

/** Registre et suspensions mêlés, le plus récent d'abord. Une ligne annulée garde la place où elle a été notée. */
function toHistory({ entries, suspensions, voidableEntryId }: AdminProfessionalRecord): HistoryItem[] {
  return [
    ...entries.map((entry) => ({ at: entry.recordedAt, item: toEntryItem(entry, voidableEntryId) })),
    // Réactivation avant sa suspension : à la même heure, l'ordre reste juste.
    ...suspensions.flatMap((suspension) => [
      ...(suspension.liftedAt ? [{ at: suspension.liftedAt, item: toLiftedItem(suspension) }] : []),
      { at: suspension.suspendedAt, item: toSuspendedItem(suspension) },
    ]),
  ]
    .sort((a, b) => b.at.getTime() - a.at.getTime())
    .map(({ at, item }) => {
      const day = formatAdminDay(at);
      return { ...item, dateText: item.voided ? ADMIN_TEXTS.history.recordedOn(day) : day };
    });
}

/** Ligne du registre, dans l'historique et sur l'écran qui l'annule. */
export function toVoidableItem(entry: Entry): HistoryItem {
  return { ...toEntryItem(entry, entry.id), dateText: formatAdminDay(entry.recordedAt) };
}

function toEntryItem(entry: Entry, voidableEntryId: string | null): Omit<HistoryItem, "dateText"> {
  const { payment, history } = ADMIN_TEXTS;
  const lines: string[] = [];
  if (entry.amountCentimes !== null && entry.method !== null) {
    lines.push(`${formatAdminPrice(entry.amountCentimes)} · ${payment.method[entry.method]}`);
  }
  if (entry.receivedOn !== null) lines.push(payment.receivedOn(formatAdminDate(entry.receivedOn)));
  const isActivation = entry.kind === "VIDEO_ACTIVATED";
  if (isActivation) lines.push(videoActivationText({ isVoided: false }));
  return {
    key: entry.id,
    title: entryLabel(entry),
    lines,
    dueText: dueChangeText(entry.recordedEffect),
    quote: entry.note ?? entry.reason,
    voided: entry.voidedAt && {
      dateText: history.voidedOn(formatAdminDay(entry.voidedAt)),
      lines: isActivation ? [videoActivationText({ isVoided: true })] : [],
      dueText: dueChangeText(entry.voidedEffect),
      quote: entry.voidReason,
    },
    isVoidable: entry.id === voidableEntryId,
  };
}

function toSuspendedItem({ id, reason, suspendedEffect }: Suspension): Omit<HistoryItem, "dateText"> {
  return {
    key: `${id}-suspension`,
    title: ADMIN_TEXTS.entry.suspension,
    lines: [],
    dueText: dueChangeText(suspendedEffect),
    quote: reason,
    voided: null,
    isVoidable: false,
  };
}

/** Pas de motif : réactiver n'en demande pas. */
function toLiftedItem({ id, liftedEffect }: Suspension): Omit<HistoryItem, "dateText"> {
  return {
    key: `${id}-reactivation`,
    title: ADMIN_TEXTS.entry.reactivation,
    lines: [],
    dueText: dueChangeText(liftedEffect),
    quote: null,
    voided: null,
    isVoidable: false,
  };
}
