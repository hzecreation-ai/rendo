import { randomUUID } from "node:crypto";
import { afterAll, describe, expect, inject, it } from "vitest";
import { findBookingReceipt, findBookingReceiptPhone } from "./booking-receipt";
import { createDbClient } from "./client";
import { BookingKeyTakenError, SlotTakenError } from "./errors";
import { type NewBooking, forProfessional } from "./professional-scope";
import { SUBSCRIPTION_NOT_OPEN, createTestProfessional } from "./testing";

// Ticket 015 : réservation d'un client sur C2 (une transaction), page C3 et migration du ticket.
const db = createDbClient(inject("migratedDatabaseUrl"));

afterAll(async () => {
  await db.$disconnect();
});

function booking(overrides: Partial<NewBooking> = {}): NewBooking {
  const startsAt = overrides.startsAt ?? new Date("2031-02-04T10:00:00Z");
  return {
    bookedName: "Salma Bennani",
    phoneE164: "+212612345678",
    startsAt,
    endsAt: new Date(startsAt.getTime() + 60 * 60 * 1000),
    mode: "IN_PERSON",
    bookingKey: randomUUID(),
    reminders: [
      {
        kind: "DAY_BEFORE",
        status: "PLANNED",
        dueAt: new Date(startsAt.getTime() - 24 * 60 * 60 * 1000),
        templateName: "rappel_sur_place",
        locale: "ar",
      },
      {
        kind: "HOUR_BEFORE",
        status: "PLANNED",
        dueAt: new Date(startsAt.getTime() - 60 * 60 * 1000),
        templateName: "rappel_sur_place",
        locale: "ar",
      },
    ],
    ...overrides,
  };
}

describe("bookAppointment (ticket 015, CA2 à CA6)", () => {
  it("crée la fiche, le rendez-vous (nom tapé, clé) et ses deux rappels", async () => {
    const professional = await createTestProfessional(db);
    const scope = forProfessional(db, professional.id);
    const input = booking();
    const appointmentId = await scope.bookAppointment(input, SUBSCRIPTION_NOT_OPEN, new Date());

    const appointment = await db.appointment.findUniqueOrThrow({
      where: { id: appointmentId },
      include: { client: true, reminders: { orderBy: { dueAt: "asc" } } },
    });
    expect(appointment).toMatchObject({
      professionalId: professional.id,
      bookedName: "Salma Bennani",
      bookingKey: input.bookingKey,
      mode: "IN_PERSON",
      status: "BOOKED",
    });
    expect(appointment.client).toMatchObject({ displayName: "Salma Bennani", phoneE164: "+212612345678" });
    expect(appointment.reminders.map(({ kind, status, locale }) => ({ kind, status, locale }))).toEqual([
      { kind: "DAY_BEFORE", status: "PLANNED", locale: "ar" },
      { kind: "HOUR_BEFORE", status: "PLANNED", locale: "ar" },
    ]);
  });

  it("fiche existante (même numéro) : retrouvée, son nom n'est pas remplacé ; le nom tapé reste sur le rendez-vous", async () => {
    const professional = await createTestProfessional(db);
    const scope = forProfessional(db, professional.id);
    await scope.bookAppointment(booking({ bookedName: "Yasmine" }), SUBSCRIPTION_NOT_OPEN, new Date());
    const secondId = await scope.bookAppointment(
      booking({ bookedName: "Adam", startsAt: new Date("2031-02-05T10:00:00Z") }),
      SUBSCRIPTION_NOT_OPEN,
      new Date(),
    );
    const clients = await scope.listClients();
    expect(clients).toHaveLength(1);
    expect(clients[0]?.displayName).toBe("Yasmine");
    const history = await scope.listClientAppointments(clients[0]!.id);
    expect(history.map((appointment) => appointment.bookedName)).toEqual(["Yasmine", "Adam"]);
    expect(history[1]?.id).toBe(secondId);
  });

  it("deux clients en même temps sur le même créneau : un seul passe, l'autre reçoit « créneau pris », rien de lui n'est écrit", async () => {
    const professional = await createTestProfessional(db);
    const scope = forProfessional(db, professional.id);
    const results = await Promise.allSettled([
      scope.bookAppointment(booking({ phoneE164: "+212611111111" }), SUBSCRIPTION_NOT_OPEN, new Date()),
      scope.bookAppointment(booking({ phoneE164: "+212622222222" }), SUBSCRIPTION_NOT_OPEN, new Date()),
      scope.bookAppointment(booking({ phoneE164: "+33645129870" }), SUBSCRIPTION_NOT_OPEN, new Date()),
    ]);
    expect(results.filter((result) => result.status === "fulfilled")).toHaveLength(1);
    for (const result of results) {
      if (result.status === "rejected") expect(result.reason).toBeInstanceOf(SlotTakenError);
    }
    expect(await scope.listAppointments()).toHaveLength(1);
    expect(await db.reminder.count({ where: { appointment: { professionalId: professional.id } } })).toBe(2);
    // La transaction de l'échec est annulée en entier : pas de fiche orpheline.
    expect(await scope.listClients()).toHaveLength(1);
  });

  it("même numéro, deux envois simultanés sur deux créneaux : une seule fiche, deux rendez-vous (BUG-001)", async () => {
    const professional = await createTestProfessional(db);
    const scope = forProfessional(db, professional.id);
    await Promise.all([
      scope.bookAppointment(
        booking({ startsAt: new Date("2031-03-04T10:00:00Z") }),
        SUBSCRIPTION_NOT_OPEN,
        new Date(),
      ),
      scope.bookAppointment(
        booking({ startsAt: new Date("2031-03-04T12:00:00Z") }),
        SUBSCRIPTION_NOT_OPEN,
        new Date(),
      ),
      scope.bookAppointment(
        booking({ startsAt: new Date("2031-03-04T14:00:00Z") }),
        SUBSCRIPTION_NOT_OPEN,
        new Date(),
      ),
    ]);
    expect(await scope.listClients()).toHaveLength(1);
    expect(await scope.listAppointments()).toHaveLength(3);
  });

  it("même clé de réservation deux fois : un seul rendez-vous, retrouvé par la clé", async () => {
    const professional = await createTestProfessional(db);
    const scope = forProfessional(db, professional.id);
    const input = booking();
    const appointmentId = await scope.bookAppointment(input, SUBSCRIPTION_NOT_OPEN, new Date());
    await expect(
      scope.bookAppointment(
        {
          ...input,
          startsAt: new Date("2031-02-06T10:00:00Z"),
          endsAt: new Date("2031-02-06T11:00:00Z"),
        },
        SUBSCRIPTION_NOT_OPEN,
        new Date(),
      ),
    ).rejects.toBeInstanceOf(BookingKeyTakenError);
    expect(await scope.findAppointmentByBookingKey(input.bookingKey)).toEqual({
      appointmentId,
      phoneE164: "+212612345678",
    });
    expect(await scope.listAppointments()).toHaveLength(1);
  });

  it("cloisonnement : la clé d'un rendez-vous de B ne se lit pas chez A", async () => {
    const a = forProfessional(db, (await createTestProfessional(db)).id);
    const b = forProfessional(db, (await createTestProfessional(db)).id);
    const input = booking();
    await b.bookAppointment(input, SUBSCRIPTION_NOT_OPEN, new Date());
    expect(await a.findAppointmentByBookingKey(input.bookingKey)).toBeNull();
    expect(await a.findAppointmentByBookingKey("pas-une-cle")).toBeNull();
  });

  it("nom vide ou de plus de 60 caractères : refusé par la base", async () => {
    const scope = forProfessional(db, (await createTestProfessional(db)).id);
    await expect(
      scope.bookAppointment(booking({ bookedName: "" }), SUBSCRIPTION_NOT_OPEN, new Date()),
    ).rejects.toThrow();
    await expect(
      scope.bookAppointment(booking({ bookedName: "a".repeat(61) }), SUBSCRIPTION_NOT_OPEN, new Date()),
    ).rejects.toThrow();
    await expect(
      scope.bookAppointment(booking({ bookedName: "a".repeat(60) }), SUBSCRIPTION_NOT_OPEN, new Date()),
    ).resolves.toBeTypeOf("string");
  });
});

describe("verrou des réservations d'un professionnel (BUG-004, ajout QA)", () => {
  /** Premier nombre du verrou, recopié de `BOOKING_LOCK_NAMESPACE` (non exporté) : un changement doit se voir ici. */
  const BOOKING_LOCK_NAMESPACE = 15_004;

  /** Verrous consultatifs des réservations de ce professionnel encore tenus, toutes sessions confondues. */
  async function heldBookingLocks(professionalId: string): Promise<number> {
    const rows = await db.$queryRaw<{ count: bigint }[]>`
      SELECT count(*) AS count FROM pg_locks
      WHERE locktype = 'advisory' AND granted
        AND classid = ${BOOKING_LOCK_NAMESPACE}::oid
        AND objid = hashtext(${professionalId}::text)::oid`;
    return Number(rows[0]?.count ?? 0);
  }

  /** Prend le verrou d'un professionnel dans une transaction ouverte, jusqu'à `release()`. */
  async function holdBookingLock(professionalId: string): Promise<{ release: () => Promise<void> }> {
    let release!: () => void;
    const released = new Promise<void>((resolve) => (release = resolve));
    let acquired!: () => void;
    const isAcquired = new Promise<void>((resolve) => (acquired = resolve));
    const done = db.$transaction(
      async (tx) => {
        await tx.$executeRaw`SELECT pg_advisory_xact_lock(${BOOKING_LOCK_NAMESPACE}::int, hashtext(${professionalId}::text))`;
        acquired();
        await released;
      },
      { timeout: 10_000 },
    );
    await isAcquired;
    return {
      release: async () => {
        release();
        await done;
      },
    };
  }

  it("relâché à la fin de la transaction, réussie comme en échec (créneau pris, clé déjà servie)", async () => {
    const professional = await createTestProfessional(db);
    const scope = forProfessional(db, professional.id);
    const input = booking();
    await scope.bookAppointment(input, SUBSCRIPTION_NOT_OPEN, new Date());
    expect(await heldBookingLocks(professional.id)).toBe(0);
    await expect(
      scope.bookAppointment(booking({ phoneE164: "+212622222222" }), SUBSCRIPTION_NOT_OPEN, new Date()),
    ).rejects.toBeInstanceOf(SlotTakenError);
    expect(await heldBookingLocks(professional.id)).toBe(0);
    await expect(
      scope.bookAppointment(
        {
          ...input,
          startsAt: new Date("2031-02-07T10:00:00Z"),
          endsAt: new Date("2031-02-07T11:00:00Z"),
        },
        SUBSCRIPTION_NOT_OPEN,
        new Date(),
      ),
    ).rejects.toBeInstanceOf(BookingKeyTakenError);
    expect(await heldBookingLocks(professional.id)).toBe(0);
    // Après ces échecs, une nouvelle réservation passe aussitôt.
    await expect(
      scope.bookAppointment(
        booking({ startsAt: new Date("2031-02-08T10:00:00Z") }),
        SUBSCRIPTION_NOT_OPEN,
        new Date(),
      ),
    ).resolves.toBeTypeOf("string");
  });

  it("fait attendre une réservation du même professionnel, jamais celle d'un autre", async () => {
    const a = await createTestProfessional(db);
    const b = await createTestProfessional(db);
    const lock = await holdBookingLock(a.id);
    let isBookingOfADone = false;
    const bookingOfA = forProfessional(db, a.id)
      .bookAppointment(booking(), SUBSCRIPTION_NOT_OPEN, new Date())
      .finally(() => {
        isBookingOfADone = true;
      });
    try {
      // B réserve pendant que le verrou de A est tenu.
      await expect(
        forProfessional(db, b.id).bookAppointment(booking(), SUBSCRIPTION_NOT_OPEN, new Date()),
      ).resolves.toBeTypeOf("string");
      await new Promise((resolve) => setTimeout(resolve, 300));
      expect(isBookingOfADone).toBe(false);
    } finally {
      await lock.release();
    }
    await expect(bookingOfA).resolves.toBeTypeOf("string");
    expect(await forProfessional(db, a.id).listAppointments()).toHaveLength(1);
  });

  it("cent tours de réservations croisées sur un créneau (trois clients et un double appui) : jamais d'autre erreur que « créneau pris » ou « clé déjà servie »", async () => {
    for (let round = 0; round < 100; round += 1) {
      const professional = await createTestProfessional(db);
      const scope = forProfessional(db, professional.id);
      const doubleTap = booking({ phoneE164: "+212611111111" });
      const results = await Promise.allSettled([
        scope.bookAppointment(doubleTap, SUBSCRIPTION_NOT_OPEN, new Date()),
        scope.bookAppointment(doubleTap, SUBSCRIPTION_NOT_OPEN, new Date()),
        scope.bookAppointment(booking({ phoneE164: "+212622222222" }), SUBSCRIPTION_NOT_OPEN, new Date()),
        scope.bookAppointment(booking({ phoneE164: "+33645129870" }), SUBSCRIPTION_NOT_OPEN, new Date()),
      ]);
      const unexpected = results.flatMap((result) =>
        result.status === "rejected" &&
        !(result.reason instanceof SlotTakenError) &&
        !(result.reason instanceof BookingKeyTakenError)
          ? [String(result.reason).slice(0, 200)]
          : [],
      );
      expect(unexpected, `tour ${round + 1}`).toEqual([]);
      expect(
        results.filter((result) => result.status === "fulfilled"),
        `tour ${round + 1}`,
      ).toHaveLength(1);
      expect(await scope.listAppointments(), `tour ${round + 1}`).toHaveLength(1);
    }
  }, 120_000);
});

describe("findBookingReceipt (C3, ticket 015, CA7)", () => {
  it("ne renvoie que ce que C3 affiche, pour le professionnel du lien seulement", async () => {
    const professional = await createTestProfessional(db);
    const other = await createTestProfessional(db);
    const input = booking({
      phoneE164: "+33645129870",
      reminders: [{ ...booking().reminders[0]!, status: "SKIPPED" }, booking().reminders[1]!],
    });
    const id = await forProfessional(db, professional.id).bookAppointment(
      input,
      SUBSCRIPTION_NOT_OPEN,
      new Date(),
    );
    expect(await findBookingReceipt(db, professional.id, id)).toEqual({
      startsAt: input.startsAt,
      mode: "IN_PERSON",
      phoneE164: "+33645129870",
      dayBeforeReminderStatus: "SKIPPED",
    });
    expect(await findBookingReceipt(db, other.id, id)).toBeNull();
    expect(await findBookingReceipt(db, professional.id, randomUUID())).toBeNull();
    expect(await findBookingReceipt(db, professional.id, "pas-un-uuid")).toBeNull();
  });

  it("rendez-vous annulé : plus rien à montrer", async () => {
    const professional = await createTestProfessional(db);
    const scope = forProfessional(db, professional.id);
    const id = await scope.bookAppointment(booking(), SUBSCRIPTION_NOT_OPEN, new Date());
    await scope.updateAppointmentStatus(id, {
      status: "CANCELLED",
      cancelledAt: new Date(),
      cancelledBy: "CLIENT",
    });
    expect(await findBookingReceipt(db, professional.id, id)).toBeNull();
  });
});

describe("findBookingReceiptPhone (C6 prérempli, ticket 027-x, CA5)", () => {
  it("rend le numéro seul ; rien pour un identifiant inconnu ou mal formé", async () => {
    const professional = await createTestProfessional(db);
    const id = await forProfessional(db, professional.id).bookAppointment(
      booking({ phoneE164: "+33645129870" }),
      SUBSCRIPTION_NOT_OPEN,
      new Date(),
    );
    expect(await findBookingReceiptPhone(db, id)).toBe("+33645129870");
    expect(await findBookingReceiptPhone(db, randomUUID())).toBeNull();
    expect(await findBookingReceiptPhone(db, "pas-un-uuid")).toBeNull();
  });

  it("rendez-vous annulé : rien", async () => {
    const professional = await createTestProfessional(db);
    const scope = forProfessional(db, professional.id);
    const id = await scope.bookAppointment(booking(), SUBSCRIPTION_NOT_OPEN, new Date());
    await scope.updateAppointmentStatus(id, {
      status: "CANCELLED",
      cancelledAt: new Date(),
      cancelledBy: "CLIENT",
    });
    expect(await findBookingReceiptPhone(db, id)).toBeNull();
  });
});

describe("migration du ticket 015", () => {
  it("contrainte de longueur du nom tapé présente dans la base", async () => {
    const rows = await db.$queryRaw<{ conname: string }[]>`
      SELECT conname FROM pg_constraint WHERE conname = 'Appointment_bookedName_length_check'`;
    expect(rows).toHaveLength(1);
  });
});
