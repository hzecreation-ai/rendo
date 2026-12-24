import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, inject, it } from "vitest";
import { createDbClient } from "./client";
import type { Professional } from "./generated/prisma/client";
import { createTestProfessional, testAppointmentData } from "./testing";
import { hashWhatsAppMessageId } from "./whatsapp-message-id";
import { type WhatsAppEventRecord, recordWhatsAppEventForWebhook } from "./whatsapp-webhook";

// Ticket 021-d : événements du webhook WhatsApp dans une vraie base (jetable, migrée).
const db = createDbClient(inject("migratedDatabaseUrl"));

/** Clé fictive des empreintes, sans valeur secrète. */
const HASH_KEY = "cle-de-test-des-empreintes";

const NOW = new Date("2027-03-01T10:00:00Z");

let pro: Professional;
let clientId: string;
let nextDay = 0;

beforeAll(async () => {
  pro = await createTestProfessional(db);
  const client = await db.client.create({
    data: { professionalId: pro.id, displayName: "Client", phoneE164: "+212600000971" },
  });
  clientId = client.id;
});

afterAll(async () => {
  await db.$disconnect();
});

/** Rendez-vous d'une heure, avec son rappel de la veille envoyé (identifiant WhatsApp) et celui d'une heure avant prévu. */
async function createAppointment(
  options: { startsAt?: Date; professionalId?: string; clientId?: string } = {},
) {
  nextDay += 1;
  const startsAt = options.startsAt ?? new Date(Date.UTC(2027, 3, nextDay, 9));
  const appointment = await db.appointment.create({
    data: {
      ...testAppointmentData(options.professionalId ?? pro.id, options.clientId ?? clientId, startsAt),
      mode: "IN_PERSON",
    },
  });
  const waMessageId = `wamid.TEST-${randomUUID()}`;
  const dayBefore = await db.reminder.create({
    data: {
      appointmentId: appointment.id,
      kind: "DAY_BEFORE",
      status: "SENT",
      waMessageId,
      sentAt: NOW,
      locale: "fr",
      templateName: "rappel_sur_place",
      dueAt: NOW,
    },
  });
  await db.reminder.create({
    data: {
      appointmentId: appointment.id,
      kind: "HOUR_BEFORE",
      status: "PLANNED",
      locale: "fr",
      templateName: "rappel_sur_place",
      dueAt: new Date(startsAt.getTime() - 3_600_000),
    },
  });
  return { appointment, waMessageId, reminderId: dayBefore.id };
}

function button(contextMessageId: string, reply: "CONFIRM" | "CANCEL" | undefined): WhatsAppEventRecord {
  return { kind: "BUTTON_REPLY", eventId: `wamid.IN-${randomUUID()}`, contextMessageId, reply };
}

function status(
  messageId: string,
  value: "SENT" | "DELIVERED" | "READ" | "FAILED",
  errorCodes: number[] = [],
): WhatsAppEventRecord {
  return { kind: "STATUS", eventId: `${messageId}:${value}`, messageId, status: value, errorCodes };
}

async function readAppointment(id: string) {
  return db.appointment.findUniqueOrThrow({
    where: { id },
    select: {
      status: true,
      confirmedAt: true,
      cancelledBy: true,
      reminders: { select: { kind: true, status: true }, orderBy: { kind: "asc" } },
    },
  });
}

/** Trace d'un événement, cherchée par son empreinte ; jamais rangé sous son identifiant (BUG-031). */
async function traces(eventId: string) {
  expect(await db.processedWebhook.count({ where: { externalId: { contains: eventId } } })).toBe(0);
  return db.processedWebhook.findMany({
    where: { provider: "WHATSAPP", externalId: hashWhatsAppMessageId(HASH_KEY, eventId) },
    select: { kind: true },
  });
}

describe("réponse au rappel (CA3)", () => {
  it("« Je confirme » → CONFIRMED avec confirmedAt ; aucun rappel changé", async () => {
    const { appointment, waMessageId, reminderId } = await createAppointment();
    const event = button(waMessageId, "CONFIRM");
    expect(await recordWhatsAppEventForWebhook(db, HASH_KEY, event, NOW)).toEqual({
      kind: "REPLY_APPLIED",
      reminderId,
      appointmentId: appointment.id,
      professionalId: pro.id,
      reply: "CONFIRM",
      status: "CONFIRMED",
    });
    expect(await readAppointment(appointment.id)).toEqual({
      status: "CONFIRMED",
      confirmedAt: NOW,
      cancelledBy: null,
      reminders: [
        { kind: "DAY_BEFORE", status: "SENT" },
        { kind: "HOUR_BEFORE", status: "PLANNED" },
      ],
    });
    expect(await traces(event.eventId)).toEqual([{ kind: "BUTTON_REPLY" }]);
  });

  it("« J'annule » → CANCELLED par le client, rappel restant SKIPPED, créneau de nouveau libre", async () => {
    const { appointment, waMessageId } = await createAppointment();
    expect(
      await recordWhatsAppEventForWebhook(db, HASH_KEY, button(waMessageId, "CANCEL"), NOW),
    ).toMatchObject({
      kind: "REPLY_APPLIED",
      status: "CANCELLED",
    });
    expect(await readAppointment(appointment.id)).toMatchObject({
      status: "CANCELLED",
      cancelledBy: "CLIENT",
      reminders: [
        { kind: "DAY_BEFORE", status: "SENT" },
        { kind: "HOUR_BEFORE", status: "SKIPPED" },
      ],
    });
    // Le créneau est libre : un autre rendez-vous peut y être posé (contrainte d'exclusion de la base).
    await expect(
      db.appointment.create({ data: testAppointmentData(pro.id, clientId, appointment.startsAt) }),
    ).resolves.toBeTruthy();
  });
});

describe("réponse limitée au rendez-vous du rappel visé (passe revue + QA, 18/12/2026)", () => {
  it("« J'annule » sur le rappel d'un rendez-vous : l'autre rendez-vous du même client ne bouge pas", async () => {
    const target = await createAppointment();
    const other = await createAppointment();
    expect(
      await recordWhatsAppEventForWebhook(db, HASH_KEY, button(target.waMessageId, "CANCEL"), NOW),
    ).toMatchObject({
      kind: "REPLY_APPLIED",
      appointmentId: target.appointment.id,
    });
    expect((await readAppointment(target.appointment.id)).status).toBe("CANCELLED");
    expect(await readAppointment(other.appointment.id)).toMatchObject({
      status: "BOOKED",
      cancelledBy: null,
      reminders: [
        { kind: "DAY_BEFORE", status: "SENT" },
        { kind: "HOUR_BEFORE", status: "PLANNED" },
      ],
    });
  });
});

describe("idempotence (CA2)", () => {
  it("un même événement reçu deux fois n'est traité qu'une fois", async () => {
    const { appointment, waMessageId } = await createAppointment();
    const event = button(waMessageId, "CONFIRM");
    expect(await recordWhatsAppEventForWebhook(db, HASH_KEY, event, NOW)).toMatchObject({
      kind: "REPLY_APPLIED",
    });
    // Renvoyé par Meta : reconnu comme déjà traité (ni journal « ignorée », ni seconde notification au pro).
    expect(await recordWhatsAppEventForWebhook(db, HASH_KEY, event, NOW)).toEqual({ kind: "DUPLICATE" });
    expect(await traces(event.eventId)).toHaveLength(1);
    expect((await readAppointment(appointment.id)).status).toBe("CONFIRMED");
  });

  it("le même événement reçu deux fois en même temps : un seul effet", async () => {
    const { waMessageId } = await createAppointment();
    const event = button(waMessageId, "CANCEL");
    const outcomes = await Promise.all([
      recordWhatsAppEventForWebhook(db, HASH_KEY, event, NOW),
      recordWhatsAppEventForWebhook(db, HASH_KEY, event, NOW),
    ]);
    expect(outcomes.map((outcome) => outcome.kind).sort()).toEqual(["DUPLICATE", "REPLY_APPLIED"]);
    expect(await traces(event.eventId)).toHaveLength(1);
  });

  it("« Je confirme » et « J'annule » en même temps : toujours annulé à la fin", async () => {
    const { appointment, waMessageId } = await createAppointment();
    await Promise.all([
      recordWhatsAppEventForWebhook(db, HASH_KEY, button(waMessageId, "CONFIRM"), NOW),
      recordWhatsAppEventForWebhook(db, HASH_KEY, button(waMessageId, "CANCEL"), NOW),
    ]);
    expect((await readAppointment(appointment.id)).status).toBe("CANCELLED");
  });
});

describe("réponses ignorées (CA4)", () => {
  it("rendez-vous commencé : ignoré (APPOINTMENT_PAST), rien ne change, la trace est gardée", async () => {
    const startsAt = new Date(NOW.getTime() - 2 * 3_600_000);
    const { appointment, waMessageId } = await createAppointment({ startsAt });
    const event = button(waMessageId, "CANCEL");
    expect(await recordWhatsAppEventForWebhook(db, HASH_KEY, event, NOW)).toMatchObject({
      kind: "REPLY_IGNORED",
      reply: "CANCEL",
      reason: "APPOINTMENT_PAST",
    });
    expect((await readAppointment(appointment.id)).status).toBe("BOOKED");
    expect(await traces(event.eventId)).toHaveLength(1);
  });

  it("à l'heure exacte du début : déjà « passé »", async () => {
    const { waMessageId } = await createAppointment({ startsAt: NOW });
    expect(
      await recordWhatsAppEventForWebhook(db, HASH_KEY, button(waMessageId, "CONFIRM"), NOW),
    ).toMatchObject({
      reason: "APPOINTMENT_PAST",
    });
  });

  it("« Je confirme » après « J'annule » : ignoré (APPOINTMENT_CANCELLED)", async () => {
    const { appointment, waMessageId } = await createAppointment();
    await recordWhatsAppEventForWebhook(db, HASH_KEY, button(waMessageId, "CANCEL"), NOW);
    expect(
      await recordWhatsAppEventForWebhook(db, HASH_KEY, button(waMessageId, "CONFIRM"), NOW),
    ).toMatchObject({
      kind: "REPLY_IGNORED",
      reply: "CONFIRM",
      reason: "APPOINTMENT_CANCELLED",
    });
    expect((await readAppointment(appointment.id)).status).toBe("CANCELLED");
  });

  it("« Je confirme » deux fois (deux appuis) : le second est ignoré (ALREADY_CONFIRMED)", async () => {
    const { waMessageId } = await createAppointment();
    await recordWhatsAppEventForWebhook(db, HASH_KEY, button(waMessageId, "CONFIRM"), NOW);
    expect(
      await recordWhatsAppEventForWebhook(db, HASH_KEY, button(waMessageId, "CONFIRM"), NOW),
    ).toMatchObject({
      reason: "ALREADY_CONFIRMED",
    });
  });

  it("autre bouton : ignoré (UNKNOWN_BUTTON)", async () => {
    const { appointment, waMessageId } = await createAppointment();
    expect(
      await recordWhatsAppEventForWebhook(db, HASH_KEY, button(waMessageId, undefined), NOW),
    ).toMatchObject({
      kind: "REPLY_IGNORED",
      reply: undefined,
      reason: "UNKNOWN_BUTTON",
    });
    expect((await readAppointment(appointment.id)).status).toBe("BOOKED");
  });

  it("réponse au message d'annulation (pas un rappel) : ignorée (NOT_A_REMINDER)", async () => {
    const { appointment } = await createAppointment();
    const waMessageId = `wamid.TEST-${randomUUID()}`;
    await db.reminder.create({
      data: {
        appointmentId: appointment.id,
        kind: "CANCELLED_BY_PROFESSIONAL",
        status: "SENT",
        waMessageId,
        locale: "fr",
        templateName: "annulation_par_le_professionnel",
        dueAt: NOW,
      },
    });
    expect(
      await recordWhatsAppEventForWebhook(db, HASH_KEY, button(waMessageId, "CONFIRM"), NOW),
    ).toMatchObject({
      reason: "NOT_A_REMINDER",
    });
  });

  it("professionnel en cours de suppression : ignorée (PROFESSIONAL_DELETING)", async () => {
    const leaving = await createTestProfessional(db);
    const leavingClient = await db.client.create({
      data: { professionalId: leaving.id, displayName: "Client", phoneE164: "+212600000972" },
    });
    const { appointment, waMessageId } = await createAppointment({
      professionalId: leaving.id,
      clientId: leavingClient.id,
    });
    await db.professional.update({ where: { id: leaving.id }, data: { deletionRequestedAt: NOW } });
    expect(
      await recordWhatsAppEventForWebhook(db, HASH_KEY, button(waMessageId, "CANCEL"), NOW),
    ).toMatchObject({
      reason: "PROFESSIONAL_DELETING",
    });
    expect((await readAppointment(appointment.id)).status).toBe("BOOKED");
  });

  it("rappel inconnu : noté seulement (UNKNOWN_MESSAGE)", async () => {
    const event = button(`wamid.INCONNU-${randomUUID()}`, "CANCEL");
    expect(await recordWhatsAppEventForWebhook(db, HASH_KEY, event, NOW)).toEqual({
      kind: "UNKNOWN_MESSAGE",
    });
    expect(await traces(event.eventId)).toEqual([{ kind: "BUTTON_REPLY" }]);
  });
});

describe("statuts de livraison (CA5)", () => {
  async function reminderOf(reminderId: string) {
    return db.reminder.findUniqueOrThrow({
      where: { id: reminderId },
      select: { status: true, errorCode: true },
    });
  }

  it("SENT → DELIVERED → READ", async () => {
    const { waMessageId, reminderId } = await createAppointment();
    expect(await recordWhatsAppEventForWebhook(db, HASH_KEY, status(waMessageId, "SENT"), NOW)).toEqual({
      kind: "STATUS_UNCHANGED",
      reminderId,
      status: "SENT",
    });
    expect(await recordWhatsAppEventForWebhook(db, HASH_KEY, status(waMessageId, "DELIVERED"), NOW)).toEqual({
      kind: "STATUS_UPDATED",
      reminderId,
      status: "DELIVERED",
    });
    await recordWhatsAppEventForWebhook(db, HASH_KEY, status(waMessageId, "READ"), NOW);
    expect(await reminderOf(reminderId)).toEqual({ status: "READ", errorCode: null });
  });

  it("dans le désordre : READ puis DELIVERED reste READ", async () => {
    const { waMessageId, reminderId } = await createAppointment();
    await recordWhatsAppEventForWebhook(db, HASH_KEY, status(waMessageId, "READ"), NOW);
    expect(
      await recordWhatsAppEventForWebhook(db, HASH_KEY, status(waMessageId, "DELIVERED"), NOW),
    ).toMatchObject({
      kind: "STATUS_UNCHANGED",
      status: "READ",
    });
    expect(await reminderOf(reminderId)).toEqual({ status: "READ", errorCode: null });
  });

  it("deux statuts du même message en même temps : le plus avancé l'emporte", async () => {
    const { waMessageId, reminderId } = await createAppointment();
    await Promise.all([
      recordWhatsAppEventForWebhook(db, HASH_KEY, status(waMessageId, "READ"), NOW),
      recordWhatsAppEventForWebhook(db, HASH_KEY, status(waMessageId, "DELIVERED"), NOW),
    ]);
    expect((await reminderOf(reminderId)).status).toBe("READ");
  });

  it("failed → FAILED avec le code de Meta", async () => {
    const { waMessageId, reminderId } = await createAppointment();
    await recordWhatsAppEventForWebhook(db, HASH_KEY, status(waMessageId, "FAILED", [131049]), NOW);
    expect(await reminderOf(reminderId)).toEqual({ status: "FAILED", errorCode: "131049" });
    // Un statut en retard ne le fait pas revenir.
    await recordWhatsAppEventForWebhook(db, HASH_KEY, status(waMessageId, "DELIVERED"), NOW);
    expect(await reminderOf(reminderId)).toEqual({ status: "FAILED", errorCode: "131049" });
  });

  it("failed sans code : errorCode UNKNOWN", async () => {
    const { waMessageId, reminderId } = await createAppointment();
    await recordWhatsAppEventForWebhook(db, HASH_KEY, status(waMessageId, "FAILED"), NOW);
    expect(await reminderOf(reminderId)).toEqual({ status: "FAILED", errorCode: "UNKNOWN" });
  });

  it("statut d'un message qui n'est pas un rappel (code de connexion…) : noté seulement", async () => {
    const event = status(`wamid.AUTRE-${randomUUID()}`, "DELIVERED");
    expect(await recordWhatsAppEventForWebhook(db, HASH_KEY, event, NOW)).toEqual({
      kind: "UNKNOWN_MESSAGE",
    });
    expect(await traces(event.eventId)).toEqual([{ kind: "STATUS" }]);
  });

  it("statut répété par Meta : DUPLICATE", async () => {
    const { waMessageId } = await createAppointment();
    await recordWhatsAppEventForWebhook(db, HASH_KEY, status(waMessageId, "DELIVERED"), NOW);
    expect(await recordWhatsAppEventForWebhook(db, HASH_KEY, status(waMessageId, "DELIVERED"), NOW)).toEqual({
      kind: "DUPLICATE",
    });
  });
});

describe("message libre (CA6)", () => {
  it("seule la trace INBOUND_TEXT est gardée", async () => {
    const eventId = `wamid.LIBRE-${randomUUID()}`;
    expect(await recordWhatsAppEventForWebhook(db, HASH_KEY, { kind: "INBOUND_TEXT", eventId }, NOW)).toEqual(
      {
        kind: "INBOUND_TEXT_RECORDED",
      },
    );
    expect(await recordWhatsAppEventForWebhook(db, HASH_KEY, { kind: "INBOUND_TEXT", eventId }, NOW)).toEqual(
      {
        kind: "DUPLICATE",
      },
    );
    expect(await traces(eventId)).toEqual([{ kind: "INBOUND_TEXT" }]);
  });
});
