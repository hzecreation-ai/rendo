import { randomUUID } from "node:crypto";
import { type DbClient, type Professional, createDbClient } from "@rdv/db";
import {
  createMigratedTestDatabase,
  createTestProfessional,
  dropTestDatabase,
  testAppointmentData,
  unreachableDatabaseUrl,
} from "@rdv/db/testing";
import { signLiveKitWebhookBody } from "@rdv/integrations";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { handleLiveKitWebhook } from "./livekit-webhook-handler";

// Ticket 022-b, CA4 : webhook LiveKit → minutes-participant par professionnel (base réelle, faux webhooks signés).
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

// Clés fictives, sans valeur secrète.
const CREDENTIALS = { apiKey: "cle-de-test", apiSecret: "secret-de-test-assez-long-pour-hs256" };
const T0 = Date.UTC(2027, 1, 3, 15, 0, 0);
const MIN = 60_000;

let slot = 0;

/** Rendez-vous en visio avec sa salle déjà créée. */
async function appointmentWithRoom(professional: Professional) {
  slot += 1;
  const client = await db.client.create({
    data: {
      professionalId: professional.id,
      displayName: "Client",
      phoneE164: `+2127${String(slot).padStart(8, "0")}`,
    },
  });
  const roomName = `rdv-${randomUUID()}`;
  const appointment = await db.appointment.create({
    data: {
      ...testAppointmentData(professional.id, client.id, new Date(T0 + slot * 24 * 60 * MIN)),
      videoRoomName: roomName,
    },
  });
  return { appointment, roomName };
}

function participantBody(input: {
  event: "participant_joined" | "participant_left";
  roomName: string;
  identity: string;
  joinedAtMs: number;
  createdAtMs: number;
  id?: string;
}): string {
  return JSON.stringify({
    event: input.event,
    room: { sid: "RM_test", name: input.roomName, maxParticipants: 2 },
    participant: {
      sid: `PA_${randomUUID()}`,
      identity: input.identity,
      name: "Nom affiché",
      joinedAt: String(Math.floor(input.joinedAtMs / 1000)),
      joinedAtMs: String(input.joinedAtMs),
    },
    id: input.id ?? `EV_${randomUUID()}`,
    createdAt: String(Math.floor(input.createdAtMs / 1000)),
  });
}

const logs: unknown[] = [];
const deps = () => ({ db, credentials: CREDENTIALS, log: (...args: unknown[]) => void logs.push(args) });

async function deliver(body: string, signature?: string | null) {
  const header = signature === undefined ? await signLiveKitWebhookBody(body, CREDENTIALS) : signature;
  return handleLiveKitWebhook(body, header, deps());
}

async function minutesOf(professionalId: string) {
  return db.usageEvent.findMany({
    where: { professionalId, kind: "VIDEO_PARTICIPANT_MINUTES" },
    orderBy: { occurredAt: "asc" },
    select: { quantity: true, refId: true, occurredAt: true },
  });
}

describe("webhook LiveKit (ticket 022-b, CA4)", () => {
  it("la sortie d'une personne compte ses minutes pour le professionnel du rendez-vous ; l'entrée ne compte rien", async () => {
    const professional = await createTestProfessional(db);
    const other = await createTestProfessional(db);
    const { appointment, roomName } = await appointmentWithRoom(professional);
    await appointmentWithRoom(other);

    const joined = participantBody({
      event: "participant_joined",
      roomName,
      identity: "client",
      joinedAtMs: T0,
      createdAtMs: T0,
    });
    expect(await deliver(joined)).toEqual({ status: 200, outcome: "NOTHING_TO_COUNT" });
    const left = participantBody({
      event: "participant_left",
      roomName,
      identity: "client",
      joinedAtMs: T0,
      createdAtMs: T0 + 44 * MIN + 10_000,
    });
    expect(await deliver(left)).toEqual({ status: 200, outcome: "RECORDED" });

    expect(await minutesOf(professional.id)).toEqual([
      { quantity: 45, refId: appointment.id, occurredAt: new Date(T0 + 44 * MIN + 10_000) },
    ]);
    expect(await minutesOf(other.id)).toEqual([]);
  });

  it("webhook reçu deux fois (même à la fois) : compté une seule fois", async () => {
    const professional = await createTestProfessional(db);
    const { roomName } = await appointmentWithRoom(professional);
    const body = participantBody({
      event: "participant_left",
      roomName,
      identity: "professional",
      joinedAtMs: T0,
      createdAtMs: T0 + 30 * MIN,
    });

    const outcomes = await Promise.all([deliver(body), deliver(body)]);
    expect(outcomes.map((outcome) => outcome.status)).toEqual([200, 200]);
    expect(outcomes.map((outcome) => ("outcome" in outcome ? outcome.outcome : null)).sort()).toEqual([
      "DUPLICATE",
      "RECORDED",
    ]);
    expect(await deliver(body)).toEqual({ status: 200, outcome: "DUPLICATE" });
    expect(await minutesOf(professional.id)).toHaveLength(1);
  });

  it("séance de 3 h avec déconnexions et reconnexions répétées : chaque présence comptée, total cohérent", async () => {
    const professional = await createTestProfessional(db);
    const { roomName } = await appointmentWithRoom(professional);
    // Le client entre et sort quatre fois ; le professionnel reste les 3 heures.
    const clientPresences = [
      [0, 40],
      [41, 90],
      [90.5, 150],
      [151, 180],
    ];
    for (const [from, to] of clientPresences) {
      const body = participantBody({
        event: "participant_left",
        roomName,
        identity: "client",
        joinedAtMs: T0 + from! * MIN,
        createdAtMs: T0 + to! * MIN,
      });
      expect(await deliver(body)).toMatchObject({ status: 200, outcome: "RECORDED" });
    }
    await deliver(
      participantBody({
        event: "participant_left",
        roomName,
        identity: "professional",
        joinedAtMs: T0,
        createdAtMs: T0 + 180 * MIN,
      }),
    );
    const quantities = (await minutesOf(professional.id)).map((row) => row.quantity);
    expect(quantities).toEqual([40, 49, 60, 29, 180]);
  });

  it("fermeture de la salle et autres événements : notés sans rien compter", async () => {
    const professional = await createTestProfessional(db);
    const { roomName } = await appointmentWithRoom(professional);
    const finished = JSON.stringify({
      event: "room_finished",
      room: { sid: "RM_test", name: roomName },
      id: `EV_${randomUUID()}`,
      createdAt: String(Math.floor(T0 / 1000)),
    });
    expect(await deliver(finished)).toEqual({ status: 200, outcome: "NOTHING_TO_COUNT" });
    const started = JSON.stringify({
      event: "room_started",
      room: { sid: "RM_test", name: roomName },
      id: `EV_${randomUUID()}`,
      createdAt: String(Math.floor(T0 / 1000)),
    });
    expect(await deliver(started)).toEqual({ status: 200, outcome: "NOTHING_TO_COUNT" });
    expect(await minutesOf(professional.id)).toEqual([]);
  });

  it("salle inconnue (rendez-vous supprimé) : noté, rien compté, réponse 200", async () => {
    const body = participantBody({
      event: "participant_left",
      roomName: `rdv-${randomUUID()}`,
      identity: "client",
      joinedAtMs: T0,
      createdAtMs: T0 + 10 * MIN,
    });
    expect(await deliver(body)).toEqual({ status: 200, outcome: "UNKNOWN_ROOM" });
    expect(await deliver(body)).toEqual({ status: 200, outcome: "DUPLICATE" });
  });

  it("signature absente, fausse ou d'un autre corps : 401, rien noté ; corps illisible : 400", async () => {
    const professional = await createTestProfessional(db);
    const { roomName } = await appointmentWithRoom(professional);
    const id = `EV_${randomUUID()}`;
    const body = participantBody({
      event: "participant_left",
      roomName,
      identity: "client",
      joinedAtMs: T0,
      createdAtMs: T0 + 10 * MIN,
      id,
    });
    expect(await deliver(body, null)).toEqual({ status: 401 });
    const forged = await signLiveKitWebhookBody(body, {
      ...CREDENTIALS,
      apiSecret: "un-autre-secret-assez-long-xx",
    });
    expect(await deliver(body, forged)).toEqual({ status: 401 });
    const otherBody = await signLiveKitWebhookBody("{}", CREDENTIALS);
    expect(await deliver(body, otherBody)).toEqual({ status: 401 });
    expect(await deliver("pas du json")).toEqual({ status: 400 });
    expect(await db.processedWebhook.count({ where: { externalId: id } })).toBe(0);
    expect(await minutesOf(professional.id)).toEqual([]);
  });

  it("sans clés de vérification (LiveKit pas branché) : tout est refusé", async () => {
    const body = participantBody({
      event: "participant_left",
      roomName: "rdv-x",
      identity: "client",
      joinedAtMs: T0,
      createdAtMs: T0 + MIN,
    });
    const header = await signLiveKitWebhookBody(body, CREDENTIALS);
    const result = await handleLiveKitWebhook(body, header, {
      ...deps(),
      credentials: { apiKey: "", apiSecret: "" },
    });
    expect(result).toEqual({ status: 401 });
  });

  it("base injoignable : 500 (LiveKit renverra l'événement)", async () => {
    const broken = createDbClient(unreachableDatabaseUrl);
    try {
      const body = participantBody({
        event: "participant_left",
        roomName: "rdv-x",
        identity: "client",
        joinedAtMs: T0,
        createdAtMs: T0 + MIN,
      });
      const header = await signLiveKitWebhookBody(body, CREDENTIALS);
      expect(await handleLiveKitWebhook(body, header, { ...deps(), db: broken })).toEqual({ status: 500 });
    } finally {
      await broken.$disconnect();
    }
  }, 30_000);
});
