import { randomUUID } from "node:crypto";
import { afterAll, beforeEach, describe, expect, inject, it } from "vitest";
import { createAccessLinkForJob, findAccessLinkAppointment, hashAccessToken } from "./access-links";
import { createDbClient } from "./client";
import { RecordNotFoundError, UpcomingAppointmentsChangedError } from "./errors";
import type { Client, Professional } from "./generated/prisma/client";
import { type ProfessionalScope, forProfessional } from "./professional-scope";
import { SUBSCRIPTION_NOT_OPEN, createTestProfessional, testAppointmentData } from "./testing";

// Ticket 035 : le professionnel supprime un client depuis sa fiche (P8). Une seule transaction ; rendez-vous à venir
// supprimés sans message (décision 50) ; créneaux libérés ; liens personnels morts ; compteurs gardés ; compte du
// client intact ; cloisonnement entre professionnels ; deux envois = un seul effet.
const db = createDbClient(inject("migratedDatabaseUrl"));

afterAll(async () => {
  await db.$disconnect();
});

const NOW = new Date("2030-03-10T12:00:00Z");
const HOUR_MS = 60 * 60 * 1000;
const at = (hoursFromNow: number) => new Date(NOW.getTime() + hoursFromNow * HOUR_MS);

let pro: Professional;
let scope: ProfessionalScope;
let client: Client;

/** Un numéro marocain unique par test (la base est partagée). */
function uniquePhone(): string {
  return `+2126${String(Math.floor(Math.random() * 1e8)).padStart(8, "0")}`;
}

beforeEach(async () => {
  pro = await createTestProfessional(db, { displayName: "Professionnel 035" });
  scope = forProfessional(db, pro.id);
  client = await scope.findOrCreateClient({ displayName: "Youssef El Idrissi", phoneE164: uniquePhone() });
});

/** Rendez-vous du client à `hoursFromNow` heures de `NOW`, avec ses deux rappels prévus. */
async function appointmentAt(hoursFromNow: number, status: "BOOKED" | "CANCELLED" = "BOOKED") {
  const appointment = await db.appointment.create({
    data: {
      ...testAppointmentData(pro.id, client.id, at(hoursFromNow)),
      status,
      ...(status === "CANCELLED" ? { cancelledBy: "CLIENT" as const, cancelledAt: NOW } : {}),
    },
  });
  await db.reminder.createMany({
    data: [
      {
        kind: "DAY_BEFORE" as const,
        dueAt: at(hoursFromNow - 24),
        templateName: "rappel_visio",
        locale: "fr" as const,
      },
      {
        kind: "HOUR_BEFORE" as const,
        dueAt: at(hoursFromNow - 1),
        templateName: "rappel_visio",
        locale: "fr" as const,
      },
    ].map((reminder) => ({ ...reminder, appointmentId: appointment.id })),
  });
  return appointment;
}

describe("deleteClient (ticket 035)", () => {
  it("efface la fiche, tous ses rendez-vous (annulés compris), leurs messages et leurs liens ; rend le nom", async () => {
    const past = await appointmentAt(-48);
    const cancelled = await appointmentAt(-24, "CANCELLED");
    const upcoming = await appointmentAt(2);
    const { token } = await createAccessLinkForJob(db, upcoming.id, "MANAGE");
    const appointmentIds = [past.id, cancelled.id, upcoming.id];

    const deleted = await scope.deleteClient(client.id);

    expect(deleted).toEqual({ displayName: "Youssef El Idrissi" });
    expect(await scope.getClient(client.id)).toBeNull();
    expect(await db.appointment.count({ where: { id: { in: appointmentIds } } })).toBe(0);
    expect(await db.reminder.count({ where: { appointmentId: { in: appointmentIds } } })).toBe(0);
    expect(await db.accessLink.count({ where: { appointmentId: { in: appointmentIds } } })).toBe(0);
    // Le lien personnel déjà envoyé ne mène plus à rien : page « lien expiré » (CA3).
    const tokenHash = hashAccessToken(token);
    expect(tokenHash).not.toBeNull();
    expect(await findAccessLinkAppointment(db, tokenHash ?? "", "MANAGE", NOW)).toBeNull();
    // Rien du client ne reste lisible côté professionnel.
    expect(await scope.listClientActivities(NOW)).toEqual([]);
    expect(await scope.listAppointments()).toEqual([]);
  });

  it("n'envoie aucun message : aucun message d'annulation créé, aucun rappel encore à envoyer", async () => {
    await appointmentAt(2);
    await appointmentAt(30);

    await scope.deleteClient(client.id);

    // Ni rappel restant pour la tâche planifiée, ni message d'annulation (`CANCELLED_BY_PROFESSIONAL`) créé.
    expect(await db.reminder.count({ where: { appointment: { professionalId: pro.id } } })).toBe(0);
  });

  it("libère les créneaux : un nouveau rendez-vous peut prendre la même heure", async () => {
    await appointmentAt(2);
    await scope.deleteClient(client.id);

    const other = await scope.findOrCreateClient({ displayName: "Autre", phoneE164: uniquePhone() });
    const retaken = await scope.createAppointment({
      clientId: other.id,
      startsAt: at(2),
      endsAt: at(3),
      mode: "VIDEO",
      bookedName: "Autre",
    });
    expect(retaken.startsAt).toEqual(at(2));
  });

  it("garde les compteurs d'usage et le compte du client ; les autres fiches restent", async () => {
    const appointment = await appointmentAt(-2);
    const usage = await db.usageEvent.create({
      data: { professionalId: pro.id, kind: "WA_UTILITY", quantity: 1, refId: appointment.id },
    });
    const clientUser = await db.user.create({
      data: {
        name: "Compte client",
        email: `client-${randomUUID()}@example.com`,
        phoneNumber: client.phoneE164,
        phoneNumberVerified: true,
      },
    });
    await db.client.update({ where: { id: client.id }, data: { userId: clientUser.id } });
    const otherPro = await createTestProfessional(db);
    const ficheChezAutre = await forProfessional(db, otherPro.id).findOrCreateClient({
      displayName: "Même personne",
      phoneE164: client.phoneE164,
    });
    await db.client.update({ where: { id: ficheChezAutre.id }, data: { userId: clientUser.id } });
    const otherClient = await scope.findOrCreateClient({ displayName: "Autre", phoneE164: uniquePhone() });

    await scope.deleteClient(client.id);

    expect(await db.usageEvent.count({ where: { id: usage.id } })).toBe(1);
    expect(await db.user.count({ where: { id: clientUser.id } })).toBe(1);
    const elsewhere = await db.client.findUnique({ where: { id: ficheChezAutre.id } });
    expect(elsewhere?.userId).toBe(clientUser.id);
    expect(await scope.getClient(otherClient.id)).not.toBeNull();
  });

  it("A ne supprime rien chez B : même réponse qu'une fiche inconnue", async () => {
    const proB = await createTestProfessional(db);
    const scopeB = forProfessional(db, proB.id);
    const clientB = await scopeB.findOrCreateClient({ displayName: "Client de B", phoneE164: uniquePhone() });
    await db.appointment.create({ data: testAppointmentData(proB.id, clientB.id, at(5)) });

    await expect(scope.deleteClient(clientB.id)).rejects.toBeInstanceOf(RecordNotFoundError);
    await expect(scope.deleteClient(randomUUID())).rejects.toBeInstanceOf(RecordNotFoundError);
    await expect(scope.deleteClient("pas-un-uuid")).rejects.toBeInstanceOf(RecordNotFoundError);

    expect(await scopeB.getClient(clientB.id)).not.toBeNull();
    expect(await scopeB.listClientAppointments(clientB.id)).toHaveLength(1);
  });

  it("deux envois, même en même temps : un seul effet, le second trouve la fiche déjà supprimée", async () => {
    await appointmentAt(2);
    const results = await Promise.allSettled([scope.deleteClient(client.id), scope.deleteClient(client.id)]);

    const fulfilled = results.filter((result) => result.status === "fulfilled");
    const rejected = results.filter((result) => result.status === "rejected");
    expect(fulfilled).toHaveLength(1);
    expect(rejected).toHaveLength(1);
    expect((rejected[0] as PromiseRejectedResult).reason).toBeInstanceOf(RecordNotFoundError);
    expect(await scope.getClient(client.id)).toBeNull();
  });

  it("un client supprimé qui réserve de nouveau a une fiche neuve, sans historique (CA6)", async () => {
    await appointmentAt(-48);
    await appointmentAt(2);
    await scope.deleteClient(client.id);

    const appointmentId = await scope.bookAppointment(
      {
        bookedName: "Youssef",
        phoneE164: client.phoneE164,
        startsAt: at(2),
        endsAt: at(3),
        mode: "VIDEO",
        bookingKey: randomUUID(),
        reminders: [],
      },
      SUBSCRIPTION_NOT_OPEN,
      new Date(),
    );

    const appointment = await scope.getAppointment(appointmentId);
    expect(appointment?.clientId).not.toBe(client.id);
    const fresh = await scope.getClient(appointment?.clientId ?? "");
    expect(fresh?.displayName).toBe("Youssef");
    expect(await scope.countClientAppointments(fresh?.id ?? "", NOW)).toEqual({
      upcoming: 1,
      past: 0,
      cancelled: 0,
    });
  });

  it("attend le verrou des réservations du professionnel : une réservation en cours passe avant (ajout QA)", async () => {
    // Premier nombre du verrou, recopié de `BOOKING_LOCK_NAMESPACE` (non exporté), comme dans booking.int.test.ts.
    const BOOKING_LOCK_NAMESPACE = 15_004;
    let release!: () => void;
    const released = new Promise<void>((resolve) => (release = resolve));
    let acquired!: () => void;
    const isAcquired = new Promise<void>((resolve) => (acquired = resolve));
    const holder = db.$transaction(
      async (tx) => {
        await tx.$executeRaw`SELECT pg_advisory_xact_lock(${BOOKING_LOCK_NAMESPACE}::int, hashtext(${pro.id}::text))`;
        acquired();
        await released;
      },
      { timeout: 10_000 },
    );
    await isAcquired;

    let isDone = false;
    const deletion = scope.deleteClient(client.id).then((result) => {
      isDone = true;
      return result;
    });
    await new Promise((resolve) => setTimeout(resolve, 500));
    // Tant que la réservation tient le verrou, la fiche n'est pas supprimée.
    expect(isDone).toBe(false);
    expect(await scope.getClient(client.id)).not.toBeNull();

    release();
    await holder;
    await expect(deletion).resolves.toEqual({ displayName: "Youssef El Idrissi" });
    expect(await scope.getClient(client.id)).toBeNull();
  });

  it("supprime aussi un client de 200 rendez-vous en une fois", async () => {
    await db.appointment.createMany({
      data: Array.from({ length: 200 }, (_, index) =>
        testAppointmentData(pro.id, client.id, at(-2 * (index + 1))),
      ),
    });

    await scope.deleteClient(client.id);

    expect(await db.appointment.count({ where: { professionalId: pro.id } })).toBe(0);
  });
});

describe("deleteClient : nombres revérifiés au moment du « Oui » (ticket 048)", () => {
  const BOOKING_LOCK_NAMESPACE = 15_004;

  it("une réservation arrivée entre l'affichage et l'envoi : rien n'est effacé", async () => {
    await appointmentAt(-24);
    await appointmentAt(2);
    // L'encadré affichait 1 rendez-vous à venir ; une réservation arrive avant « Oui ».
    const shown = (await scope.countClientAppointments(client.id, NOW)).upcoming;
    await appointmentAt(26);

    await expect(scope.deleteClient(client.id, { count: shown, now: NOW })).rejects.toBeInstanceOf(
      UpcomingAppointmentsChangedError,
    );

    expect(await scope.getClient(client.id)).not.toBeNull();
    expect(await db.appointment.count({ where: { clientId: client.id } })).toBe(3);
    expect(await db.reminder.count({ where: { appointment: { clientId: client.id } } })).toBe(6);
    // Réaffiché avec le nouveau nombre, puis confirmé de nouveau : supprimé.
    const again = (await scope.countClientAppointments(client.id, NOW)).upcoming;
    expect(again).toBe(2);
    await expect(scope.deleteClient(client.id, { count: again, now: NOW })).resolves.toEqual({
      displayName: "Youssef El Idrissi",
    });
    expect(await scope.getClient(client.id)).toBeNull();
  });

  it("recompte sous le verrou : une réservation qui tient le verrou est vue par la suppression", async () => {
    await appointmentAt(2);
    let release!: () => void;
    const released = new Promise<void>((resolve) => (release = resolve));
    let acquired!: () => void;
    const isAcquired = new Promise<void>((resolve) => (acquired = resolve));
    const booking = db.$transaction(
      async (tx) => {
        await tx.$executeRaw`SELECT pg_advisory_xact_lock(${BOOKING_LOCK_NAMESPACE}::int, hashtext(${pro.id}::text))`;
        acquired();
        await released;
        await tx.appointment.create({ data: testAppointmentData(pro.id, client.id, at(50)) });
      },
      { timeout: 10_000 },
    );
    await isAcquired;

    const deletion = scope.deleteClient(client.id, { count: 1, now: NOW });
    await new Promise((resolve) => setTimeout(resolve, 300));
    release();
    await booking;

    await expect(deletion).rejects.toBeInstanceOf(UpcomingAppointmentsChangedError);
    expect(await db.appointment.count({ where: { clientId: client.id } })).toBe(2);
  });

  it("un rendez-vous annulé entre-temps ne bloque pas", async () => {
    const first = await appointmentAt(2);
    await appointmentAt(26);
    await db.appointment.update({
      where: { id: first.id },
      data: { status: "CANCELLED", cancelledBy: "CLIENT", cancelledAt: NOW },
    });

    await expect(scope.deleteClient(client.id, { count: 2, now: NOW })).resolves.toEqual({
      displayName: "Youssef El Idrissi",
    });
    expect(await db.appointment.count({ where: { clientId: client.id } })).toBe(0);
  });

  it("un rendez-vous devenu passé (ou terminé) entre-temps ne bloque pas", async () => {
    await appointmentAt(1);
    // Affiché à NOW avec 1 rendez-vous à venir ; « Oui » deux heures plus tard, le rendez-vous a commencé.
    await expect(scope.deleteClient(client.id, { count: 1, now: at(2) })).resolves.toEqual({
      displayName: "Youssef El Idrissi",
    });
    expect(await scope.getClient(client.id)).toBeNull();
  });

  it("un rendez-vous passé ou annulé ajouté entre-temps ne bloque pas (seul « à venir » est comparé)", async () => {
    await appointmentAt(2);
    await appointmentAt(-5);
    await appointmentAt(30, "CANCELLED");

    await expect(scope.deleteClient(client.id, { count: 1, now: NOW })).resolves.toEqual({
      displayName: "Youssef El Idrissi",
    });
  });

  it("double envoi avec la vérification : un seul effet", async () => {
    await appointmentAt(2);
    const results = await Promise.allSettled([
      scope.deleteClient(client.id, { count: 1, now: NOW }),
      scope.deleteClient(client.id, { count: 1, now: NOW }),
    ]);

    expect(results.filter((result) => result.status === "fulfilled")).toHaveLength(1);
    const rejected = results.find((result) => result.status === "rejected");
    expect(rejected?.status === "rejected" && rejected.reason).toBeInstanceOf(RecordNotFoundError);
    expect(await scope.getClient(client.id)).toBeNull();
  });

  it("A ne supprime rien chez B, même avec la vérification", async () => {
    const otherPro = await createTestProfessional(db, { displayName: "Autre professionnel 048" });
    await expect(
      forProfessional(db, otherPro.id).deleteClient(client.id, { count: 0, now: NOW }),
    ).rejects.toBeInstanceOf(RecordNotFoundError);
    expect(await scope.getClient(client.id)).not.toBeNull();
  });
});
