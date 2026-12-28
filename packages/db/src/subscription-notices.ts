// Suivi des e-mails d'abonnement (ticket 059-d, CA5 ; ADR 010, partie 6) : une ligne `SubscriptionNotice` par e-mail,
// réservée **avant** l'envoi. Son identifiant sert de clé d'idempotence chez Resend.
//
// Panne entre « réserver » et « marquer » : la ligne reste `PLANNED` et on ne sait pas si l'e-mail est parti. La même
// ligne se réserve alors de nouveau, donc avec la même clé : si l'e-mail était parti, Resend ne le renvoie pas. Il ne
// garde une clé que 24 heures : au-delà, un nouvel essai pourrait faire un doublon, et il n'a plus lieu. La ligne
// reste `PLANNED`, visible dans l'administration (059-f).
//
// Ne lit ni `Client` ni `Appointment`. L'appelant a déjà vérifié de quel professionnel il s'agit.
import { randomUUID } from "node:crypto";
import {
  type CalendarDay,
  DATED_SUBSCRIPTION_NOTICE_KINDS,
  INTERRUPTED_NOTICE_RETRY_WITHIN_MIN,
  MAX_SUBSCRIPTION_NOTICE_ATTEMPTS,
  PAYMENT_INSTRUCTIONS_NOTICE_KINDS,
  type PastSubscriptionNotice,
  toSubscriptionEventKey,
} from "@rdv/domain";
import type { DbClient } from "./client";
import type { Locale, SubscriptionNoticeKind } from "./generated/prisma/client";
import {
  SUBSCRIPTION_FACTS_SELECT,
  type StoredSubscriptionFacts,
  toStoredSubscriptionFacts,
} from "./subscription-facts";

const MINUTE_MS = 60_000;

/** Règle des reprises, dans `@rdv/domain` depuis le 059-h : la tâche planifiée décide avec les mêmes bornes. */
export { INTERRUPTED_NOTICE_RETRY_WITHIN_MIN, MAX_SUBSCRIPTION_NOTICE_ATTEMPTS };

/**
 * Âge à partir duquel un envoi réservé et jamais marqué est tenu pour interrompu. Un envoi vivant dure moins d'une
 * minute (trois tentatives de 10 s et leurs attentes) ; même seuil que l'alerte de l'administration (059-f).
 */
export const INTERRUPTED_NOTICE_AFTER_MIN = 10;

export interface SubscriptionNoticeKey {
  professionalId: string;
  kind: SubscriptionNoticeKind;
  /** Ce qui rend l'e-mail unique : l'échéance, la date d'ouverture, l'identifiant du paiement ou de la suspension. */
  eventKey: string;
}

/**
 * Pourquoi l'envoi n'est pas obtenu :
 * - `ALREADY_SENT` : déjà parti ;
 * - `IN_PROGRESS` : un autre appel l'envoie en ce moment ;
 * - `ATTEMPTS_EXHAUSTED` : échec, et plus d'essai permis ;
 * - `OUTCOME_UNKNOWN` : envoi interrompu, trop ancien ou sans essai restant pour être repris sans risque de doublon.
 */
export type SubscriptionNoticeRefusal =
  "ALREADY_SENT" | "IN_PROGRESS" | "ATTEMPTS_EXHAUSTED" | "OUTCOME_UNKNOWN";

export type SubscriptionNoticeReservation =
  | { isReserved: true; noticeId: string; /** Numéro de cet essai (1 à 3), déjà compté. */ attempt: number }
  | { isReserved: false; reason: SubscriptionNoticeRefusal };

/**
 * Réserve l'envoi d'un e-mail. Deux appels simultanés : un seul l'obtient. `lastAttemptAt` et le nombre d'essais sont
 * écrits ici, avant l'envoi : une panne laisse une trace datée.
 *
 * `maxAttempts` : 1 pour le site, qui n'essaie qu'une fois ; 3 pour la tâche planifiée (par défaut).
 */
export async function reserveSubscriptionNotice(
  db: DbClient,
  { professionalId, kind, eventKey }: SubscriptionNoticeKey,
  now: Date,
  { maxAttempts = MAX_SUBSCRIPTION_NOTICE_ATTEMPTS }: { maxAttempts?: 1 | 2 | 3 } = {},
): Promise<SubscriptionNoticeReservation> {
  // Première réservation : l'index unique départage deux appels simultanés.
  const id = randomUUID();
  const { count } = await db.subscriptionNotice.createMany({
    data: [{ id, professionalId, kind, eventKey, attempts: 1, lastAttemptAt: now }],
    skipDuplicates: true,
  });
  if (count === 1) return { isReserved: true, noticeId: id, attempt: 1 };

  const interruptedBefore = new Date(now.getTime() - INTERRUPTED_NOTICE_AFTER_MIN * MINUTE_MS);
  const retryableSince = new Date(now.getTime() - INTERRUPTED_NOTICE_RETRY_WITHIN_MIN * MINUTE_MS);
  return db.$transaction(async (tx) => {
    // Verrou : un second appel attend ici, puis lit la ligne déjà réservée par le premier.
    await tx.$queryRaw`
      SELECT "id" FROM "SubscriptionNotice"
      WHERE "professionalId" = ${professionalId}::uuid
        AND "kind" = ${kind}::"SubscriptionNoticeKind"
        AND "eventKey" = ${eventKey}
      FOR UPDATE`;
    const notice = await tx.subscriptionNotice.findUniqueOrThrow({
      where: { professionalId_kind_eventKey: { professionalId, kind, eventKey } },
      select: { id: true, status: true, attempts: true, lastAttemptAt: true },
    });
    if (notice.status === "SENT") return { isReserved: false, reason: "ALREADY_SENT" };
    const hasAttemptsLeft = notice.attempts < maxAttempts;
    if (notice.status === "PLANNED") {
      const { lastAttemptAt } = notice;
      if (lastAttemptAt !== null && lastAttemptAt > interruptedBefore) {
        return { isReserved: false, reason: "IN_PROGRESS" };
      }
      if (!hasAttemptsLeft || lastAttemptAt === null || lastAttemptAt < retryableSince) {
        return { isReserved: false, reason: "OUTCOME_UNKNOWN" };
      }
    }
    if (!hasAttemptsLeft) return { isReserved: false, reason: "ATTEMPTS_EXHAUSTED" };

    const attempt = notice.attempts + 1;
    await tx.subscriptionNotice.update({
      where: { id: notice.id },
      data: { status: "PLANNED", attempts: attempt, lastAttemptAt: now },
    });
    return { isReserved: true, noticeId: notice.id, attempt };
  });
}

/**
 * Note le résultat de l'essai réservé ; le nombre d'essais est déjà compté.
 *
 * « Envoyé » l'emporte toujours, même marqué en retard. Un échec ne vaut que pour l'essai en cours : celui d'un appel
 * dépassé par une reprise n'efface pas ce que la reprise a noté.
 */
export async function markSubscriptionNotice(
  db: DbClient,
  { noticeId, attempt }: { noticeId: string; attempt: number },
  status: "SENT" | "FAILED",
  now: Date,
): Promise<void> {
  if (status === "SENT") {
    await db.subscriptionNotice.updateMany({
      where: { id: noticeId, status: { not: "SENT" } },
      data: { status, sentAt: now },
    });
    return;
  }
  await db.subscriptionNotice.updateMany({
    where: { id: noticeId, status: "PLANNED", attempts: attempt },
    data: { status },
  });
}

/**
 * Un e-mail avec les consignes de paiement est-il **parti** pour cette échéance (ticket 059-j, CA3) ? Un envoi en
 * cours, interrompu ou raté ne compte pas : « Votre abonnement » ne l'annonce pas.
 */
export async function hasSentPaymentInstructions(
  db: Pick<DbClient, "subscriptionNotice">,
  professionalId: string,
  dueOn: CalendarDay,
): Promise<boolean> {
  const notice = await db.subscriptionNotice.findFirst({
    where: {
      professionalId,
      kind: { in: [...PAYMENT_INSTRUCTIONS_NOTICE_KINDS] },
      eventKey: toSubscriptionEventKey(dueOn),
      status: "SENT",
    },
    select: { id: true },
  });
  return notice !== null;
}

// --- Lectures réservées à la tâche planifiée (ticket 059-h) : tous les professionnels, sans filtre. ---

const PAST_NOTICE_SELECT = {
  kind: true,
  eventKey: true,
  status: true,
  attempts: true,
  lastAttemptAt: true,
} as const;

/**
 * Faits d'abonnement des comptes à examiner : ni en suppression, ni suspendus à la main. Un registre incohérent
 * n'écarte que son compte ; `unreadableCount` les compte.
 */
export async function listSubscriptionFactsForJob(db: DbClient): Promise<{
  accounts: { professionalId: string; facts: StoredSubscriptionFacts }[];
  unreadableCount: number;
}> {
  const professionals = await db.professional.findMany({
    where: { deletionRequestedAt: null, subscriptionSuspensions: { none: { liftedAt: null } } },
    orderBy: { id: "asc" },
    select: { id: true, ...SUBSCRIPTION_FACTS_SELECT },
  });
  const accounts: { professionalId: string; facts: StoredSubscriptionFacts }[] = [];
  let unreadableCount = 0;
  for (const professional of professionals) {
    try {
      accounts.push({ professionalId: professional.id, facts: toStoredSubscriptionFacts(professional) });
    } catch {
      unreadableCount += 1;
    }
  }
  return { accounts, unreadableCount };
}

/** E-mails liés aux dates de ces professionnels, par professionnel. */
export async function listSubscriptionNoticesForJob(
  db: DbClient,
  professionalIds: readonly string[],
): Promise<Map<string, PastSubscriptionNotice[]>> {
  const byProfessional = new Map<string, PastSubscriptionNotice[]>();
  if (professionalIds.length === 0) return byProfessional;
  const rows = await db.subscriptionNotice.findMany({
    where: {
      professionalId: { in: [...professionalIds] },
      kind: { in: [...DATED_SUBSCRIPTION_NOTICE_KINDS] },
    },
    select: { professionalId: true, ...PAST_NOTICE_SELECT },
  });
  for (const { professionalId, ...notice } of rows) {
    const notices = byProfessional.get(professionalId);
    if (notices) notices.push(notice);
    else byProfessional.set(professionalId, [notice]);
  }
  return byProfessional;
}

export interface SubscriptionNoticeRecipient {
  email: string;
  /** Adresse prouvée par son titulaire. */
  isEmailVerified: boolean;
  locale: Locale;
  profileCreatedAt: Date;
  notices: PastSubscriptionNotice[];
}

/** Destinataire et e-mails déjà notés, relus juste avant un envoi ; `null` si le compte n'existe plus. */
export async function findSubscriptionNoticeRecipientForJob(
  db: DbClient,
  professionalId: string,
): Promise<SubscriptionNoticeRecipient | null> {
  const professional = await db.professional.findUnique({
    where: { id: professionalId },
    select: {
      createdAt: true,
      locale: true,
      user: { select: { email: true, emailVerified: true } },
      subscriptionNotices: { select: PAST_NOTICE_SELECT },
    },
  });
  if (!professional) return null;
  return {
    email: professional.user.email,
    isEmailVerified: professional.user.emailVerified,
    locale: professional.locale,
    profileCreatedAt: professional.createdAt,
    notices: professional.subscriptionNotices,
  };
}

/**
 * E-mails d'abonnement partis depuis `since`, ceux du site compris. Un envoi en cours ou interrompu compte : il est
 * peut-être parti. Un échec ne compte pas.
 */
export async function countSubscriptionNoticesSince(db: DbClient, since: Date): Promise<number> {
  return db.subscriptionNotice.count({
    where: { lastAttemptAt: { gte: since }, status: { in: ["SENT", "PLANNED"] } },
  });
}
