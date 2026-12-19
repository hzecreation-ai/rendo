// Suppression du compte client depuis « Mes rendez-vous » (ticket 027-c ; décisions 20.3, 33, 34 et 54 ; ADR 005).
//
// Une seule transaction (CA2) :
// - les fiches `Client` reliées au compte, chez tous les professionnels, sont **détachées** (`userId` remis à vide) ;
//   elles restent chez chaque professionnel, avec leurs rendez-vous : aucun n'est annulé ni supprimé, aucun message
//   n'est créé ni retiré (les rappels partent vers le numéro de la réservation, décision 54) ;
// - compte seulement client : les codes de connexion en attente (`Verification`, sans clé étrangère) de son adresse
//   et de son numéro sont effacés, ceux du numéro par leur empreinte (BUG-019), puis le `User` ; la base efface en
//   cascade ses sessions, ses liaisons (`Account`) et ses abonnements aux notifications. Son adresse et son numéro
//   sont ainsi libérés : un nouveau code crée un compte neuf, qui se relie de nouveau aux fiches (décision 34) ;
// - compte qui porte aussi un espace professionnel : **refusé, rien n'est modifié** (CA4 appliqué à la lettre après
//   la revue + QA du 2026-12-19 ; le professionnel supprime son compte depuis P11, ticket 036). Détacher seulement
//   ses fiches n'aurait qu'un effet passager : `syncClientAccountLinks` les relie de nouveau à la session suivante.
//
// Le compte vient toujours de la session (CA4) : jamais d'un champ envoyé par le navigateur. Aucune fonction de ce
// fichier n'écrit dans un journal.
import type { DbClient } from "./client";
import { type HashVerificationIdentifier, loginCodeIdentifiersOf } from "./verification-identifier";

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * Issue de la suppression :
 * - `DELETED` : compte effacé (compte seulement client) ;
 * - `PROFESSIONAL_ACCOUNT` : refusé, rien n'est modifié (le compte porte un espace professionnel, CA4) ;
 * - `GONE` : le compte n'existe plus (second envoi après la suppression) ; même suite qu'une réussite.
 */
export type ClientAccountDeletionOutcome = {
  kind: "DELETED" | "PROFESSIONAL_ACCOUNT" | "GONE";
  /** Fiches `Client` détachées par cet appel (pour les tests ; aucun numéro). */
  detachedCount: number;
};

type LockedUserRow = {
  email: string;
  phoneNumber: string | null;
  hasProfessional: boolean;
};

/** Supprime le compte client `userId` (celui de la session), en une transaction. Deux appels = un seul effet. */
export async function deleteClientAccount(
  db: DbClient,
  userId: string,
  hashIdentifier: HashVerificationIdentifier,
): Promise<ClientAccountDeletionOutcome> {
  if (!UUID_PATTERN.test(userId)) return { kind: "GONE", detachedCount: 0 };
  return db.$transaction(async (tx) => {
    // Verrou sur le compte : deux envois simultanés se suivent, le second trouve le compte déjà effacé.
    const locked = await tx.$queryRaw<LockedUserRow[]>`
      SELECT
        u."email",
        u."phoneNumber",
        EXISTS (SELECT 1 FROM "Professional" p WHERE p."userId" = u."id") AS "hasProfessional"
      FROM "User" u
      WHERE u."id" = ${userId}::uuid
      FOR UPDATE`;
    const user = locked[0];
    if (!user) return { kind: "GONE", detachedCount: 0 };
    if (user.hasProfessional) return { kind: "PROFESSIONAL_ACCOUNT", detachedCount: 0 };

    const { count: detachedCount } = await tx.client.updateMany({
      where: { userId },
      data: { userId: null },
    });

    const phoneNumbers = user.phoneNumber ? [user.phoneNumber] : [];
    await tx.verification.deleteMany({
      where: {
        OR: [
          { identifier: { in: await loginCodeIdentifiersOf(user.email, phoneNumbers, hashIdentifier) } },
          { identifier: { startsWith: `change-email-otp-${userId}:` } },
        ],
      },
    });
    // Le `User` emporte ses sessions, liaisons et abonnements en cascade (schéma de la base).
    await tx.user.deleteMany({ where: { id: userId } });
    return { kind: "DELETED", detachedCount };
  });
}
