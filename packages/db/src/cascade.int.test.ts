import { randomUUID } from "node:crypto";
import { afterAll, describe, expect, inject, it } from "vitest";
import { createDbClient } from "./client";
import { forProfessional } from "./professional-scope";
import { createTestProfessional, testAppointmentData } from "./testing";

// Suppressions en cascade (ticket 002, CA6 ; architecture, partie 5.5). Aucun écran ici : on vérifie
// seulement ce que la base efface d'elle-même.
const db = createDbClient(inject("migratedDatabaseUrl"));

afterAll(async () => {
  await db.$disconnect();
});

/** Un professionnel complet : session, compte Google, plage, client, rendez-vous, messages, lien, compteur, notification. */
async function fullProfessional() {
  const professional = await createTestProfessional(db);
  const userId = professional.userId;
  await db.session.create({
    data: { userId, token: randomUUID(), expiresAt: new Date("2031-01-01T00:00:00Z") },
  });
  await db.account.create({ data: { userId, accountId: randomUUID(), providerId: "google" } });
  await db.pushSubscription.create({
    data: { userId, endpoint: `https://push.example.com/${randomUUID()}`, p256dh: "cle", auth: "secret" },
  });
  const availability = await db.weeklyAvailability.create({
    data: {
      professionalId: professional.id,
      weekday: 1,
      startLocal: "09:00",
      endLocal: "12:00",
      mode: "VIDEO",
    },
  });
  const client = await db.client.create({
    data: { professionalId: professional.id, displayName: "Client", phoneE164: "+212600000077" },
  });
  const appointment = await db.appointment.create({
    data: testAppointmentData(professional.id, client.id, new Date("2030-06-03T09:00:00Z")),
  });
  const reminder = await db.reminder.create({
    data: {
      appointmentId: appointment.id,
      kind: "DAY_BEFORE",
      templateName: "rappel_visio",
      locale: "fr",
      dueAt: new Date("2030-06-02T09:00:00Z"),
    },
  });
  const accessLink = await db.accessLink.create({
    data: {
      appointmentId: appointment.id,
      purpose: "JOIN_VIDEO",
      tokenHash: randomUUID(),
      expiresAt: new Date("2030-06-03T11:00:00Z"),
    },
  });
  const usageEvent = await db.usageEvent.create({
    data: { professionalId: professional.id, kind: "WA_UTILITY", quantity: 1, refId: reminder.id },
  });
  return { professional, userId, availability, client, appointment, reminder, accessLink, usageEvent };
}

describe("suppression du compte (User) d'un professionnel", () => {
  it("supprime son profil, ses plages, clients, rendez-vous, messages, liens, compteurs, notifications et sessions", async () => {
    const data = await fullProfessional();
    const other = await fullProfessional();

    await db.user.delete({ where: { id: data.userId } });

    expect(await db.professional.findUnique({ where: { id: data.professional.id } })).toBeNull();
    expect(await db.session.count({ where: { userId: data.userId } })).toBe(0);
    expect(await db.account.count({ where: { userId: data.userId } })).toBe(0);
    expect(await db.pushSubscription.count({ where: { userId: data.userId } })).toBe(0);
    expect(await db.weeklyAvailability.count({ where: { id: data.availability.id } })).toBe(0);
    expect(await db.client.count({ where: { id: data.client.id } })).toBe(0);
    expect(await db.appointment.count({ where: { id: data.appointment.id } })).toBe(0);
    expect(await db.reminder.count({ where: { id: data.reminder.id } })).toBe(0);
    expect(await db.accessLink.count({ where: { id: data.accessLink.id } })).toBe(0);
    expect(await db.usageEvent.count({ where: { id: data.usageEvent.id } })).toBe(0);

    // L'autre professionnel n'est pas touché.
    expect(await db.appointment.count({ where: { id: other.appointment.id } })).toBe(1);
    expect(await db.usageEvent.count({ where: { id: other.usageEvent.id } })).toBe(1);
    expect(await db.pushSubscription.count({ where: { userId: other.userId } })).toBe(1);
  });
});

describe("suppression d'un client par son professionnel", () => {
  it("supprime ses rendez-vous, messages et liens ; garde les compteurs, le compte du client et les autres fiches", async () => {
    const data = await fullProfessional();
    const clientUser = await db.user.create({
      data: {
        name: "Client",
        email: `client-${randomUUID()}@example.com`,
        // Numéro de connexion : toujours vérifié (contrainte du ticket 009).
        phoneNumber: `+2126${String(Date.now() % 1e8).padStart(8, "0")}`,
        phoneNumberVerified: true,
      },
    });
    await db.client.update({ where: { id: data.client.id }, data: { userId: clientUser.id } });
    const otherClient = await db.client.create({
      data: { professionalId: data.professional.id, displayName: "Autre", phoneE164: "+212600000078" },
    });

    await forProfessional(db, data.professional.id).deleteClient(data.client.id);

    expect(await db.client.count({ where: { id: data.client.id } })).toBe(0);
    expect(await db.appointment.count({ where: { id: data.appointment.id } })).toBe(0);
    expect(await db.reminder.count({ where: { id: data.reminder.id } })).toBe(0);
    expect(await db.accessLink.count({ where: { id: data.accessLink.id } })).toBe(0);
    expect(await db.usageEvent.count({ where: { id: data.usageEvent.id } })).toBe(1);
    expect(await db.user.count({ where: { id: clientUser.id } })).toBe(1);
    expect(await db.client.count({ where: { id: otherClient.id } })).toBe(1);
    expect(await db.professional.count({ where: { id: data.professional.id } })).toBe(1);
  });
});

describe("suppression du compte d'un client", () => {
  it("remet Client.userId à vide sur toutes ses fiches, sans toucher aux fiches ni aux rendez-vous", async () => {
    const first = await fullProfessional();
    const second = await fullProfessional();
    const clientUser = await db.user.create({
      data: { name: "Client", email: `client-${randomUUID()}@example.com` },
    });
    await db.client.updateMany({
      where: { id: { in: [first.client.id, second.client.id] } },
      data: { userId: clientUser.id },
    });

    await db.user.delete({ where: { id: clientUser.id } });

    const clients = await db.client.findMany({ where: { id: { in: [first.client.id, second.client.id] } } });
    expect(clients).toHaveLength(2);
    expect(clients.every((client) => client.userId === null)).toBe(true);
    expect(
      await db.appointment.count({ where: { id: { in: [first.appointment.id, second.appointment.id] } } }),
    ).toBe(2);
  });
});
