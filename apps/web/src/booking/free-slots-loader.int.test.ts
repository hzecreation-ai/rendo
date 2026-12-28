import { createDbClient, type DbClient } from "@rdv/db";
import {
  SUBSCRIPTION_NOT_OPEN,
  SUBSCRIPTION_OPEN,
  createMigratedTestDatabase,
  createTestProfessional,
  dropTestDatabase,
  suspendTestProfessional,
  testAppointmentData,
  testPaymentData,
} from "@rdv/db/testing";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { checkSlotAt, loadFreeSlots } from "./free-slots-loader";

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

    const { slots } = await loadFreeSlots(db, professional, SUBSCRIPTION_NOT_OPEN, NOW);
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
    expect(await loadFreeSlots(db, professional, SUBSCRIPTION_NOT_OPEN, NOW)).toEqual({
      slots: [],
      isBookingClosed: false,
    });
  });
});

describe("réservations fermées (ticket 059-e, CA5 et CA9)", () => {
  /** Plages du mercredi ; profil du 5 janvier 2027 (essai jusqu'au 4 février, suspendu le 12 à 0 h). */
  async function professionalWith(modes: readonly ("VIDEO" | "IN_PERSON")[]) {
    const { id } = await createTestProfessional(db);
    await db.weeklyAvailability.createMany({
      data: modes.map((mode) => ({
        professionalId: id,
        weekday: 3,
        startLocal: mode === "VIDEO" ? "09:00" : "14:00",
        endLocal: mode === "VIDEO" ? "11:00" : "16:00",
        mode,
      })),
    });
    return db.professional.update({ where: { id }, data: { createdAt: new Date("2027-01-05T12:00:00Z") } });
  }

  /** « Sans visio » du 5 février au 4 mars 2027. */
  const payWithoutVideo = (professionalId: string) =>
    db.subscriptionEntry.create({
      data: testPaymentData(professionalId, {
        plan: "WITHOUT_VIDEO",
        receivedOn: new Date("2027-01-20T00:00:00Z"),
        recordedAt: new Date("2027-01-20T12:00:00Z"),
      }),
    });

  const LAST_TRIAL_DAY = new Date("2027-02-04T23:59:59Z");
  const FIRST_DAY_WITHOUT_VIDEO = new Date("2027-02-05T00:00:00Z");
  /** Mercredi 10 février 2027, 9 h (visio) et 14 h (sur place). */
  const VIDEO_SLOT = new Date("2027-02-10T09:00:00Z");
  const IN_PERSON_SLOT = new Date("2027-02-10T14:00:00Z");

  it("impayé : créneaux jusqu'au dernier jour de grâce, plus aucun le lendemain à 0 h", async () => {
    const professional = await professionalWith(["VIDEO", "IN_PERSON"]);
    const before = await loadFreeSlots(db, professional, SUBSCRIPTION_OPEN, new Date("2027-02-11T23:59:59Z"));
    expect(before.isBookingClosed).toBe(false);
    expect(before.slots.length).toBeGreaterThan(0);
    expect(
      await loadFreeSlots(db, professional, SUBSCRIPTION_OPEN, new Date("2027-02-12T00:00:00Z")),
    ).toEqual({ slots: [], isBookingClosed: true });
  });

  it("suspendu à la main : aucun créneau ; une heure déjà prise n'est pas dite « prise »", async () => {
    const professional = await professionalWith(["VIDEO"]);
    const client = await db.client.create({
      data: { professionalId: professional.id, displayName: "Client", phoneE164: "+212600000903" },
    });
    await db.appointment.create({ data: testAppointmentData(professional.id, client.id, VIDEO_SLOT) });
    const check = () => checkSlotAt(db, professional, VIDEO_SLOT, SUBSCRIPTION_NOT_OPEN, LAST_TRIAL_DAY);
    expect(await check()).toEqual({ status: "TAKEN" });
    await suspendTestProfessional(db, professional.id);
    expect(await check()).toEqual({ status: "UNAVAILABLE" });
    expect(await loadFreeSlots(db, professional, SUBSCRIPTION_NOT_OPEN, LAST_TRIAL_DAY)).toEqual({
      slots: [],
      isBookingClosed: true,
    });
  });

  it("sans visio : seules les plages sur place restent, sans que les plages en visio soient touchées", async () => {
    const professional = await professionalWith(["VIDEO", "IN_PERSON"]);
    await payWithoutVideo(professional.id);
    const modesAt = async (now: Date) => {
      const { slots, isBookingClosed } = await loadFreeSlots(db, professional, SUBSCRIPTION_OPEN, now);
      return { modes: [...new Set(slots.map(({ mode }) => mode))].sort(), isBookingClosed };
    };
    expect(await modesAt(LAST_TRIAL_DAY)).toEqual({ modes: ["IN_PERSON", "VIDEO"], isBookingClosed: false });
    expect(await modesAt(FIRST_DAY_WITHOUT_VIDEO)).toEqual({ modes: ["IN_PERSON"], isBookingClosed: false });
    const statusOf = async (startsAt: Date) =>
      (await checkSlotAt(db, professional, startsAt, SUBSCRIPTION_OPEN, FIRST_DAY_WITHOUT_VIDEO)).status;
    expect(await statusOf(VIDEO_SLOT)).toBe("UNAVAILABLE");
    expect(await statusOf(IN_PERSON_SLOT)).toBe("FREE");
    expect(await db.weeklyAvailability.count({ where: { professionalId: professional.id } })).toBe(2);
  });

  it("sans visio et aucune plage sur place : fermé, et non « aucun créneau libre »", async () => {
    const professional = await professionalWith(["VIDEO"]);
    await payWithoutVideo(professional.id);
    expect((await loadFreeSlots(db, professional, SUBSCRIPTION_OPEN, LAST_TRIAL_DAY)).isBookingClosed).toBe(
      false,
    );
    expect(await loadFreeSlots(db, professional, SUBSCRIPTION_OPEN, FIRST_DAY_WITHOUT_VIDEO)).toEqual({
      slots: [],
      isBookingClosed: true,
    });
  });
});
