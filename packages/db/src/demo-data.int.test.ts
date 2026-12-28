import { randomUUID } from "node:crypto";
import { getMonthPeriods, sortClientActivities } from "@rdv/domain";
import { afterAll, describe, expect, inject, it } from "vitest";
import { createDbClient } from "./client";
import { DEMO_PROFESSIONALS, seedDemoData } from "./demo-data";
import { forProfessional, type ProfessionalScope } from "./professional-scope";
import {
  createTestProfessional,
  testExtensionData,
  testPaymentData,
  testVideoActivationData,
} from "./testing";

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

  it("ticket 059-b, CA6 : ne laisse aucune ligne d'abonnement ni de journal orpheline ; celles des autres restent", async () => {
    await seedDemoData(db);
    const demo = await db.professional.findUniqueOrThrow({ where: { slug: "demo-salma" } });
    const other = await createTestProfessional(db);
    const actorUserId = randomUUID();
    for (const professionalId of [demo.id, other.id]) {
      await db.subscriptionEntry.createMany({
        data: [
          testPaymentData(professionalId, { note: "Note" }),
          testPaymentData(professionalId, { voidedAt: new Date(), voidReason: "Erreur" }),
          testExtensionData(professionalId),
          testVideoActivationData(professionalId),
        ],
      });
      await db.subscriptionSuspension.create({ data: { professionalId, reason: "Motif" } });
      await db.subscriptionNotice.create({
        data: { professionalId, kind: "OPENED", eventKey: "2030-01-01" },
      });
      await db.adminAction.create({ data: { kind: "SUSPENDED", actorUserId, professionalId } });
    }

    await seedDemoData(db);

    // D'autres fichiers de tests écrivent dans la même base : on compte les lignes de ce test par professionnel.
    expect(await db.adminAction.findMany({ where: { actorUserId } })).toMatchObject([
      { professionalId: other.id },
    ]);
    for (const [professionalId, expected] of [
      [demo.id, 0],
      [other.id, 1],
    ] as const) {
      expect(await db.subscriptionEntry.count({ where: { professionalId } })).toBe(4 * expected);
      expect(await db.subscriptionSuspension.count({ where: { professionalId } })).toBe(expected);
      expect(await db.subscriptionNotice.count({ where: { professionalId } })).toBe(expected);
    }
  });
});

const CASABLANCA = "Africa/Casablanca";

// Ticket 019 (CA2, CA6, CA7) : nombres des écrans P7 et P8 comparés à un comptage fait à la main.
describe("jeu de démonstration : nombres de P7 et P8 (comptages faits à la main)", () => {
  // Lundi 14 décembre 2026, 12 h. Demain = mardi 15. Rendez-vous de Salma Idrissi (demo-salma), d'après
  // `demo-data.ts` : Omar lundi 7 décembre 9 h (confirmé, passé) et lundi 21 décembre 9 h (confirmé) ; Ilyas
  // lundi 21 décembre 14 h (réservé) et samedi 19 décembre 10 h (annulé par le client) ; Léa mercredi 16 décembre
  // 18 h (réservé).
  const now = new Date("2026-12-14T12:00:00Z");

  /** Remet le jeu à neuf pour `now`, puis lit avec la couche d'accès de Salma Idrissi. */
  async function withSalma<T>(read: (scope: ProfessionalScope) => Promise<T>): Promise<T> {
    await seedDemoData(db, now);
    const pro = await db.professional.findUniqueOrThrow({ where: { slug: "demo-salma" } });
    return read(forProfessional(db, pro.id));
  }

  it("P7 : ce mois-ci 4 dont 3 à venir et 1 annulé, le mois dernier 0, depuis le début 4", async () => {
    const totals = await withSalma((scope) =>
      scope.countAppointmentTotals(getMonthPeriods(now, CASABLANCA), now),
    );
    expect(totals).toEqual({
      thisMonth: { count: 4, upcoming: 3, cancelled: 1 },
      lastMonth: { count: 0, upcoming: 0, cancelled: 0 },
      allTime: { count: 4, upcoming: 3, cancelled: 1 },
    });
  });

  it("P7 : Léa (mercredi), Omar (lundi 9 h), Ilyas (lundi 14 h) avec leurs nombres", async () => {
    const clients = sortClientActivities(await withSalma((scope) => scope.listClientActivities(now)));
    expect(
      clients.map(({ displayName, activeCount, cancelledCount, nextStartsAt, lastStartedAt }) => ({
        displayName,
        activeCount,
        cancelledCount,
        next: nextStartsAt?.toISOString() ?? null,
        last: lastStartedAt?.toISOString() ?? null,
      })),
    ).toEqual([
      {
        displayName: "Léa Martin",
        activeCount: 1,
        cancelledCount: 0,
        next: "2026-12-16T18:00:00.000Z",
        last: null,
      },
      {
        displayName: "Omar Benjelloun",
        activeCount: 2,
        cancelledCount: 0,
        next: "2026-12-21T09:00:00.000Z",
        last: "2026-12-07T09:00:00.000Z",
      },
      {
        displayName: "Ilyas Chraibi",
        activeCount: 1,
        cancelledCount: 1,
        next: "2026-12-21T14:00:00.000Z",
        last: null,
      },
    ]);
  });

  it("P8 : Omar a 1 à venir, 1 passé, 0 annulé ; Ilyas 1 à venir, 0 passé, 1 annulé (dans l'historique)", async () => {
    const read = await withSalma(async (scope) => {
      const clients = await scope.listClientActivities(now);
      const omar = clients.find((client) => client.displayName === "Omar Benjelloun")!;
      const ilyas = clients.find((client) => client.displayName === "Ilyas Chraibi")!;
      return {
        omar: await scope.countClientAppointments(omar.id, now),
        ilyas: await scope.countClientAppointments(ilyas.id, now),
        ilyasUpcoming: (await scope.listClientUpcomingAppointments(ilyas.id, now)).map((a) => a.status),
        ilyasHistory: (await scope.listClientHistory(ilyas.id, now, 20)).map((a) => a.status),
      };
    });
    expect(read).toEqual({
      omar: { upcoming: 1, past: 1, cancelled: 0 },
      ilyas: { upcoming: 1, past: 0, cancelled: 1 },
      // L'annulé à venir n'est pas dans « À venir » mais dans l'historique.
      ilyasUpcoming: ["BOOKED"],
      ilyasHistory: ["CANCELLED"],
    });
  });
});
