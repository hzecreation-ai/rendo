import type { DbClient } from "./client";
import type { Locale } from "./generated/prisma/client";

/**
 * Appareils où le professionnel a activé les notifications (`PushSubscription` ; ticket 024, CA3 ; architecture,
 * partie 5.2). Un appareil = une adresse d'abonnement (`endpoint`, unique). Plusieurs appareils par compte, 10 au plus.
 *
 * Aucune de ces fonctions ne lit `Client` ; la seule qui lit un rendez-vous (`findProPushTarget`) le cherche dans
 * les rendez-vous du professionnel donné (cloisonnement, ticket 002, CA4).
 */

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Nombre d'appareils au plus par compte : au-delà, le plus ancien est retiré. */
export const MAX_PUSH_SUBSCRIPTIONS_PER_USER = 10;

export interface PushSubscriptionInput {
  endpoint: string;
  p256dh: string;
  auth: string;
}

/**
 * Enregistre l'appareil pour ce compte. Une adresse déjà connue (même navigateur réabonné, ou passé à un autre
 * compte) est mise à jour et rattachée à ce compte. Puis les appareils au-delà de 10 sont retirés, les plus anciens
 * d'abord.
 */
export async function savePushSubscription(
  db: DbClient,
  userId: string,
  subscription: PushSubscriptionInput,
): Promise<void> {
  await db.$transaction(async (tx) => {
    await tx.pushSubscription.upsert({
      where: { endpoint: subscription.endpoint },
      create: { userId, ...subscription },
      update: { userId, p256dh: subscription.p256dh, auth: subscription.auth, createdAt: new Date() },
    });
    const surplus = await tx.pushSubscription.findMany({
      where: { userId },
      orderBy: [{ createdAt: "desc" }, { id: "desc" }],
      skip: MAX_PUSH_SUBSCRIPTIONS_PER_USER,
      select: { id: true },
    });
    if (surplus.length > 0) {
      await tx.pushSubscription.deleteMany({ where: { id: { in: surplus.map(({ id }) => id) } } });
    }
  });
}

/** Retire l'appareil de ce compte (« Désactiver sur cet appareil », déconnexion) ; sans effet sur un autre compte. */
export async function deletePushSubscription(db: DbClient, userId: string, endpoint: string): Promise<void> {
  await db.pushSubscription.deleteMany({ where: { userId, endpoint } });
}

/** Cet appareil est-il enregistré pour ce compte ? */
export async function hasPushSubscription(db: DbClient, userId: string, endpoint: string): Promise<boolean> {
  const found = await db.pushSubscription.findFirst({ where: { userId, endpoint }, select: { id: true } });
  return found !== null;
}

/**
 * Retire un appareil qui n'existe plus (réponse 404 ou 410 du service de notification), réservé à l'envoi des
 * notifications : l'adresse vient de la base, jamais d'une requête.
 */
export async function deleteExpiredPushSubscriptionForSender(db: DbClient, endpoint: string): Promise<void> {
  await db.pushSubscription.deleteMany({ where: { endpoint } });
}

/** Ce qu'il faut pour prévenir le professionnel d'un rendez-vous : le texte (nom, heure, langue) et ses appareils. */
export interface ProPushTarget {
  appointmentId: string;
  /** Nom tapé par le client pour ce rendez-vous. */
  bookedName: string;
  startsAt: Date;
  /** Fuseau et langue du professionnel. */
  timeZone: string;
  locale: Locale;
  subscriptions: PushSubscriptionInput[];
}

/**
 * Rendez-vous de ce professionnel et ses appareils, ou `null` (rendez-vous d'un autre professionnel, supprimé, ou
 * professionnel en cours de suppression). Ni numéro ni identifiant de client ne sont lus.
 */
export async function findProPushTarget(
  db: DbClient,
  professionalId: string,
  appointmentId: string,
): Promise<ProPushTarget | null> {
  if (!UUID_PATTERN.test(appointmentId) || !UUID_PATTERN.test(professionalId)) return null;
  const appointment = await db.appointment.findFirst({
    where: { id: appointmentId, professionalId, professional: { deletionRequestedAt: null } },
    select: {
      id: true,
      bookedName: true,
      startsAt: true,
      professional: {
        select: {
          timeZone: true,
          locale: true,
          user: { select: { pushSubscriptions: { select: { endpoint: true, p256dh: true, auth: true } } } },
        },
      },
    },
  });
  if (!appointment) return null;
  return {
    appointmentId: appointment.id,
    bookedName: appointment.bookedName,
    startsAt: appointment.startsAt,
    timeZone: appointment.professional.timeZone,
    locale: appointment.professional.locale,
    subscriptions: appointment.professional.user.pushSubscriptions,
  };
}
