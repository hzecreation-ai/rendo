import { randomUUID } from "node:crypto";
import { afterAll, describe, expect, inject, it } from "vitest";
import { createDbClient } from "./client";
import {
  MAX_PUSH_SUBSCRIPTIONS_PER_USER,
  deleteExpiredPushSubscriptionForSender,
  deletePushSubscription,
  findProPushTarget,
  hasPushSubscription,
  savePushSubscription,
} from "./push-subscriptions";
import { createTestProfessional, testAppointmentData } from "./testing";

// Ticket 024 (CA3) : appareils où les notifications sont activées ; plusieurs par compte, 10 au plus ; un appareil
// expiré est retiré ; le rendez-vous n'est lu que chez son professionnel.
const db = createDbClient(inject("migratedDatabaseUrl"));

afterAll(async () => {
  await db.$disconnect();
});

function device(label = randomUUID()) {
  return { endpoint: `https://fcm.googleapis.com/fcm/send/${label}`, p256dh: "cle-publique", auth: "secret" };
}

async function endpointsOf(userId: string): Promise<string[]> {
  const rows = await db.pushSubscription.findMany({ where: { userId }, orderBy: { endpoint: "asc" } });
  return rows.map((row) => row.endpoint);
}

describe("appareils abonnés", () => {
  it("plusieurs appareils par compte ; le même appareil réabonné n'est gardé qu'une fois, avec ses nouvelles clés", async () => {
    const pro = await createTestProfessional(db);
    const phone = device();
    const computer = device();
    await savePushSubscription(db, pro.userId, phone);
    await savePushSubscription(db, pro.userId, computer);
    await savePushSubscription(db, pro.userId, { ...phone, p256dh: "nouvelle-cle" });
    expect(await endpointsOf(pro.userId)).toEqual([phone.endpoint, computer.endpoint].sort());
    const stored = await db.pushSubscription.findUniqueOrThrow({ where: { endpoint: phone.endpoint } });
    expect(stored.p256dh).toBe("nouvelle-cle");
  });

  it("un navigateur réabonné par un autre compte passe à ce compte", async () => {
    const first = await createTestProfessional(db);
    const second = await createTestProfessional(db);
    const shared = device();
    await savePushSubscription(db, first.userId, shared);
    await savePushSubscription(db, second.userId, shared);
    expect(await endpointsOf(first.userId)).toEqual([]);
    expect(await endpointsOf(second.userId)).toEqual([shared.endpoint]);
  });

  it("10 appareils au plus : le plus ancien est retiré", async () => {
    // Valeur fixée par l'architecte (avis du 2026-12-19, partie 3.2) : la constante seule ne la prouve pas.
    expect(MAX_PUSH_SUBSCRIPTIONS_PER_USER).toBe(10);
    const pro = await createTestProfessional(db);
    const devices = Array.from({ length: MAX_PUSH_SUBSCRIPTIONS_PER_USER + 1 }, (_, index) =>
      device(`${String(index).padStart(2, "0")}-${randomUUID()}`),
    );
    for (const [index, item] of devices.entries()) {
      await savePushSubscription(db, pro.userId, item);
      // Ordre d'arrivée sûr, même si deux enregistrements tombent dans la même milliseconde.
      await db.pushSubscription.update({
        where: { endpoint: item.endpoint },
        data: { createdAt: new Date(Date.UTC(2026, 11, 1, 0, index)) },
      });
    }
    const kept = await endpointsOf(pro.userId);
    expect(kept).toHaveLength(MAX_PUSH_SUBSCRIPTIONS_PER_USER);
    expect(kept).not.toContain(devices[0]!.endpoint);
  });

  it("désactiver retire l'appareil de ce compte seulement ; un appareil expiré est retiré", async () => {
    const pro = await createTestProfessional(db);
    const other = await createTestProfessional(db);
    const mine = device();
    const theirs = device();
    await savePushSubscription(db, pro.userId, mine);
    await savePushSubscription(db, other.userId, theirs);
    expect(await hasPushSubscription(db, pro.userId, mine.endpoint)).toBe(true);
    expect(await hasPushSubscription(db, pro.userId, theirs.endpoint)).toBe(false);
    await deletePushSubscription(db, pro.userId, theirs.endpoint);
    expect(await endpointsOf(other.userId)).toEqual([theirs.endpoint]);
    await deletePushSubscription(db, pro.userId, mine.endpoint);
    expect(await endpointsOf(pro.userId)).toEqual([]);
    await deleteExpiredPushSubscriptionForSender(db, theirs.endpoint);
    expect(await endpointsOf(other.userId)).toEqual([]);
  });
});

describe("ce qu'il faut pour prévenir le professionnel", () => {
  it("nom tapé pour ce rendez-vous, heure, fuseau, langue et appareils ; rien chez un autre professionnel", async () => {
    const pro = await createTestProfessional(db);
    await db.professional.update({ where: { id: pro.id }, data: { locale: "ar" } });
    const client = await db.client.create({
      data: { professionalId: pro.id, displayName: "Premier nom", phoneE164: "+212600000124" },
    });
    const startsAt = new Date("2030-12-24T13:30:00Z");
    const appointment = await db.appointment.create({
      data: { ...testAppointmentData(pro.id, client.id, startsAt), bookedName: "Karim Benali" },
    });
    const phone = device();
    await savePushSubscription(db, pro.userId, phone);

    expect(await findProPushTarget(db, pro.id, appointment.id)).toEqual({
      appointmentId: appointment.id,
      bookedName: "Karim Benali",
      startsAt,
      timeZone: "Africa/Casablanca",
      locale: "ar",
      subscriptions: [phone],
    });

    const other = await createTestProfessional(db);
    expect(await findProPushTarget(db, other.id, appointment.id)).toBeNull();
    expect(await findProPushTarget(db, pro.id, randomUUID())).toBeNull();
    expect(await findProPushTarget(db, pro.id, "pas-un-identifiant")).toBeNull();

    // Suppression du compte en cours : plus personne à prévenir.
    await db.professional.update({ where: { id: pro.id }, data: { deletionRequestedAt: new Date() } });
    expect(await findProPushTarget(db, pro.id, appointment.id)).toBeNull();
  });
});
