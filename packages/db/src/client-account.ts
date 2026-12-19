// Compte du client (ticket 027-a ; ADR 005 ; avis de l'architecte du 2026-12-19, partie 8).
//
// Troisième exception au cloisonnement « par professionnel » (architecture, partie 9.3) : un compte client voit ses
// fiches `Client` chez **tous** les professionnels. Deux règles, tenues ici et nulle part ailleurs :
// 1. une fiche n'est reliée à un compte (`Client.userId`) que par un numéro **prouvé** par un code WhatsApp
//    (`User.phoneNumber` avec `phoneNumberVerified`), jamais par une adresse e-mail ni par un numéro tapé sans code :
//    `findProvenPhoneOwnerId` (création d'une fiche) et `syncClientAccountLinks` (preuve, nouvelle session) ;
// 2. la lecture passe par une seule porte, `forClientAccount(db, userId)`, qui filtre **à la fois** sur
//    `Client.userId` et sur le numéro prouvé du compte : un lien resté par erreur ne montre rien.
import type { DbClient } from "./client";
import type { AppointmentMode, AppointmentStatus, Prisma } from "./generated/prisma/client";

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

type DbOrTransaction = DbClient | Prisma.TransactionClient;

/** Compte dont ce numéro est prouvé, ou `null` (aucun compte, ou numéro seulement déclaré). */
export async function findProvenPhoneOwnerId(db: DbOrTransaction, phoneE164: string): Promise<string | null> {
  const owner = await db.user.findFirst({
    where: { phoneNumber: phoneE164, phoneNumberVerified: true },
    select: { id: true },
  });
  return owner?.id ?? null;
}

/** Ce que `syncClientAccountLinks` a changé (pour les tests et le journal ; aucun numéro). */
export type ClientAccountLinkChanges = {
  linked: number;
  detached: number;
  clearedDeclaredPhones: number;
};

/**
 * Remet les liens d'un compte en accord avec son numéro prouvé, en une transaction. Idempotente : appelée quand le
 * numéro est prouvé ou change (crochets `user.create.after` / `user.update.after` de Better Auth) et à chaque
 * nouvelle session (`session.create.after`, rattrape une fiche créée pendant la preuve).
 * - les fiches portant ce numéro, chez tous les professionnels, sont reliées au compte (CA3) ;
 * - celles reliées au compte mais portant un autre numéro (ancien numéro, 040-c) sont détachées ;
 * - « la preuve l'emporte » (R14) : un **autre** professionnel qui n'avait que **déclaré** ce numéro le perd
 *   (`declaredPhoneE164` effacé ; P2 le lui redemandera). Le professionnel du compte lui-même garde le sien.
 * Sans numéro prouvé : toutes les fiches du compte sont détachées.
 */
export async function syncClientAccountLinks(
  db: DbClient,
  userId: string,
): Promise<ClientAccountLinkChanges> {
  if (!UUID_PATTERN.test(userId)) return { linked: 0, detached: 0, clearedDeclaredPhones: 0 };
  return db.$transaction(async (tx) => {
    const user = await tx.user.findUnique({
      where: { id: userId },
      select: { phoneNumber: true, phoneNumberVerified: true },
    });
    const provenPhone = user?.phoneNumberVerified === true ? user.phoneNumber : null;
    if (!provenPhone) {
      const { count: detached } = await tx.client.updateMany({ where: { userId }, data: { userId: null } });
      return { linked: 0, detached, clearedDeclaredPhones: 0 };
    }
    const { count: linked } = await tx.client.updateMany({
      where: { phoneE164: provenPhone, OR: [{ userId: null }, { userId: { not: userId } }] },
      data: { userId },
    });
    const { count: detached } = await tx.client.updateMany({
      where: { userId, phoneE164: { not: provenPhone } },
      data: { userId: null },
    });
    const { count: clearedDeclaredPhones } = await tx.professional.updateMany({
      where: { declaredPhoneE164: provenPhone, userId: { not: userId } },
      data: { declaredPhoneE164: null },
    });
    return { linked, detached, clearedDeclaredPhones };
  });
}

/** Un rendez-vous tel que le compte client le voit (C7, ticket 027-b, en ajoutera au besoin). */
export type ClientAccountAppointment = {
  id: string;
  startsAt: Date;
  endsAt: Date;
  mode: AppointmentMode;
  status: AppointmentStatus;
  professionalDisplayName: string;
};

/** Accès aux données d'un compte client, `userId` venant toujours de la session. */
export type ClientAccountScope = {
  /** Rendez-vous des fiches reliées au compte **et** portant son numéro prouvé, du plus récent au plus ancien. */
  listAppointments(): Promise<ClientAccountAppointment[]>;
};

/** Seule porte de lecture des rendez-vous d'un compte client. Compte sans numéro prouvé : rien. */
export function forClientAccount(db: DbClient, userId: string): ClientAccountScope {
  return {
    async listAppointments() {
      if (!UUID_PATTERN.test(userId)) return [];
      const user = await db.user.findUnique({
        where: { id: userId },
        select: { phoneNumber: true, phoneNumberVerified: true },
      });
      const provenPhone = user?.phoneNumberVerified === true ? user.phoneNumber : null;
      if (!provenPhone) return [];
      const appointments = await db.appointment.findMany({
        where: { client: { userId, phoneE164: provenPhone } },
        orderBy: [{ startsAt: "desc" }, { id: "asc" }],
        select: {
          id: true,
          startsAt: true,
          endsAt: true,
          mode: true,
          status: true,
          professional: { select: { displayName: true } },
        },
      });
      return appointments.map(({ professional, ...appointment }) => ({
        ...appointment,
        professionalDisplayName: professional.displayName,
      }));
    },
  };
}

/**
 * Code de connexion accepté par WhatsApp : compté en `UsageEvent` `WA_AUTH` (ticket 027-a, CA1), avec le
 * professionnel du compte dont ce numéro est prouvé s'il en a un (040-a CA8), vide sinon. `refId` : l'identifiant du
 * message chez Meta (aucun numéro n'est gardé).
 */
export async function recordWhatsAppAuthCodeSent(
  db: DbClient,
  sent: { phoneE164: string; messageId: string; occurredAt: Date },
): Promise<void> {
  const owner = await db.user.findFirst({
    where: { phoneNumber: sent.phoneE164, phoneNumberVerified: true },
    select: { professional: { select: { id: true } } },
  });
  await db.usageEvent.create({
    data: {
      kind: "WA_AUTH",
      quantity: 1,
      occurredAt: sent.occurredAt,
      refId: sent.messageId,
      professionalId: owner?.professional?.id ?? null,
    },
  });
}
