// Second temps de la suppression du compte du professionnel (ticket 036, CA4 ; architecture, partie 5.5).
// Fonctions **réservées à la tâche planifiée** (nommées `…ForJob`) : exception au cloisonnement (ticket 002, CA4),
// elles lisent les demandes de tous les professionnels, sans session.
//
// L'effacement supprime le `User` ; la base efface en cascade `Session`, `Account`, `PushSubscription`, le
// `Professional` et, avec lui, ses plages, ses fiches clients, ses rendez-vous, leurs messages et liens personnels,
// et ses compteurs d'usage. Les fiches `Client` des **autres** professionnels reliées à ce `User` (compte client porté
// par le même numéro, ticket 040) restent, avec `userId` remis à vide. Les codes de connexion en attente
// (`Verification`) de l'adresse et du numéro sont effacés à la main : ils n'ont pas de clé étrangère.
//
// Aucune fonction de ce fichier n'écrit dans un journal (ni adresse, ni numéro, ni identifiant).
import { isAccountErasureDue } from "@rdv/domain";
import type { DbClient } from "./client";

/** Demande de suppression en attente d'effacement, avec ce qu'il faut pour décider (`isAccountErasureDue`). */
type PendingErasureRow = {
  id: string;
  deletionRequestedAt: Date;
  hasPlannedCancellationMessages: boolean;
};

/**
 * Identifiants des codes de connexion de Better Auth (`Verification.identifier`, plugin « code par e-mail » :
 * `<type>-otp-<adresse>`) liés à cette adresse. Le changement d'adresse porte l'identifiant du compte, cherché à part.
 */
function verificationIdentifiersOf(email: string, phoneNumbers: readonly string[]): string[] {
  return [
    email,
    `sign-in-otp-${email}`,
    `email-verification-otp-${email}`,
    `forget-password-otp-${email}`,
    ...phoneNumbers,
  ];
}

/** Bilan d'un passage d'effacement : comptes effacés et comptes en échec (laissés pour le passage suivant). */
export type AccountErasureOutcome = {
  erasedCount: number;
  failedCount: number;
};

/**
 * Efface les comptes dont la suppression est due à `now` : plus aucun message d'annulation de ce professionnel
 * n'attend son envoi (`PLANNED`, y compris un envoi en cours), ou la demande date de plus de
 * `ACCOUNT_ERASURE_FORCED_AFTER_MIN` minutes (`@rdv/domain`). Un compte à la fois, chacun dans sa transaction ; un
 * message en cours d'envoi tient la ligne de son rendez-vous, et l'effacement l'attend.
 *
 * Une erreur sur un compte n'arrête pas le passage : elle est comptée (`failedCount`), sa transaction est annulée,
 * le compte reste demandé et sera repris au passage suivant ; les comptes suivants sont traités. L'erreur elle-même
 * n'est pas rendue (elle peut citer des valeurs de la base) : à l'appelant de signaler l'échec, sans détail.
 */
export async function eraseDueAccountsForJob(db: DbClient, now: Date): Promise<AccountErasureOutcome> {
  const pending = await db.$queryRaw<PendingErasureRow[]>`
    SELECT
      p."id",
      p."deletionRequestedAt",
      EXISTS (
        SELECT 1 FROM "Reminder" r
        JOIN "Appointment" a ON a."id" = r."appointmentId"
        WHERE a."professionalId" = p."id"
          AND r."kind" = 'CANCELLED_BY_PROFESSIONAL'
          AND r."status" = 'PLANNED'
      ) AS "hasPlannedCancellationMessages"
    FROM "Professional" p
    WHERE p."deletionRequestedAt" IS NOT NULL
    ORDER BY p."deletionRequestedAt", p."id"`;

  const outcome: AccountErasureOutcome = { erasedCount: 0, failedCount: 0 };
  for (const row of pending) {
    if (!isAccountErasureDue(row, now)) continue;
    try {
      if (await eraseAccountForJob(db, row.id, now)) outcome.erasedCount += 1;
    } catch {
      outcome.failedCount += 1;
    }
  }
  return outcome;
}

/**
 * Efface un compte dont la suppression est demandée, s'il est toujours dû (relu sous verrou). Rend vrai si le compte
 * a été effacé ; faux s'il n'existe plus (autre passage) ou n'est plus dû.
 */
async function eraseAccountForJob(db: DbClient, professionalId: string, now: Date): Promise<boolean> {
  return db.$transaction(async (tx) => {
    const locked = await tx.$queryRaw<
      { userId: string; deletionRequestedAt: Date | null; declaredPhoneE164: string | null }[]
    >`
      SELECT "userId", "deletionRequestedAt", "declaredPhoneE164" FROM "Professional"
      WHERE "id" = ${professionalId}::uuid
      FOR UPDATE`;
    const professional = locked[0];
    if (!professional?.deletionRequestedAt) return false;
    const planned = await tx.reminder.count({
      where: {
        kind: "CANCELLED_BY_PROFESSIONAL",
        status: "PLANNED",
        appointment: { professionalId },
      },
    });
    const isDue = isAccountErasureDue(
      { deletionRequestedAt: professional.deletionRequestedAt, hasPlannedCancellationMessages: planned > 0 },
      now,
    );
    if (!isDue) return false;

    const user = await tx.user.findUnique({
      where: { id: professional.userId },
      select: { email: true, phoneNumber: true },
    });
    if (user) {
      const phoneNumbers = [user.phoneNumber, professional.declaredPhoneE164].filter(
        (value): value is string => value !== null,
      );
      await tx.verification.deleteMany({
        where: {
          OR: [
            { identifier: { in: verificationIdentifiersOf(user.email, phoneNumbers) } },
            { identifier: { startsWith: `change-email-otp-${professional.userId}:` } },
          ],
        },
      });
    }
    // Le `User` emporte tout le reste en cascade (schéma de la base, `onDelete: Cascade`).
    await tx.user.deleteMany({ where: { id: professional.userId } });
    return true;
  });
}
