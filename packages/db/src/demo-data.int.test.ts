import { afterAll, describe, expect, inject, it } from "vitest";
import { createDbClient } from "./client";
import { DEMO_PROFESSIONALS, seedDemoData } from "./demo-data";
import { createTestProfessional } from "./testing";

// Jeu de démonstration (ticket 002, CA8).
const db = createDbClient(inject("migratedDatabaseUrl"));

afterAll(async () => {
  await db.$disconnect();
});

const demoSlugs = DEMO_PROFESSIONALS.map((pro) => pro.slug);

describe("seedDemoData", () => {
  it("crée trois professionnels fictifs, un par thème, avec plages en visio et sur place, clients et rendez-vous", async () => {
    const now = new Date("2026-12-14T12:00:00Z");
    await seedDemoData(db, now);

    const professionals = await db.professional.findMany({
      where: { slug: { in: demoSlugs } },
      include: { weeklyAvailabilities: true, clients: true, appointments: true, user: true },
    });
    expect(professionals).toHaveLength(3);
    expect(professionals.map((pro) => pro.theme).sort()).toEqual(["CLAY", "INK", "NIGHT_SAFFRON"]);

    for (const pro of professionals) {
      expect(pro.user.email).toMatch(/@example\.com$/);
      // Numéro déclaré, jamais prouvé (ADR 005, complément 2, point 9).
      expect(pro.declaredPhoneE164).toMatch(/^\+21260000000[123]$/);
      expect(pro.user.phoneNumber).toBeNull();
      expect(pro.weeklyAvailabilities.length).toBeGreaterThan(0);
      expect(pro.clients.length).toBeGreaterThan(0);
      expect(pro.appointments.some((appointment) => appointment.startsAt < now)).toBe(true);
      expect(pro.appointments.some((appointment) => appointment.startsAt > now)).toBe(true);
    }
    const modes = professionals.flatMap((pro) =>
      pro.weeklyAvailabilities.map((availability) => availability.mode),
    );
    expect(new Set(modes)).toEqual(new Set(["VIDEO", "IN_PERSON"]));
    // Chaque professionnel reçoit dans les deux modes.
    for (const pro of professionals) {
      expect(new Set(pro.weeklyAvailabilities.map((availability) => availability.mode)).size).toBe(2);
    }
  });

  it("chaque rendez-vous tombe dans une plage du professionnel, avec le mode de cette plage", async () => {
    await seedDemoData(db, new Date("2026-12-14T12:00:00Z"));
    const professionals = await db.professional.findMany({
      where: { slug: { in: demoSlugs } },
      include: { weeklyAvailabilities: true, appointments: true },
    });
    for (const pro of professionals) {
      for (const appointment of pro.appointments) {
        // Casablanca est à UTC+0 : l'heure locale est l'heure UTC.
        const time = appointment.startsAt.toISOString().slice(11, 16);
        const end = appointment.endsAt.toISOString().slice(11, 16);
        const slot = pro.weeklyAvailabilities.find(
          (availability) =>
            availability.weekday === appointment.startsAt.getUTCDay() &&
            availability.startLocal <= time &&
            end <= availability.endLocal,
        );
        expect(slot, `${pro.slug} ${appointment.startsAt.toISOString()}`).toBeDefined();
        expect(appointment.mode).toBe(slot?.mode);
      }
    }
  });

  it("peut être relancé : remet le jeu à neuf sans doublon ni toucher aux autres données", async () => {
    const other = await createTestProfessional(db);
    await seedDemoData(db);
    await seedDemoData(db);
    expect(await db.professional.count({ where: { slug: { in: demoSlugs } } })).toBe(3);
    expect(await db.professional.findUnique({ where: { id: other.id } })).not.toBeNull();
  });
});
