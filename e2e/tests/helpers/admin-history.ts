import { randomUUID } from "node:crypto";
import { readJson, runSql } from "./database";

// Historique, journal, e-mails et compteurs d'un professionnel (ticket 059-l), écrits en base : les tests de
// ces écrans choisissent ainsi leurs dates et leurs états. Tous les moments sont donnés en jours avant aujourd'hui.

const RECORD_PATH = "/admin/professionnels";

/** « 4 février 2027 », à tant de jours d'aujourd'hui. */
export function formatDay(offsetDays: number): string {
  const text = new Intl.DateTimeFormat("fr", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  });
  return text.format(new Date(Date.now() + offsetDays * 86_400_000)).replace(/^1 /, "1er ");
}

/** Même jour du mois, `months` mois plus tard, ou le dernier du mois : la règle de l'échéance. Écrit comme `formatDay`. */
export function formatDayPlusMonths(offsetDays: number, months: number): string {
  const day = new Date(Date.now() + offsetDays * 86_400_000);
  const target = new Date(Date.UTC(day.getUTCFullYear(), day.getUTCMonth() + months, 1));
  const lastDay = new Date(Date.UTC(target.getUTCFullYear(), target.getUTCMonth() + 1, 0)).getUTCDate();
  target.setUTCDate(Math.min(day.getUTCDate(), lastDay));
  const today = Math.floor(Date.now() / 86_400_000);
  return formatDay(target.getTime() / 86_400_000 - today);
}

const sqlText = (value: string | null | undefined) =>
  value === null || value === undefined ? "NULL" : `'${value.replace(/'/g, "''")}'`;
const daysAgo = (days: number) => `now() - interval '${String(days)} days'`;
const professionalOf = (email: string) =>
  `(SELECT p."id" FROM "Professional" p JOIN "User" u ON u."id" = p."userId" WHERE u."email" = ${sqlText(email)})`;

export function recordPathOf(email: string): string {
  return `${RECORD_PATH}/${readJson<string>(professionalOf(email))}`;
}

/** Échéance avant et après, en jours depuis aujourd'hui ; état avant et après. */
export interface TestEffect {
  due?: [before: number, after: number];
  status: [before: string, after: string];
}

interface TestAction extends TestEffect {
  id?: string;
  kind: string;
  email: string | null;
  targetId?: string | null;
  occurredAt: string;
}

function insertAction({
  id = randomUUID(),
  kind,
  email,
  targetId,
  occurredAt,
  due,
  status,
}: TestAction): string {
  const day = (offset: number | undefined) =>
    offset === undefined ? "NULL" : `(now() + interval '${String(offset)} days')::date`;
  return (
    `INSERT INTO "AdminAction" ("id", "occurredAt", "kind", "actorUserId", "professionalId", "targetId", "dueBefore", "dueAfter", "statusBefore", "statusAfter") ` +
    `VALUES ('${id}', ${occurredAt}, '${kind}', gen_random_uuid(), ${email === null ? "NULL" : professionalOf(email)}, ` +
    `${sqlText(targetId)}, ${day(due?.[0])}, ${day(due?.[1])}, ${sqlText(status[0])}, ${sqlText(status[1])})`
  );
}

export interface TestEntry {
  recordedDaysAgo: number;
  effect: TestEffect;
  payment?: {
    /** « Avec visio » par défaut. */
    plan?: "WITHOUT_VIDEO" | "WITH_VIDEO";
    months: 1 | 12;
    amountCentimes: number;
    method: "CASH" | "BANK_TRANSFER";
    note?: string;
  };
  extension?: { days: number; reason: string };
  /** Visio activée : aucun écran ne la note encore. */
  videoReason?: string;
  voided?: { daysAgo: number; reason: string; effect: TestEffect };
}

/** Lignes du registre, avec leurs actions au journal, de la plus ancienne à la plus récente. */
export function addEntries(email: string, entries: readonly TestEntry[]): void {
  const statements = entries.flatMap(
    ({ recordedDaysAgo, effect, payment, extension, videoReason, voided }) => {
      const id = randomUUID();
      const recordedAt = daysAgo(recordedDaysAgo);
      const kind = payment ? "PAYMENT" : extension ? "EXTENSION" : "VIDEO_ACTIVATED";
      const journalKind = payment ? "PAYMENT_RECORDED" : extension ? "EXTENSION_GRANTED" : "VIDEO_ACTIVATED";
      return [
        `INSERT INTO "SubscriptionEntry" ("id", "professionalId", "kind", "submissionKey", "recordedAt", "plan", "months", "amountCentimes", "currency", "method", "receivedOn", "note", "days", "reason", "voidedAt", "voidReason") ` +
          `VALUES ('${id}', ${professionalOf(email)}, '${kind}', gen_random_uuid(), ${recordedAt}, ` +
          (payment
            ? `'${payment.plan ?? "WITH_VIDEO"}', ${String(payment.months)}, ${String(payment.amountCentimes)}, 'MAD', '${payment.method}', (${recordedAt})::date, ${sqlText(payment.note)}, NULL, NULL, `
            : `NULL, NULL, NULL, NULL, NULL, NULL, NULL, ${extension ? String(extension.days) : "NULL"}, ${sqlText(extension?.reason ?? videoReason)}, `) +
          `${voided ? daysAgo(voided.daysAgo) : "NULL"}, ${sqlText(voided?.reason)})`,
        insertAction({ kind: journalKind, email, targetId: id, occurredAt: recordedAt, ...effect }),
        ...(voided
          ? [
              insertAction({
                kind: "ENTRY_VOIDED",
                email,
                targetId: id,
                occurredAt: daysAgo(voided.daysAgo),
                ...voided.effect,
              }),
            ]
          : []),
      ];
    },
  );
  runSql(`${statements.join("; ")};`);
}

/** Suspension à la main, levée ou non. */
export function addSuspension(
  email: string,
  options: { daysAgo: number; reason: string; due: number; state: string; liftedDaysAgo?: number },
): void {
  const { reason, due, state, liftedDaysAgo } = options;
  const id = randomUUID();
  const base = { email, targetId: id };
  const statements = [
    `INSERT INTO "SubscriptionSuspension" ("id", "professionalId", "reason", "suspendedAt", "liftedAt") ` +
      `VALUES ('${id}', ${professionalOf(email)}, ${sqlText(reason)}, ${daysAgo(options.daysAgo)}, ` +
      `${liftedDaysAgo === undefined ? "NULL" : daysAgo(liftedDaysAgo)})`,
    insertAction({
      ...base,
      kind: "SUSPENDED",
      occurredAt: daysAgo(options.daysAgo),
      due: [due, due],
      status: [state, "SUSPENDED_MANUALLY"],
    }),
  ];
  if (liftedDaysAgo !== undefined) {
    statements.push(
      insertAction({
        ...base,
        kind: "REACTIVATED",
        occurredAt: daysAgo(liftedDaysAgo),
        due: [due, due],
        status: ["SUSPENDED_MANUALLY", state],
      }),
    );
  }
  runSql(`${statements.join("; ")};`);
}

/** E-mail d'abonnement : en échec, ou réservé sans résultat. */
export function addUnsentNotice(
  email: string,
  { kind, status, daysAgo: days }: { kind: string; status: "FAILED" | "PLANNED"; daysAgo: number },
): void {
  runSql(
    `INSERT INTO "SubscriptionNotice" ("id", "professionalId", "kind", "eventKey", "status", "attempts", "lastAttemptAt") ` +
      `VALUES (gen_random_uuid(), ${professionalOf(email)}, '${kind}', gen_random_uuid()::text, '${status}', 1, ${daysAgo(days)});`,
  );
}

/** Messages et minutes comptés ; `refId` désigne un message ou un rendez-vous et ne doit jamais sortir. */
export function addUsage(
  email: string,
  events: readonly {
    kind: "WA_UTILITY" | "WA_AUTH" | "VIDEO_PARTICIPANT_MINUTES";
    quantity: number;
    daysAgo: number;
  }[],
  refId = randomUUID() as string,
): void {
  const rows = events.map(
    ({ kind, quantity, daysAgo: days }) =>
      `(gen_random_uuid(), ${professionalOf(email)}, '${kind}', ${String(quantity)}, ${daysAgo(days)}, ${sqlText(refId)})`,
  );
  runSql(
    `INSERT INTO "UsageEvent" ("id", "professionalId", "kind", "quantity", "occurredAt", "refId") VALUES ${rows.join(", ")};`,
  );
}

/** Actions d'accès au journal, maintenant. */
export function addAccessActions(
  kinds: readonly ("ACCESS_GRANTED" | "CODE_REFUSED" | "SECOND_FACTOR_SET_UP")[],
): void {
  const statements = kinds.map(
    (kind) =>
      `INSERT INTO "AdminAction" ("id", "kind", "actorUserId") VALUES (gen_random_uuid(), '${kind}', gen_random_uuid())`,
  );
  runSql(`${statements.join("; ")};`);
}

/**
 * `count` suspensions sans détail, une par milliseconde à partir de `start` ; la plus récente s'appelle `ids[0]`. Loin
 * dans le passé : les tests qui tournent en même temps n'y écrivent pas.
 */
export function addOldActions(email: string, count: number, start: Date): string[] {
  const ids = Array.from({ length: count }, () => randomUUID() as string);
  const statements = ids.map((id, index) =>
    insertAction({
      id,
      kind: "SUSPENDED",
      email,
      occurredAt: `'${new Date(start.getTime() + (count - index)).toISOString()}'::timestamptz`,
      due: [0, 0],
      status: ["ACTIVE", "SUSPENDED_MANUALLY"],
    }),
  );
  runSql(`${statements.join("; ")};`);
  return ids;
}

/** Le compte n'existe plus ; ses paiements et ses actions restent, sans lien avec lui. */
export function eraseAccount(email: string): void {
  runSql(
    `DELETE FROM "SubscriptionEntry" WHERE "professionalId" = ${professionalOf(email)} AND "kind" <> 'PAYMENT'; ` +
      `UPDATE "SubscriptionEntry" SET "note" = NULL WHERE "professionalId" = ${professionalOf(email)}; ` +
      `DELETE FROM "User" WHERE "email" = ${sqlText(email)};`,
  );
}
