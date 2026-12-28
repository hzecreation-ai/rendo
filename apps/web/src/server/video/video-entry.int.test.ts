import { randomUUID } from "node:crypto";
import { type DbClient, type Professional, createAccessLinkForJob, createDbClient } from "@rdv/db";
import {
  createMigratedTestDatabase,
  createTestProfessional,
  dropTestDatabase,
  suspendTestProfessional,
  testAppointmentData,
  testPaymentData,
  withoutSubscriptionTables,
} from "@rdv/db/testing";
import { VIDEO_ENTRY_RATE_LIMITS } from "@rdv/domain";
import { FakeVideoService } from "@rdv/integrations";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { type VideoEntryRequest, enterVideoRoom } from "./video-entry";
import { createVideoEntryServices } from "./video-services";

// Ticket 022-b : entrée dans la salle, de bout en bout côté serveur (base réelle, faux service de visio).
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

const MIN = 60_000;
/** Début des rendez-vous de test : 15 h 00 GMT, soit 15 h 00 au Maroc. */
const START = new Date("2027-01-12T15:00:00Z");

let slot = 0;

/** Rendez-vous en visio d'une heure, à un créneau différent à chaque appel (pas de chevauchement). */
async function videoAppointment(
  professional: Professional,
  overrides: { mode?: "VIDEO" | "IN_PERSON"; durationMin?: number; bookedName?: string } = {},
) {
  slot += 1;
  const client = await db.client.create({
    data: {
      professionalId: professional.id,
      displayName: "Fiche client",
      phoneE164: `+2126${String(slot).padStart(8, "0")}`,
    },
  });
  const startsAt = new Date(START.getTime() + slot * 24 * 60 * MIN);
  const appointment = await db.appointment.create({
    data: {
      ...testAppointmentData(professional.id, client.id, startsAt, overrides.durationMin ?? 60),
      mode: overrides.mode ?? "VIDEO",
      bookedName: overrides.bookedName ?? "Youssef",
    },
  });
  const { token } = await createAccessLinkForJob(db, appointment.id, "JOIN_VIDEO");
  return { appointment, token, startsAt, endsAt: appointment.endsAt };
}

function setup(now: Date, video = new FakeVideoService({ log: () => {}, now: () => now })) {
  const services = createVideoEntryServices({ db, video, rateLimitHashKey: "cle-de-test", now: () => now });
  return { services, video };
}

function ip(): string {
  return `203.0.113.${Math.floor(Math.random() * 250)}-${randomUUID()}`;
}

function asClient(token: string): VideoEntryRequest {
  return { kind: "client", token, ip: ip(), locale: "fr" };
}

function asPro(professional: Professional, appointmentId: string): VideoEntryRequest {
  return { kind: "professional", professionalId: professional.id, appointmentId, ip: ip(), locale: "fr" };
}

describe("entrée dans la salle de visio (ticket 022-b)", () => {
  it("CA1-CA3 : le client entre par son lien pendant la fenêtre ; salle créée et gardée ; jeton court, sans numéro", async () => {
    const professional = await createTestProfessional(db, { displayName: "Salma Bennani" });
    const { appointment, token, startsAt } = await videoAppointment(professional, { bookedName: "Youssef" });
    const now = new Date(startsAt.getTime() - 10 * MIN);
    const { services, video } = setup(now);

    const outcome = await enterVideoRoom(asClient(token), services);

    expect(outcome).toMatchObject({ kind: "granted", role: "client", token: "fake-video-token-1" });
    const saved = await db.appointment.findUniqueOrThrow({ where: { id: appointment.id } });
    expect(saved.videoRoomName).toMatch(/^rdv-/);
    expect(video.hasRoom(saved.videoRoomName!)).toBe(true);
    expect(video.issuedTokens).toHaveLength(1);
    const issued = video.issuedTokens[0]!;
    expect(issued).toMatchObject({
      roomName: saved.videoRoomName,
      identity: "client",
    });
    // Ticket 037 : aucun nom transmis au service de visio.
    expect(issued).not.toHaveProperty("displayName");
    expect(JSON.stringify(issued)).not.toContain("Youssef");
    // Jeton court : 10 minutes.
    expect(issued.expiresAt.getTime() - now.getTime()).toBe(10 * MIN);
    expect(JSON.stringify(issued)).not.toContain("+212");
  });

  it("CA2 : le professionnel entre ensuite dans la même salle, sans nom transmis ; pas de seconde salle", async () => {
    const professional = await createTestProfessional(db, { displayName: "Salma Bennani" });
    const { appointment, token, startsAt } = await videoAppointment(professional);
    const { services, video } = setup(new Date(startsAt.getTime() + 2 * MIN));

    await enterVideoRoom(asClient(token), services);
    const roomName = (await db.appointment.findUniqueOrThrow({ where: { id: appointment.id } }))
      .videoRoomName!;
    video.join(roomName, "client");
    const outcome = await enterVideoRoom(asPro(professional, appointment.id), services);

    expect(outcome).toMatchObject({ kind: "granted", role: "professional" });
    expect(video.issuedTokens[1]).toMatchObject({
      roomName,
      identity: "professional",
    });
    expect(JSON.stringify(video.issuedTokens[1])).not.toContain("Salma");
    expect((await db.appointment.findUniqueOrThrow({ where: { id: appointment.id } })).videoRoomName).toBe(
      roomName,
    );
  });

  it("CA2 : salle pleine (deux autres personnes) : refus ; la même personne peut revenir (reconnexion)", async () => {
    const professional = await createTestProfessional(db);
    const { appointment, token, startsAt } = await videoAppointment(professional);
    const { services, video } = setup(new Date(startsAt.getTime() + 5 * MIN));
    await enterVideoRoom(asPro(professional, appointment.id), services);
    const roomName = (await db.appointment.findUniqueOrThrow({ where: { id: appointment.id } }))
      .videoRoomName!;

    video.join(roomName, "professional");
    video.join(roomName, "client");
    expect(await enterVideoRoom(asClient(token), services)).toMatchObject({
      kind: "granted",
      role: "client",
    });

    video.leave(roomName, "client");
    video.join(roomName, "intrus");
    expect(await enterVideoRoom(asClient(token), services)).toEqual({ kind: "refused", reason: "ROOM_FULL" });
  });

  it("CA2 : salle pleine signalée par le service de visio lui-même : ROOM_FULL", async () => {
    const professional = await createTestProfessional(db);
    const { token, startsAt } = await videoAppointment(professional);
    const { services, video } = setup(new Date(startsAt.getTime()));
    video.failNextCallWith("ROOM_FULL");
    expect(await enterVideoRoom(asClient(token), services)).toEqual({ kind: "refused", reason: "ROOM_FULL" });
  });

  it("CA2 : deux premières entrées en même temps gardent une seule salle", async () => {
    const professional = await createTestProfessional(db);
    const { appointment, token, startsAt } = await videoAppointment(professional);
    const { services, video } = setup(new Date(startsAt.getTime()));

    const outcomes = await Promise.all([
      enterVideoRoom(asClient(token), services),
      enterVideoRoom(asPro(professional, appointment.id), services),
    ]);

    expect(outcomes.map((outcome) => outcome.kind)).toEqual(["granted", "granted"]);
    const roomName = (await db.appointment.findUniqueOrThrow({ where: { id: appointment.id } }))
      .videoRoomName;
    expect(video.issuedTokens.map((issued) => issued.roomName)).toEqual([roomName, roomName]);
  });

  it("CA1 : trop tôt : refus avec l'heure d'ouverture à l'heure du Maroc ; aucune salle créée", async () => {
    const professional = await createTestProfessional(db);
    const { appointment, token, startsAt } = await videoAppointment(professional);
    const { services, video } = setup(new Date(startsAt.getTime() - 15 * MIN - 1));

    const outcome = await enterVideoRoom(asClient(token), services);

    const opensAt = new Date(startsAt.getTime() - 15 * MIN);
    expect(outcome).toEqual({
      kind: "refused",
      reason: "TOO_EARLY",
      opensAt: opensAt.toISOString(),
      opensOnDate: opensAt.toISOString().slice(0, 10),
      opensAtTime: "14 h 45",
    });
    const arabic = await enterVideoRoom({ ...asClient(token), locale: "ar" }, services);
    expect(arabic).toMatchObject({ reason: "TOO_EARLY", opensAtTime: "14:45" });
    expect(video.issuedTokens).toHaveLength(0);
    expect(
      (await db.appointment.findUniqueOrThrow({ where: { id: appointment.id } })).videoRoomName,
    ).toBeNull();
  });

  it("CA1 : ouverture pile 15 min avant ; jeton jamais valable au-delà de la fermeture (fin + 30 min)", async () => {
    const professional = await createTestProfessional(db);
    const { token, startsAt, endsAt } = await videoAppointment(professional);
    expect(
      await enterVideoRoom(asClient(token), setup(new Date(startsAt.getTime() - 15 * MIN)).services),
    ).toMatchObject({ kind: "granted" });

    const closesAt = new Date(endsAt.getTime() + 30 * MIN);
    const { services, video } = setup(new Date(closesAt.getTime() - 2 * MIN));
    expect(await enterVideoRoom(asClient(token), services)).toMatchObject({ kind: "granted" });
    expect(video.issuedTokens[0]!.expiresAt).toEqual(closesAt);
  });

  it("CA1 : après la fermeture : le professionnel reçoit ENDED, le client un lien expiré (LINK_INVALID)", async () => {
    const professional = await createTestProfessional(db);
    const { appointment, token, endsAt } = await videoAppointment(professional);
    const { services } = setup(new Date(endsAt.getTime() + 30 * MIN));
    expect(await enterVideoRoom(asPro(professional, appointment.id), services)).toEqual({
      kind: "refused",
      reason: "ENDED",
    });
    // Le lien expire à la fermeture (ticket 021-b) : expiré ou inconnu, la réponse ne dit pas lequel.
    expect(await enterVideoRoom(asClient(token), services)).toEqual({
      kind: "refused",
      reason: "LINK_INVALID",
    });
  });

  it("séance de 3 h : on entre encore à la 3e heure et jusqu'à fin + 30 min", async () => {
    const professional = await createTestProfessional(db);
    const { token, startsAt } = await videoAppointment(professional, { durationMin: 180 });
    const late = setup(new Date(startsAt.getTime() + 205 * MIN));
    expect(await enterVideoRoom(asClient(token), late.services)).toMatchObject({ kind: "granted" });
  });

  it("CA1 : rendez-vous annulé ou sur place : refus", async () => {
    const professional = await createTestProfessional(db);
    const cancelled = await videoAppointment(professional);
    await db.appointment.update({
      where: { id: cancelled.appointment.id },
      data: { status: "CANCELLED", cancelledAt: new Date(), cancelledBy: "PROFESSIONAL" },
    });
    const { services } = setup(new Date(cancelled.startsAt.getTime()));
    expect(await enterVideoRoom(asClient(cancelled.token), services)).toEqual({
      kind: "refused",
      reason: "CANCELLED",
    });

    const inPerson = await videoAppointment(professional, { mode: "IN_PERSON" });
    const later = setup(new Date(inPerson.startsAt.getTime()));
    expect(await enterVideoRoom(asPro(professional, inPerson.appointment.id), later.services)).toEqual({
      kind: "refused",
      reason: "NOT_VIDEO",
    });
  });

  it("CA1 : lien inconnu, mal formé ou d'un autre usage (MANAGE) : LINK_INVALID", async () => {
    const professional = await createTestProfessional(db);
    const { appointment, startsAt } = await videoAppointment(professional);
    const manage = await createAccessLinkForJob(db, appointment.id, "MANAGE");
    const { services, video } = setup(new Date(startsAt.getTime()));
    for (const token of ["AAAAAAAAAAAAAAAAAAAAAA", "pas un jeton !", manage.token]) {
      expect(await enterVideoRoom(asClient(token), services)).toEqual({
        kind: "refused",
        reason: "LINK_INVALID",
      });
    }
    expect(video.issuedTokens).toHaveLength(0);
  });

  it("CA5 : le professionnel A ne peut pas entrer dans la salle d'un rendez-vous de B", async () => {
    const professionalA = await createTestProfessional(db);
    const professionalB = await createTestProfessional(db);
    const { appointment, startsAt } = await videoAppointment(professionalB);
    const { services, video } = setup(new Date(startsAt.getTime()));

    expect(await enterVideoRoom(asPro(professionalA, appointment.id), services)).toEqual({
      kind: "refused",
      reason: "NOT_FOUND",
    });
    expect(await enterVideoRoom(asPro(professionalA, "pas-un-uuid"), services)).toEqual({
      kind: "refused",
      reason: "NOT_FOUND",
    });
    expect(video.issuedTokens).toHaveLength(0);
    expect(
      (await db.appointment.findUniqueOrThrow({ where: { id: appointment.id } })).videoRoomName,
    ).toBeNull();
  });

  it("compte du professionnel en cours de suppression : plus personne n'entre", async () => {
    const professional = await createTestProfessional(db);
    const { appointment, token, startsAt } = await videoAppointment(professional);
    await db.professional.update({
      where: { id: professional.id },
      data: { deletionRequestedAt: new Date() },
    });
    const { services } = setup(new Date(startsAt.getTime()));
    expect(await enterVideoRoom(asClient(token), services)).toEqual({
      kind: "refused",
      reason: "LINK_INVALID",
    });
    expect(await enterVideoRoom(asPro(professional, appointment.id), services)).toEqual({
      kind: "refused",
      reason: "NOT_FOUND",
    });
  });

  it("LiveKit injoignable : VIDEO_UNAVAILABLE, sans salle gardée ; l'essai suivant réussit", async () => {
    const professional = await createTestProfessional(db);
    const { appointment, token, startsAt } = await videoAppointment(professional);
    const video = new FakeVideoService({ log: () => {} });
    const { services } = setup(new Date(startsAt.getTime()), video);
    video.failNextCallWith("UNAVAILABLE");
    const warnings: unknown[] = [];
    const quiet = { ...services, log: (...args: unknown[]) => void warnings.push(args) };

    expect(await enterVideoRoom(asClient(token), quiet)).toEqual({
      kind: "refused",
      reason: "VIDEO_UNAVAILABLE",
    });
    expect(
      (await db.appointment.findUniqueOrThrow({ where: { id: appointment.id } })).videoRoomName,
    ).toBeNull();
    expect(JSON.stringify(warnings)).not.toContain(token);
    expect(await enterVideoRoom(asClient(token), quiet)).toMatchObject({ kind: "granted" });
  });

  it("LiveKit injoignable une fois la salle créée (liste des présents) : VIDEO_UNAVAILABLE", async () => {
    const professional = await createTestProfessional(db);
    const { token, startsAt } = await videoAppointment(professional);
    const video = new FakeVideoService({ log: () => {} });
    const { services } = setup(new Date(startsAt.getTime()), video);
    await enterVideoRoom(asClient(token), services);
    video.failNextCallWith("UNAVAILABLE");
    const quiet = { ...services, log: () => {} };
    expect(await enterVideoRoom(asClient(token), quiet)).toEqual({
      kind: "refused",
      reason: "VIDEO_UNAVAILABLE",
    });
  });

  it("CA6 : limitation de débit par rendez-vous (30 par quart d'heure) puis par adresse IP", async () => {
    const professional = await createTestProfessional(db);
    const { token, startsAt } = await videoAppointment(professional);
    const { services } = setup(new Date(startsAt.getTime()));
    const limit = VIDEO_ENTRY_RATE_LIMITS.perSubject.limit;
    for (let attempt = 0; attempt < limit; attempt += 1) {
      expect(await enterVideoRoom(asClient(token), services)).toMatchObject({ kind: "granted" });
    }
    const refused = await enterVideoRoom(asClient(token), services);
    expect(refused).toMatchObject({ kind: "refused", reason: "RATE_LIMITED" });
    expect((refused as { retryAfterMs: number }).retryAfterMs).toBeGreaterThan(0);

    const sameIp = ip();
    const ipLimit = VIDEO_ENTRY_RATE_LIMITS.perIp.limit;
    for (let attempt = 0; attempt < ipLimit; attempt += 1) {
      await enterVideoRoom({ ...asClient("AAAAAAAAAAAAAAAAAAAAAA"), ip: sameIp }, services);
    }
    expect(
      await enterVideoRoom({ ...asClient("AAAAAAAAAAAAAAAAAAAAAA"), ip: sameIp }, services),
    ).toMatchObject({
      reason: "RATE_LIMITED",
    });
  });
});

describe("réservations fermées après coup (ticket 059-e, CA6 et CA10)", () => {
  it("suspendu et passé « Sans visio » : client et professionnel entrent, sans que l'abonnement soit lu", async () => {
    const professional = await createTestProfessional(db);
    const { appointment, token, startsAt } = await videoAppointment(professional);
    await suspendTestProfessional(db, professional.id);
    await db.subscriptionEntry.create({ data: testPaymentData(professional.id, { plan: "WITHOUT_VIDEO" }) });
    const { services } = setup(new Date(startsAt.getTime() + MIN));
    await withoutSubscriptionTables(db, async () => {
      expect((await enterVideoRoom(asClient(token), services)).kind).toBe("granted");
      expect((await enterVideoRoom(asPro(professional, appointment.id), services)).kind).toBe("granted");
    });
  });
});
