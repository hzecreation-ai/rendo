import { afterAll, afterEach, beforeAll, describe, expect, inject, it } from "vitest";
import { createDbClient } from "./client";
import type { Professional, ReminderKind } from "./generated/prisma/client";
import {
  type ReminderOutcomeForJob,
  claimDueReminderForJob,
  failInterruptedRemindersForJob,
  releaseClaimedReminderForJob,
  sendClaimedReminderForJob,
} from "./reminder-dispatch";
import { createTestProfessional, testAppointmentData } from "./testing";

// Ticket 021-c, CA1 et CA5 : choix des messages dus avec `FOR UPDATE SKIP LOCKED`, marque « envoi en cours »,
// écriture du résultat, envoi interrompu ; dans une vraie base (jetable, migrée).
//
// La base est partagée avec les autres fichiers de tests : tous les messages de ce fichier sont dus en 2001, et
// `NOW` aussi, si bien que seuls eux sont dus ; ils sont effacés après chaque test.
const db = createDbClient(inject("migratedDatabaseUrl"));
const otherConnection = createDbClient(inject("migratedDatabaseUrl"));

const NOW = new Date("2001-06-01T12:00:00Z");
const HOUR_MS = 3_600_000;

let pro: Professional;
let clientId: string;
let createdAppointmentIds: string[] = [];
let nextSlot = 0;

beforeAll(async () => {
  pro = await createTestProfessional(db, { displayName: "Nadia Tazi" });
  const client = await db.client.create({
    data: { professionalId: pro.id, displayName: "Client test", phoneE164: "+212600000971" },
  });
  clientId = client.id;
});

afterEach(async () => {
  await db.appointment.deleteMany({ where: { id: { in: createdAppointmentIds } } });
  createdAppointmentIds = [];
});

afterAll(async () => {
  await db.$disconnect();
  await otherConnection.$disconnect();
});

/** Rendez-vous le lendemain de `NOW` (un créneau différent à chaque appel) avec un message dû à `dueAt`. */
async function dueReminder(
  options: { dueAt?: Date; kind?: ReminderKind; attempts?: number; errorCode?: string | null } = {},
) {
  nextSlot += 1;
  const startsAt = new Date(NOW.getTime() + 24 * HOUR_MS + nextSlot * 2 * HOUR_MS);
  const appointment = await db.appointment.create({
    data: { ...testAppointmentData(pro.id, clientId, startsAt), mode: "IN_PERSON" },
  });
  createdAppointmentIds.push(appointment.id);
  return db.reminder.create({
    data: {
      appointmentId: appointment.id,
      kind: options.kind ?? "DAY_BEFORE",
      templateName: "rappel_sur_place",
      locale: "fr",
      dueAt: options.dueAt ?? new Date(NOW.getTime() - nextSlot * 60_000),
      attempts: options.attempts ?? 0,
      errorCode: options.errorCode ?? null,
    },
  });
}

const sent = (waMessageId: string): ReminderOutcomeForJob => ({
  status: "SENT",
  waMessageId,
  templateName: "rappel_sur_place",
});

describe("choix d'un message dû", () => {
  it("le plus ancien message dû : tentative comptée, marque « envoi en cours » posée", async () => {
    const recent = await dueReminder({ dueAt: new Date(NOW.getTime() - 60_000) });
    const older = await dueReminder({ dueAt: new Date(NOW.getTime() - 3_600_000) });

    const claim = await claimDueReminderForJob(db, NOW);

    expect(claim).toEqual({
      reminderId: older.id,
      appointmentId: older.appointmentId,
      attempt: 1,
      dueAt: older.dueAt,
    });
    const row = await db.reminder.findUniqueOrThrow({ where: { id: older.id } });
    expect(row).toMatchObject({ status: "PLANNED", attempts: 1, errorCode: "SENDING" });
    expect((await db.reminder.findUniqueOrThrow({ where: { id: recent.id } })).attempts).toBe(0);
  });

  it("ni un message pas encore dû, ni déjà en cours d'envoi, ni à 3 tentatives, ni exclu", async () => {
    await dueReminder({ dueAt: new Date(NOW.getTime() + 60_000) });
    await dueReminder({ errorCode: "SENDING", attempts: 1 });
    await dueReminder({ attempts: 3 });
    const excluded = await dueReminder();
    const sentAlready = await dueReminder();
    await db.reminder.update({ where: { id: sentAlready.id }, data: { status: "SENT" } });

    expect(await claimDueReminderForJob(db, NOW, [excluded.id])).toBeNull();
  });

  it("un nouvel essai (échec passager) est repris au passage suivant", async () => {
    const retried = await dueReminder({ attempts: 1, errorCode: "UNAVAILABLE" });
    expect(await claimDueReminderForJob(db, NOW)).toMatchObject({ reminderId: retried.id, attempt: 2 });
  });

  it("une ligne verrouillée par un autre passage est sautée, sans attendre (SKIP LOCKED)", async () => {
    const first = await dueReminder({ dueAt: new Date(NOW.getTime() - 2 * 60_000) });
    const second = await dueReminder({ dueAt: new Date(NOW.getTime() - 60_000) });

    const claimedMeanwhile = await otherConnection.$transaction(async (tx) => {
      await tx.$queryRaw`SELECT "id" FROM "Reminder" WHERE "id" = ${first.id}::uuid FOR UPDATE`;
      // Pendant que l'autre passage tient la première ligne, celui-ci prend la seconde.
      return claimDueReminderForJob(db, NOW);
    });

    expect(claimedMeanwhile?.reminderId).toBe(second.id);
  });

  it("dix passages en même temps sur cinq messages : chaque message choisi une seule fois", async () => {
    const reminders = await Promise.all([1, 2, 3, 4, 5].map(() => dueReminder()));

    const claims = await Promise.all(
      Array.from({ length: 10 }, (_, index) =>
        claimDueReminderForJob(index % 2 === 0 ? db : otherConnection, NOW),
      ),
    );

    const claimedIds = claims.flatMap((claim) => (claim ? [claim.reminderId] : []));
    expect(claimedIds.sort()).toEqual(reminders.map((reminder) => reminder.id).sort());
    const rows = await db.reminder.findMany({ where: { id: { in: claimedIds } } });
    expect(rows.every((row) => row.attempts === 1)).toBe(true);
  });
});

describe("envoi d'un message choisi", () => {
  it("succès : SENT, sentAt, waMessageId, modèle utilisé et un UsageEvent WA_UTILITY", async () => {
    const reminder = await dueReminder();
    const claim = (await claimDueReminderForJob(db, NOW))!;

    const outcome = await sendClaimedReminderForJob(db, claim, NOW, async (due) => {
      expect(due).toMatchObject({
        id: reminder.id,
        kind: "DAY_BEFORE",
        locale: "fr",
        attempt: 1,
        appointment: { status: "BOOKED", professionalName: "Nadia Tazi", clientPhoneE164: "+212600000971" },
      });
      return { ...sent("wamid.INT-1"), templateName: "rappel_visio" };
    });

    expect(outcome?.status).toBe("SENT");
    const row = await db.reminder.findUniqueOrThrow({ where: { id: reminder.id } });
    expect(row).toMatchObject({
      status: "SENT",
      sentAt: NOW,
      waMessageId: "wamid.INT-1",
      templateName: "rappel_visio",
      errorCode: null,
      attempts: 1,
    });
    const usage = await db.usageEvent.findMany({ where: { refId: reminder.id } });
    expect(usage).toMatchObject([
      { professionalId: pro.id, kind: "WA_UTILITY", quantity: 1, occurredAt: NOW },
    ]);
  });

  it("lien personnel créé dans la transaction : seul son hash est gardé", async () => {
    const reminder = await dueReminder();
    const claim = (await claimDueReminderForJob(db, NOW))!;
    let token = "";
    await sendClaimedReminderForJob(db, claim, NOW, async (_due, tools) => {
      token = await tools.createAccessLink("MANAGE");
      return sent("wamid.INT-2");
    });
    const links = await db.accessLink.findMany({ where: { appointmentId: reminder.appointmentId } });
    expect(links).toHaveLength(1);
    expect(links[0]?.purpose).toBe("MANAGE");
    expect(token).toMatch(/^[A-Za-z0-9_-]{22}$/);
    expect(links[0]?.tokenHash).not.toBe(token);
  });

  it("message sauté : SKIPPED, la tentative n'est pas comptée", async () => {
    const reminder = await dueReminder();
    const claim = (await claimDueReminderForJob(db, NOW))!;
    await sendClaimedReminderForJob(db, claim, NOW, async () => ({ status: "SKIPPED" }));
    expect(await db.reminder.findUniqueOrThrow({ where: { id: reminder.id } })).toMatchObject({
      status: "SKIPPED",
      attempts: 0,
      errorCode: null,
    });
    expect(await db.usageEvent.count({ where: { refId: reminder.id } })).toBe(0);
  });

  it.each(["PLANNED", "FAILED"] as const)("échec → %s avec errorCode, marque levée", async (status) => {
    const reminder = await dueReminder();
    const claim = (await claimDueReminderForJob(db, NOW))!;
    await sendClaimedReminderForJob(db, claim, NOW, async () => ({ status, errorCode: "RATE_LIMITED" }));
    expect(await db.reminder.findUniqueOrThrow({ where: { id: reminder.id } })).toMatchObject({
      status,
      attempts: 1,
      errorCode: "RATE_LIMITED",
    });
  });

  it("deux envois du même message en même temps : un seul appel à l'envoi", async () => {
    await dueReminder();
    const claim = (await claimDueReminderForJob(db, NOW))!;
    let sendCount = 0;
    const send = async () => {
      sendCount += 1;
      await new Promise((resolve) => setTimeout(resolve, 50));
      return sent(`wamid.INT-DOUBLE-${sendCount}`);
    };
    const outcomes = await Promise.all([
      sendClaimedReminderForJob(db, claim, NOW, send),
      sendClaimedReminderForJob(otherConnection, claim, NOW, send),
    ]);
    expect(sendCount).toBe(1);
    expect(outcomes.filter((outcome) => outcome === null)).toHaveLength(1);
  });

  it("erreur pendant l'envoi : rien d'écrit (ni lien), la marque reste ; levée ensuite pour un nouvel essai", async () => {
    const reminder = await dueReminder();
    const claim = (await claimDueReminderForJob(db, NOW))!;
    await expect(
      sendClaimedReminderForJob(db, claim, NOW, async (_due, tools) => {
        await tools.createAccessLink("MANAGE");
        throw new Error("panne de test");
      }),
    ).rejects.toThrow("panne de test");
    expect(await db.accessLink.count({ where: { appointmentId: reminder.appointmentId } })).toBe(0);
    expect((await db.reminder.findUniqueOrThrow({ where: { id: reminder.id } })).errorCode).toBe("SENDING");

    expect(
      await releaseClaimedReminderForJob(db, claim, { status: "PLANNED", errorCode: "UNAVAILABLE" }),
    ).toBe(true);
    expect(await db.reminder.findUniqueOrThrow({ where: { id: reminder.id } })).toMatchObject({
      status: "PLANNED",
      errorCode: "UNAVAILABLE",
      attempts: 1,
    });
    // Une seconde levée (ou une levée tardive) n'a plus d'effet.
    expect(await releaseClaimedReminderForJob(db, claim, { status: "FAILED", errorCode: "X" })).toBe(false);
  });

  it("message dont la marque a été retirée entre-temps : rien n'est envoyé", async () => {
    const reminder = await dueReminder();
    const claim = (await claimDueReminderForJob(db, NOW))!;
    await db.reminder.update({
      where: { id: reminder.id },
      data: { status: "FAILED", errorCode: "OUTCOME_UNKNOWN" },
    });
    let isCalled = false;
    expect(
      await sendClaimedReminderForJob(db, claim, NOW, async () => {
        isCalled = true;
        return sent("wamid.INT-3");
      }),
    ).toBeNull();
    expect(isCalled).toBe(false);
  });

  // Ajouté par la QA (revue du 17/12/2026) : seule la marque distingue ce cas (statut et tentatives inchangés).
  it("marque levée pour un nouvel essai : l'ancien choix n'envoie plus rien", async () => {
    await dueReminder();
    const claim = (await claimDueReminderForJob(db, NOW))!;
    await releaseClaimedReminderForJob(db, claim, { status: "PLANNED", errorCode: "UNAVAILABLE" });
    let isCalled = false;
    expect(
      await sendClaimedReminderForJob(db, claim, NOW, async () => {
        isCalled = true;
        return sent("wamid.INT-6");
      }),
    ).toBeNull();
    expect(isCalled).toBe(false);
  });
});

describe("envoi interrompu", () => {
  const twoMinutesLater = new Date(NOW.getTime() + 2 * 60_000);

  it("message resté « en cours d'envoi », sans verrou, choisi il y a 2 minutes → FAILED OUTCOME_UNKNOWN", async () => {
    const interrupted = await dueReminder();
    await claimDueReminderForJob(db, NOW);
    expect((await db.reminder.findUniqueOrThrow({ where: { id: interrupted.id } })).lastAttemptAt).toEqual(
      NOW,
    );

    expect(await failInterruptedRemindersForJob(db, twoMinutesLater)).toBe(1);

    expect(await db.reminder.findUniqueOrThrow({ where: { id: interrupted.id } })).toMatchObject({
      status: "FAILED",
      errorCode: "OUTCOME_UNKNOWN",
      attempts: 1,
    });
    expect(await claimDueReminderForJob(db, twoMinutesLater)).toBeNull();
  });

  it("un envoi choisi à l'instant par un autre passage, pas encore verrouillé, n'est pas touché", async () => {
    const reminder = await dueReminder();
    const claim = (await claimDueReminderForJob(db, NOW))!;

    expect(await failInterruptedRemindersForJob(db, new Date(NOW.getTime() + 60_000))).toBe(0);

    expect(await sendClaimedReminderForJob(db, claim, NOW, async () => sent("wamid.INT-5"))).toMatchObject({
      status: "SENT",
    });
    expect((await db.reminder.findUniqueOrThrow({ where: { id: reminder.id } })).status).toBe("SENT");
  });

  it("un envoi en cours dans un autre passage (ligne verrouillée) n'est pas touché, même tard", async () => {
    const reminder = await dueReminder();
    const claim = (await claimDueReminderForJob(db, NOW))!;
    let failedMeanwhile = -1;

    await sendClaimedReminderForJob(otherConnection, claim, NOW, async () => {
      failedMeanwhile = await failInterruptedRemindersForJob(db, new Date(NOW.getTime() + 60 * 60_000));
      return sent("wamid.INT-4");
    });

    expect(failedMeanwhile).toBe(0);
    expect((await db.reminder.findUniqueOrThrow({ where: { id: reminder.id } })).status).toBe("SENT");
  });
});
