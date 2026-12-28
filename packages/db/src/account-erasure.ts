// Second temps de la suppression du compte du professionnel (ticket 036, CA4 ; architecture, partie 5.5).
// Fonctions **réservées à la tâche planifiée** (nommées `…ForJob`) : exception au cloisonnement (ticket 002, CA4),
// elles lisent les demandes de tous les professionnels, sans session.
//
// L'effacement supprime le `User` ; la base efface en cascade `Session`, `Account`, `PushSubscription`, le
// `Professional` et, avec lui, ses plages, ses fiches clients, ses rendez-vous, leurs messages et liens personnels,
// et ses compteurs d'usage. Les fiches `Client` des **autres** professionnels reliées à ce `User` (compte client porté
// par le même numéro, ticket 040) restent, avec `userId` remis à vide. Les codes de connexion en attente
// (`Verification`) de l'adresse et du numéro sont effacés à la main : ils n'ont pas de clé étrangère ; ceux du
// numéro sont retrouvés par leur empreinte (BUG-019 ; `loginCodeIdentifiersOf`).
//
// Abonnement (ticket 059-b ; besoin 10.8 ; ADR 010, partie 8) : les paiements restent, sans lien avec la personne ni
// texte libre ; jours offerts et activations de la visio sont supprimés ; suspensions, e-mails d'abonnement et second
// facteur partent en cascade ; le journal de l'administration perd son lien avec le professionnel.
//
// Aucune fonction de ce fichier n'écrit dans un journal (ni adresse, ni numéro, ni identifiant).
import { isAccountErasureDue } from "@rdv/domain";
import type { DbClient } from "./client";
import { type HashVerificationIdentifier, loginCodeIdentifiersOf } from "./verification-identifier";

/** Demande de suppression en attente d'effacement, avec ce qu'il faut pour décider (`isAccountErasureDue`). */
type PendingErasureRow = {
  id: string;
  deletionRequestedAt: Date;
  hasPlannedCancellationMessages: boolean;
};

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
 *
 * `hashIdentifier` : empreinte des identifiants de code qui portent un numéro, avec la même clé que l'application
 * web (`verificationIdentifierHasher`, BUG-019).
 */
export async function eraseDueAccountsForJob(
  db: DbClient,
  now: Date,
  hashIdentifier: HashVerificationIdentifier,
): Promise<AccountErasureOutcome> {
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
      if (await eraseAccountForJob(db, row.id, now, hashIdentifier)) outcome.erasedCount += 1;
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
async function eraseAccountForJob(
  db: DbClient,
  professionalId: string,
  now: Date,
  hashIdentifier: HashVerificationIdentifier,
): Promise<boolean> {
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
            { identifier: { in: await loginCodeIdentifiersOf(user.email, phoneNumbers, hashIdentifier) } },
            { identifier: { startsWith: `change-email-otp-${professional.userId}:` } },
          ],
        },
      });
    }
    await tx.subscriptionEntry.deleteMany({ where: { professionalId, kind: { not: "PAYMENT" } } });
    // En une seule écriture : la base refuse une ligne annulée sans motif tant qu'elle est reliée à un compte.
    await tx.subscriptionEntry.updateMany({
      where: { professionalId },
      data: { professionalId: null, note: null, voidReason: null },
    });
    // Le `User` emporte tout le reste en cascade (schéma de la base, `onDelete: Cascade`) ; le lien du journal
    // (`AdminAction`) est remis à vide par la base (`onDelete: SetNull`).
    await tx.user.deleteMany({ where: { id: professional.userId } });
    return true;
  });
}
