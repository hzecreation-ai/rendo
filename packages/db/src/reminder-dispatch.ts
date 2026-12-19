// Envoi des messages WhatsApp dus par la tâche planifiée (ticket 021-c ; architecture, parties 5.2, 8.1 et 10).
// Fonctions **réservées à la tâche planifiée** (nommées `…ForJob`) : exception au cloisonnement (ticket 002, CA4),
// les rappels dus sont lus pour tous les professionnels, sans session.
//
// Un message ne part jamais deux fois, même avec deux passages en même temps (lancement à la main pendant un
// passage) ni si la tâche s'arrête au milieu d'un envoi :
// 1. `claimDueReminderForJob` choisit un message dû avec `FOR UPDATE SKIP LOCKED` (un passage concurrent saute la
//    ligne verrouillée et en prend une autre), compte la tentative, pose la marque « envoi en cours »
//    (`REMINDER_SENDING_MARK` dans `errorCode`) et l'heure (`lastAttemptAt`), puis valide aussitôt : la marque
//    est écrite **avant** l'envoi ;
// 2. `sendClaimedReminderForJob` verrouille le rendez-vous (`FOR SHARE` : une annulation attend la fin de l'envoi)
//    puis le message (`FOR UPDATE`), vérifie qu'il porte toujours sa marque, appelle l'envoi et écrit le résultat
//    dans la même transaction ;
// 3. une ligne restée marquée, **non verrouillée** et choisie depuis plus de `INTERRUPTED_SEND_AFTER_MIN` minutes
//    est celle d'un envoi interrompu (processus arrêté, base coupée) : on ne sait pas si Meta a reçu le message,
//    `failInterruptedRemindersForJob` la passe à `FAILED` (`OUTCOME_UNKNOWN`) sans nouvel essai. Le délai
//    protège l'envoi d'un autre passage entre l'étape 1 et le verrou de l'étape 2.
//
// Ordre des verrous : rendez-vous puis message, comme l'annulation par le professionnel (ticket 018) ; pas
// d'interblocage. Aucune fonction de ce fichier n'écrit dans un journal (ni numéro, ni jeton).
import { INTERRUPTED_SEND_AFTER_MIN, MAX_REMINDER_ATTEMPTS, REMINDER_SENDING_MARK } from "@rdv/domain";
import { createAccessLinkForJob } from "./access-links";
import type { DbClient } from "./client";
import type {
  AccessLinkPurpose,
  AppointmentMode,
  AppointmentStatus,
  Locale,
  ReminderKind,
} from "./generated/prisma/client";

/** Durée maximale de la transaction d'un envoi (délai de Meta de 10 s, création des liens, écriture). */
const SEND_TRANSACTION_TIMEOUT_MS = 60_000;

/** Message dû, choisi et marqué « envoi en cours » par un passage. */
export type ReminderClaimForJob = {
  reminderId: string;
  appointmentId: string;
  /** Numéro de cette tentative (1 à 3), déjà compté dans `Reminder.attempts`. */
  attempt: number;
  dueAt: Date;
};

/** Ce dont l'envoi a besoin, relu sous verrou juste avant l'envoi (CA4). */
export type DueReminderForJob = {
  id: string;
  kind: ReminderKind;
  /** Langue du rendez-vous (ticket 021-e). */
  locale: Locale;
  dueAt: Date;
  attempt: number;
  appointment: {
    id: string;
    status: AppointmentStatus;
    startsAt: Date;
    mode: AppointmentMode;
    professionalId: string;
    professionalName: string;
    /** Vrai si le professionnel a demandé la suppression de son compte (ticket 054 : plus aucun rappel). */
    isAccountDeletionRequested: boolean;
    clientPhoneE164: string;
  };
};

/** Résultat d'une tentative, écrit sur le message. */
export type ReminderOutcomeForJob =
  | { status: "SENT"; waMessageId: string; templateName: string }
  | { status: "SKIPPED" }
  | { status: "PLANNED" | "FAILED"; errorCode: string };

/** Outils donnés à l'envoi, dans la transaction : un lien personnel créé n'existe que si la transaction aboutit. */
export type ReminderSendTools = {
  /** Crée un lien personnel (ticket 021-b) et rend le jeton en clair, à mettre dans le message. */
  createAccessLink(purpose: AccessLinkPurpose): Promise<string>;
};

/**
 * Passe à `FAILED` (`OUTCOME_UNKNOWN`) les messages dont l'envoi a été interrompu : marqués « envoi en cours »,
 * choisis depuis plus de `INTERRUPTED_SEND_AFTER_MIN` minutes et que plus personne ne verrouille. Un envoi en cours
 * dans un autre passage (verrouillé, ou choisi à l'instant) n'est pas touché. Rend le nombre de messages passés en
 * échec.
 */
export async function failInterruptedRemindersForJob(db: DbClient, now: Date): Promise<number> {
  const startedBefore = new Date(now.getTime() - INTERRUPTED_SEND_AFTER_MIN * 60_000);
  return db.$transaction(async (tx) => {
    const rows = await tx.$queryRaw<{ id: string }[]>`
      SELECT "id" FROM "Reminder"
      WHERE "status" = 'PLANNED'
        AND "errorCode" = ${REMINDER_SENDING_MARK}
        AND ("lastAttemptAt" IS NULL OR "lastAttemptAt" <= ${startedBefore})
      FOR UPDATE SKIP LOCKED`;
    if (rows.length === 0) return 0;
    const { count } = await tx.reminder.updateMany({
      where: { id: { in: rows.map((row) => row.id) }, status: "PLANNED", errorCode: REMINDER_SENDING_MARK },
      data: { status: "FAILED", errorCode: "OUTCOME_UNKNOWN" },
    });
    return count;
  });
}

/**
 * Choisit le plus ancien message dû (`PLANNED`, heure passée, moins de 3 tentatives, pas déjà en cours d'envoi),
 * hors de `excludedIds` (messages déjà traités par ce passage : un nouvel essai attend le passage suivant). Ligne
 * verrouillée par `FOR UPDATE SKIP LOCKED`, tentative comptée et marque posée, puis validation. `null` : plus rien
 * à envoyer.
 */
export async function claimDueReminderForJob(
  db: DbClient,
  now: Date,
  excludedIds: readonly string[] = [],
): Promise<ReminderClaimForJob | null> {
  return db.$transaction(async (tx) => {
    const rows = await tx.$queryRaw<{ id: string; appointmentId: string; attempts: number; dueAt: Date }[]>`
      SELECT "id", "appointmentId", "attempts", "dueAt" FROM "Reminder"
      WHERE "status" = 'PLANNED'
        AND "dueAt" <= ${now}
        AND "attempts" < ${MAX_REMINDER_ATTEMPTS}
        AND "errorCode" IS DISTINCT FROM ${REMINDER_SENDING_MARK}
        AND NOT ("id" = ANY(${[...excludedIds]}::uuid[]))
      ORDER BY "dueAt", "id"
      LIMIT 1
      FOR UPDATE SKIP LOCKED`;
    const row = rows[0];
    if (!row) return null;
    const attempt = row.attempts + 1;
    await tx.reminder.update({
      where: { id: row.id },
      data: { attempts: attempt, errorCode: REMINDER_SENDING_MARK, lastAttemptAt: now },
    });
    return { reminderId: row.id, appointmentId: row.appointmentId, attempt, dueAt: row.dueAt };
  });
}

/**
 * Envoie un message choisi par `claimDueReminderForJob` : verrous (rendez-vous puis message), relecture, appel de
 * `send`, puis écriture du résultat dans la même transaction. Succès : `SENT`, `sentAt`, `waMessageId`, modèle
 * utilisé, et un `UsageEvent` `WA_UTILITY` (refId = id du message, CA5). Message sauté : la tentative n'est pas
 * comptée. Rend `null` sans rien envoyer si le message n'est plus celui choisi (marque retirée entre-temps).
 *
 * Si `send` lève une erreur, rien n'est écrit et la marque reste : à l'appelant de la lever par
 * `releaseClaimedReminderForJob`.
 */
export async function sendClaimedReminderForJob(
  db: DbClient,
  claim: ReminderClaimForJob,
  now: Date,
  send: (reminder: DueReminderForJob, tools: ReminderSendTools) => Promise<ReminderOutcomeForJob>,
): Promise<ReminderOutcomeForJob | null> {
  return db.$transaction(
    async (tx) => {
      await tx.$queryRaw`SELECT 1 FROM "Appointment" WHERE "id" = ${claim.appointmentId}::uuid FOR SHARE`;
      const locked = await tx.$queryRaw<{ status: string; errorCode: string | null; attempts: number }[]>`
        SELECT "status"::text AS "status", "errorCode", "attempts" FROM "Reminder"
        WHERE "id" = ${claim.reminderId}::uuid
        FOR UPDATE`;
      const current = locked[0];
      if (
        !current ||
        current.status !== "PLANNED" ||
        current.errorCode !== REMINDER_SENDING_MARK ||
        current.attempts !== claim.attempt
      ) {
        return null;
      }

      const reminder = await tx.reminder.findUniqueOrThrow({
        where: { id: claim.reminderId },
        select: {
          id: true,
          kind: true,
          locale: true,
          dueAt: true,
          appointment: {
            select: {
              id: true,
              status: true,
              startsAt: true,
              mode: true,
              professionalId: true,
              professional: { select: { displayName: true, deletionRequestedAt: true } },
              client: { select: { phoneE164: true } },
            },
          },
        },
      });
      const { appointment } = reminder;
      const outcome = await send(
        {
          id: reminder.id,
          kind: reminder.kind,
          locale: reminder.locale,
          dueAt: reminder.dueAt,
          attempt: claim.attempt,
          appointment: {
            id: appointment.id,
            status: appointment.status,
            startsAt: appointment.startsAt,
            mode: appointment.mode,
            professionalId: appointment.professionalId,
            professionalName: appointment.professional.displayName,
            isAccountDeletionRequested: appointment.professional.deletionRequestedAt !== null,
            clientPhoneE164: appointment.client.phoneE164,
          },
        },
        {
          createAccessLink: async (purpose) =>
            (await createAccessLinkForJob(tx, appointment.id, purpose)).token,
        },
      );

      if (outcome.status === "SENT") {
        await tx.reminder.update({
          where: { id: reminder.id },
          data: {
            status: "SENT",
            sentAt: now,
            waMessageId: outcome.waMessageId,
            templateName: outcome.templateName,
            errorCode: null,
          },
        });
        await tx.usageEvent.create({
          data: {
            professionalId: appointment.professionalId,
            kind: "WA_UTILITY",
            quantity: 1,
            occurredAt: now,
            refId: reminder.id,
          },
        });
      } else if (outcome.status === "SKIPPED") {
        // Rien n'est parti : la tentative comptée au choix du message est retirée.
        await tx.reminder.update({
          where: { id: reminder.id },
          data: { status: "SKIPPED", errorCode: null, attempts: claim.attempt - 1 },
        });
      } else {
        await tx.reminder.update({
          where: { id: reminder.id },
          data: { status: outcome.status, errorCode: outcome.errorCode },
        });
      }
      return outcome;
    },
    { timeout: SEND_TRANSACTION_TIMEOUT_MS },
  );
}

/**
 * Lève la marque « envoi en cours » après une erreur de `sendClaimedReminderForJob` (transaction annulée) : écrit
 * le statut décidé par l'appelant (`PLANNED` pour un nouvel essai si rien n'est parti, `FAILED` sinon). Sans effet
 * si un autre passage a déjà changé le message. Rend vrai si la ligne a été écrite.
 */
export async function releaseClaimedReminderForJob(
  db: DbClient,
  claim: ReminderClaimForJob,
  outcome: { status: "PLANNED" | "FAILED"; errorCode: string },
): Promise<boolean> {
  const { count } = await db.reminder.updateMany({
    where: {
      id: claim.reminderId,
      status: "PLANNED",
      errorCode: REMINDER_SENDING_MARK,
      attempts: claim.attempt,
    },
    data: { status: outcome.status, errorCode: outcome.errorCode },
  });
  return count === 1;
}
