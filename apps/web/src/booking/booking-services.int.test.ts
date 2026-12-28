import { randomUUID } from "node:crypto";
import {
  createDbClient,
  type DbClient,
  forProfessional,
  type Professional,
  type SubscriptionOpening,
} from "@rdv/db";
import {
  SUBSCRIPTION_NOT_OPEN,
  createMigratedTestDatabase,
  createTestProfessional,
  dropTestDatabase,
  suspendTestProfessional,
  testPaymentData,
  uniquePhone,
} from "@rdv/db/testing";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { type BookingRequest, type BookingServices, runBooking } from "./booking-flow";
import { createBookingServices } from "./booking-services";
import { checkSlotAt } from "./free-slots-loader";
import { consumeRateLimit } from "../server/rate-limit";

// Ticket 015 : envoi de C2 de bout en bout côté serveur (parcours, base, limitation de débit), sans navigateur.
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

const DAY_MS = 24 * 60 * 60 * 1000;

/** Professionnel avec une plage chaque jour de 9 h à 12 h (visio) ; créneau de 9 h dans trois jours. */
async function bookableProfessional(): Promise<{ professional: Professional; startsAt: Date }> {
  const professional = await createTestProfessional(db);
  await db.weeklyAvailability.createMany({
    data: [0, 1, 2, 3, 4, 5, 6].map((weekday) => ({
      professionalId: professional.id,
      weekday,
      startLocal: "09:00",
      endLocal: "12:00",
      mode: "VIDEO" as const,
    })),
  });
  const day = new Date(Date.now() + 3 * DAY_MS).toISOString().slice(0, 10);
  return { professional, startsAt: new Date(`${day}T09:00:00Z`) };
}

let requests = 0;

/** Demande de réservation ; numéro et adresse IP différents à chaque appel (limites de débit). */
function request(professional: Professional, startsAt: Date, overrides: Partial<BookingRequest> = {}) {
  return {
    values: { name: "Salma", phone: uniquePhone() },
    startsAt,
    mode: "VIDEO",
    bookingKey: randomUUID(),
    locale: "fr" as const,
    professionalId: professional.id,
    ip: `198.51.100.${(requests += 1)}`,
    ...overrides,
  };
}

function services(
  professional: Professional,
  subscriptionOpening: SubscriptionOpening = SUBSCRIPTION_NOT_OPEN,
) {
  return createBookingServices({ db, professional, subscriptionOpening, rateLimitHashKey: "cle-de-test" });
}

/** Promesse résolue à la demande, pour imposer l'ordre de deux envois. */
function signal() {
  let resolve!: () => void;
  const promise = new Promise<void>((done) => (resolve = done));
  return { promise, resolve };
}

describe("réservation par C2 (ticket 015)", () => {
  it("deux clients en même temps sur le même créneau : l'un réserve, l'autre revient à C1 avec « créneau pris » (CA2)", async () => {
    const { professional, startsAt } = await bookableProfessional();
    const outcomes = await Promise.all([
      runBooking(request(professional, startsAt), services(professional)),
      runBooking(request(professional, startsAt), services(professional)),
    ]);
    expect(outcomes.filter((outcome) => outcome.kind === "booked")).toHaveLength(1);
    expect(outcomes.filter((outcome) => outcome.kind === "backToSlots")).toEqual([
      { kind: "backToSlots", reason: "SLOT_TAKEN" },
    ]);
    expect(await forProfessional(db, professional.id).listAppointments()).toHaveLength(1);
  });

  // BUG-004 : deux insertions simultanées sur la contrainte d'exclusion pouvaient finir en interblocage (40P01) au
  // lieu de 23P01 ; le second client recevait alors « réservation non enregistrée ». Échouait surtout sur une machine
  // chargée. Corrigé par un verrou par professionnel et un rejeu borné dans `bookAppointment`.
  it("BUG-004 : vingt paires de réservations simultanées, toujours un « booked » et un « créneau pris »", async () => {
    for (let round = 0; round < 20; round += 1) {
      const { professional, startsAt } = await bookableProfessional();
      const outcomes = await Promise.all([
        runBooking(request(professional, startsAt), services(professional)),
        runBooking(request(professional, startsAt), services(professional)),
      ]);
      expect(
        outcomes.map((outcome) => (outcome.kind === "backToSlots" ? outcome.reason : outcome.kind)).sort(),
        `tour ${round + 1}`,
      ).toEqual(["SLOT_TAKEN", "booked"]);
      expect(await forProfessional(db, professional.id).listAppointments(), `tour ${round + 1}`).toHaveLength(
        1,
      );
    }
  }, 120_000);

  it("BUG-004 : vingt doubles appuis simultanés, toujours le même rendez-vous et un seul en base", async () => {
    for (let round = 0; round < 20; round += 1) {
      const { professional, startsAt } = await bookableProfessional();
      const same = request(professional, startsAt);
      const outcomes = await Promise.all([
        runBooking(same, services(professional)),
        runBooking(same, services(professional)),
      ]);
      const ids = outcomes.map((outcome) => (outcome.kind === "booked" ? outcome.appointmentId : null));
      expect(ids[0], `tour ${round + 1}`).not.toBeNull();
      expect(ids[1], `tour ${round + 1}`).toBe(ids[0]);
      expect(await forProfessional(db, professional.id).listAppointments(), `tour ${round + 1}`).toHaveLength(
        1,
      );
    }
  }, 120_000);

  // BUG-053 : l'ordre est imposé, car le hasard le produit trop rarement. Le second envoi cherche la clé avant que le
  // premier soit enregistré, puis vérifie le créneau après.
  it("BUG-053 : vingt-cinq doubles envois simultanés, le second vérifie le créneau pris par le premier : même confirmation", async () => {
    for (let round = 0; round < 25; round += 1) {
      const { professional, startsAt } = await bookableProfessional();
      const same = request(professional, startsAt);
      const keyRead = signal();
      const firstDone = signal();
      const real = services(professional);
      const notified: string[] = [];
      const onBooked = (appointmentId: string) => void notified.push(appointmentId);
      const first = runBooking(same, {
        ...real,
        onBooked,
        async book(booking) {
          await keyRead.promise;
          return real.book(booking);
        },
      }).finally(() => firstDone.resolve());
      const second = runBooking(same, {
        ...real,
        onBooked,
        async findByBookingKey(bookingKey) {
          const found = await real.findByBookingKey(bookingKey);
          keyRead.resolve();
          return found;
        },
        async checkSlot(slotStartsAt) {
          await firstDone.promise;
          const check = await real.checkSlot(slotStartsAt);
          expect(check.status).toBe("TAKEN");
          return check;
        },
      });
      const outcomes = await Promise.all([first, second]);
      expect(outcomes[0]?.kind, `tour ${round + 1}`).toBe("booked");
      expect(outcomes[1], `tour ${round + 1}`).toEqual(outcomes[0]);
      expect(notified, `tour ${round + 1}`).toHaveLength(1);
      expect(await forProfessional(db, professional.id).listAppointments()).toHaveLength(1);
    }
  }, 120_000);

  it("BUG-004 : quatre clients en même temps sur le même créneau, un seul réserve, les trois autres « créneau pris »", async () => {
    const { professional, startsAt } = await bookableProfessional();
    const outcomes = await Promise.all(
      [1, 2, 3, 4].map(() => runBooking(request(professional, startsAt), services(professional))),
    );
    expect(
      outcomes.map((outcome) => (outcome.kind === "backToSlots" ? outcome.reason : outcome.kind)).sort(),
    ).toEqual(["SLOT_TAKEN", "SLOT_TAKEN", "SLOT_TAKEN", "booked"]);
    expect(await forProfessional(db, professional.id).listAppointments()).toHaveLength(1);
  });

  it("le second client, après la réservation du premier : « créneau pris » aussi (et non « plus disponible »)", async () => {
    const { professional, startsAt } = await bookableProfessional();
    expect((await runBooking(request(professional, startsAt), services(professional))).kind).toBe("booked");
    expect(await runBooking(request(professional, startsAt), services(professional))).toEqual({
      kind: "backToSlots",
      reason: "SLOT_TAKEN",
    });
  });

  it("double appui (même formulaire envoyé deux fois en même temps, puis une troisième) : un seul rendez-vous (CA3)", async () => {
    const { professional, startsAt } = await bookableProfessional();
    const same = request(professional, startsAt);
    const outcomes = await Promise.all([
      runBooking(same, services(professional)),
      runBooking(same, services(professional)),
    ]);
    const again = await runBooking(same, services(professional));
    const ids = [...outcomes, again].map((outcome) =>
      outcome.kind === "booked" ? outcome.appointmentId : null,
    );
    expect(new Set(ids).size).toBe(1);
    expect(ids[0]).not.toBeNull();
    expect(await forProfessional(db, professional.id).listAppointments()).toHaveLength(1);
  });

  it("client qui revient sans compte : même fiche, son historique chez ce professionnel (CA4)", async () => {
    const { professional, startsAt } = await bookableProfessional();
    const phone = "+212612340001";
    await runBooking(
      request(professional, startsAt, { values: { name: "Yasmine", phone } }),
      services(professional),
    );
    await runBooking(
      request(professional, new Date(startsAt.getTime() + 2 * 60 * 60 * 1000), {
        values: { name: "Adam", phone: "06 12 34 00 01" },
      }),
      services(professional),
    );
    const scope = forProfessional(db, professional.id);
    const [client, ...others] = await scope.listClients();
    expect(others).toEqual([]);
    expect(client?.displayName).toBe("Yasmine");
    expect((await scope.listClientAppointments(client!.id)).map((a) => a.bookedName)).toEqual([
      "Yasmine",
      "Adam",
    ]);
  });

  it("créneau trop proche (moins de 4 h) ou hors des plages : « plus disponible » ; plage changée de mode aussi", async () => {
    const { professional, startsAt } = await bookableProfessional();
    const soon = new Date(Date.now() + 60 * 60 * 1000);
    soon.setUTCMinutes(0, 0, 0);
    expect(await runBooking(request(professional, soon), services(professional))).toEqual({
      kind: "backToSlots",
      reason: "SLOT_UNAVAILABLE",
    });
    expect(
      await runBooking(
        request(professional, new Date(startsAt.getTime() + 6 * 3_600_000)),
        services(professional),
      ),
    ).toEqual({ kind: "backToSlots", reason: "SLOT_UNAVAILABLE" });
    await db.weeklyAvailability.updateMany({
      where: { professionalId: professional.id },
      data: { mode: "IN_PERSON" },
    });
    expect(await runBooking(request(professional, startsAt), services(professional))).toEqual({
      kind: "backToSlots",
      reason: "SLOT_UNAVAILABLE",
    });
  });

  it("sixième réservation du même numéro dans l'heure : « trop d'essais » (CA8)", async () => {
    const phone = `+2127${String(Date.now()).slice(-8)}`;
    const outcomes = [];
    for (let index = 0; index < 6; index += 1) {
      const other = await bookableProfessional();
      outcomes.push(
        await runBooking(request(other.professional, other.startsAt, { values: { name: "Salma", phone } }), {
          ...services(other.professional),
          // Heure fixe : une heure réelle qui passe pendant le test ne remet pas le compteur à zéro (BUG-051).
          consumeRateLimit: (rule, subject) =>
            consumeRateLimit(db, "cle-de-test", rule, subject, new Date("2030-03-15T10:05:00Z")),
        }),
      );
    }
    expect(outcomes.slice(0, 5).every((outcome) => outcome.kind === "booked")).toBe(true);
    expect(outcomes[5]).toMatchObject({ kind: "state", state: { formError: "tooManyAttempts" } });
  });

  it("checkSlotAt : libre, pris, ou plus proposé", async () => {
    const { professional, startsAt } = await bookableProfessional();
    expect((await checkSlotAt(db, professional, startsAt, SUBSCRIPTION_NOT_OPEN, new Date())).status).toBe(
      "FREE",
    );
    await runBooking(request(professional, startsAt), services(professional));
    expect((await checkSlotAt(db, professional, startsAt, SUBSCRIPTION_NOT_OPEN, new Date())).status).toBe(
      "TAKEN",
    );
    expect(
      (
        await checkSlotAt(
          db,
          professional,
          new Date(startsAt.getTime() + 30 * 60_000),
          SUBSCRIPTION_NOT_OPEN,
          new Date(),
        )
      ).status,
    ).toBe("UNAVAILABLE");
  });
});

describe("réservations fermées pendant que le client réserve (ticket 059-e)", () => {
  /**
   * Services réels, sauf `onBooked`, noté : la fermeture arrive juste après la vérification du créneau, le dernier
   * moment possible. C'est donc bien l'enregistrement qui refuse.
   */
  function closingAfterCheck(
    professional: Professional,
    close: () => Promise<unknown>,
    opening: SubscriptionOpening = SUBSCRIPTION_NOT_OPEN,
  ) {
    const real = services(professional, opening);
    const notified: string[] = [];
    const wrapped: BookingServices = {
      ...real,
      async checkSlot(startsAt) {
        const check = await real.checkSlot(startsAt);
        expect(check.status).toBe("FREE");
        await close();
        return check;
      },
      onBooked: (appointmentId) => notified.push(appointmentId),
    };
    return { wrapped, notified };
  }

  it("suspension : « plus disponible », ni rendez-vous, ni rappel, ni notification (CA2)", async () => {
    const { professional, startsAt } = await bookableProfessional();
    const { wrapped, notified } = closingAfterCheck(professional, () =>
      suspendTestProfessional(db, professional.id),
    );
    expect(await runBooking(request(professional, startsAt), wrapped)).toEqual({
      kind: "backToSlots",
      reason: "SLOT_UNAVAILABLE",
    });
    expect(notified).toEqual([]);
    expect(await forProfessional(db, professional.id).listAppointments()).toEqual([]);
    expect(await db.reminder.count({ where: { appointment: { professionalId: professional.id } } })).toBe(0);
    // Page C2 restée ouverte, ou demande directe, plus tard : refusée avant même l'enregistrement.
    expect(await runBooking(request(professional, startsAt), services(professional))).toEqual({
      kind: "backToSlots",
      reason: "SLOT_UNAVAILABLE",
    });
  });

  it("visio fermée : « plus disponible », aucun rendez-vous (CA8, CA9)", async () => {
    const { professional, startsAt } = await bookableProfessional();
    const { wrapped } = closingAfterCheck(
      professional,
      async () => {
        // Paiement « Sans visio » reçu après une grâce finie : la visio ferme dès qu'il est noté.
        await db.professional.update({
          where: { id: professional.id },
          data: { createdAt: new Date(Date.now() - 60 * DAY_MS) },
        });
        await db.subscriptionEntry.create({
          data: testPaymentData(professional.id, {
            plan: "WITHOUT_VIDEO",
            receivedOn: new Date(new Date().toISOString().slice(0, 10)),
            recordedAt: new Date(),
          }),
        });
      },
      // Ouvert depuis assez longtemps pour que l'essai soit fini, quel que soit le jour où le test tourne.
      { isOpen: true, startsOn: Date.UTC(2026, 0, 1) },
    );
    expect(await runBooking(request(professional, startsAt), wrapped)).toEqual({
      kind: "backToSlots",
      reason: "SLOT_UNAVAILABLE",
    });
    expect(await forProfessional(db, professional.id).listAppointments()).toEqual([]);
  });

  it("double envoi d'une réservation enregistrée avant la suspension : sa confirmation (CA3)", async () => {
    const { professional, startsAt } = await bookableProfessional();
    const same = request(professional, startsAt);
    const first = await runBooking(same, services(professional));
    expect(first.kind).toBe("booked");
    await suspendTestProfessional(db, professional.id);
    expect(await runBooking(same, services(professional))).toEqual(first);
    expect(await forProfessional(db, professional.id).listAppointments()).toHaveLength(1);
  });
});
