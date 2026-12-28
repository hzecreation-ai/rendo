// Accès à l'administration (ticket 059-g ; ADR 010, partie 4) : session, second facteur et journal des accès. Aucune
// lecture de `Client` ni d'`Appointment`. Ces fonctions ne vérifient pas les droits : c'est le rôle de `requireAdmin`.
import type { DbClient } from "./client";

export type AdminSessionFacts = {
  email: string;
  isEmailVerified: boolean;
  /** `ACTIVE` après un premier code juste ; `PENDING` entre la mise en place et ce premier code. */
  secondFactor: "MISSING" | "PENDING" | "ACTIVE";
  /** Dernier second facteur réussi sur **cette** session. */
  adminVerifiedAt: Date | null;
};

/** Ce que la garde doit savoir de la session, relu en base à chaque appel ; `null` si elle n'existe plus. */
export async function findAdminSession(
  db: DbClient,
  { sessionId, userId }: { sessionId: string; userId: string },
): Promise<AdminSessionFacts | null> {
  const session = await db.session.findFirst({
    where: { id: sessionId, userId },
    select: {
      adminVerifiedAt: true,
      user: {
        select: {
          email: true,
          emailVerified: true,
          twoFactorEnabled: true,
          twoFactor: { select: { verified: true } },
        },
      },
    },
  });
  if (!session) return null;
  const { email, emailVerified, twoFactorEnabled, twoFactor } = session.user;
  return {
    email,
    isEmailVerified: emailVerified,
    secondFactor: !twoFactor ? "MISSING" : twoFactor.verified && twoFactorEnabled ? "ACTIVE" : "PENDING",
    adminVerifiedAt: session.adminVerifiedAt,
  };
}

/**
 * Retire le second facteur (clé et codes de secours) avant une nouvelle mise en place, et ferme les accès déjà ouverts
 * sur toutes les sessions du compte.
 */
export async function resetSecondFactor(db: DbClient, userId: string): Promise<void> {
  await db.$transaction([
    db.session.updateMany({ where: { userId }, data: { adminVerifiedAt: null } }),
    db.twoFactor.deleteMany({ where: { userId } }),
    db.user.update({ where: { id: userId }, data: { twoFactorEnabled: false } }),
  ]);
}

/**
 * Ouvre l'accès sur cette session seulement, et l'écrit au journal, dans la même transaction : jamais d'accès sans
 * trace. Rend `false`, sans rien écrire, si la session n'existe plus.
 */
export async function grantAdminAccess(
  db: DbClient,
  grant: {
    sessionId: string;
    userId: string;
    verifiedAt: Date;
    kind: "ACCESS_GRANTED" | "SECOND_FACTOR_SET_UP";
  },
): Promise<boolean> {
  return db.$transaction(async (tx) => {
    const { count } = await tx.session.updateMany({
      where: { id: grant.sessionId, userId: grant.userId },
      data: { adminVerifiedAt: grant.verifiedAt },
    });
    if (count !== 1) return false;
    await tx.adminAction.create({ data: { kind: grant.kind, actorUserId: grant.userId } });
    return true;
  });
}

/** Écrit un code refusé au journal, sans le code. */
export async function recordAdminCodeRefused(db: DbClient, userId: string): Promise<void> {
  await db.adminAction.create({ data: { kind: "CODE_REFUSED", actorUserId: userId } });
}
