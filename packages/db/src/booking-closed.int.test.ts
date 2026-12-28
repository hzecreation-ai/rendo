import { randomUUID } from "node:crypto";
import { afterAll, describe, expect, inject, it } from "vitest";
import { createDbClient } from "./client";
import { BookingClosedError, SlotTakenError, VideoBookingClosedError } from "./errors";
import type { Professional } from "./generated/prisma/client";
import { BOOKING_LOCK_NAMESPACE, type NewBooking, forProfessional } from "./professional-scope";
import { getProfessionalSubscription } from "./subscription-facts";
import {
  SUBSCRIPTION_NOT_OPEN,
  SUBSCRIPTION_OPEN,
  createTestProfessional,
  suspendTestProfessional,
  testPaymentData,
} from "./testing";

// Ticket 059-e : réservations fermées, ou fermées en visio, refusées par `bookAppointment` et lui seul.
const db = createDbClient(inject("migratedDatabaseUrl"));

afterAll(async () => {
  await db.$disconnect();
});

/** Profil enregistré le 5 janvier 2027 : essai jusqu'au 4 février, grâce jusqu'au 11, suspendu le 12 à 0 h. */
async function professionalInTrial(): Promise<Professional> {
  const { id } = await createTestProfessional(db);
  return db.professional.update({ where: { id }, data: { createdAt: new Date("2027-01-05T12:00:00Z") } });
}

/** Le même, avec un mois « Sans visio » payé pendant l'essai : sans visio du 5 février au 4 mars 2027. */
async function professionalWithoutVideo(): Promise<Professional> {
  const professional = await professionalInTrial();
  await db.subscriptionEntry.create({
    data: testPaymentData(professional.id, {
      plan: "WITHOUT_VIDEO",
      receivedOn: new Date("2027-01-20T00:00:00Z"),
      recordedAt: new Date("2027-01-20T12:00:00Z"),
    }),
  });
  return professional;
}

function booking(overrides: Partial<NewBooking> = {}): NewBooking {
  return {
    bookedName: "Salma",
    phoneE164: "+212612345678",
    startsAt: new Date("2027-02-20T10:00:00Z"),
    endsAt: new Date("2027-02-20T11:00:00Z"),
    mode: "IN_PERSON",
    bookingKey: randomUUID(),
    reminders: [
      {
        kind: "HOUR_BEFORE",
        status: "PLANNED",
        dueAt: new Date("2027-02-20T09:00:00Z"),
        templateName: "rappel_sur_place",
        locale: "fr",
      },
    ],
    ...overrides,
  };
}

async function countWritten(professionalId: string) {
  return {
    clients: await db.client.count({ where: { professionalId } }),
    appointments: await db.appointment.count({ where: { professionalId } }),
    reminders: await db.reminder.count({ where: { appointment: { professionalId } } }),
  };
}
const NOTHING = { clients: 0, appointments: 0, reminders: 0 };

describe("bookAppointment, réservations fermées (CA1, CA2)", () => {
  it("impayé : acceptée le dernier jour de grâce à 23 h 59, refusée à minuit, sans aucune tâche entre les deux", async () => {
    const professional = await professionalInTrial();
    const scope = forProfessional(db, professional.id);
    await expect(
      scope.bookAppointment(booking(), SUBSCRIPTION_OPEN, new Date("2027-02-12T00:00:00Z")),
    ).rejects.toBeInstanceOf(BookingClosedError);
    // Ni fiche, ni rendez-vous, ni rappel.
    expect(await countWritten(professional.id)).toEqual(NOTHING);
    await expect(
      scope.bookAppointment(booking(), SUBSCRIPTION_OPEN, new Date("2027-02-11T23:59:59Z")),
    ).resolves.toBeTypeOf("string");
  });

  it("suspendu à la main : refusée, même avant l'ouverture de l'abonnement ; acceptée après la réactivation", async () => {
    const professional = await createTestProfessional(db);
    const scope = forProfessional(db, professional.id);
    await suspendTestProfessional(db, professional.id);
    for (const mode of ["IN_PERSON", "VIDEO"] as const) {
      await expect(
        scope.bookAppointment(booking({ mode }), SUBSCRIPTION_NOT_OPEN, new Date()),
      ).rejects.toBeInstanceOf(BookingClosedError);
    }
    expect(await countWritten(professional.id)).toEqual(NOTHING);
    await db.subscriptionSuspension.updateMany({
      where: { professionalId: professional.id },
      data: { liftedAt: new Date() },
    });
    await expect(scope.bookAppointment(booking(), SUBSCRIPTION_NOT_OPEN, new Date())).resolves.toBeTypeOf(
      "string",
    );
  });

  it("abonnement pas ouvert : un compte ancien, même « Sans visio », réserve en visio comme aujourd'hui (CA7)", async () => {
    const professional = await professionalWithoutVideo();
    await expect(
      forProfessional(db, professional.id).bookAppointment(
        booking({ mode: "VIDEO" }),
        SUBSCRIPTION_NOT_OPEN,
        new Date("2028-01-01T12:00:00Z"),
      ),
    ).resolves.toBeTypeOf("string");
  });

  it("la suspension d'un professionnel ne ferme pas les réservations d'un autre", async () => {
    const suspended = await createTestProfessional(db);
    const other = await createTestProfessional(db);
    await suspendTestProfessional(db, suspended.id);
    await expect(
      forProfessional(db, other.id).bookAppointment(booking(), SUBSCRIPTION_NOT_OPEN, new Date()),
    ).resolves.toBeTypeOf("string");
  });
});

describe("bookAppointment, visio fermée (CA8)", () => {
  it("visio acceptée le dernier jour de l'essai, refusée le lendemain à 0 h ; sur place toujours acceptée", async () => {
    const professional = await professionalWithoutVideo();
    const scope = forProfessional(db, professional.id);
    const firstDay = new Date("2027-02-05T00:00:00Z");
    await expect(
      scope.bookAppointment(booking({ mode: "VIDEO" }), SUBSCRIPTION_OPEN, firstDay),
    ).rejects.toBeInstanceOf(VideoBookingClosedError);
    expect(await countWritten(professional.id)).toEqual(NOTHING);
    await expect(scope.bookAppointment(booking(), SUBSCRIPTION_OPEN, firstDay)).resolves.toBeTypeOf("string");
    await expect(
      scope.bookAppointment(
        booking({
          mode: "VIDEO",
          startsAt: new Date("2027-02-21T10:00:00Z"),
          endsAt: new Date("2027-02-21T11:00:00Z"),
        }),
        SUBSCRIPTION_OPEN,
        new Date("2027-02-04T23:59:59Z"),
      ),
    ).resolves.toBeTypeOf("string");
  });

  it("suspendu et sans visio : c'est la fermeture de toutes les réservations qui est rendue", async () => {
    const professional = await professionalWithoutVideo();
    await expect(
      forProfessional(db, professional.id).bookAppointment(
        booking({ mode: "VIDEO" }),
        SUBSCRIPTION_OPEN,
        new Date("2027-03-12T00:00:00Z"),
      ),
    ).rejects.toBeInstanceOf(BookingClosedError);
  });
});

describe("suspension et réservation en même temps (CA1)", () => {
  /** Suspend comme le fera l'administration : sous le verrou des réservations. Rend les rendez-vous qu'elle a vus. */
  function suspendUnderLock(professionalId: string, beforeCommit?: () => Promise<void>): Promise<number> {
    return db.$transaction(
      async (tx) => {
        await tx.$executeRaw`SELECT pg_advisory_xact_lock(${BOOKING_LOCK_NAMESPACE}::int, hashtext(${professionalId}::text))`;
        await suspendTestProfessional(tx, professionalId);
        const seen = await tx.appointment.count({ where: { professionalId } });
        await beforeCommit?.();
        return seen;
      },
      { timeout: 10_000 },
    );
  }

  it("réservation arrivée pendant la suspension : elle attend, puis relit l'état et est refusée", async () => {
    const professional = await createTestProfessional(db);
    let bookingResult: Promise<unknown> | undefined;
    let isBookingDone = false;
    await suspendUnderLock(professional.id, async () => {
      bookingResult = forProfessional(db, professional.id)
        .bookAppointment(booking(), SUBSCRIPTION_NOT_OPEN, new Date())
        .catch((error: unknown) => error)
        .finally(() => {
          isBookingDone = true;
        });
      await new Promise((resolve) => setTimeout(resolve, 300));
      expect(isBookingDone).toBe(false);
    });
    expect(await bookingResult).toBeInstanceOf(BookingClosedError);
    expect(await countWritten(professional.id)).toEqual(NOTHING);
  });

  it("trente tours lancés ensemble : la réservation passe avant la suspension, ou pas du tout", async () => {
    for (let round = 0; round < 30; round += 1) {
      const professional = await createTestProfessional(db);
      const [booked, seen] = await Promise.all([
        forProfessional(db, professional.id)
          .bookAppointment(booking(), SUBSCRIPTION_NOT_OPEN, new Date())
          .then(
            () => 1,
            (error: unknown) => {
              expect(error).toBeInstanceOf(BookingClosedError);
              return 0;
            },
          ),
        suspendUnderLock(professional.id),
      ]);
      expect(seen, `tour ${round + 1}`).toBe(booked);
      expect((await countWritten(professional.id)).appointments, `tour ${round + 1}`).toBe(booked);
    }
  }, 60_000);

  it("un créneau pris reste « pris » quand les réservations sont ouvertes", async () => {
    const professional = await professionalInTrial();
    const scope = forProfessional(db, professional.id);
    const now = new Date("2027-01-10T12:00:00Z");
    await scope.bookAppointment(booking(), SUBSCRIPTION_OPEN, now);
    await expect(scope.bookAppointment(booking(), SUBSCRIPTION_OPEN, now)).rejects.toBeInstanceOf(
      SlotTakenError,
    );
  });
});

describe("getProfessionalSubscription (CA4)", () => {
  it("rend l'état calculé des faits et des réglages", async () => {
    const professional = await professionalWithoutVideo();
    const read = (opening: typeof SUBSCRIPTION_OPEN) =>
      getProfessionalSubscription(db, professional.id, opening, new Date("2027-02-10T12:00:00Z"));
    expect(await read(SUBSCRIPTION_OPEN)).toMatchObject({
      state: "ACTIVE",
      dueOn: Date.UTC(2027, 2, 4),
      plan: "WITHOUT_VIDEO",
      isVideoIncluded: false,
    });
    expect(await read(SUBSCRIPTION_NOT_OPEN)).toMatchObject({
      state: "NOT_OPEN",
      dueOn: null,
      isVideoIncluded: true,
    });
    await suspendTestProfessional(db, professional.id);
    expect(await read(SUBSCRIPTION_OPEN)).toMatchObject({ state: "SUSPENDED_MANUALLY" });
    await db.professional.update({
      where: { id: professional.id },
      data: { deletionRequestedAt: new Date("2027-02-09T12:00:00Z") },
    });
    expect(await read(SUBSCRIPTION_OPEN)).toMatchObject({ state: "DELETING" });
  });

  it("professionnel inconnu : rien", async () => {
    expect(await getProfessionalSubscription(db, randomUUID(), SUBSCRIPTION_OPEN, new Date())).toBeNull();
  });
});
