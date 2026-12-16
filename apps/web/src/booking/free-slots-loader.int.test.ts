import { createDbClient, type DbClient } from "@rdv/db";
import {
  createMigratedTestDatabase,
  createTestProfessional,
  dropTestDatabase,
  testAppointmentData,
} from "@rdv/db/testing";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { loadFreeSlots } from "./free-slots-loader";

// Ticket 014, CA2 : les créneaux de C1 sont calculés sur le serveur, à partir des plages et des rendez-vous en base.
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

// Mardi 15 décembre 2026, 8 h au Maroc.
const NOW = new Date("2026-12-15T08:00:00Z");

describe("loadFreeSlots", () => {
  it("plages du professionnel, moins ses rendez-vous non annulés ; ceux d'un autre professionnel ne comptent pas", async () => {
    const professional = await createTestProfessional(db);
    const other = await createTestProfessional(db);
    // Mercredi 9 h – 12 h en visio, durée par défaut 60 min.
    await db.weeklyAvailability.create({
      data: {
        professionalId: professional.id,
        weekday: 3,
        startLocal: "09:00",
        endLocal: "12:00",
        mode: "VIDEO",
      },
    });
    const client = await db.client.create({
      data: { professionalId: professional.id, displayName: "Client", phoneE164: "+212600000901" },
    });
    const otherClient = await db.client.create({
      data: { professionalId: other.id, displayName: "Client", phoneE164: "+212600000902" },
    });
    await db.appointment.create({
      data: testAppointmentData(professional.id, client.id, new Date("2026-12-16T10:00:00Z")),
    });
    await db.appointment.create({
      data: {
        ...testAppointmentData(professional.id, client.id, new Date("2026-12-16T11:00:00Z")),
        status: "CANCELLED",
        cancelledAt: NOW,
        cancelledBy: "CLIENT",
      },
    });
    await db.appointment.create({
      data: testAppointmentData(other.id, otherClient.id, new Date("2026-12-16T09:00:00Z")),
    });

    const slots = await loadFreeSlots(db, professional, NOW);
    const firstDay = slots.filter((slot) => slot.startsAt.toISOString().startsWith("2026-12-16"));
    expect(firstDay.map((slot) => [slot.startsAt.toISOString(), slot.mode])).toEqual([
      ["2026-12-16T09:00:00.000Z", "VIDEO"],
      ["2026-12-16T11:00:00.000Z", "VIDEO"],
    ]);
    // Cinq mercredis dans les 30 jours (16, 23, 30 décembre, 6 et 13 janvier).
    expect(slots).toHaveLength(2 + 4 * 3);
  });

  it("professionnel sans plage : aucun créneau", async () => {
    const professional = await createTestProfessional(db);
    expect(await loadFreeSlots(db, professional, NOW)).toEqual([]);
  });
});
