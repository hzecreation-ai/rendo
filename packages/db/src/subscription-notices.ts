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
import type { DbClient } from "./client";
import type { SubscriptionNoticeKind } from "./generated/prisma/client";

const MINUTE_MS = 60_000;

/** Essais au plus pour un même e-mail (contrainte de la base). */
export const MAX_SUBSCRIPTION_NOTICE_ATTEMPTS = 3;

/**
 * Âge à partir duquel un envoi réservé et jamais marqué est tenu pour interrompu. Un envoi vivant dure moins d'une
 * minute (trois tentatives de 10 s et leurs attentes) ; même seuil que l'alerte de l'administration (059-f).
 */
export const INTERRUPTED_NOTICE_AFTER_MIN = 10;

/**
 * Âge au-delà duquel un envoi interrompu n'est plus repris. Deux reprises au plus tiennent ainsi en 22 heures : la clé,
 * gardée 24 heures par Resend à partir du premier essai, vaut encore à la dernière.
 */
export const INTERRUPTED_NOTICE_RETRY_WITHIN_MIN = 11 * 60;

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
