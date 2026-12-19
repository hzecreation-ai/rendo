import { afterAll, beforeAll, describe, expect, inject, it } from "vitest";
import { createAccessLinkForJob, hashAccessToken } from "./access-links";
import { createDbClient } from "./client";
import { RecordNotFoundError } from "./errors";
import type { Appointment, Professional } from "./generated/prisma/client";
import { forProfessional } from "./professional-scope";
import { createTestProfessional, testAppointmentData } from "./testing";
import { findAccessLinkVideoAppointment } from "./video-room";

// Ticket 022-b : lecture du rendez-vous pour entrer dans la salle (par lien, par le professionnel) et nom de salle.
const db = createDbClient(inject("migratedDatabaseUrl"));

const STARTS_AT = new Date("2027-02-12T09:00:00Z");
const BEFORE = new Date("2027-02-12T08:50:00Z");

let proA: Professional;
let proB: Professional;
let appointmentB: Appointment;

beforeAll(async () => {
  proA = await createTestProfessional(db, { displayName: "Pro A" });
  proB = await createTestProfessional(db, { displayName: "Pro B" });
  const client = await db.client.create({
    data: { professionalId: proB.id, displayName: "Fiche", phoneE164: "+212600022001" },
  });
  appointmentB = await db.appointment.create({
    data: { ...testAppointmentData(proB.id, client.id, STARTS_AT), bookedName: "Nom tapé" },
  });
});

afterAll(async () => {
  await db.$disconnect();
});

describe("rendez-vous de la salle de visio (ticket 022-b)", () => {
  it("par un lien JOIN_VIDEO valide : ce que l'entrée doit savoir, sans numéro de téléphone", async () => {
    const { token } = await createAccessLinkForJob(db, appointmentB.id, "JOIN_VIDEO");
    const found = await findAccessLinkVideoAppointment(db, hashAccessToken(token)!, BEFORE);
    expect(found).toEqual({
      appointmentId: appointmentB.id,
      professionalId: proB.id,
      isProfessionalDeleting: false,
      startsAt: appointmentB.startsAt,
      endsAt: appointmentB.endsAt,
      mode: "VIDEO",
      status: "BOOKED",
      videoRoomName: null,
    });
    // Ticket 037 : aucun nom, puisque LiveKit n'en reçoit plus.
    expect(JSON.stringify(found)).not.toContain("+212");
    expect(JSON.stringify(found)).not.toMatch(/Nom tapé|Pro B/);
  });

  it("lien MANAGE, inconnu ou expiré : null", async () => {
    const manage = await createAccessLinkForJob(db, appointmentB.id, "MANAGE");
    expect(await findAccessLinkVideoAppointment(db, hashAccessToken(manage.token)!, BEFORE)).toBeNull();
    expect(
      await findAccessLinkVideoAppointment(db, hashAccessToken("AAAAAAAAAAAAAAAAAAAAAA")!, BEFORE),
    ).toBeNull();
    const video = await createAccessLinkForJob(db, appointmentB.id, "JOIN_VIDEO");
    expect(
      await findAccessLinkVideoAppointment(db, hashAccessToken(video.token)!, video.expiresAt),
    ).toBeNull();
  });

  it("A ne lit pas le rendez-vous de B et ne peut pas poser son nom de salle", async () => {
    expect(await forProfessional(db, proA.id).findVideoRoomAppointment(appointmentB.id)).toBeNull();
    await expect(
      forProfessional(db, proA.id).claimVideoRoomName(appointmentB.id, "rdv-intrus"),
    ).rejects.toBeInstanceOf(RecordNotFoundError);
    expect(await forProfessional(db, proB.id).findVideoRoomAppointment(appointmentB.id)).toMatchObject({
      appointmentId: appointmentB.id,
      videoRoomName: null,
    });
  });

  it("le premier nom de salle posé reste ; un second est ignoré et le premier est rendu", async () => {
    const scope = forProfessional(db, proB.id);
    const names = await Promise.all([
      scope.claimVideoRoomName(appointmentB.id, "rdv-premiere-salle"),
      scope.claimVideoRoomName(appointmentB.id, "rdv-seconde-salle"),
    ]);
    expect(names[0]).toBe(names[1]);
    expect(await scope.claimVideoRoomName(appointmentB.id, "rdv-troisieme-salle")).toBe(names[0]);
    expect((await scope.findVideoRoomAppointment(appointmentB.id))?.videoRoomName).toBe(names[0]);
  });
});
