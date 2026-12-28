// Couche d'accès de l'administration (ticket 059-f ; ADR 010, parties 2 bis et 5) : quatrième exception au cloisonnement
// (architecture, partie 9.3). Elle voit tous les professionnels, mais ne lit que `Professional`, l'adresse et le numéro
// de son `User`, les tables de l'abonnement et des **sommes** de `UsageEvent`. Jamais `Client`, `Appointment`,
// `Reminder` ni `AccessLink`, et jamais `UsageEvent.refId` : `admin-scope.int.test.ts` relit les requêtes émises.
//
// `forAdmin` ne vérifie pas les droits : c'est le rôle de `requireAdmin` (059-g), appelée avant.
//
// Chaque écriture prend le verrou des réservations du professionnel, relit l'état sous ce verrou, refuse ou écrit la
// ligne **et** le journal dans la même transaction. Le journal (`AdminAction`) ne se modifie ni ne s'efface ici.
import {
  type CalendarDay,
  SUBSCRIPTION_PLANS,
  SUBSCRIPTION_TEXT_MAX_LENGTH,
  type SubscriptionFacts,
  type SubscriptionStatus,
  canActivateVideo,
  checkReceivedOn,
  cleanSubscriptionText,
  findVoidableEntry,
  getPlanSummary,
  getReactivationEffectKey,
  getShownEffectKey,
  getSubscriptionStatus,
  getUsageMonth,
  isExtensionDaysValid,
  isPaymentAmountValid,
  isSubscriptionMonths,
} from "@rdv/domain";
import type { DbClient } from "./client";
import { type AdminActionField, AdminActionRefusedError, isUniqueViolationError } from "./errors";
import {
  type AdminActionKind,
  type Currency,
  type Locale,
  PaymentMethod,
  type Prisma,
  type SubscriptionEntryKind,
  type SubscriptionNoticeKind,
  type SubscriptionPlan,
  type SubscriptionState,
} from "./generated/prisma/client";
import { BOOKING_LOCK_NAMESPACE } from "./professional-scope";
import {
  SUBSCRIPTION_FACTS_SELECT,
  type StoredSubscriptionFacts,
  type SubscriptionOpening,
  getProfessionalSubscription,
  loadSubscriptionFacts,
  toStoredSubscriptionFacts,
  toSubscriptionFacts,
} from "./subscription-facts";
import { INTERRUPTED_NOTICE_AFTER_MIN } from "./subscription-notices";
import { retryOnTransactionConflict } from "./transaction-retry";

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const MINUTE_MS = 60_000;

/** Nombre d'actions par page du journal. */
const JOURNAL_PAGE_SIZE = 50;

/** Ce qu'il faut pour calculer un état : réglages du site et instant présent. */
type StatusContext = { opening: SubscriptionOpening; now: Date };

/** Contexte d'une écriture. `actorUserId` : compte de l'administrateur, écrit au journal. */
export type AdminActionContext = StatusContext & { actorUserId: string };

/** Numéro du professionnel : prouvé par un code WhatsApp, sinon celui qu'il a déclaré. */
export type AdminPhone = { e164: string; isProven: boolean };

export type AdminProfessionalRow = {
  id: string;
  displayName: string;
  email: string;
  phone: AdminPhone | null;
  status: SubscriptionStatus;
  /**
   * Formule à afficher aujourd'hui, `null` sans paiement valable (US-A1, CA1) ou avant l'ouverture. À lire au lieu de
   * `status.plan`, vide pour un compte qui a payé pendant son essai alors que la visio y est comprise.
   */
  shownPlan: SubscriptionPlan | null;
};

/** Échéance et état avant et après une action, tels que le journal les a gardés. */
export type AdminActionEffect = {
  occurredAt: Date;
  dueBefore: CalendarDay | null;
  dueAfter: CalendarDay | null;
  statusBefore: SubscriptionState | null;
  statusAfter: SubscriptionState | null;
};

export type AdminEntry = {
  id: string;
  /** Ordre dans lequel les lignes ont été notées. */
  number: number;
  kind: SubscriptionEntryKind;
  recordedAt: Date;
  plan: SubscriptionPlan | null;
  months: number | null;
  amountCentimes: number | null;
  currency: Currency | null;
  method: PaymentMethod | null;
  receivedOn: CalendarDay | null;
  note: string | null;
  days: number | null;
  reason: string | null;
  voidedAt: Date | null;
  voidReason: string | null;
  recordedEffect: AdminActionEffect | null;
  voidedEffect: AdminActionEffect | null;
};

export type AdminSuspension = {
  id: string;
  suspendedAt: Date;
  reason: string;
  liftedAt: Date | null;
  suspendedEffect: AdminActionEffect | null;
  liftedEffect: AdminActionEffect | null;
};

/**
 * E-mail d'abonnement qui n'est pas parti. `FAILED` : dernier essai en échec. `OUTCOME_UNKNOWN` : réservé depuis au
 * moins `INTERRUPTED_NOTICE_AFTER_MIN` minutes sans résultat noté ; il est peut-être parti.
 */
export type AdminUnsentNotice = {
  id: string;
  kind: SubscriptionNoticeKind;
  /** L'échéance, la date d'ouverture, ou l'identifiant du paiement ou de la suspension (059-d). */
  eventKey: string;
  outcome: "FAILED" | "OUTCOME_UNKNOWN";
  attempts: number;
  lastAttemptAt: Date | null;
};

export type AdminUsageTotals = { whatsAppMessages: number; videoParticipantMinutes: number };

export type AdminProfessionalRecord = AdminProfessionalRow & {
  profession: string;
  locale: Locale;
  /** Adresse prouvée par son titulaire ; sinon aucun e-mail ne part. */
  isEmailProven: boolean;
  createdAt: Date;
  /** Faits du calcul, pour les aperçus de `@rdv/domain` (`previewPayment`…) sans autre lecture. */
  facts: SubscriptionFacts;
  /** Registre, la ligne la plus récente d'abord. */
  entries: AdminEntry[];
  /** Seule ligne que `voidLastEntry` accepte aujourd'hui ; `null` si aucune, pas ouvert ou en suppression. */
  voidableEntryId: string | null;
  /** Suspensions à la main, la plus récente d'abord. */
  suspensions: AdminSuspension[];
  unsentNotices: AdminUnsentNotice[];
  /** Mois UTC, qui est l'heure du Maroc. */
  usage: { thisMonth: AdminUsageTotals; allTime: AdminUsageTotals };
};

export type AdminJournalAction = Omit<AdminActionEffect, "occurredAt"> & {
  id: string;
  occurredAt: Date;
  kind: AdminActionKind;
  /** `null` pour un accès à l'administration, et après l'effacement du compte (`isAccountErased`). */
  professional: { id: string; displayName: string } | null;
  isAccountErased: boolean;
  /** Ligne du registre visée, si elle existe encore. */
  entry: {
    kind: SubscriptionEntryKind;
    plan: SubscriptionPlan | null;
    months: number | null;
    days: number | null;
  } | null;
  /** Motif de **cette** action, lu sur la ligne visée ; celui de la suspension n'est pas répété à la réactivation. */
  reason: string | null;
};

/** Page voisine d'une action déjà affichée : la dernière de la page pour `olderThan`, la première pour `newerThan`. */
export type AdminJournalCursor = { olderThan: string } | { newerThan: string };

export type AdminJournalPage = { actions: AdminJournalAction[]; hasNewer: boolean; hasOlder: boolean };

/**
 * Effet que l'écran montrait (`getShownEffectKey` de `@rdv/domain`). Obligatoire, pour qu'aucun écran ne l'oublie : sous
 * le verrou, un autre effet est refusé par `SITUATION_CHANGED`, sans rien écrire.
 */
type ShownEffect = { shownEffect: string };

export type NewPayment = ShownEffect & {
  /** UUID tiré au rendu du formulaire : un double envoi ne note qu'une ligne. */
  submissionKey: string;
  plan: SubscriptionPlan;
  months: number;
  amountCentimes: number;
  method: PaymentMethod;
  receivedOn: CalendarDay;
  note: string | null;
};
export type NewExtension = ShownEffect & { submissionKey: string; days: number; reason: string };
export type NewVideoActivation = ShownEffect & { submissionKey: string; reason: string };
export type EntryToVoid = ShownEffect & { entryId: string; reason: string };
export type NewSuspension = ShownEffect & { reason: string };
export type SuspensionToLift = ShownEffect;

/** Ligne notée ou visée, et abonnement avant et après l'action. */
export type AdminActionResult = { targetId: string; before: SubscriptionStatus; after: SubscriptionStatus };

type Tx = Prisma.TransactionClient;

// --- Lecture --------------------------------------------------------------------------------------------

/**
 * Prisma lit chaque relation par une requête à part. Une seule vue de la base pour toutes : sans elle, un compte effacé
 * entre deux requêtes arrive sans son `User` ou sans son registre. Seulement avec `$transaction(async (tx) => …)` :
 * Prisma ignore ce réglage pour un tableau d'une seule requête.
 */
const ONE_SNAPSHOT = { isolationLevel: "RepeatableRead" } as const;

const IDENTITY_SELECT = {
  id: true,
  displayName: true,
  declaredPhoneE164: true,
  user: { select: { email: true, emailVerified: true, phoneNumber: true } },
} satisfies Prisma.ProfessionalSelect;

type IdentityRow = Prisma.ProfessionalGetPayload<{ select: typeof IDENTITY_SELECT }>;

function toProfessionalRow(row: IdentityRow, status: SubscriptionStatus): AdminProfessionalRow {
  const { phoneNumber } = row.user; // Toujours prouvé (contrainte de la base).
  const e164 = phoneNumber ?? row.declaredPhoneE164;
  const summary = getPlanSummary(status);
  return {
    id: row.id,
    displayName: row.displayName,
    email: row.user.email,
    phone: e164 === null ? null : { e164, isProven: phoneNumber !== null },
    status,
    shownPlan: summary?.kind === "PLAN" ? summary.plan : null,
  };
}

/** Ordre de US-A1 (CA2) : en grâce ; essai et actif ; suspendus ; en suppression. Avant l'ouverture : par nom. */
const LIST_RANKS: Record<SubscriptionState, number> = {
  GRACE: 0,
  TRIAL: 1,
  ACTIVE: 1,
  NOT_OPEN: 1,
  SUSPENDED_UNPAID: 2,
  SUSPENDED_MANUALLY: 2,
  DELETING: 3,
};

function compareRows(a: AdminProfessionalRow, b: AdminProfessionalRow): number {
  return (
    LIST_RANKS[a.status.state] - LIST_RANKS[b.status.state] ||
    (a.status.dueOn ?? 0) - (b.status.dueOn ?? 0) ||
    a.displayName.localeCompare(b.displayName, "fr") ||
    a.id.localeCompare(b.id)
  );
}

const EFFECT_SELECT = {
  occurredAt: true,
  dueBefore: true,
  dueAfter: true,
  statusBefore: true,
  statusAfter: true,
} satisfies Prisma.AdminActionSelect;

function toEffect(row: Prisma.AdminActionGetPayload<{ select: typeof EFFECT_SELECT }>): AdminActionEffect {
  return {
    occurredAt: row.occurredAt,
    dueBefore: row.dueBefore?.getTime() ?? null,
    dueAfter: row.dueAfter?.getTime() ?? null,
    statusBefore: row.statusBefore,
    statusAfter: row.statusAfter,
  };
}

/** Sommes par type, faites par la base : aucun événement ne sort, donc aucun `refId`. */
async function sumUsage(db: DbClient, professionalId: string, since?: Date): Promise<AdminUsageTotals> {
  const groups = await db.usageEvent.groupBy({
    by: ["kind"],
    where: { professionalId, occurredAt: since && { gte: since } },
    _sum: { quantity: true },
  });
  const totals: AdminUsageTotals = { whatsAppMessages: 0, videoParticipantMinutes: 0 };
  for (const { kind, _sum } of groups) {
    const key = kind === "VIDEO_PARTICIPANT_MINUTES" ? "videoParticipantMinutes" : "whatsAppMessages";
    totals[key] += _sum.quantity ?? 0;
  }
  return totals;
}

/** E-mails en échec, ou réservés sans résultat depuis 10 minutes (même seuil que `reserveSubscriptionNotice`). */
async function findUnsentNotices(
  db: DbClient,
  professionalId: string,
  now: Date,
): Promise<AdminUnsentNotice[]> {
  const interruptedBefore = new Date(now.getTime() - INTERRUPTED_NOTICE_AFTER_MIN * MINUTE_MS);
  const notices = await db.subscriptionNotice.findMany({
    where: {
      professionalId,
      OR: [
        { status: "FAILED" },
        { status: "PLANNED", lastAttemptAt: { lte: interruptedBefore } },
        { status: "PLANNED", lastAttemptAt: null },
      ],
    },
    orderBy: [{ lastAttemptAt: { sort: "desc", nulls: "last" } }, { id: "asc" }],
    select: { id: true, kind: true, eventKey: true, status: true, attempts: true, lastAttemptAt: true },
  });
  return notices.map(({ status, ...notice }) => ({
    ...notice,
    outcome: status === "FAILED" ? "FAILED" : "OUTCOME_UNKNOWN",
  }));
}

const JOURNAL_SELECT = {
  ...EFFECT_SELECT,
  id: true,
  kind: true,
  targetId: true,
  professional: { select: { id: true, displayName: true } },
} satisfies Prisma.AdminActionSelect;

/**
 * Lignes d'une page du journal. On part d'une action et non d'un numéro de page : une action ajoutée entre deux pages
 * ne décale rien. Repère inconnu ou illisible, ou plus rien de ce côté : la première page.
 */
async function readJournalRows(db: DbClient, cursor: AdminJournalCursor | null) {
  const query = {
    orderBy: [{ occurredAt: "desc" as const }, { id: "desc" as const }],
    select: JOURNAL_SELECT,
  };
  const oneMore = JOURNAL_PAGE_SIZE + 1; // Dit s'il existe une page de plus de ce côté.
  if (cursor && "olderThan" in cursor && UUID_PATTERN.test(cursor.olderThan)) {
    const rows = await db.adminAction.findMany({
      ...query,
      cursor: { id: cursor.olderThan },
      skip: 1,
      take: oneMore,
    });
    if (rows.length > 0) {
      return { rows: rows.slice(0, JOURNAL_PAGE_SIZE), hasNewer: true, hasOlder: rows.length === oneMore };
    }
  }
  if (cursor && "newerThan" in cursor && UUID_PATTERN.test(cursor.newerThan)) {
    const rows = await db.adminAction.findMany({
      ...query,
      cursor: { id: cursor.newerThan },
      skip: 1,
      take: -oneMore,
    });
    // Moins d'une page plus récente : la première page les montre toutes, et reste pleine.
    if (rows.length === oneMore) return { rows: rows.slice(1), hasNewer: true, hasOlder: true };
  }
  const rows = await db.adminAction.findMany({ ...query, take: oneMore });
  return { rows: rows.slice(0, JOURNAL_PAGE_SIZE), hasNewer: false, hasOlder: rows.length === oneMore };
}

/** Motif de l'action elle-même : l'annulation et la ligne annulée ont chacune le leur. */
function getActionReason(
  kind: AdminActionKind,
  entry: { reason: string | null; voidReason: string | null } | undefined,
  suspension: { reason: string } | undefined,
): string | null {
  if (kind === "ENTRY_VOIDED") return entry?.voidReason ?? null;
  if (kind === "SUSPENDED") return suspension?.reason ?? null;
  return entry?.reason ?? null;
}

const ACCESS_ACTION_KINDS: readonly AdminActionKind[] = [
  "ACCESS_GRANTED",
  "CODE_REFUSED",
  "SECOND_FACTOR_SET_UP",
];

// --- Écriture -------------------------------------------------------------------------------------------

function refuseInput(field: AdminActionField): never {
  throw new AdminActionRefusedError("INVALID_INPUT", field);
}

/** Texte libre nettoyé, ou `null` s'il ne reste rien de visible. */
function cleanFreeText(raw: string, field: "note" | "reason"): string | null {
  const text = cleanSubscriptionText(raw);
  if (text !== null && text.length > SUBSCRIPTION_TEXT_MAX_LENGTH) {
    throw new AdminActionRefusedError("TEXT_TOO_LONG", field);
  }
  return text;
}

/** Motif nettoyé, obligatoire. */
function cleanReason(raw: string): string {
  return cleanFreeText(raw, "reason") ?? refuseInput("reason");
}

function checkSubmissionKey(submissionKey: string): void {
  if (!UUID_PATTERN.test(submissionKey)) refuseInput("submissionKey");
}

/** Champs d'une ligne à noter, sans ceux que pose `recordEntry`. */
type EntryFields = { kind: SubscriptionEntryKind } & Partial<{
  plan: SubscriptionPlan;
  months: number;
  amountCentimes: number;
  currency: Currency;
  method: PaymentMethod;
  receivedOn: Date;
  note: string | null;
  days: number;
  reason: string;
}>;

const toComparable = (value: unknown): unknown => (value instanceof Date ? value.getTime() : value);

/**
 * Réponse déjà rendue pour cette clé, ou `null` si elle n'a pas servi (CA5). Rien n'est écrit. L'état est recalculé tel
 * qu'il était quand la ligne a été notée, même si d'autres actions ont suivi. Même clé mais autre saisie : refusé, pour
 * ne pas laisser croire que la seconde est notée.
 */
async function findRepeatedResult(
  tx: Tx,
  professionalId: string,
  stored: StoredSubscriptionFacts,
  submissionKey: string,
  fields: EntryFields,
  opening: SubscriptionOpening,
): Promise<AdminActionResult | null> {
  const entry = await tx.subscriptionEntry.findUnique({ where: { submissionKey } });
  if (!entry) return null;
  const isSameSubmission =
    entry.professionalId === professionalId.toLowerCase() &&
    Object.entries(fields).every(
      ([name, value]) => toComparable(entry[name as keyof EntryFields]) === toComparable(value),
    );
  if (!isSameSubmission) refuseInput("submissionKey");

  const action = await tx.adminAction.findFirst({
    where: { targetId: entry.id, kind: { not: "ENTRY_VOIDED" } },
    select: { statusBefore: true },
  });
  const wasVoided = (line: { id: string; voidedAt: Date | null }) =>
    line.id !== entry.id && line.voidedAt !== null && line.voidedAt <= entry.recordedAt;
  const statusUpTo = (lastNumber: number) =>
    getSubscriptionStatus(
      {
        ...toSubscriptionFacts(stored, opening),
        entries: stored.entries
          .filter(({ number }) => number <= lastNumber)
          .map((line) => ({ ...line, voidedAt: wasVoided(line) ? line.voidedAt : null })),
        isManuallySuspended: action?.statusBefore === "SUSPENDED_MANUALLY",
        isDeletionRequested: false,
      },
      entry.recordedAt,
    );
  return { targetId: entry.id, before: statusUpTo(entry.number - 1), after: statusUpTo(entry.number) };
}

/** Porte d'entrée de l'administration. L'appelant a déjà vérifié les droits avec `requireAdmin` (059-g). */
export function forAdmin(db: DbClient) {
  /** Déroulé commun des écritures : verrou, état relu, refus ou ligne, journal, état d'après. */
  function act(
    { actorUserId, opening, now }: AdminActionContext,
    requestedId: string,
    action: {
      findRepeated?: (tx: Tx, stored: StoredSubscriptionFacts) => Promise<AdminActionResult | null>;
      /** Refuse selon l'état, sinon écrit. Rend l'identifiant de la ligne visée. */
      write: (tx: Tx, stored: StoredSubscriptionFacts, before: SubscriptionStatus) => Promise<string>;
      journalKind: AdminActionKind;
      /** Empreinte de ce que montre l'écran ; par défaut, la situation avant et après. */
      toEffectKey?: typeof getReactivationEffectKey;
    } & ShownEffect,
  ): Promise<AdminActionResult> {
    // Le verrou porte sur le texte de l'identifiant : en majuscules, ce ne serait pas celui des réservations.
    const professionalId = requestedId.toLowerCase();
    return retryOnTransactionConflict(() =>
      db.$transaction(async (tx) => {
        await tx.$executeRaw`SELECT pg_advisory_xact_lock(${BOOKING_LOCK_NAMESPACE}::int, hashtext(${professionalId}::text))`;
        const stored = await loadSubscriptionFacts(tx, professionalId);
        if (!stored) throw new AdminActionRefusedError("NOT_FOUND");
        const repeated = await action.findRepeated?.(tx, stored);
        if (repeated) return repeated;

        const before = getSubscriptionStatus(toSubscriptionFacts(stored, opening), now);
        if (before.state === "DELETING") throw new AdminActionRefusedError("DELETING");
        const targetId = await action.write(tx, stored, before);
        const after = await getProfessionalSubscription(tx, professionalId, opening, now);
        if (!after) throw new AdminActionRefusedError("NOT_FOUND");
        // Comparé après l'écriture, que ce refus annule : l'effet est celui qui serait enregistré, et un refus plus
        // précis (ligne déjà annulée…) passe avant.
        const { toEffectKey = getShownEffectKey } = action;
        if (action.shownEffect !== toEffectKey(before, after, now)) {
          throw new AdminActionRefusedError("SITUATION_CHANGED");
        }
        await tx.adminAction.create({
          data: {
            kind: action.journalKind,
            occurredAt: now,
            actorUserId,
            professionalId,
            targetId,
            dueBefore: before.dueOn === null ? null : new Date(before.dueOn),
            dueAfter: after.dueOn === null ? null : new Date(after.dueOn),
            statusBefore: before.state,
            statusAfter: after.state,
          },
        });
        return { targetId, before, after };
      }),
    );
  }

  /** Note une ligne du registre, une seule fois par `submissionKey`. */
  async function recordEntry(
    context: AdminActionContext,
    professionalId: string,
    { submissionKey, shownEffect }: ShownEffect & { submissionKey: string },
    fields: EntryFields,
    journalKind: AdminActionKind,
    refuseByState: (before: SubscriptionStatus, stored: StoredSubscriptionFacts) => void,
  ): Promise<AdminActionResult> {
    try {
      return await act(context, professionalId, {
        journalKind,
        shownEffect,
        findRepeated: (tx, stored) =>
          findRepeatedResult(tx, professionalId, stored, submissionKey, fields, context.opening),
        async write(tx, stored, before) {
          // Pas d'échéance : l'abonnement n'est pas ouvert, même si une suspension à la main l'emporte dans l'état.
          if (before.dueOn === null) throw new AdminActionRefusedError("NOT_OPEN");
          refuseByState(before, stored);
          const { id } = await tx.subscriptionEntry.create({
            data: { ...fields, professionalId, submissionKey, recordedAt: context.now },
            select: { id: true },
          });
          return id;
        },
      });
    } catch (error) {
      // Même clé envoyée au même instant pour un **autre** professionnel : leurs verrous diffèrent.
      if (isUniqueViolationError(error)) refuseInput("submissionKey");
      throw error;
    }
  }

  function refuseIfSuspendedManually({ state }: SubscriptionStatus): void {
    if (state === "SUSPENDED_MANUALLY") throw new AdminActionRefusedError("SUSPENDED_MANUALLY");
  }

  return {
    /** Tous les professionnels qui ont un profil, dans l'ordre de US-A1. */
    async listProfessionals({ opening, now }: StatusContext): Promise<AdminProfessionalRow[]> {
      const rows = await db.$transaction(
        (tx) => tx.professional.findMany({ select: { ...IDENTITY_SELECT, ...SUBSCRIPTION_FACTS_SELECT } }),
        ONE_SNAPSHOT,
      );
      return rows
        .map((row) =>
          toProfessionalRow(
            row,
            getSubscriptionStatus(toSubscriptionFacts(toStoredSubscriptionFacts(row), opening), now),
          ),
        )
        .sort(compareRows);
    },

    /** Fiche d'un professionnel, ou `null` s'il n'existe pas (ou plus). */
    async findProfessional(
      professionalId: string,
      { opening, now }: StatusContext,
    ): Promise<AdminProfessionalRecord | null> {
      if (!UUID_PATTERN.test(professionalId)) return null;
      const row = await db.$transaction(
        (tx) =>
          tx.professional.findUnique({
            where: { id: professionalId },
            select: {
              ...IDENTITY_SELECT,
              profession: true,
              locale: true,
              createdAt: true,
              deletionRequestedAt: true,
              subscriptionEntries: {
                orderBy: { number: "desc" },
                omit: { professionalId: true, submissionKey: true },
              },
              subscriptionSuspensions: {
                orderBy: [{ suspendedAt: "desc" }, { id: "asc" }],
                omit: { professionalId: true },
              },
            },
          }),
        ONE_SNAPSHOT,
      );
      if (!row) return null;
      const [actions, unsentNotices, thisMonth, allTime] = await Promise.all([
        // Lu après le registre : une ligne déjà lue a toujours son entrée au journal.
        db.adminAction.findMany({
          where: { professionalId, targetId: { not: null } },
          select: { ...EFFECT_SELECT, targetId: true, kind: true },
        }),
        findUnsentNotices(db, professionalId, now),
        sumUsage(db, professionalId, new Date(`${getUsageMonth(now)}-01T00:00:00Z`)),
        sumUsage(db, professionalId),
      ]);
      const findEffect = (targetId: string, isTargetKind: (kind: AdminActionKind) => boolean) => {
        const action = actions.find((line) => line.targetId === targetId && isTargetKind(line.kind));
        return action ? toEffect(action) : null;
      };

      const facts = toSubscriptionFacts(
        toStoredSubscriptionFacts({
          ...row,
          subscriptionSuspensions: row.subscriptionSuspensions.filter(({ liftedAt }) => liftedAt === null),
        }),
        opening,
      );
      const status = getSubscriptionStatus(facts, now);
      const isActionPossible = status.dueOn !== null && status.state !== "DELETING";
      return {
        ...toProfessionalRow(row, status),
        profession: row.profession,
        locale: row.locale,
        isEmailProven: row.user.emailVerified,
        createdAt: row.createdAt,
        facts,
        entries: row.subscriptionEntries.map(({ receivedOn, ...entry }) => ({
          ...entry,
          receivedOn: receivedOn?.getTime() ?? null,
          recordedEffect: findEffect(entry.id, (kind) => kind !== "ENTRY_VOIDED"),
          voidedEffect: findEffect(entry.id, (kind) => kind === "ENTRY_VOIDED"),
        })),
        voidableEntryId: isActionPossible ? (findVoidableEntry(facts.entries)?.id ?? null) : null,
        suspensions: row.subscriptionSuspensions.map((suspension) => ({
          ...suspension,
          suspendedEffect: findEffect(suspension.id, (kind) => kind === "SUSPENDED"),
          liftedEffect: findEffect(suspension.id, (kind) => kind === "REACTIVATED"),
        })),
        unsentNotices,
        usage: { thisMonth, allTime },
      };
    },

    /** Journal, accès compris, les actions les plus récentes d'abord, par pages (`readJournalRows`). */
    async listActions(cursor: AdminJournalCursor | null = null): Promise<AdminJournalPage> {
      const { rows, hasNewer, hasOlder } = await readJournalRows(db, cursor);
      const targetIds = rows.flatMap(({ targetId }) => targetId ?? []);
      const [entries, suspensions] = await Promise.all([
        db.subscriptionEntry.findMany({
          where: { id: { in: targetIds } },
          select: {
            id: true,
            kind: true,
            plan: true,
            months: true,
            days: true,
            reason: true,
            voidReason: true,
          },
        }),
        db.subscriptionSuspension.findMany({
          where: { id: { in: targetIds } },
          select: { id: true, reason: true },
        }),
      ]);
      const entriesById = new Map(entries.map((entry) => [entry.id, entry]));
      const suspensionsById = new Map(suspensions.map((suspension) => [suspension.id, suspension]));
      return {
        hasNewer,
        hasOlder,
        actions: rows.map((row) => {
          const entry = entriesById.get(row.targetId ?? "");
          return {
            ...toEffect(row),
            id: row.id,
            kind: row.kind,
            professional: row.professional,
            isAccountErased: row.professional === null && !ACCESS_ACTION_KINDS.includes(row.kind),
            entry: entry
              ? { kind: entry.kind, plan: entry.plan, months: entry.months, days: entry.days }
              : null,
            reason: getActionReason(row.kind, entry, suspensionsById.get(row.targetId ?? "")),
          };
        }),
      };
    },

    /** Note un paiement reçu (US-A4). Permis pendant une suspension à la main, sans rouvrir le compte. */
    async recordPayment(
      context: AdminActionContext,
      professionalId: string,
      payment: NewPayment,
    ): Promise<AdminActionResult> {
      const { submissionKey, plan, months, amountCentimes, method, receivedOn } = payment;
      checkSubmissionKey(submissionKey);
      if (!SUBSCRIPTION_PLANS.includes(plan)) refuseInput("plan");
      if (!isSubscriptionMonths(months)) refuseInput("months");
      if (!isPaymentAmountValid(amountCentimes)) refuseInput("amountCentimes");
      if (!Object.values(PaymentMethod).includes(method)) refuseInput("method");
      const receivedOnDate = new Date(receivedOn);
      if (Number.isNaN(receivedOnDate.getTime())) refuseInput("receivedOn");
      const note = cleanFreeText(payment.note ?? "", "note");
      return recordEntry(
        context,
        professionalId,
        payment,
        {
          kind: "PAYMENT",
          plan,
          months,
          amountCentimes,
          currency: "MAD",
          method,
          receivedOn: receivedOnDate,
          note,
        },
        "PAYMENT_RECORDED",
        (_before, stored) => {
          if (checkReceivedOn(receivedOn, stored.createdAt, context.now) !== null) refuseInput("receivedOn");
        },
      );
    },

    /** Offre des jours (US-A6). */
    async grantExtension(
      context: AdminActionContext,
      professionalId: string,
      extension: NewExtension,
    ): Promise<AdminActionResult> {
      const { days, reason } = extension;
      checkSubmissionKey(extension.submissionKey);
      if (!isExtensionDaysValid(days)) refuseInput("days");
      const fields: EntryFields = { kind: "EXTENSION", days, reason: cleanReason(reason) };
      return recordEntry(
        context,
        professionalId,
        extension,
        fields,
        "EXTENSION_GRANTED",
        refuseIfSuspendedManually,
      );
    },

    /** Active la visio jusqu'à l'échéance, qui ne change pas (US-A6 bis). Le complément payé se note dans le motif. */
    async activateVideo(
      context: AdminActionContext,
      professionalId: string,
      activation: NewVideoActivation,
    ): Promise<AdminActionResult> {
      checkSubmissionKey(activation.submissionKey);
      const fields: EntryFields = { kind: "VIDEO_ACTIVATED", reason: cleanReason(activation.reason) };
      return recordEntry(context, professionalId, activation, fields, "VIDEO_ACTIVATED", (before) => {
        refuseIfSuspendedManually(before);
        if (!canActivateVideo(before)) throw new AdminActionRefusedError("VIDEO_NOT_ACTIVATABLE");
      });
    },

    /**
     * Annule la dernière ligne valable (US-A5). `entryId` : celle que l'écran montrait ; refusé si une autre est devenue
     * la dernière. Un double envoi est refusé par `ALREADY_VOIDED`, avant toute comparaison de l'effet montré.
     */
    async voidLastEntry(
      context: AdminActionContext,
      professionalId: string,
      { entryId, reason, shownEffect }: EntryToVoid,
    ): Promise<AdminActionResult> {
      const voidReason = cleanReason(reason);
      return act(context, professionalId, {
        journalKind: "ENTRY_VOIDED",
        shownEffect,
        async write(tx, stored, before) {
          if (before.dueOn === null) throw new AdminActionRefusedError("NOT_OPEN");
          const entry = stored.entries.find(({ id }) => id === entryId);
          if (entry && entry.voidedAt !== null) throw new AdminActionRefusedError("ALREADY_VOIDED");
          if (!entry || findVoidableEntry(stored.entries) !== entry) {
            throw new AdminActionRefusedError("NOT_LAST_ENTRY");
          }
          await tx.subscriptionEntry.update({
            where: { id: entry.id },
            data: { voidedAt: context.now, voidReason },
            select: { id: true },
          });
          return entry.id;
        },
      });
    },

    /** Suspend à la main (US-A7), même avant l'ouverture. Un double envoi est refusé par `ALREADY_SUSPENDED`. */
    async suspend(
      context: AdminActionContext,
      professionalId: string,
      { reason, shownEffect }: NewSuspension,
    ): Promise<AdminActionResult> {
      const cleanedReason = cleanReason(reason);
      return act(context, professionalId, {
        journalKind: "SUSPENDED",
        shownEffect,
        async write(tx, stored) {
          if (stored.openSuspension) throw new AdminActionRefusedError("ALREADY_SUSPENDED");
          const { id } = await tx.subscriptionSuspension.create({
            data: { professionalId, reason: cleanedReason, suspendedAt: context.now },
            select: { id: true },
          });
          return id;
        },
      });
    },

    /** Lève la suspension à la main (US-A8), sans rendre de jour. Double envoi : `NOT_SUSPENDED`. */
    async reactivate(
      context: AdminActionContext,
      professionalId: string,
      { shownEffect }: SuspensionToLift,
    ): Promise<AdminActionResult> {
      return act(context, professionalId, {
        journalKind: "REACTIVATED",
        toEffectKey: getReactivationEffectKey,
        shownEffect,
        async write(tx, { openSuspension }) {
          if (!openSuspension) throw new AdminActionRefusedError("NOT_SUSPENDED");
          // Deux actions presque simultanées : l'heure lue avant le verrou peut précéder celle de la suspension.
          const liftedAt =
            openSuspension.suspendedAt > context.now ? openSuspension.suspendedAt : context.now;
          await tx.subscriptionSuspension.update({
            where: { id: openSuspension.id },
            data: { liftedAt },
            select: { id: true },
          });
          return openSuspension.id;
        },
      });
    },
  };
}

export type AdminScope = ReturnType<typeof forAdmin>;
