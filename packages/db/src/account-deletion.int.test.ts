import { randomUUID } from "node:crypto";
import { ACCOUNT_ERASURE_FORCED_AFTER_MIN } from "@rdv/domain";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { eraseDueAccountsForJob } from "./account-erasure";
import { createAccessLinkForJob, findAccessLinkAppointment, hashAccessToken } from "./access-links";
import { type DbClient, createDbClient } from "./client";
import { RecordNotFoundError } from "./errors";
import type { Client, Professional } from "./generated/prisma/client";
import { endSessionsOfDeletingAccount, isAccountDeletionRequested } from "./pro-account";
import { type ProfessionalScope, forProfessional } from "./professional-scope";
import { findProfessionalBySlug } from "./public-lookups";
import {
  SUBSCRIPTION_NOT_OPEN,
  allowUserDeletion,
  createMigratedTestDatabase,
  createTestProfessional,
  dropTestDatabase,
  refuseUserDeletion,
  testAppointmentData,
  testExtensionData,
  testPaymentData,
  testVideoActivationData,
} from "./testing";
import { verificationIdentifierHasher } from "./verification-identifier";

// Ticket 036 : suppression du compte du professionnel, en deux temps (architecture, partie 5.5). Premier temps
// (`requestAccountDeletion`) : demande posée, rendez-vous à venir annulés avec leur message, sessions et abonnements
// supprimés, en une transaction ; deux envois = un seul effet. Second temps (`eraseDueAccountsForJob`, horloge
// simulée) : tout est effacé dès que les messages d'annulation ne sont plus prévus, au plus tard une heure après.
//
// Base jetable propre à ce fichier : l'effacement lit les demandes de **tous** les professionnels, et d'autres
// fichiers de tests posent des demandes dans la base commune.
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

const NOW = new Date("2030-05-10T12:00:00Z");
const MINUTE_MS = 60_000;
const minutesFromNow = (minutes: number) => new Date(NOW.getTime() + minutes * MINUTE_MS);
/** Empreinte des identifiants de code, avec une clé de test (BUG-019). */
const hashIdentifier = verificationIdentifierHasher({ BETTER_AUTH_SECRET: "secret-de-test-036" }).hash;

let pro: Professional;
let scope: ProfessionalScope;
let client: Client;

function uniquePhone(): string {
  return `+2126${String(Math.floor(Math.random() * 1e8)).padStart(8, "0")}`;
}

beforeEach(async () => {
  pro = await createTestProfessional(db, { displayName: "Professionnel 036" });
  scope = forProfessional(db, pro.id);
  client = await scope.findOrCreateClient({ displayName: "Salma Bennani", phoneE164: uniquePhone() });
});

/** Rendez-vous du client à `minutes` minutes de `NOW`, avec ses deux rappels prévus (langue `locale`). */
async function appointmentAt(
  minutes: number,
  options: { status?: "BOOKED" | "CONFIRMED" | "CANCELLED"; locale?: "fr" | "ar"; clientId?: string } = {},
) {
  const startsAt = minutesFromNow(minutes);
  const appointment = await db.appointment.create({
    data: {
      ...testAppointmentData(pro.id, options.clientId ?? client.id, startsAt),
      status: options.status ?? "BOOKED",
      ...(options.status === "CANCELLED" ? { cancelledBy: "CLIENT" as const, cancelledAt: NOW } : {}),
    },
  });
  await db.reminder.createMany({
    data: [
      { kind: "DAY_BEFORE" as const, dueAt: new Date(startsAt.getTime() - 24 * 60 * MINUTE_MS) },
      { kind: "HOUR_BEFORE" as const, dueAt: new Date(startsAt.getTime() - 60 * MINUTE_MS) },
    ].map((reminder) => ({
      ...reminder,
      appointmentId: appointment.id,
      templateName: "rappel_visio",
      locale: options.locale ?? "fr",
    })),
  });
  return appointment;
}

async function addSession(userId: string) {
  return db.session.create({
    data: { userId, token: randomUUID(), expiresAt: minutesFromNow(60 * 24 * 30) },
  });
}

describe("getAccountDeletionSummary (ticket 036, CA1)", () => {
  it("compte les rendez-vous à venir, le plus proche et les fiches clients ; rien d'un autre professionnel", async () => {
    await appointmentAt(30);
    await appointmentAt(60 * 26);
    await appointmentAt(-30); // déjà commencé
    await appointmentAt(120, { status: "CANCELLED" });
    await scope.findOrCreateClient({ displayName: "Karim", phoneE164: uniquePhone() });
    const other = await createTestProfessional(db);
    const otherClient = await forProfessional(db, other.id).findOrCreateClient({
      displayName: "Autre",
      phoneE164: uniquePhone(),
    });
    await db.appointment.create({ data: testAppointmentData(other.id, otherClient.id, minutesFromNow(10)) });

    expect(await scope.getAccountDeletionSummary(NOW)).toEqual({
      upcomingCount: 2,
      nextUpcomingStartsAt: minutesFromNow(30),
      clientCount: 2,
    });
  });

  it("sans rendez-vous ni client : zéros", async () => {
    const empty = await createTestProfessional(db);
    expect(await forProfessional(db, empty.id).getAccountDeletionSummary(NOW)).toEqual({
      upcomingCount: 0,
      nextUpcomingStartsAt: null,
      clientCount: 0,
    });
  });
});

describe("requestAccountDeletion (ticket 036, CA2, CA3, CA7)", () => {
  it("pose la demande, annule les rendez-vous à venir avec leur message, supprime sessions et abonnements", async () => {
    const soon = await appointmentAt(55, { locale: "ar" });
    const later = await appointmentAt(60 * 30, { status: "CONFIRMED" });
    const started = await appointmentAt(-10);
    await addSession(pro.userId);
    await db.pushSubscription.create({
      data: { userId: pro.userId, endpoint: `https://push.example/${randomUUID()}`, p256dh: "k", auth: "a" },
    });
    const other = await createTestProfessional(db);
    const otherSession = await addSession(other.userId);

    const outcome = await scope.requestAccountDeletion(NOW);

    expect(outcome).toEqual({ cancelledCount: 2, plannedMessageCount: 2, wasAlreadyRequested: false });
    expect((await scope.getProfile())?.deletionRequestedAt).toEqual(NOW);
    for (const appointment of [soon, later]) {
      const row = await db.appointment.findUniqueOrThrow({ where: { id: appointment.id } });
      expect(row).toMatchObject({ status: "CANCELLED", cancelledBy: "PROFESSIONAL", cancelledAt: NOW });
      const reminders = await db.reminder.findMany({ where: { appointmentId: appointment.id } });
      expect(reminders.filter((r) => r.kind !== "CANCELLED_BY_PROFESSIONAL").map((r) => r.status)).toEqual([
        "SKIPPED",
        "SKIPPED",
      ]);
    }
    const message = await db.reminder.findUniqueOrThrow({
      where: { appointmentId_kind: { appointmentId: soon.id, kind: "CANCELLED_BY_PROFESSIONAL" } },
    });
    expect(message).toMatchObject({
      status: "PLANNED",
      dueAt: NOW,
      locale: "ar",
      templateName: "annulation_par_le_professionnel",
    });
    // Déjà commencé : ni annulé ni message (S-059).
    expect(await db.appointment.findUniqueOrThrow({ where: { id: started.id } })).toMatchObject({
      status: "BOOKED",
    });
    expect(
      await db.reminder.count({ where: { appointmentId: started.id, kind: "CANCELLED_BY_PROFESSIONAL" } }),
    ).toBe(0);
    expect(await db.session.count({ where: { userId: pro.userId } })).toBe(0);
    expect(await db.pushSubscription.count({ where: { userId: pro.userId } })).toBe(0);
    // Cloisonnement : rien chez l'autre professionnel.
    expect(await db.session.findUnique({ where: { id: otherSession.id } })).not.toBeNull();
    expect((await forProfessional(db, other.id).getProfile())?.deletionRequestedAt).toBeNull();
  });

  it("ticket 054 : plus aucun rappel prévu, même d'un rendez-vous commencé ; les messages d'annulation restent prévus", async () => {
    const started = await appointmentAt(-10);
    const upcoming = await appointmentAt(90);
    // Rappel « une heure avant » en retard d'un rendez-vous commencé, resté prévu (tâche en retard).
    expect(
      (await db.reminder.findMany({ where: { appointmentId: started.id } })).map((r) => r.status),
    ).toEqual(["PLANNED", "PLANNED"]);
    const other = await createTestProfessional(db);
    const otherClient = await forProfessional(db, other.id).findOrCreateClient({
      displayName: "Autre",
      phoneE164: uniquePhone(),
    });
    const otherAppointment = await db.appointment.create({
      data: testAppointmentData(other.id, otherClient.id, minutesFromNow(-10)),
    });
    await db.reminder.create({
      data: {
        appointmentId: otherAppointment.id,
        kind: "HOUR_BEFORE",
        dueAt: minutesFromNow(-70),
        templateName: "rappel_visio",
        locale: "fr",
      },
    });

    await scope.requestAccountDeletion(NOW);

    expect(await db.appointment.findUniqueOrThrow({ where: { id: started.id } })).toMatchObject({
      status: "BOOKED",
    });
    expect(
      await db.reminder.findMany({
        where: { appointment: { professionalId: pro.id }, status: "PLANNED" },
        select: { appointmentId: true, kind: true },
      }),
    ).toEqual([{ appointmentId: upcoming.id, kind: "CANCELLED_BY_PROFESSIONAL" }]);
    expect(
      (await db.reminder.findMany({ where: { appointmentId: started.id } })).map((r) => r.status),
    ).toEqual(["SKIPPED", "SKIPPED"]);
    // Cloisonnement : le rappel de l'autre professionnel reste prévu.
    expect(
      await db.reminder.count({ where: { appointmentId: otherAppointment.id, status: "PLANNED" } }),
    ).toBe(1);
  });

  it("50 rendez-vous à venir : tous annulés, 50 messages", async () => {
    for (let index = 0; index < 50; index += 1) await appointmentAt(60 * (2 + index * 2));
    const outcome = await scope.requestAccountDeletion(NOW);
    expect(outcome.cancelledCount).toBe(50);
    expect(
      await db.reminder.count({
        where: { appointment: { professionalId: pro.id }, kind: "CANCELLED_BY_PROFESSIONAL" },
      }),
    ).toBe(50);
  });

  it("deux envois = un seul effet ; deux envois simultanés aussi", async () => {
    await appointmentAt(90);
    const [first, second] = await Promise.all([
      scope.requestAccountDeletion(NOW),
      scope.requestAccountDeletion(minutesFromNow(1)),
    ]);
    expect([first.wasAlreadyRequested, second.wasAlreadyRequested].sort()).toEqual([false, true]);
    expect(first.cancelledCount + second.cancelledCount).toBe(1);
    const third = await scope.requestAccountDeletion(minutesFromNow(2));
    expect(third).toEqual({ cancelledCount: 0, plannedMessageCount: 0, wasAlreadyRequested: true });
    expect(
      await db.reminder.count({
        where: { appointment: { professionalId: pro.id }, kind: "CANCELLED_BY_PROFESSIONAL" },
      }),
    ).toBe(1);
  });

  it("refuse ensuite toute réservation (même page C2 ouverte avant)", async () => {
    await scope.requestAccountDeletion(NOW);
    await expect(
      scope.bookAppointment(
        {
          bookedName: "Tardif",
          phoneE164: uniquePhone(),
          startsAt: minutesFromNow(60 * 48),
          endsAt: minutesFromNow(60 * 49),
          mode: "VIDEO",
          bookingKey: randomUUID(),
          reminders: [],
        },
        SUBSCRIPTION_NOT_OPEN,
        new Date(),
      ),
    ).rejects.toBeInstanceOf(RecordNotFoundError);
  });

  it("le lien de réservation et les liens personnels montrent la suppression en cours (CA3)", async () => {
    const appointment = await appointmentAt(60 * 3);
    const { token } = await createAccessLinkForJob(db, appointment.id, "MANAGE");
    await scope.requestAccountDeletion(NOW);
    expect((await findProfessionalBySlug(db, pro.slug))?.deletionRequestedAt).toEqual(NOW);
    expect(await isAccountDeletionRequested(db, pro.userId)).toBe(true);
    // Le lien existe encore jusqu'à l'effacement ; l'écran C4 le traite comme expiré (`findManagedAppointment`).
    expect(await findAccessLinkAppointment(db, hashAccessToken(token) ?? "", "MANAGE", NOW)).not.toBeNull();
  });

  it("filet de la garde : les sessions d'un compte en suppression sont supprimées, jamais celles d'un autre", async () => {
    const other = await createTestProfessional(db);
    await addSession(other.userId);
    await endSessionsOfDeletingAccount(db, other.userId);
    expect(await db.session.count({ where: { userId: other.userId } })).toBe(1);

    await scope.requestAccountDeletion(NOW);
    await addSession(pro.userId);
    await endSessionsOfDeletingAccount(db, pro.userId);
    expect(await db.session.count({ where: { userId: pro.userId } })).toBe(0);
  });
});

describe("eraseDueAccountsForJob (ticket 036, CA4 et CA5, horloge simulée)", () => {
  // Chaque test part sans demande en attente (celles des tests précédents compteraient dans le résultat).
  beforeEach(async () => {
    await db.user.deleteMany({
      where: { professional: { deletionRequestedAt: { not: null } }, NOT: { id: pro.userId } },
    });
  });

  /** Ce qui reste du compte de `pro`, compté table par table. */
  async function remainingOf(professional: Professional) {
    const [users, professionals, clients, appointments, availabilities, usage] = await Promise.all([
      db.user.count({ where: { id: professional.userId } }),
      db.professional.count({ where: { id: professional.id } }),
      db.client.count({ where: { professionalId: professional.id } }),
      db.appointment.count({ where: { professionalId: professional.id } }),
      db.weeklyAvailability.count({ where: { professionalId: professional.id } }),
      db.usageEvent.count({ where: { professionalId: professional.id } }),
    ]);
    return { users, professionals, clients, appointments, availabilities, usage };
  }

  it("attend le message d'annulation prévu, puis efface tout dès qu'il est parti", async () => {
    const appointment = await appointmentAt(60 * 5);
    const { token } = await createAccessLinkForJob(db, appointment.id, "MANAGE");
    await db.weeklyAvailability.create({
      data: { professionalId: pro.id, weekday: 1, startLocal: "09:00", endLocal: "12:00", mode: "VIDEO" },
    });
    await db.usageEvent.create({
      data: { professionalId: pro.id, kind: "WA_UTILITY", quantity: 1, refId: randomUUID() },
    });
    await db.account.create({
      data: { userId: pro.userId, accountId: randomUUID(), providerId: "google" },
    });
    const user = await db.user.findUniqueOrThrow({ where: { id: pro.userId } });
    await db.verification.createMany({
      data: [
        { identifier: `sign-in-otp-${user.email}`, value: "x", expiresAt: minutesFromNow(5) },
        { identifier: `sign-in-otp-autre-${user.email}`, value: "x", expiresAt: minutesFromNow(5) },
      ],
    });
    await scope.requestAccountDeletion(NOW);

    expect((await eraseDueAccountsForJob(db, minutesFromNow(5), hashIdentifier)).erasedCount).toBe(0);
    expect((await remainingOf(pro)).professionals).toBe(1);

    await db.reminder.updateMany({
      where: { appointmentId: appointment.id, kind: "CANCELLED_BY_PROFESSIONAL" },
      data: { status: "SENT", sentAt: minutesFromNow(5) },
    });
    expect((await eraseDueAccountsForJob(db, minutesFromNow(10), hashIdentifier)).erasedCount).toBe(1);

    expect(await remainingOf(pro)).toEqual({
      users: 0,
      professionals: 0,
      clients: 0,
      appointments: 0,
      availabilities: 0,
      usage: 0,
    });
    expect(await db.reminder.count({ where: { appointmentId: appointment.id } })).toBe(0);
    expect(await db.accessLink.count({ where: { tokenHash: hashAccessToken(token) ?? "" } })).toBe(0);
    expect(await db.account.count({ where: { userId: pro.userId } })).toBe(0);
    // Le code de connexion de cette adresse est effacé ; celui d'une autre adresse qui lui ressemble reste.
    expect(await db.verification.count({ where: { identifier: `sign-in-otp-${user.email}` } })).toBe(0);
    expect(await db.verification.count({ where: { identifier: `sign-in-otp-autre-${user.email}` } })).toBe(1);
  });

  it("abonnement (ticket 059-b, CA5) : paiements gardés sans identité, le reste effacé ; rien chez un autre", async () => {
    /** Un abonné complet : paiement noté, paiement annulé, prolongation, suspension, e-mail, journal, second facteur. */
    async function subscribe({ id: professionalId, userId }: Professional) {
      const payment = await db.subscriptionEntry.create({
        data: testPaymentData(professionalId, {
          plan: "WITHOUT_VIDEO",
          months: 12,
          method: "BANK_TRANSFER",
          note: "Salma B., au bureau",
        }),
      });
      const voided = await db.subscriptionEntry.create({
        data: testPaymentData(professionalId, { voidedAt: NOW, voidReason: "Erreur sur Salma B." }),
      });
      const extension = await db.subscriptionEntry.create({ data: testExtensionData(professionalId) });
      const activation = await db.subscriptionEntry.create({ data: testVideoActivationData(professionalId) });
      const suspension = await db.subscriptionSuspension.create({
        data: { professionalId, reason: "Demande de Salma B." },
      });
      const notice = await db.subscriptionNotice.create({
        data: { professionalId, kind: "PAYMENT_RECEIVED", eventKey: payment.id },
      });
      const action = await db.adminAction.create({
        data: {
          kind: "PAYMENT_RECORDED",
          actorUserId: randomUUID(),
          professionalId,
          targetId: payment.id,
          dueBefore: new Date("2030-06-01T00:00:00Z"),
          dueAfter: new Date("2031-06-01T00:00:00Z"),
          statusBefore: "TRIAL",
          statusAfter: "ACTIVE",
        },
      });
      await db.twoFactor.create({ data: { userId, secret: "chiffre", backupCodes: "chiffre" } });
      return { payment, voided, extension, activation, suspension, notice, action };
    }
    /** Tout ce que la base garde de cet abonné, par identifiant de ligne. */
    async function readBack(rows: Awaited<ReturnType<typeof subscribe>>) {
      const byId = (row: { id: string }) => ({ where: { id: row.id } });
      return {
        payment: await db.subscriptionEntry.findUnique(byId(rows.payment)),
        voided: await db.subscriptionEntry.findUnique(byId(rows.voided)),
        extension: await db.subscriptionEntry.findUnique(byId(rows.extension)),
        activation: await db.subscriptionEntry.findUnique(byId(rows.activation)),
        suspension: await db.subscriptionSuspension.findUnique(byId(rows.suspension)),
        notice: await db.subscriptionNotice.findUnique(byId(rows.notice)),
        action: await db.adminAction.findUnique(byId(rows.action)),
      };
    }
    const other = await createTestProfessional(db);
    const [mine, others] = [await subscribe(pro), await subscribe(other)];
    await scope.requestAccountDeletion(NOW);

    expect(await eraseDueAccountsForJob(db, minutesFromNow(5), hashIdentifier)).toEqual({
      erasedCount: 1,
      failedCount: 0,
    });

    expect((await remainingOf(pro)).users).toBe(0);
    expect(await readBack(mine)).toEqual({
      payment: { ...mine.payment, professionalId: null, note: null },
      voided: { ...mine.voided, professionalId: null, voidReason: null },
      extension: null,
      activation: null,
      suspension: null,
      notice: null,
      action: { ...mine.action, professionalId: null },
    });
    expect(await db.twoFactor.count({ where: { userId: pro.userId } })).toBe(0);
    // Cloisonnement : rien n'a changé chez l'autre professionnel.
    expect(await readBack(others)).toEqual(others);
    expect(await db.twoFactor.count({ where: { userId: other.userId } })).toBe(1);
  });

  it("abonnement (ticket 059-b, CA5) : un effacement qui échoue laisse le registre intact", async () => {
    const payment = await db.subscriptionEntry.create({ data: testPaymentData(pro.id, { note: "Note" }) });
    const extension = await db.subscriptionEntry.create({ data: testExtensionData(pro.id) });
    await scope.requestAccountDeletion(NOW);
    await refuseUserDeletion(db, pro.userId);
    try {
      expect(await eraseDueAccountsForJob(db, minutesFromNow(5), hashIdentifier)).toEqual({
        erasedCount: 0,
        failedCount: 1,
      });
    } finally {
      await allowUserDeletion(db);
    }
    expect(
      await db.subscriptionEntry.findMany({ where: { professionalId: pro.id }, orderBy: { number: "asc" } }),
    ).toEqual([payment, extension]);
    // Passage suivant, la cause levée : le compte est effacé.
    expect((await eraseDueAccountsForJob(db, minutesFromNow(10), hashIdentifier)).erasedCount).toBe(1);
  });

  it("abonnement (059-b, revue + QA) : plus aucune table ne cite la personne, ni ses textes", async () => {
    const mark = `marque-${randomUUID()}`;
    await db.professional.update({ where: { id: pro.id }, data: { displayName: mark } });
    const { email } = await db.user.findUniqueOrThrow({ where: { id: pro.userId } });
    const payment = await db.subscriptionEntry.create({ data: testPaymentData(pro.id, { note: mark }) });
    await db.subscriptionEntry.create({
      data: testPaymentData(pro.id, { voidedAt: NOW, voidReason: mark, note: mark }),
    });
    await db.subscriptionEntry.create({ data: testExtensionData(pro.id, { reason: mark }) });
    await db.subscriptionEntry.create({ data: testVideoActivationData(pro.id, { reason: mark }) });
    await db.subscriptionSuspension.create({ data: { professionalId: pro.id, reason: mark } });
    await db.subscriptionNotice.create({ data: { professionalId: pro.id, kind: "OPENED", eventKey: mark } });
    await db.adminAction.create({
      data: {
        kind: "PAYMENT_RECORDED",
        actorUserId: randomUUID(),
        professionalId: pro.id,
        targetId: payment.id,
      },
    });
    const tables = await db.$queryRaw<{ name: string }[]>`
      SELECT "tablename" AS "name" FROM pg_tables WHERE "schemaname" = 'public'`;
    /** Tables dont une ligne, lue en entier comme du texte, contient l'une des valeurs. */
    async function tablesCiting(values: string[]) {
      const found: string[] = [];
      for (const { name } of tables) {
        // Nom lu dans le catalogue de la base jetable.
        const rows = await db.$queryRawUnsafe<unknown[]>(
          `SELECT 1 FROM "${name}" t WHERE EXISTS (SELECT 1 FROM unnest($1::text[]) v WHERE strpos(t::text, v) > 0) LIMIT 1`,
          values,
        );
        if (rows.length > 0) found.push(name);
      }
      return found.sort();
    }
    const traces = [mark, email, pro.id, pro.userId];
    // Témoin : avant l'effacement, la recherche trouve bien ces tables.
    expect(await tablesCiting(traces)).toEqual(
      expect.arrayContaining([
        "AdminAction",
        "Professional",
        "SubscriptionEntry",
        "SubscriptionNotice",
        "SubscriptionSuspension",
        "User",
      ]),
    );

    await scope.requestAccountDeletion(NOW);
    expect((await eraseDueAccountsForJob(db, minutesFromNow(5), hashIdentifier)).erasedCount).toBe(1);
    expect(await tablesCiting(traces)).toEqual([]);
  });

  it("abonnement (059-b, revue + QA) : une ligne notée pendant que l'effacement attend est nettoyée aussi", async () => {
    await scope.requestAccountDeletion(NOW);
    let erasure: ReturnType<typeof eraseDueAccountsForJob> | undefined;
    const paymentId = await db.$transaction(async (tx) => {
      const { id } = await tx.subscriptionEntry.create({ data: testPaymentData(pro.id, { note: "Note" }) });
      await tx.subscriptionEntry.create({ data: testExtensionData(pro.id) });
      erasure = eraseDueAccountsForJob(db, minutesFromNow(5), hashIdentifier);
      // L'effacement est bien arrêté sur la ligne du professionnel, tenue par cette transaction.
      await expect
        .poll(async () => {
          const [row] = await db.$queryRaw<{ count: number }[]>`
            SELECT count(*)::int AS "count" FROM pg_stat_activity
            WHERE "datname" = current_database() AND "wait_event_type" = 'Lock'`;
          return row?.count;
        })
        .toBe(1);
      return id;
    });
    expect(await erasure).toEqual({ erasedCount: 1, failedCount: 0 });
    expect(await db.subscriptionEntry.findUniqueOrThrow({ where: { id: paymentId } })).toMatchObject({
      professionalId: null,
      note: null,
    });
    expect(await db.subscriptionEntry.count({ where: { professionalId: pro.id } })).toBe(0);
  });

  it("un message en échec ou sauté ne retient pas l'effacement ; sans rendez-vous, effacement au passage suivant", async () => {
    const appointment = await appointmentAt(60 * 5);
    await scope.requestAccountDeletion(NOW);
    await db.reminder.updateMany({
      where: { appointmentId: appointment.id, kind: "CANCELLED_BY_PROFESSIONAL" },
      data: { status: "FAILED", errorCode: "NOT_ON_WHATSAPP" },
    });
    const empty = await createTestProfessional(db);
    await forProfessional(db, empty.id).requestAccountDeletion(NOW);

    expect((await eraseDueAccountsForJob(db, minutesFromNow(5), hashIdentifier)).erasedCount).toBe(2);
    expect((await remainingOf(pro)).users).toBe(0);
    expect((await remainingOf(empty)).users).toBe(0);
  });

  it("au plus tard une heure : effacé au délai forcé même si un message attend encore", async () => {
    await appointmentAt(60 * 5);
    await scope.requestAccountDeletion(NOW);

    expect(
      (await eraseDueAccountsForJob(db, minutesFromNow(ACCOUNT_ERASURE_FORCED_AFTER_MIN - 1), hashIdentifier))
        .erasedCount,
    ).toBe(0);
    expect(
      (await eraseDueAccountsForJob(db, minutesFromNow(ACCOUNT_ERASURE_FORCED_AFTER_MIN), hashIdentifier))
        .erasedCount,
    ).toBe(1);
    expect((await remainingOf(pro)).users).toBe(0);
  });

  it("un compte en erreur n'empêche pas l'effacement des autres ; il reste demandé pour le passage suivant", async () => {
    // Le premier compte traité (demande la plus ancienne) échoue : la base refuse d'effacer son `User`.
    const failing = await createTestProfessional(db);
    await forProfessional(db, failing.id).requestAccountDeletion(minutesFromNow(-1));
    await scope.requestAccountDeletion(NOW);
    await refuseUserDeletion(db, failing.userId);
    try {
      expect(await eraseDueAccountsForJob(db, minutesFromNow(5), hashIdentifier)).toEqual({
        erasedCount: 1,
        failedCount: 1,
      });
      expect((await remainingOf(pro)).users).toBe(0);
      expect(await db.professional.findUniqueOrThrow({ where: { id: failing.id } })).toMatchObject({
        deletionRequestedAt: minutesFromNow(-1),
      });
    } finally {
      await allowUserDeletion(db);
    }
    // Passage suivant, la cause levée : le compte est effacé.
    expect(await eraseDueAccountsForJob(db, minutesFromNow(10), hashIdentifier)).toEqual({
      erasedCount: 1,
      failedCount: 0,
    });
    expect((await remainingOf(failing)).users).toBe(0);
  });

  it("n'efface que les comptes demandés ; la fiche d'un autre professionnel reliée au compte reste, sans lien", async () => {
    const other = await createTestProfessional(db);
    const otherScope = forProfessional(db, other.id);
    const linkedClient = await otherScope.findOrCreateClient({
      displayName: "Le pro, client",
      phoneE164: uniquePhone(),
    });
    await db.client.update({ where: { id: linkedClient.id }, data: { userId: pro.userId } });
    await scope.requestAccountDeletion(NOW);

    expect(
      (await eraseDueAccountsForJob(db, minutesFromNow(5), hashIdentifier)).erasedCount,
    ).toBeGreaterThanOrEqual(1);
    expect((await remainingOf(other)).professionals).toBe(1);
    expect(await db.client.findUniqueOrThrow({ where: { id: linkedClient.id } })).toMatchObject({
      userId: null,
    });
  });

  it("QA : le compte client relié à une fiche du professionnel effacé reste, avec ses sessions et ses fiches ailleurs", async () => {
    const clientUser = await db.user.create({
      data: { name: "", email: `client-${randomUUID()}@example.com`, emailVerified: true },
    });
    await db.client.update({ where: { id: client.id }, data: { userId: clientUser.id } });
    await addSession(clientUser.id);
    const other = await createTestProfessional(db);
    const elsewhere = await forProfessional(db, other.id).findOrCreateClient({
      displayName: "Salma Bennani",
      phoneE164: uniquePhone(),
    });
    await db.client.update({ where: { id: elsewhere.id }, data: { userId: clientUser.id } });
    await appointmentAt(60 * 5);
    await scope.requestAccountDeletion(NOW);
    await db.reminder.updateMany({
      where: { appointment: { professionalId: pro.id }, kind: "CANCELLED_BY_PROFESSIONAL" },
      data: { status: "SENT", sentAt: minutesFromNow(5) },
    });

    expect((await eraseDueAccountsForJob(db, minutesFromNow(10), hashIdentifier)).erasedCount).toBe(1);

    expect(await db.client.count({ where: { id: client.id } })).toBe(0);
    expect(await db.user.count({ where: { id: clientUser.id } })).toBe(1);
    expect(await db.session.count({ where: { userId: clientUser.id } })).toBe(1);
    expect(await db.client.findUniqueOrThrow({ where: { id: elsewhere.id } })).toMatchObject({
      userId: clientUser.id,
    });
  });

  it("CA5 : après l'effacement, la même adresse et le même numéro créent un compte neuf, sans donnée ancienne", async () => {
    const declaredPhone = `+2126${String(Math.floor(Math.random() * 1e8)).padStart(8, "0")}`;
    await db.professional.update({ where: { id: pro.id }, data: { declaredPhoneE164: declaredPhone } });
    const { email } = await db.user.findUniqueOrThrow({ where: { id: pro.userId } });
    await appointmentAt(-60 * 24);
    await scope.requestAccountDeletion(NOW);
    await eraseDueAccountsForJob(db, minutesFromNow(5), hashIdentifier);

    const user = await db.user.create({ data: { name: "", email, emailVerified: true } });
    const fresh = await db.professional.create({
      data: {
        userId: user.id,
        displayName: "Nouveau",
        profession: "",
        slug: `neuf-${randomUUID()}`,
        declaredPhoneE164: declaredPhone,
      },
    });
    expect(fresh.deletionRequestedAt).toBeNull();
    expect(await remainingOf(fresh)).toEqual({
      users: 1,
      professionals: 1,
      clients: 0,
      appointments: 0,
      availabilities: 0,
      usage: 0,
    });
  });

  it("BUG-019 : les codes WhatsApp en attente du numéro prouvé et du numéro déclaré sont effacés, par leur empreinte", async () => {
    const provenPhone = uniquePhone();
    const declaredPhone = uniquePhone();
    const otherPhone = uniquePhone();
    await db.user.update({
      where: { id: pro.userId },
      data: { phoneNumber: provenPhone, phoneNumberVerified: true },
    });
    await db.professional.update({ where: { id: pro.id }, data: { declaredPhoneE164: declaredPhone } });
    const identifiers = {
      provenOtp: await hashIdentifier(`phone-number-otp-${provenPhone}`),
      provenReset: await hashIdentifier(`phone-number-reset-${provenPhone}`),
      declaredOtp: await hashIdentifier(`phone-number-otp-${declaredPhone}`),
      otherOtp: await hashIdentifier(`phone-number-otp-${otherPhone}`),
    };
    await db.verification.createMany({
      data: Object.values(identifiers).map((identifier) => ({
        identifier,
        value: "123456:0",
        expiresAt: minutesFromNow(5),
      })),
    });
    await scope.requestAccountDeletion(NOW);

    expect((await eraseDueAccountsForJob(db, minutesFromNow(5), hashIdentifier)).erasedCount).toBe(1);

    const left = await db.verification.findMany({
      where: { identifier: { in: Object.values(identifiers) } },
      select: { identifier: true },
    });
    // Seul le code d'un autre numéro reste.
    expect(left.map((row) => row.identifier)).toEqual([identifiers.otherOtp]);
  });
});
