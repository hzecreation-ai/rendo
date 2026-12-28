import {
  type DbClient,
  type Professional,
  createDbClient,
  findAccessLinkAppointment,
  forProfessional,
  hashAccessToken,
} from "@rdv/db";
import {
  createMigratedTestDatabase,
  createTestProfessional,
  dropTestDatabase,
  suspendTestProfessional,
  testAppointmentData,
  testPaymentData,
  withoutSubscriptionTables,
} from "@rdv/db/testing";
import { buildCancelledByProMessage, buildReminderMessage } from "@rdv/i18n";
import { FakeWhatsAppClient, type FakeSentWhatsAppMessage } from "@rdv/integrations";
import { afterAll, afterEach, beforeAll, describe, expect, it } from "vitest";
import { runScheduledPass } from "./scheduled-pass";
import { sendDueReminders } from "./send-due-reminders";

// Ticket 021-c, CA1 à CA8 : envoi des messages dus dans une vraie base (jetable, migrée), avec le faux WhatsApp et
// une horloge simulée : veille, une heure avant, annulation, échec puis réussite, trois échecs, issue inconnue,
// double exécution, 500 messages au même passage, arabe, nom très long.
const NBSP = " ";
const MINUTE_MS = 60_000;
const HOUR_MS = 60 * MINUTE_MS;
const CLIENT_PHONE = "+212612345678";

let databaseUrl: string;
let db: DbClient;
let otherConnection: DbClient;
let pro: Professional;
let clientId: string;

beforeAll(async () => {
  databaseUrl = await createMigratedTestDatabase();
  db = createDbClient(databaseUrl);
  otherConnection = createDbClient(databaseUrl);
  pro = await createTestProfessional(db, { displayName: "Nadia Tazi" });
  const client = await db.client.create({
    data: { professionalId: pro.id, displayName: "Client secret", phoneE164: CLIENT_PHONE },
  });
  clientId = client.id;
}, 60_000);

afterEach(async () => {
  // Chaque test part d'une base sans rendez-vous (les messages et les liens suivent par cascade).
  await db.appointment.deleteMany({});
  await db.usageEvent.deleteMany({});
});

afterAll(async () => {
  await db?.$disconnect();
  await otherConnection?.$disconnect();
  if (databaseUrl) await dropTestDatabase(databaseUrl);
});

/** Rendez-vous d'une heure avec ses deux rappels, comme à la réservation (ticket 015). */
async function bookAppointment(
  startsAt: Date,
  options: { locale?: "fr" | "ar"; mode?: "VIDEO" | "IN_PERSON" } = {},
) {
  const appointment = await db.appointment.create({
    data: {
      ...testAppointmentData(pro.id, clientId, startsAt),
      mode: options.mode ?? "IN_PERSON",
    },
  });
  await db.reminder.createMany({
    data: [
      { kind: "DAY_BEFORE" as const, dueAt: new Date(startsAt.getTime() - 24 * HOUR_MS) },
      { kind: "HOUR_BEFORE" as const, dueAt: new Date(startsAt.getTime() - HOUR_MS) },
    ].map(({ kind, dueAt }) => ({
      appointmentId: appointment.id,
      kind,
      dueAt,
      locale: options.locale ?? "fr",
      templateName: "rappel_sur_place",
    })),
  });
  return appointment;
}

function setup(start: string, options: { isVideoVisible?: boolean } = {}) {
  const clock = { now: new Date(start) };
  const logs: string[] = [];
  const whatsApp = new FakeWhatsAppClient({ log: (line) => logs.push(line) });
  const deps = {
    db,
    whatsApp,
    clock: () => clock.now,
    log: (line: string) => logs.push(line),
    ...(options.isVideoVisible === undefined ? {} : { isVideoVisible: options.isVideoVisible }),
  };
  return {
    clock,
    logs,
    whatsApp,
    run: () => sendDueReminders(deps),
    advance: (minutes: number) => {
      clock.now = new Date(clock.now.getTime() + minutes * MINUTE_MS);
    },
  };
}

const reminderOf = (
  appointmentId: string,
  kind: "DAY_BEFORE" | "HOUR_BEFORE" | "CANCELLED_BY_PROFESSIONAL",
) => db.reminder.findUniqueOrThrow({ where: { appointmentId_kind: { appointmentId, kind } } });

const variablesOf = (message: FakeSentWhatsAppMessage | undefined) =>
  message?.bodyVariables as Readonly<Record<string, string>>;

describe("rappels de la veille et d'une heure avant", () => {
  it("veille : rappel_sur_place, variables du modèle, lien MANAGE valide, SENT et UsageEvent", async () => {
    const startsAt = new Date("2027-01-13T16:00:00Z");
    const appointment = await bookAppointment(startsAt);
    const { run, whatsApp, clock } = setup("2027-01-12T16:02:00Z");

    expect(await run()).toMatchObject({ sent: 1, skipped: 0, retryLater: 0, failed: 0 });

    expect(whatsApp.sentMessages).toHaveLength(1);
    const message = whatsApp.sentMessages[0]!;
    expect(message).toMatchObject({ to: CLIENT_PHONE, templateName: "rappel_sur_place", language: "fr" });
    expect(message.urlButton).toBeUndefined();
    const variables = variablesOf(message);
    expect(Object.keys(variables).sort()).toEqual(["date", "manage_token", "pro_name", "time"]);
    expect(variables).toMatchObject({
      pro_name: "Nadia Tazi",
      date: "mercredi 13 janvier",
      time: `16${NBSP}h${NBSP}00 (heure du Maroc, GMT)`,
    });
    const link = await findAccessLinkAppointment(
      db,
      hashAccessToken(variables.manage_token!)!,
      "MANAGE",
      clock.now,
    );
    expect(link?.appointmentId).toBe(appointment.id);

    // Le texte lu par le client, reconstruit à partir des clés `whatsapp.*` et des variables envoyées.
    const text = buildReminderMessage(
      "fr",
      {
        proName: variables.pro_name!,
        date: variables.date!,
        time: `16${NBSP}h${NBSP}00`,
        manageUrl: `https://rendo.ma/rdv/${variables.manage_token}`,
      },
      { isVideo: false },
    );
    expect(text.body).toContain(
      `Rappel de votre rendez-vous avec Nadia Tazi le mercredi 13 janvier à 16${NBSP}h${NBSP}00 (heure du Maroc, GMT).`,
    );

    const dayBefore = await reminderOf(appointment.id, "DAY_BEFORE");
    expect(dayBefore).toMatchObject({
      status: "SENT",
      sentAt: clock.now,
      waMessageId: message.messageId,
      attempts: 1,
      errorCode: null,
      templateName: "rappel_sur_place",
    });
    expect((await reminderOf(appointment.id, "HOUR_BEFORE")).status).toBe("PLANNED");
    expect(await db.usageEvent.findMany({ where: { refId: dayBefore.id } })).toMatchObject([
      { professionalId: pro.id, kind: "WA_UTILITY", quantity: 1 },
    ]);
  });

  it("une heure avant : le second rappel part au passage suivant son heure, le premier n'est pas renvoyé", async () => {
    const startsAt = new Date("2027-01-13T16:00:00Z");
    const appointment = await bookAppointment(startsAt);
    const { run, whatsApp, clock } = setup("2027-01-12T16:00:00Z");
    await run();
    clock.now = new Date("2027-01-13T14:55:00Z");
    expect((await run()).sent).toBe(0);
    clock.now = new Date("2027-01-13T15:00:00Z");
    expect((await run()).sent).toBe(1);

    expect(whatsApp.sentMessages).toHaveLength(2);
    expect((await reminderOf(appointment.id, "HOUR_BEFORE")).status).toBe("SENT");
    // Deux liens MANAGE : un par rappel.
    expect(await db.accessLink.count({ where: { appointmentId: appointment.id, purpose: "MANAGE" } })).toBe(
      2,
    );
  });

  it("aucun message dû : rien n'est envoyé, une ligne de journal", async () => {
    await bookAppointment(new Date("2027-01-13T16:00:00Z"));
    const { run, whatsApp, logs } = setup("2027-01-12T15:59:00Z");
    expect(await run()).toEqual({ sent: 0, skipped: 0, retryLater: 0, failed: 0, interrupted: 0 });
    expect(whatsApp.sentMessages).toEqual([]);
    expect(logs).toEqual(["Rappels : aucun message dû."]);
  });

  it("l'heure du message est celle du Maroc (décision 25)", async () => {
    await bookAppointment(new Date("2027-01-13T09:30:00Z"));
    const { run, whatsApp } = setup("2027-01-12T09:30:00Z");
    await run();
    expect(variablesOf(whatsApp.sentMessages[0])).toMatchObject({
      date: "mercredi 13 janvier",
      time: `9${NBSP}h${NBSP}30 (heure du Maroc, GMT)`,
    });
  });

  it("rendez-vous en arabe : modèle arabe, date et heure en arabe ; nom en arabe gardé", async () => {
    await db.professional.update({ where: { id: pro.id }, data: { displayName: "نادية التازي" } });
    try {
      await bookAppointment(new Date("2026-12-16T16:00:00Z"), { locale: "ar" });
      const { run, whatsApp } = setup("2026-12-15T16:00:00Z");
      await run();
      expect(whatsApp.sentMessages[0]?.language).toBe("ar");
      expect(variablesOf(whatsApp.sentMessages[0])).toMatchObject({
        pro_name: "نادية التازي",
        date: "الأربعاء 16 دجنبر",
        time: "16:00 (بتوقيت المغرب، GMT)",
      });
    } finally {
      await db.professional.update({ where: { id: pro.id }, data: { displayName: "Nadia Tazi" } });
    }
  });

  it("nom très long avec retours à la ligne : une seule ligne, rien de coupé", async () => {
    const longName = `Nadia\n\tTazi ${"très-long-".repeat(30)}  fin`;
    await db.professional.update({ where: { id: pro.id }, data: { displayName: longName } });
    try {
      await bookAppointment(new Date("2027-01-13T16:00:00Z"));
      const { run, whatsApp } = setup("2027-01-12T16:00:00Z");
      await run();
      expect(variablesOf(whatsApp.sentMessages[0])?.pro_name).toBe(
        `Nadia Tazi ${"très-long-".repeat(30)} fin`,
      );
    } finally {
      await db.professional.update({ where: { id: pro.id }, data: { displayName: "Nadia Tazi" } });
    }
  });

  it("visio visible et rendez-vous en visio : rappel_visio avec le lien JOIN_VIDEO en bouton", async () => {
    const appointment = await bookAppointment(new Date("2027-01-13T16:00:00Z"), { mode: "VIDEO" });
    const { run, whatsApp, clock } = setup("2027-01-12T16:00:00Z", { isVideoVisible: true });
    await run();
    const message = whatsApp.sentMessages[0]!;
    expect(message.templateName).toBe("rappel_visio");
    expect(message.urlButton?.index).toBe(2);
    const link = await findAccessLinkAppointment(
      db,
      hashAccessToken(message.urlButton!.value)!,
      "JOIN_VIDEO",
      clock.now,
    );
    expect(link?.appointmentId).toBe(appointment.id);
    expect((await reminderOf(appointment.id, "DAY_BEFORE")).templateName).toBe("rappel_visio");
  });

  it("visio cachée (défaut) : un rendez-vous en visio reçoit rappel_sur_place, sans lien de visio", async () => {
    const appointment = await bookAppointment(new Date("2027-01-13T16:00:00Z"), { mode: "VIDEO" });
    const { run, whatsApp } = setup("2027-01-12T16:00:00Z");
    await run();
    expect(whatsApp.sentMessages[0]).toMatchObject({ templateName: "rappel_sur_place" });
    expect(whatsApp.sentMessages[0]?.urlButton).toBeUndefined();
    expect(
      await db.accessLink.count({ where: { appointmentId: appointment.id, purpose: "JOIN_VIDEO" } }),
    ).toBe(0);
  });
});

describe("revérification et messages devenus inutiles (CA4, CA6)", () => {
  it("rappel « une heure avant » dû mais rendez-vous commencé → SKIPPED, rien n'est envoyé", async () => {
    const appointment = await bookAppointment(new Date("2027-01-13T16:00:00Z"));
    await db.reminder.update({
      where: { appointmentId_kind: { appointmentId: appointment.id, kind: "DAY_BEFORE" } },
      data: { status: "SENT" },
    });
    const { run, whatsApp } = setup("2027-01-13T16:00:00Z");
    expect(await run()).toMatchObject({ sent: 0, skipped: 1 });
    expect(whatsApp.sentMessages).toEqual([]);
    expect(await reminderOf(appointment.id, "HOUR_BEFORE")).toMatchObject({ status: "SKIPPED", attempts: 0 });
  });

  it("tâche arrêtée longtemps : la veille sautée, seul le rappel « une heure avant » part", async () => {
    const appointment = await bookAppointment(new Date("2027-01-13T16:00:00Z"));
    const { run, whatsApp } = setup("2027-01-13T15:10:00Z");
    expect(await run()).toMatchObject({ sent: 1, skipped: 1 });
    expect(whatsApp.sentMessages).toHaveLength(1);
    expect((await reminderOf(appointment.id, "DAY_BEFORE")).status).toBe("SKIPPED");
    expect((await reminderOf(appointment.id, "HOUR_BEFORE")).status).toBe("SENT");
  });

  it("rappel en échec puis rendez-vous annulé : jamais envoyé au nouvel essai", async () => {
    const appointment = await bookAppointment(new Date("2027-01-13T16:00:00Z"));
    const { run, whatsApp, advance } = setup("2027-01-12T16:00:00Z");
    whatsApp.failNextSendWith("UNAVAILABLE");
    expect(await run()).toMatchObject({ retryLater: 1 });

    // Annulé sans passer par la couche d'accès (qui sauterait déjà le rappel) : seule la revérification protège.
    await db.appointment.update({ where: { id: appointment.id }, data: { status: "CANCELLED" } });
    advance(5);
    expect(await run()).toMatchObject({ sent: 0, skipped: 1 });
    expect(whatsApp.sentMessages).toEqual([]);
    expect((await reminderOf(appointment.id, "DAY_BEFORE")).status).toBe("SKIPPED");
  });
});

describe("message d'annulation par le professionnel", () => {
  it("créé par l'annulation, envoyé au passage suivant : modèle, variables, texte du PO, sans lien", async () => {
    const startsAt = new Date("2027-01-13T16:00:00Z");
    const appointment = await bookAppointment(startsAt);
    const cancelledAt = new Date("2027-01-11T10:00:00Z");
    expect(
      await forProfessional(db, pro.id).cancelAppointmentAsProfessional(appointment.id, cancelledAt),
    ).toBe("CANCELLED");
    const { run, whatsApp } = setup("2027-01-11T10:05:00Z");

    expect(await run()).toMatchObject({ sent: 1 });

    const message = whatsApp.sentMessages[0]!;
    expect(message).toMatchObject({ to: CLIENT_PHONE, templateName: "annulation_par_le_professionnel" });
    expect(message.urlButton).toBeUndefined();
    const variables = variablesOf(message);
    expect(Object.keys(variables).sort()).toEqual(["date", "pro_name", "time"]);
    expect(
      buildCancelledByProMessage("fr", {
        proName: variables.pro_name!,
        date: variables.date!,
        time: `16${NBSP}h${NBSP}00`,
      }).body,
    ).toBe(
      "Bonjour,\n" +
        `Nadia Tazi a annulé votre rendez-vous du mercredi 13 janvier à 16${NBSP}h${NBSP}00 (heure du Maroc, GMT).\n` +
        "Pour un autre rendez-vous, contactez directement votre professionnel.",
    );
    expect(variables.time).toBe(`16${NBSP}h${NBSP}00 (heure du Maroc, GMT)`);
    expect(await db.accessLink.count({ where: { appointmentId: appointment.id } })).toBe(0);
    expect((await reminderOf(appointment.id, "CANCELLED_BY_PROFESSIONAL")).status).toBe("SENT");
    // Les rappels prévus ont été sautés par l'annulation : un seul message pour ce rendez-vous.
    expect((await reminderOf(appointment.id, "DAY_BEFORE")).status).toBe("SKIPPED");
  });

  it("message d'annulation pas parti avant le début du rendez-vous → SKIPPED", async () => {
    const appointment = await bookAppointment(new Date("2027-01-13T16:00:00Z"));
    await forProfessional(db, pro.id).cancelAppointmentAsProfessional(
      appointment.id,
      new Date("2027-01-13T15:58:00Z"),
    );
    const { run, whatsApp } = setup("2027-01-13T16:00:00Z");
    expect(await run()).toMatchObject({ sent: 0, skipped: 1 });
    expect(whatsApp.sentMessages).toEqual([]);
  });
});

describe("professionnel en cours de suppression (ticket 054)", () => {
  /** Professionnel neuf avec un client et un rendez-vous BOOKED à `startsAt`, rappels prévus. */
  async function deletingProAppointment(startsAt: Date) {
    const deletingPro = await createTestProfessional(db, { displayName: "Professionnel 054" });
    const client = await db.client.create({
      data: { professionalId: deletingPro.id, displayName: "Client 054", phoneE164: "+212612340054" },
    });
    const appointment = await db.appointment.create({
      data: { ...testAppointmentData(deletingPro.id, client.id, startsAt), mode: "IN_PERSON" },
    });
    await db.reminder.createMany({
      data: [
        {
          kind: "DAY_BEFORE" as const,
          dueAt: new Date(startsAt.getTime() - 24 * HOUR_MS),
          status: "SENT" as const,
        },
        { kind: "HOUR_BEFORE" as const, dueAt: new Date(startsAt.getTime() - HOUR_MS) },
      ].map((reminder) => ({
        ...reminder,
        appointmentId: appointment.id,
        locale: "fr" as const,
        templateName: "rappel_sur_place",
      })),
    });
    return { deletingPro, appointment };
  }

  it("filet (CA2) : un rappel « une heure avant » en retard resté prévu ne part pas → SKIPPED", async () => {
    const { deletingPro, appointment } = await deletingProAppointment(new Date("2027-01-13T16:00:00Z"));
    // Demande posée sans passer par `requestAccountDeletion` (qui sauterait déjà le rappel) : seul le filet protège.
    await db.professional.update({
      where: { id: deletingPro.id },
      data: { deletionRequestedAt: new Date("2027-01-13T15:20:00Z") },
    });
    const { run, whatsApp } = setup("2027-01-13T15:30:00Z");

    expect(await run()).toMatchObject({ sent: 0, skipped: 1 });
    expect(whatsApp.sentMessages).toEqual([]);
    expect(await reminderOf(appointment.id, "HOUR_BEFORE")).toMatchObject({ status: "SKIPPED", attempts: 0 });
  });

  it("CA3 : après la demande, seul le message d'annulation part ; aucun rappel", async () => {
    const { deletingPro, appointment } = await deletingProAppointment(new Date("2027-01-13T16:00:00Z"));
    const requestedAt = new Date("2027-01-13T15:20:00Z");
    await forProfessional(db, deletingPro.id).requestAccountDeletion(requestedAt);
    const { run, whatsApp } = setup("2027-01-13T15:25:00Z");

    expect(await run()).toMatchObject({ sent: 1, skipped: 0 });
    expect(whatsApp.sentMessages.map((message) => message.templateName)).toEqual([
      "annulation_par_le_professionnel",
    ]);
    expect((await reminderOf(appointment.id, "CANCELLED_BY_PROFESSIONAL")).status).toBe("SENT");
    expect((await reminderOf(appointment.id, "HOUR_BEFORE")).status).toBe("SKIPPED");
  });
});

describe("échecs (CA5)", () => {
  it("échec puis réussite : nouvel essai au passage suivant, une seule réussite comptée", async () => {
    const appointment = await bookAppointment(new Date("2027-01-13T16:00:00Z"));
    const { run, whatsApp, advance, logs } = setup("2027-01-12T16:00:00Z");
    whatsApp.failNextSendWith("UNAVAILABLE");

    expect(await run()).toMatchObject({ sent: 0, retryLater: 1 });
    // Pas de second essai pendant le même passage.
    expect(whatsApp.sentMessages).toEqual([]);
    expect(await reminderOf(appointment.id, "DAY_BEFORE")).toMatchObject({
      status: "PLANNED",
      attempts: 1,
      errorCode: "UNAVAILABLE",
    });

    advance(5);
    expect(await run()).toMatchObject({ sent: 1, retryLater: 0 });
    const reminder = await reminderOf(appointment.id, "DAY_BEFORE");
    expect(reminder).toMatchObject({ status: "SENT", attempts: 2, errorCode: null });
    expect(await db.usageEvent.count({ where: { refId: reminder.id } })).toBe(1);
    expect(
      logs.some((line) => line.includes("UNAVAILABLE (code 131016)") && line.includes("nouvel essai")),
    ).toBe(true);
  });

  it("trois échecs → FAILED avec errorCode ; plus aucun essai ensuite", async () => {
    const appointment = await bookAppointment(new Date("2027-01-13T16:00:00Z"));
    const { run, whatsApp, advance } = setup("2027-01-12T16:00:00Z");
    for (let pass = 0; pass < 3; pass += 1) {
      whatsApp.failNextSendWith("RATE_LIMITED");
      await run();
      advance(5);
    }
    expect(await reminderOf(appointment.id, "DAY_BEFORE")).toMatchObject({
      status: "FAILED",
      attempts: 3,
      errorCode: "RATE_LIMITED",
    });
    expect(await run()).toMatchObject({ sent: 0 });
    expect(whatsApp.sentMessages).toEqual([]);
  });

  it("Meta injoignable pendant plus de 30 minutes → FAILED avant la troisième tentative", async () => {
    const appointment = await bookAppointment(new Date("2027-01-13T16:00:00Z"));
    const { run, whatsApp, advance } = setup("2027-01-12T16:00:00Z");
    whatsApp.failNextSendWith("UNAVAILABLE");
    await run();
    advance(31);
    whatsApp.failNextSendWith("UNAVAILABLE");
    await run();
    expect(await reminderOf(appointment.id, "DAY_BEFORE")).toMatchObject({ status: "FAILED", attempts: 2 });
  });

  it("numéro sans WhatsApp → FAILED sans nouvel essai", async () => {
    const appointment = await bookAppointment(new Date("2027-01-13T16:00:00Z"));
    const { run, whatsApp, advance } = setup("2027-01-12T16:00:00Z");
    whatsApp.failNextSendWith("NOT_ON_WHATSAPP");
    expect(await run()).toMatchObject({ failed: 1 });
    advance(5);
    await run();
    expect(await reminderOf(appointment.id, "DAY_BEFORE")).toMatchObject({
      status: "FAILED",
      attempts: 1,
      errorCode: "NOT_ON_WHATSAPP",
    });
    expect(whatsApp.sentMessages).toEqual([]);
  });

  it("délai dépassé (issue inconnue) → FAILED OUTCOME_UNKNOWN, jamais renvoyé", async () => {
    const appointment = await bookAppointment(new Date("2027-01-13T16:00:00Z"));
    const { run, whatsApp, advance } = setup("2027-01-12T16:00:00Z");
    whatsApp.timeOutNextSend();
    expect(await run()).toMatchObject({ failed: 1, retryLater: 0 });
    advance(5);
    await run();
    expect(await reminderOf(appointment.id, "DAY_BEFORE")).toMatchObject({
      status: "FAILED",
      attempts: 1,
      errorCode: "OUTCOME_UNKNOWN",
    });
    expect(whatsApp.sentMessages).toEqual([]);
  });

  it("passage interrompu pendant un envoi : passé en échec au passage suivant, jamais renvoyé", async () => {
    const appointment = await bookAppointment(new Date("2027-01-13T16:00:00Z"));
    // Un passage a choisi le message (marque posée), puis s'est arrêté avant d'écrire le résultat.
    await db.reminder.update({
      where: { appointmentId_kind: { appointmentId: appointment.id, kind: "DAY_BEFORE" } },
      data: { attempts: 1, errorCode: "SENDING", lastAttemptAt: new Date("2027-01-12T16:00:00Z") },
    });
    const { run, whatsApp, logs } = setup("2027-01-12T16:05:00Z");
    expect(await run()).toMatchObject({ interrupted: 1, sent: 0 });
    expect(whatsApp.sentMessages).toEqual([]);
    expect(await reminderOf(appointment.id, "DAY_BEFORE")).toMatchObject({
      status: "FAILED",
      errorCode: "OUTCOME_UNKNOWN",
    });
    expect(logs[0]).toBe("Rappels : 1 envoi(s) interrompu(s) au passage précédent, passé(s) en échec.");
  });

  // Ajouté par la QA (revue du 17/12/2026) : Meta a accepté le message, puis l'écriture du résultat échoue
  // (transaction annulée). Le message a pu arriver : jamais de nouvel essai.
  it("Meta accepte, puis l'écriture du résultat échoue : FAILED OUTCOME_UNKNOWN, jamais renvoyé", async () => {
    // Un autre message porte déjà l'identifiant que le faux rendra (`wamid.FAKE-1`, unique en base).
    const other = await bookAppointment(new Date("2027-03-01T16:00:00Z"));
    await db.reminder.update({
      where: { appointmentId_kind: { appointmentId: other.id, kind: "DAY_BEFORE" } },
      data: { status: "SENT", waMessageId: "wamid.FAKE-1" },
    });
    const appointment = await bookAppointment(new Date("2027-01-13T16:00:00Z"));
    const { run, whatsApp, advance, logs } = setup("2027-01-12T16:00:00Z");

    expect(await run()).toMatchObject({ sent: 0, failed: 1, retryLater: 0 });
    expect(whatsApp.sentMessages).toHaveLength(1);
    expect(await reminderOf(appointment.id, "DAY_BEFORE")).toMatchObject({
      status: "FAILED",
      attempts: 1,
      errorCode: "OUTCOME_UNKNOWN",
    });
    expect(logs.some((line) => line.includes("abandonné"))).toBe(true);

    advance(5);
    await run();
    expect(whatsApp.sentMessages).toHaveLength(1);
  });
});

describe("volume et exécutions simultanées (CA1)", () => {
  it("deux passages en même temps : chaque message part une seule fois", async () => {
    for (let index = 0; index < 20; index += 1) {
      await bookAppointment(new Date(Date.UTC(2027, 0, 13, 8) + index * 2 * HOUR_MS));
    }
    const start = new Date("2027-01-13T07:00:00Z");
    const first = new FakeWhatsAppClient({ log: () => {}, messageIdPrefix: "wamid.A-" });
    const second = new FakeWhatsAppClient({ log: () => {}, messageIdPrefix: "wamid.B-" });
    const deps = (client: DbClient, whatsApp: FakeWhatsAppClient) => ({
      db: client,
      whatsApp,
      clock: () => start,
      log: () => {},
    });

    const results = await Promise.all([
      sendDueReminders(deps(db, first)),
      sendDueReminders(deps(otherConnection, second)),
    ]);

    // Chaque message dû est traité par un seul des deux passages (envoyé, ou sauté s'il ne sert plus à rien).
    const sentIds = [...first.sentMessages, ...second.sentMessages].map((message) => message.messageId);
    const dueCount = await db.reminder.count({ where: { dueAt: { lte: start } } });
    expect(results[0].sent + results[0].skipped + results[1].sent + results[1].skipped).toBe(dueCount);
    expect(new Set(sentIds).size).toBe(sentIds.length);
    expect(await db.reminder.count({ where: { status: "SENT" } })).toBe(sentIds.length);
    expect(await db.usageEvent.count()).toBe(sentIds.length);
    expect(first.sentMessages.length).toBeGreaterThan(0);
    expect(second.sentMessages.length).toBeGreaterThan(0);
  });

  it("500 messages dus au même passage : tous envoyés, une fois chacun", { timeout: 60_000 }, async () => {
    const startsAt = new Date("2027-02-01T09:00:00Z");
    const pros = await Promise.all(Array.from({ length: 5 }, () => createTestProfessional(db)));
    const appointments = [];
    for (const [proIndex, otherPro] of pros.entries()) {
      const client = await db.client.create({
        data: { professionalId: otherPro.id, displayName: "Client", phoneE164: `+21261100000${proIndex}` },
      });
      for (let index = 0; index < 100; index += 1) {
        appointments.push({
          ...testAppointmentData(otherPro.id, client.id, new Date(startsAt.getTime() + index * HOUR_MS)),
          mode: "IN_PERSON" as const,
        });
      }
    }
    await db.appointment.createMany({ data: appointments });
    const created = await db.appointment.findMany({ select: { id: true, startsAt: true } });
    await db.reminder.createMany({
      data: created.map(({ id, startsAt: appointmentStart }) => ({
        appointmentId: id,
        kind: "DAY_BEFORE" as const,
        dueAt: new Date(appointmentStart.getTime() - 200 * HOUR_MS),
        locale: "fr" as const,
        templateName: "rappel_sur_place",
      })),
    });
    const { run, whatsApp } = setup("2027-01-31T00:00:00Z");

    expect(await run()).toMatchObject({ sent: 500, failed: 0 });
    expect(whatsApp.sentMessages).toHaveLength(500);
    expect(await db.reminder.count({ where: { status: "SENT" } })).toBe(500);
    expect(await db.usageEvent.count()).toBe(500);
  });
});

describe("journal (CA7) et passage complet", () => {
  it("ni numéro complet, ni jeton, ni nom dans le journal ; le faux y écrit chaque message", async () => {
    await bookAppointment(new Date("2027-01-13T16:00:00Z"));
    const { run, whatsApp, logs } = setup("2027-01-12T16:00:00Z");
    whatsApp.failNextSendWith("UNAVAILABLE");
    await run();
    const later = setup("2027-01-12T16:05:00Z");
    await later.run();
    const allLogs = [...logs, ...later.logs];
    const token = variablesOf(later.whatsApp.sentMessages[0])?.manage_token ?? "";

    expect(token).not.toBe("");
    expect(
      allLogs.some((line) =>
        line.startsWith("[WhatsApp factice] modèle rappel_sur_place (fr) à +2126••••78"),
      ),
    ).toBe(true);
    for (const line of allLogs) {
      expect(line).not.toContain(CLIENT_PHONE);
      expect(line).not.toContain("612345678");
      expect(line).not.toContain(token);
      expect(line).not.toContain("Client secret");
    }
  });

  it("passage de 03:00 GMT : rappels envoyés, puis liens expirés purgés", async () => {
    const appointment = await bookAppointment(new Date("2027-01-14T03:00:00Z"));
    await db.accessLink.create({
      data: {
        appointmentId: appointment.id,
        purpose: "MANAGE",
        tokenHash: "hash-expire-de-test",
        expiresAt: new Date("2027-01-13T02:00:00Z"),
      },
    });
    const logs: string[] = [];
    const whatsApp = new FakeWhatsAppClient({ log: () => {} });

    const result = await runScheduledPass({
      db,
      whatsApp,
      clock: () => new Date("2027-01-13T03:00:00Z"),
      log: (line) => logs.push(line),
    });

    expect(result.reminders).toMatchObject({ sent: 1 });
    expect(result.purge).toMatchObject({ deletedAccessLinks: 1 });
    expect(logs[0]).toMatch(/^Rappels : 1 envoyé/);
    expect(await db.accessLink.count({ where: { tokenHash: "hash-expire-de-test" } })).toBe(0);
  });
});

describe("réservations fermées après coup (ticket 059-e, CA6 et CA10)", () => {
  it("suspendu et passé « Sans visio » : les deux rappels d'une visio partent, sans que l'abonnement soit lu", async () => {
    const appointment = await bookAppointment(new Date("2027-01-13T16:00:00Z"), { mode: "VIDEO" });
    await suspendTestProfessional(db, pro.id);
    await db.subscriptionEntry.create({ data: testPaymentData(pro.id, { plan: "WITHOUT_VIDEO" }) });
    try {
      await withoutSubscriptionTables(db, async () => {
        const { clock, run, whatsApp } = setup("2027-01-12T16:02:00Z", { isVideoVisible: true });
        expect(await run()).toMatchObject({ sent: 1, failed: 0 });
        clock.now = new Date("2027-01-13T15:02:00Z");
        expect(await run()).toMatchObject({ sent: 1, failed: 0 });
        expect(whatsApp.sentMessages[1]?.urlButton).toBeDefined();
      });
      expect((await reminderOf(appointment.id, "DAY_BEFORE")).status).toBe("SENT");
      expect((await reminderOf(appointment.id, "HOUR_BEFORE")).status).toBe("SENT");
    } finally {
      await db.subscriptionSuspension.deleteMany({});
      await db.subscriptionEntry.deleteMany({});
    }
  });
});
