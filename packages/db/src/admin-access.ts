// Accès à l'administration (ticket 059-g ; ADR 010, partie 4) : session, second facteur et journal des accès. Aucune
// lecture de `Client` ni d'`Appointment`. Ces fonctions ne vérifient pas les droits : c'est le rôle de `requireAdmin`.
import type { DbClient } from "./client";
import { Prisma } from "./generated/prisma/client";

export type AdminSessionFacts = {
  email: string;
  isEmailVerified: boolean;
  /** `ACTIVE` après un premier code juste ; `PENDING` entre la mise en place et ce premier code. */
  secondFactor: "MISSING" | "PENDING" | "ACTIVE";
  /** Change à chaque mise en place. */
  secondFactorId: string | null;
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
          twoFactor: { select: { id: true, verified: true } },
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
    secondFactorId: twoFactor?.id ?? null,
    adminVerifiedAt: session.adminVerifiedAt,
  };
}

/**
 * Retire le second facteur (clé et codes de secours) avant une nouvelle mise en place, et ferme les accès déjà ouverts
 * sur toutes les sessions du compte. Le second facteur d'abord : même ordre des verrous que `grantAdminAccess`.
 */
export async function resetSecondFactor(db: DbClient, userId: string): Promise<void> {
  await db.$transaction([
    db.twoFactor.deleteMany({ where: { userId } }),
    db.session.updateMany({ where: { userId }, data: { adminVerifiedAt: null } }),
    db.user.update({ where: { id: userId }, data: { twoFactorEnabled: false } }),
  ]);
}

/**
 * Mise en place commencée : le compte est marqué « second facteur » dès maintenant, pour que Better Auth garde la session
 * en cours au premier code juste, au lieu de la remplacer. L'état reste `PENDING` : c'est `TwoFactor.verified` qui
 * l'active. Aucun effet sur les connexions (voir `adminSecondFactor`, `apps/web/src/auth/auth.ts`).
 */
export async function markSecondFactorPending(db: DbClient, userId: string): Promise<void> {
  await db.user.update({ where: { id: userId }, data: { twoFactorEnabled: true } });
}

/** Remet en attente un second facteur dont la mise en place n'a pas abouti : jamais actif sans ligne au journal. */
export async function deactivateSecondFactor(db: DbClient, secondFactorId: string): Promise<void> {
  await db.twoFactor.updateMany({ where: { id: secondFactorId }, data: { verified: false } });
}

/** `SESSION_GONE` et `SECOND_FACTOR_CHANGED` : accès refusé, rien n'est écrit. */
export type AdminAccessGrant = "GRANTED" | "SESSION_GONE" | "SECOND_FACTOR_CHANGED";

/**
 * Ouvre l'accès sur cette session seulement, et l'écrit au journal, dans la même transaction : jamais d'accès sans
 * trace. Le second facteur est relu **sous verrou** : il doit être actif, et celui contre lequel le code a été contrôlé.
 * Une remise à zéro simultanée passe donc avant (accès refusé) ou après (accès fermé par elle).
 */
export async function grantAdminAccess(
  db: DbClient,
  grant: {
    sessionId: string;
    userId: string;
    secondFactorId: string;
    verifiedAt: Date;
    kind: "ACCESS_GRANTED" | "SECOND_FACTOR_SET_UP";
  },
): Promise<AdminAccessGrant> {
  return db.$transaction(async (tx) => {
    const active = await tx.$queryRaw<unknown[]>(Prisma.sql`
      SELECT "id" FROM "TwoFactor"
      WHERE "id" = ${grant.secondFactorId}::uuid AND "userId" = ${grant.userId}::uuid AND "verified"
      FOR UPDATE`);
    if (active.length !== 1) return "SECOND_FACTOR_CHANGED";
    const { count } = await tx.session.updateMany({
      where: { id: grant.sessionId, userId: grant.userId },
      data: { adminVerifiedAt: grant.verifiedAt },
    });
    if (count !== 1) return "SESSION_GONE";
    await tx.adminAction.create({ data: { kind: grant.kind, actorUserId: grant.userId } });
    return "GRANTED";
  });
}

/** Écrit un code refusé au journal, sans le code. */
export async function recordAdminCodeRefused(db: DbClient, userId: string): Promise<void> {
  await db.adminAction.create({ data: { kind: "CODE_REFUSED", actorUserId: userId } });
}
