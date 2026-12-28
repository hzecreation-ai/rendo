import { randomUUID } from "node:crypto";
import { afterAll, beforeEach, describe, expect, inject, it } from "vitest";
import { createDbClient } from "./client";
import type { Client, Professional } from "./generated/prisma/client";
import { forProfessional, type ProfessionalScope } from "./professional-scope";
import { SUBSCRIPTION_NOT_OPEN, createTestProfessional, testAppointmentData } from "./testing";

// Ticket 018 : écran P6, lecture d'un rendez-vous et annulation par le professionnel (CA3, CA4, CA5), chacune avec
// son test « A ne peut rien faire chez B ».
const db = createDbClient(inject("migratedDatabaseUrl"));

afterAll(async () => {
  await db.$disconnect();
});

const STARTS_AT = new Date("2031-05-20T16:00:00Z");
const MINUTE_MS = 60_000;
const beforeStart = (minutes: number) => new Date(STARTS_AT.getTime() - minutes * MINUTE_MS);

type Side = { pro: Professional; scope: ProfessionalScope; client: Client };
let a: Side;
let b: Side;

async function side(name: string): Promise<Side> {
  const pro = await createTestProfessional(db, { displayName: name });
  const scope = forProfessional(db, pro.id);
  const client = await scope.findOrCreateClient({
    displayName: `Client de ${name}`,
    phoneE164: "+212661234567",
  });
  return { pro, scope, client };
}

type ReminderSeed = {
  kind: "DAY_BEFORE" | "HOUR_BEFORE";
  status: "PLANNED" | "SENT" | "FAILED" | "SKIPPED";
  locale?: "fr" | "ar";
};

/** Rendez-vous de `owner` à 16 h, avec ses rappels (par défaut : les deux prévus, en arabe). */
async function appointment(
  owner: Side,
  options: {
    status?: "BOOKED" | "CONFIRMED" | "CANCELLED";
    cancelledBy?: "CLIENT" | "PROFESSIONAL";
    reminders?: ReminderSeed[];
    startsAt?: Date;
  } = {},
) {
  const startsAt = options.startsAt ?? STARTS_AT;
  const isCancelled = options.status === "CANCELLED";
  const created = await db.appointment.create({
    data: {
      ...testAppointmentData(owner.pro.id, owner.client.id, startsAt),
      bookedName: "Youssef El Idrissi",
      status: options.status ?? "BOOKED",
      cancelledBy: isCancelled ? (options.cancelledBy ?? "CLIENT") : null,
      cancelledAt: isCancelled ? beforeStart(120) : null,
    },
  });
  const reminders = options.reminders ?? [
    { kind: "DAY_BEFORE", status: "PLANNED", locale: "ar" },
    { kind: "HOUR_BEFORE", status: "PLANNED", locale: "ar" },
  ];
  for (const reminder of reminders) {
    await db.reminder.create({
      data: {
        appointmentId: created.id,
        kind: reminder.kind,
        status: reminder.status,
        locale: reminder.locale ?? "ar",
        templateName: "rappel_sur_place",
        dueAt: new Date(startsAt.getTime() - (reminder.kind === "DAY_BEFORE" ? 1440 : 60) * MINUTE_MS),
      },
    });
  }
  return created;
}

function remindersOf(appointmentId: string) {
  return db.reminder.findMany({
    where: { appointmentId },
    select: { kind: true, status: true, locale: true, templateName: true, dueAt: true },
    orderBy: { kind: "asc" },
  });
}

beforeEach(async () => {
  a = await side("Professionnel A");
  b = await side("Professionnel B");
});

describe("getProAppointment", () => {
  it("rend le rendez-vous avec le numéro entier, la langue et la fiche du client (CA5)", async () => {
    const created = await appointment(a, {
      reminders: [
        { kind: "DAY_BEFORE", status: "SENT", locale: "ar" },
        { kind: "HOUR_BEFORE", status: "PLANNED", locale: "ar" },
      ],
    });
    const detail = await a.scope.getProAppointment(created.id);
    expect(detail).toMatchObject({
      id: created.id,
      displayName: "Youssef El Idrissi",
      phoneE164: "+212661234567",
      clientId: a.client.id,
      locale: "ar",
      hasFailedMessage: false,
      cancelledAt: null,
      status: "BOOKED",
    });
  });

  it("signale un message en échec", async () => {
    const created = await appointment(a, {
      reminders: [{ kind: "DAY_BEFORE", status: "FAILED", locale: "fr" }],
    });
    expect(await a.scope.getProAppointment(created.id)).toMatchObject({
      hasFailedMessage: true,
      locale: "fr",
    });
  });

  it("rend l'instant de la confirmation et chaque message avec son état (ticket 021-f)", async () => {
    const created = await appointment(a, {
      status: "CONFIRMED",
      reminders: [
        { kind: "DAY_BEFORE", status: "FAILED", locale: "fr" },
        { kind: "HOUR_BEFORE", status: "PLANNED", locale: "fr" },
      ],
    });
    const confirmedAt = beforeStart(600);
    const sentAt = beforeStart(1439);
    await db.appointment.update({ where: { id: created.id }, data: { confirmedAt } });
    await db.reminder.updateMany({
      where: { appointmentId: created.id, kind: "DAY_BEFORE" },
      data: { sentAt, errorCode: "NOT_ON_WHATSAPP" },
    });
    const detail = await a.scope.getProAppointment(created.id);
    expect(detail?.confirmedAt).toEqual(confirmedAt);
    expect([...(detail?.messages ?? [])].sort((x, y) => x.kind.localeCompare(y.kind))).toEqual([
      {
        kind: "DAY_BEFORE",
        status: "FAILED",
        dueAt: beforeStart(1440),
        sentAt,
        errorCode: "NOT_ON_WHATSAPP",
      },
      { kind: "HOUR_BEFORE", status: "PLANNED", dueAt: beforeStart(60), sentAt: null, errorCode: null },
    ]);
  });

  it("A ne voit rien de B : même réponse qu'un identifiant inconnu (CA4)", async () => {
    const theirs = await appointment(b);
    expect(await a.scope.getProAppointment(theirs.id)).toBeNull();
    expect(await a.scope.getProAppointment(randomUUID())).toBeNull();
    expect(await a.scope.getProAppointment("pas-un-uuid")).toBeNull();
  });
});

describe("cancelAppointmentAsProfessional", () => {
  it("une seule transaction : annulé par le professionnel, rappels sautés, message prévu dans la langue du rendez-vous (CA3)", async () => {
    const created = await appointment(a, {
      status: "CONFIRMED",
      reminders: [
        { kind: "DAY_BEFORE", status: "SENT", locale: "ar" },
        { kind: "HOUR_BEFORE", status: "PLANNED", locale: "ar" },
      ],
    });
    const now = beforeStart(90);
    expect(await a.scope.cancelAppointmentAsProfessional(created.id, now)).toBe("CANCELLED");

    const saved = await db.appointment.findUniqueOrThrow({ where: { id: created.id } });
    expect(saved).toMatchObject({ status: "CANCELLED", cancelledBy: "PROFESSIONAL", cancelledAt: now });
    expect(await remindersOf(created.id)).toEqual([
      {
        kind: "DAY_BEFORE",
        status: "SENT",
        locale: "ar",
        templateName: "rappel_sur_place",
        dueAt: expect.any(Date),
      },
      {
        kind: "HOUR_BEFORE",
        status: "SKIPPED",
        locale: "ar",
        templateName: "rappel_sur_place",
        dueAt: expect.any(Date),
      },
      {
        kind: "CANCELLED_BY_PROFESSIONAL",
        status: "PLANNED",
        locale: "ar",
        templateName: "annulation_par_le_professionnel",
        dueAt: now,
      },
    ]);
  });

  it("le créneau redevient libre : un autre client peut réserver la même heure", async () => {
    const created = await appointment(a);
    await expect(
      a.scope.bookAppointment(
        {
          bookedName: "Autre",
          phoneE164: "+212700000301",
          startsAt: STARTS_AT,
          endsAt: new Date(STARTS_AT.getTime() + 60 * MINUTE_MS),
          mode: "VIDEO",
          bookingKey: randomUUID(),
          reminders: [],
        },
        SUBSCRIPTION_NOT_OPEN,
        new Date(),
      ),
    ).rejects.toThrow();
    expect(await a.scope.cancelAppointmentAsProfessional(created.id, beforeStart(60))).toBe("CANCELLED");
    await expect(
      a.scope.bookAppointment(
        {
          bookedName: "Autre",
          phoneE164: "+212700000301",
          startsAt: STARTS_AT,
          endsAt: new Date(STARTS_AT.getTime() + 60 * MINUTE_MS),
          mode: "VIDEO",
          bookingKey: randomUUID(),
          reminders: [],
        },
        SUBSCRIPTION_NOT_OPEN,
        new Date(),
      ),
    ).resolves.toEqual(expect.any(String));
  });

  it("deux envois, même en même temps : un seul effet, un seul message", async () => {
    const created = await appointment(a);
    const outcomes = await Promise.all([
      a.scope.cancelAppointmentAsProfessional(created.id, beforeStart(30)),
      a.scope.cancelAppointmentAsProfessional(created.id, beforeStart(30)),
    ]);
    expect(outcomes.sort()).toEqual(["ALREADY_CANCELLED_BY_PROFESSIONAL", "CANCELLED"]);
    expect(await a.scope.cancelAppointmentAsProfessional(created.id, beforeStart(29))).toBe(
      "ALREADY_CANCELLED_BY_PROFESSIONAL",
    );
    const messages = (await remindersOf(created.id)).filter((r) => r.kind === "CANCELLED_BY_PROFESSIONAL");
    expect(messages).toHaveLength(1);
  });

  it("à l'heure de début : refus « commencé », rien n'est écrit", async () => {
    const created = await appointment(a);
    expect(await a.scope.cancelAppointmentAsProfessional(created.id, STARTS_AT)).toBe("STARTED");
    expect(await db.appointment.findUniqueOrThrow({ where: { id: created.id } })).toMatchObject({
      status: "BOOKED",
      cancelledBy: null,
    });
    expect((await remindersOf(created.id)).map((r) => r.status)).toEqual(["PLANNED", "PLANNED"]);
  });

  it("annulé par le client entre-temps : refus, aucun message créé", async () => {
    const created = await appointment(a, {
      status: "CANCELLED",
      cancelledBy: "CLIENT",
      reminders: [{ kind: "DAY_BEFORE", status: "SKIPPED" }],
    });
    expect(await a.scope.cancelAppointmentAsProfessional(created.id, beforeStart(60))).toBe(
      "CANCELLED_BY_CLIENT",
    );
    expect(await db.appointment.findUniqueOrThrow({ where: { id: created.id } })).toMatchObject({
      cancelledBy: "CLIENT",
    });
    expect(await remindersOf(created.id)).toHaveLength(1);
  });

  it("A ne peut pas annuler chez B : « introuvable », rien n'est écrit (CA4)", async () => {
    const theirs = await appointment(b);
    expect(await a.scope.cancelAppointmentAsProfessional(theirs.id, beforeStart(60))).toBe("NOT_FOUND");
    expect(await a.scope.cancelAppointmentAsProfessional(randomUUID(), beforeStart(60))).toBe("NOT_FOUND");
    expect(await a.scope.cancelAppointmentAsProfessional("pas-un-uuid", beforeStart(60))).toBe("NOT_FOUND");
    expect(await db.appointment.findUniqueOrThrow({ where: { id: theirs.id } })).toMatchObject({
      status: "BOOKED",
    });
    expect(await remindersOf(theirs.id)).toHaveLength(2);
  });

  it("sans rappel de la veille : le message prend la langue du professionnel", async () => {
    await db.professional.update({ where: { id: a.pro.id }, data: { locale: "ar" } });
    const created = await appointment(a, { reminders: [] });
    expect(await a.scope.cancelAppointmentAsProfessional(created.id, beforeStart(60))).toBe("CANCELLED");
    expect(await remindersOf(created.id)).toEqual([
      expect.objectContaining({ kind: "CANCELLED_BY_PROFESSIONAL", status: "PLANNED", locale: "ar" }),
    ]);
  });
});
