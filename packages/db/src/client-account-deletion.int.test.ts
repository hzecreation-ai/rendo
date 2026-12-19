import { randomInt, randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { type DbClient, createDbClient } from "./client";
import { syncClientAccountLinks } from "./client-account";
import { deleteClientAccount } from "./client-account-deletion";
import { forProfessional } from "./professional-scope";
import {
  allowUserDeletion,
  createMigratedTestDatabase,
  createTestProfessional,
  dropTestDatabase,
  refuseUserDeletion,
  testAppointmentData,
} from "./testing";
import { verificationIdentifierHasher } from "./verification-identifier";

// Ticket 027-c : le client supprime son compte. Une transaction (CA2) : `User` et sessions supprimés, fiches
// détachées chez tous les professionnels, aucun rendez-vous annulé ni supprimé, aucun message créé ou retiré ; les
// codes en attente de son numéro effacés par leur empreinte (BUG-019). Ensuite, un nouveau compte du même numéro se
// relie de nouveau aux fiches (CA3). Un compte qui porte un espace professionnel garde son `User` (décision 33).
//
// Base jetable propre à ce fichier : un test y pose une panne sur la table `User` (`refuseUserDeletion`).
let databaseUrl: string;
let db: DbClient;

beforeAll(async () => {
  databaseUrl = await createMigratedTestDatabase();
  db = createDbClient(databaseUrl);
}, 60_000);

afterAll(async () => {
  await db?.$disconnect();
  if (databaseUrl) await dropTestDatabase(databaseUrl);
});

const hashIdentifier = verificationIdentifierHasher({ BETTER_AUTH_SECRET: "secret-de-test-027c" }).hash;
const STARTS_AT = new Date("2031-06-02T10:00:00Z");

/** Mobile marocain fictif, différent à chaque appel. */
const uniquePhone = () => `+21266${String(randomInt(1_000_000, 9_999_999))}`;

/** Compte client ouvert par un code WhatsApp (numéro prouvé), avec une session. */
async function provenClientAccount(phone: string) {
  const user = await db.user.create({
    data: {
      name: "",
      email: `u-${randomUUID()}@rendo.invalid`,
      phoneNumber: phone,
      phoneNumberVerified: true,
    },
  });
  await db.session.create({
    data: { userId: user.id, token: randomUUID(), expiresAt: new Date(Date.now() + 86_400_000) },
  });
  return user;
}

/**
 * Le même numéro chez `count` professionnels : une fiche et un rendez-vous à venir chez chacun, avec ses deux
 * rappels prévus.
 */
async function bookedAt(phone: string, count: number) {
  return Promise.all(
    Array.from({ length: count }, async (_, index) => {
      const pro = await createTestProfessional(db, { displayName: `Professionnel ${index}` });
      const client = await forProfessional(db, pro.id).findOrCreateClient({
        displayName: "Salma Bennani",
        phoneE164: phone,
      });
      const appointment = await db.appointment.create({
        data: testAppointmentData(pro.id, client.id, new Date(STARTS_AT.getTime() + index * 3_600_000)),
      });
      await db.reminder.createMany({
        data: (["DAY_BEFORE", "HOUR_BEFORE"] as const).map((kind) => ({
          appointmentId: appointment.id,
          kind,
          dueAt: STARTS_AT,
          templateName: "rappel_sur_place",
          locale: "fr" as const,
        })),
      });
      return { pro, client, appointment };
    }),
  );
}

/** État des rendez-vous et de leurs messages, pour vérifier que rien n'a bougé. */
async function appointmentsSnapshot(appointmentIds: string[]) {
  const appointments = await db.appointment.findMany({
    where: { id: { in: appointmentIds } },
    select: {
      id: true,
      status: true,
      cancelledAt: true,
      reminders: { select: { kind: true, status: true } },
    },
    orderBy: { id: "asc" },
  });
  return appointments.map((appointment) => ({
    ...appointment,
    reminders: [...appointment.reminders].sort((a, b) => a.kind.localeCompare(b.kind)),
  }));
}

describe("deleteClientAccount (ticket 027-c)", () => {
  it("CA2 : compte et sessions supprimés, 10 fiches détachées, rendez-vous et rappels intacts, aucun message", async () => {
    const phone = uniquePhone();
    const sides = await bookedAt(phone, 10);
    const user = await provenClientAccount(phone);
    await syncClientAccountLinks(db, user.id);
    expect(await db.client.count({ where: { userId: user.id } })).toBe(10);
    const appointmentIds = sides.map((side) => side.appointment.id);
    const before = await appointmentsSnapshot(appointmentIds);
    const remindersBefore = await db.reminder.count();

    const outcome = await deleteClientAccount(db, user.id, hashIdentifier);

    expect(outcome).toEqual({ kind: "DELETED", detachedCount: 10 });
    expect(await db.user.count({ where: { id: user.id } })).toBe(0);
    expect(await db.session.count({ where: { userId: user.id } })).toBe(0);
    const clients = await db.client.findMany({ where: { id: { in: sides.map((side) => side.client.id) } } });
    expect(clients).toHaveLength(10);
    expect(clients.every((client) => client.userId === null)).toBe(true);
    expect(await appointmentsSnapshot(appointmentIds)).toEqual(before);
    expect(before.every((appointment) => appointment.status === "BOOKED")).toBe(true);
    expect(await db.reminder.count()).toBe(remindersBefore);
  });

  it("BUG-019 : les codes en attente de son numéro sont effacés par leur empreinte ; ceux d'un autre numéro restent", async () => {
    const phone = uniquePhone();
    const otherPhone = uniquePhone();
    const user = await provenClientAccount(phone);
    const identifiers = {
      otp: await hashIdentifier(`phone-number-otp-${phone}`),
      reset: await hashIdentifier(`phone-number-reset-${phone}`),
      other: await hashIdentifier(`phone-number-otp-${otherPhone}`),
    };
    await db.verification.createMany({
      data: [
        ...Object.values(identifiers).map((identifier) => ({
          identifier,
          value: "123456:0",
          expiresAt: new Date(Date.now() + 300_000),
        })),
        { identifier: `change-email-otp-${user.id}:a@example.com`, value: "x", expiresAt: new Date() },
      ],
    });

    await deleteClientAccount(db, user.id, hashIdentifier);

    const left = await db.verification.findMany({
      where: {
        OR: [
          { identifier: { in: Object.values(identifiers) } },
          { identifier: { startsWith: `change-email-otp-${user.id}:` } },
        ],
      },
      select: { identifier: true },
    });
    expect(left.map((row) => row.identifier)).toEqual([identifiers.other]);
  });

  it("CA3 : un nouveau compte du même numéro est neuf et se relie de nouveau aux fiches", async () => {
    const phone = uniquePhone();
    const sides = await bookedAt(phone, 2);
    const first = await provenClientAccount(phone);
    await syncClientAccountLinks(db, first.id);
    await deleteClientAccount(db, first.id, hashIdentifier);

    const second = await provenClientAccount(phone);
    expect(second.id).not.toBe(first.id);
    expect((await syncClientAccountLinks(db, second.id)).linked).toBe(2);
    const relinked = await db.client.findMany({ where: { id: { in: sides.map((side) => side.client.id) } } });
    expect(relinked.every((client) => client.userId === second.id)).toBe(true);
  });

  it("deux envois, même simultanés, ne font qu'une suppression ; le second trouve le compte parti", async () => {
    const phone = uniquePhone();
    await bookedAt(phone, 1);
    const user = await provenClientAccount(phone);
    await syncClientAccountLinks(db, user.id);

    const outcomes = await Promise.all([
      deleteClientAccount(db, user.id, hashIdentifier),
      deleteClientAccount(db, user.id, hashIdentifier),
    ]);
    expect(outcomes.map((outcome) => outcome.kind).sort()).toEqual(["DELETED", "GONE"]);
    expect(await deleteClientAccount(db, user.id, hashIdentifier)).toEqual({
      kind: "GONE",
      detachedCount: 0,
    });
  });

  it("un identifiant qui n'est pas celui d'un compte ne touche à rien", async () => {
    expect(await deleteClientAccount(db, "pas-un-uuid", hashIdentifier)).toEqual({
      kind: "GONE",
      detachedCount: 0,
    });
    expect(await deleteClientAccount(db, randomUUID(), hashIdentifier)).toEqual({
      kind: "GONE",
      detachedCount: 0,
    });
  });

  it("CA4 : un compte qui porte un espace professionnel est refusé, rien n'est modifié (fiches, sessions, codes)", async () => {
    const phone = uniquePhone();
    const sides = await bookedAt(phone, 2);
    const own = await createTestProfessional(db, { displayName: "Pro et client" });
    await db.user.update({
      where: { id: own.userId },
      data: { phoneNumber: phone, phoneNumberVerified: true },
    });
    await db.session.create({
      data: { userId: own.userId, token: randomUUID(), expiresAt: new Date(Date.now() + 86_400_000) },
    });
    await syncClientAccountLinks(db, own.userId);
    const ownCodes = await hashIdentifier(`phone-number-otp-${phone}`);
    await db.verification.create({
      data: { identifier: ownCodes, value: "123456:0", expiresAt: new Date(Date.now() + 300_000) },
    });

    expect(await deleteClientAccount(db, own.userId, hashIdentifier)).toEqual({
      kind: "PROFESSIONAL_ACCOUNT",
      detachedCount: 0,
    });
    expect(await db.user.count({ where: { id: own.userId } })).toBe(1);
    expect(await db.professional.count({ where: { id: own.id } })).toBe(1);
    expect(await db.session.count({ where: { userId: own.userId } })).toBe(1);
    expect(await db.verification.count({ where: { identifier: ownCodes } })).toBe(1);
    const clients = await db.client.findMany({ where: { id: { in: sides.map((side) => side.client.id) } } });
    expect(clients.every((client) => client.userId === own.userId)).toBe(true);

    // Contre-épreuve : le même compte, sans espace professionnel, est bien supprimé.
    await db.professional.delete({ where: { id: own.id } });
    expect((await deleteClientAccount(db, own.userId, hashIdentifier)).kind).toBe("DELETED");
    expect(await db.user.count({ where: { id: own.userId } })).toBe(0);
  });

  it("échec de la base : rien n'est effacé ni détaché (une seule transaction)", async () => {
    const phone = uniquePhone();
    await bookedAt(phone, 2);
    const user = await provenClientAccount(phone);
    await syncClientAccountLinks(db, user.id);
    await refuseUserDeletion(db, user.id);
    try {
      await expect(deleteClientAccount(db, user.id, hashIdentifier)).rejects.toThrow();
    } finally {
      await allowUserDeletion(db);
    }
    expect(await db.user.count({ where: { id: user.id } })).toBe(1);
    expect(await db.session.count({ where: { userId: user.id } })).toBe(1);
    expect(await db.client.count({ where: { userId: user.id } })).toBe(2);
  });
});
