import { afterAll, beforeAll, describe, expect, inject, it } from "vitest";
import {
  createAccessLinkForJob,
  createManageLinkForBookedAppointment,
  deleteExpiredAccessLinks,
  findAccessLinkAppointment,
  generateAccessToken,
  hashAccessToken,
} from "./access-links";
import { createDbClient } from "./client";
import { RecordNotFoundError } from "./errors";
import type { Appointment } from "./generated/prisma/client";
import { findAccessLinkProfessional } from "./public-lookups";
import { createTestProfessional, testAppointmentData } from "./testing";

// Ticket 021-b : création, vérification, mauvais usage, expiration et purge des liens personnels, dans une vraie
// base (jetable, migrée).
const db = createDbClient(inject("migratedDatabaseUrl"));

const NOW = new Date("2027-01-10T10:00:00Z");
// Rendez-vous d'une heure le 2027-01-12 à 09:00 : les liens expirent à 10:30 (fin + 30 minutes, ticket 004).
const STARTS_AT = new Date("2027-01-12T09:00:00Z");
const EXPIRES_AT = new Date("2027-01-12T10:30:00Z");

let appointment: Appointment;
let otherAppointment: Appointment;

beforeAll(async () => {
  const pro = await createTestProfessional(db);
  await db.professional.update({ where: { id: pro.id }, data: { theme: "INK" } });
  const client = await db.client.create({
    data: { professionalId: pro.id, displayName: "Client test", phoneE164: "+212600000981" },
  });
  appointment = await db.appointment.create({ data: testAppointmentData(pro.id, client.id, STARTS_AT) });
  otherAppointment = await db.appointment.create({
    data: testAppointmentData(pro.id, client.id, new Date("2027-01-13T09:00:00Z")),
  });
});

afterAll(async () => {
  await db.$disconnect();
});

/** Hash d'un jeton bien formé (échoue sinon). */
function hashOf(token: string): string {
  const hash = hashAccessToken(token);
  if (!hash) throw new Error("jeton mal formé");
  return hash;
}

describe("création d'un lien personnel", () => {
  it("seul le hash est enregistré ; expiration à la fin de la fenêtre d'accès du rendez-vous", async () => {
    const created = await createAccessLinkForJob(db, appointment.id, "MANAGE");
    expect(created.token).toMatch(/^[A-Za-z0-9_-]{22}$/);
    expect(created.expiresAt).toEqual(EXPIRES_AT);

    const stored = await db.accessLink.findUnique({ where: { tokenHash: hashOf(created.token) } });
    expect(stored).toMatchObject({ appointmentId: appointment.id, purpose: "MANAGE", expiresAt: EXPIRES_AT });
    // Le jeton en clair n'est nulle part dans la ligne enregistrée.
    expect(JSON.stringify(stored)).not.toContain(created.token);
  });

  it("deux appels : deux jetons différents, tous deux valides", async () => {
    const first = await createAccessLinkForJob(db, appointment.id, "JOIN_VIDEO");
    const second = await createAccessLinkForJob(db, appointment.id, "JOIN_VIDEO");
    expect(first.token).not.toBe(second.token);
    for (const { token } of [first, second]) {
      expect(await findAccessLinkAppointment(db, hashOf(token), "JOIN_VIDEO", NOW)).toEqual({
        appointmentId: appointment.id,
      });
    }
  });

  it("rendez-vous inconnu : RecordNotFoundError, aucun lien créé", async () => {
    const unknownId = "00000000-0000-4000-8000-000000000000";
    await expect(createAccessLinkForJob(db, unknownId, "MANAGE")).rejects.toBeInstanceOf(RecordNotFoundError);
    expect(await db.accessLink.count({ where: { appointmentId: unknownId } })).toBe(0);
  });
});

describe("vérification d'un lien personnel", () => {
  it("donne accès à son rendez-vous seulement, et pour son usage seulement (CA2)", async () => {
    const manage = await createAccessLinkForJob(db, appointment.id, "MANAGE");
    const video = await createAccessLinkForJob(db, otherAppointment.id, "JOIN_VIDEO");

    expect(await findAccessLinkAppointment(db, hashOf(manage.token), "MANAGE", NOW)).toEqual({
      appointmentId: appointment.id,
    });
    expect(await findAccessLinkAppointment(db, hashOf(video.token), "JOIN_VIDEO", NOW)).toEqual({
      appointmentId: otherAppointment.id,
    });
    // Mauvais usage : refusé, comme un lien inconnu.
    expect(await findAccessLinkAppointment(db, hashOf(manage.token), "JOIN_VIDEO", NOW)).toBeNull();
    expect(await findAccessLinkAppointment(db, hashOf(video.token), "MANAGE", NOW)).toBeNull();
  });

  it("expiré ou inconnu : même réponse, null (CA3)", async () => {
    const { token } = await createAccessLinkForJob(db, appointment.id, "MANAGE");
    const hash = hashOf(token);
    const justBefore = new Date(EXPIRES_AT.getTime() - 1);
    expect(await findAccessLinkAppointment(db, hash, "MANAGE", justBefore)).not.toBeNull();
    expect(await findAccessLinkAppointment(db, hash, "MANAGE", EXPIRES_AT)).toBeNull();
    expect(await findAccessLinkAppointment(db, hashOf(generateAccessToken()), "MANAGE", NOW)).toBeNull();
    // La page du lien lit le thème du professionnel avec la même règle.
    expect(await findAccessLinkProfessional(db, hash, "MANAGE", justBefore)).toMatchObject({ theme: "INK" });
    expect(await findAccessLinkProfessional(db, hash, "MANAGE", EXPIRES_AT)).toBeNull();
  });
});

// Ticket 044 : lien `MANAGE` du rendez-vous tout juste réservé (C3, recette seulement), cloisonné par professionnel.
describe("lien MANAGE du rendez-vous tout juste réservé", () => {
  it("crée un lien MANAGE : hash en base, pas le jeton ; échéance de la fenêtre d'accès ; il ouvre C4", async () => {
    const created = await createManageLinkForBookedAppointment(
      db,
      appointment.professionalId,
      appointment.id,
    );
    expect(created).not.toBeNull();
    expect(created!.token).toMatch(/^[A-Za-z0-9_-]{22}$/);
    expect(created!.expiresAt).toEqual(EXPIRES_AT);

    const stored = await db.accessLink.findUnique({ where: { tokenHash: hashOf(created!.token) } });
    expect(stored).toMatchObject({ appointmentId: appointment.id, purpose: "MANAGE", expiresAt: EXPIRES_AT });
    expect(JSON.stringify(stored)).not.toContain(created!.token);
    expect(await findAccessLinkAppointment(db, hashOf(created!.token), "MANAGE", NOW)).toEqual({
      appointmentId: appointment.id,
    });
  });

  it("rendez-vous d'un autre professionnel, annulé ou inconnu : null, aucun lien créé", async () => {
    const otherPro = await createTestProfessional(db);
    const countBefore = await db.accessLink.count({ where: { appointmentId: appointment.id } });
    expect(await createManageLinkForBookedAppointment(db, otherPro.id, appointment.id)).toBeNull();
    expect(await db.accessLink.count({ where: { appointmentId: appointment.id } })).toBe(countBefore);

    const cancelled = await db.appointment.create({
      data: {
        ...testAppointmentData(
          appointment.professionalId,
          appointment.clientId,
          new Date("2027-01-14T09:00:00Z"),
        ),
        status: "CANCELLED",
        cancelledAt: NOW,
        cancelledBy: "CLIENT",
      },
    });
    expect(
      await createManageLinkForBookedAppointment(db, appointment.professionalId, cancelled.id),
    ).toBeNull();
    expect(await db.accessLink.count({ where: { appointmentId: cancelled.id } })).toBe(0);

    const unknownId = "00000000-0000-4000-8000-000000000044";
    expect(await createManageLinkForBookedAppointment(db, appointment.professionalId, unknownId)).toBeNull();
    expect(await db.accessLink.count({ where: { appointmentId: unknownId } })).toBe(0);
  });
});

describe("purge des liens expirés (CA4)", () => {
  it("efface les liens expirés seulement et renvoie leur nombre", async () => {
    // Rendez-vous très ancien (les fichiers de test partagent la base : aucun autre lien n'expire si tôt).
    const pro = await createTestProfessional(db);
    const client = await db.client.create({
      data: { professionalId: pro.id, displayName: "Client test", phoneE164: "+212600000982" },
    });
    const old = await db.appointment.create({
      data: testAppointmentData(pro.id, client.id, new Date("2001-03-01T09:00:00Z")),
    });
    const later = await db.appointment.create({
      data: testAppointmentData(pro.id, client.id, new Date("2001-03-02T09:00:00Z")),
    });
    const expired = await createAccessLinkForJob(db, old.id, "MANAGE");
    const expiredVideo = await createAccessLinkForJob(db, old.id, "JOIN_VIDEO");
    const stillValid = await createAccessLinkForJob(db, later.id, "MANAGE");
    const purgeAt = new Date("2001-03-01T10:30:00Z"); // fin du premier rendez-vous + 30 minutes (comprise)

    expect(await deleteExpiredAccessLinks(db, purgeAt)).toBe(2);
    for (const { token } of [expired, expiredVideo]) {
      expect(await db.accessLink.count({ where: { tokenHash: hashOf(token) } })).toBe(0);
    }
    expect(await db.accessLink.count({ where: { tokenHash: hashOf(stillValid.token) } })).toBe(1);
    // Le rendez-vous lui-même n'est pas touché.
    expect(await db.appointment.count({ where: { id: old.id } })).toBe(1);

    // Rien d'autre à purger à cet instant : zéro.
    expect(await deleteExpiredAccessLinks(db, purgeAt)).toBe(0);
  });
});
