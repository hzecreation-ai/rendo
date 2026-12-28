import { type DbClient, createDbClient, forProfessional } from "@rdv/db";
import {
  allowUserDeletion,
  createMigratedTestDatabase,
  createTestProfessional,
  dropTestDatabase,
  refuseUserDeletion,
  testAppointmentData,
} from "@rdv/db/testing";
import { ACCOUNT_ERASURE_FORCED_AFTER_MIN, ACCOUNT_ERASURE_MAX_DELAY_MIN } from "@rdv/domain";
import { FakeWhatsAppClient } from "@rdv/integrations";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { eraseDeletedAccounts } from "./erase-deleted-accounts";
import { runScheduledPass } from "./scheduled-pass";

// Ticket 036, CA4 et CA8 : la suppression du compte vue par la tâche planifiée, dans une vraie base (jetable, migrée),
// avec le faux WhatsApp et une horloge simulée. Le message d'annulation part au passage suivant la demande, puis le
// compte est effacé au même passage ; un message en échec n'empêche pas l'effacement ; tout est effacé dans l'heure.
// Le journal ne contient ni adresse, ni numéro, ni nom.
const MINUTE_MS = 60_000;
const REQUESTED_AT = new Date("2027-02-01T10:00:00Z");
const at = (minutes: number) => new Date(REQUESTED_AT.getTime() + minutes * MINUTE_MS);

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

/** Professionnel avec un client et un rendez-vous à `startsInMin` minutes de la demande, avec ses rappels. */
async function professionalWithAppointment(phone: string, startsInMin: number) {
  const pro = await createTestProfessional(db, { displayName: "Nadia Tazi" });
  const client = await db.client.create({
    data: { professionalId: pro.id, displayName: "Client secret", phoneE164: phone },
  });
  const appointment = await db.appointment.create({
    data: testAppointmentData(pro.id, client.id, at(startsInMin)),
  });
  await db.reminder.create({
    data: {
      appointmentId: appointment.id,
      kind: "DAY_BEFORE",
      dueAt: at(startsInMin - 24 * 60),
      templateName: "rappel_visio",
      locale: "ar",
      status: "SKIPPED",
    },
  });
  return pro;
}

async function runPass(now: Date, whatsApp: FakeWhatsAppClient, logs: string[]) {
  return runScheduledPass({ db, whatsApp, clock: () => now, log: (line) => logs.push(line) });
}

describe("suppression du compte par la tâche planifiée (ticket 036)", () => {
  it("le message d'annulation part, puis le compte est effacé au même passage ; journal sans donnée", async () => {
    const pro = await professionalWithAppointment("+212612000001", 120);
    await forProfessional(db, pro.id).requestAccountDeletion(REQUESTED_AT);
    const { email } = await db.user.findUniqueOrThrow({ where: { id: pro.userId } });
    const whatsApp = new FakeWhatsAppClient({ log: () => {} });
    const logs: string[] = [];

    const result = await runPass(at(5), whatsApp, logs);

    expect(whatsApp.sentMessages.map((message) => [message.templateName, message.language])).toEqual([
      ["annulation_par_le_professionnel", "ar"],
    ]);
    expect(result.reminders).toMatchObject({ sent: 1 });
    expect(result.erasedAccounts).toBe(1);
    expect(await db.professional.count({ where: { id: pro.id } })).toBe(0);
    expect(await db.user.count({ where: { id: pro.userId } })).toBe(0);
    expect(logs).toContain("Suppression de comptes : 1 compte(s) effacé(s).");
    const journal = logs.join("\n");
    for (const secret of [email, "+212612000001", "Nadia", "Client secret", pro.id, pro.userId]) {
      expect(journal).not.toContain(secret);
    }
  });

  it("message en échec (numéro sans WhatsApp) : le compte est effacé quand même", async () => {
    const pro = await professionalWithAppointment("+212612000002", 120);
    await forProfessional(db, pro.id).requestAccountDeletion(REQUESTED_AT);
    const whatsApp = new FakeWhatsAppClient({ log: () => {}, failWith: "NOT_ON_WHATSAPP" });

    const result = await runPass(at(5), whatsApp, []);

    expect(result.reminders).toMatchObject({ failed: 1 });
    expect(result.erasedAccounts).toBe(1);
    expect(await db.professional.count({ where: { id: pro.id } })).toBe(0);
  });

  it("WhatsApp indisponible à chaque passage : effacé au plus tard une heure après la demande", async () => {
    const pro = await professionalWithAppointment("+212612000003", 600);
    await forProfessional(db, pro.id).requestAccountDeletion(REQUESTED_AT);
    const whatsApp = new FakeWhatsAppClient({ log: () => {}, failWith: "UNAVAILABLE" });

    let erasedAtMin: number | null = null;
    for (let minute = 5; minute <= ACCOUNT_ERASURE_MAX_DELAY_MIN; minute += 5) {
      await runPass(at(minute), whatsApp, []);
      if ((await db.professional.count({ where: { id: pro.id } })) === 0) {
        erasedAtMin = minute;
        break;
      }
    }
    expect(erasedAtMin).not.toBeNull();
    expect(erasedAtMin).toBeLessThanOrEqual(ACCOUNT_ERASURE_MAX_DELAY_MIN);
  });

  it("message jamais parti (envoi en panne) : effacé au délai forcé, pas avant", async () => {
    const pro = await professionalWithAppointment("+212612000004", 600);
    await forProfessional(db, pro.id).requestAccountDeletion(REQUESTED_AT);
    const noSending = {
      sendReminders: async () => ({ sent: 0, skipped: 0, retryLater: 0, failed: 0, interrupted: 0 }),
      eraseAccounts: eraseDeletedAccounts,
      purge: async () => {
        throw new Error("hors de l'heure de la purge");
      },
      sendSubscriptionNotices: async () => null,
    };
    const pass = (minute: number) =>
      runScheduledPass(
        { db, whatsApp: new FakeWhatsAppClient({ log: () => {} }), clock: () => at(minute), log: () => {} },
        noSending,
      );

    // Le message d'annulation reste prévu : rien n'est effacé avant 55 minutes.
    expect((await pass(ACCOUNT_ERASURE_FORCED_AFTER_MIN - 5)).erasedAccounts).toBe(0);
    expect(await db.professional.count({ where: { id: pro.id } })).toBe(1);
    expect((await pass(ACCOUNT_ERASURE_FORCED_AFTER_MIN)).erasedAccounts).toBe(1);
    expect(await db.professional.count({ where: { id: pro.id } })).toBe(0);
  });

  it("un compte en erreur n'empêche pas l'effacement d'un autre ; passage en échec, journal sans donnée", async () => {
    const failing = await professionalWithAppointment("+212612000005", 120);
    const other = await professionalWithAppointment("+212612000006", 120);
    // Le compte en erreur est traité en premier (demande la plus ancienne).
    await forProfessional(db, failing.id).requestAccountDeletion(at(-1));
    await forProfessional(db, other.id).requestAccountDeletion(REQUESTED_AT);
    const { email } = await db.user.findUniqueOrThrow({ where: { id: failing.userId } });
    const logs: string[] = [];

    await refuseUserDeletion(db, failing.userId);
    try {
      await expect(runPass(at(5), new FakeWhatsAppClient({ log: () => {} }), logs)).rejects.toThrow(
        "Passage incomplet : effacement des comptes supprimés.",
      );
    } finally {
      await allowUserDeletion(db);
    }

    expect(await db.professional.count({ where: { id: other.id } })).toBe(0);
    expect(await db.professional.count({ where: { id: failing.id } })).toBe(1);
    expect(logs).toContain("Suppression de comptes : 1 compte(s) effacé(s).");
    expect(logs).toContain("Suppression de comptes : 1 compte(s) en échec, repris au passage suivant.");
    expect(logs).toContain("Échec de l'effacement des comptes supprimés : Error.");
    const journal = logs.join("\n");
    for (const secret of [
      email,
      "+212612000005",
      "Nadia",
      "Client secret",
      failing.id,
      failing.userId,
      "refusé",
    ]) {
      expect(journal).not.toContain(secret);
    }

    // Passage suivant : le compte en erreur est repris et effacé.
    const next = await runPass(at(10), new FakeWhatsAppClient({ log: () => {} }), []);
    expect(next.erasedAccounts).toBe(1);
    expect(await db.professional.count({ where: { id: failing.id } })).toBe(0);
  });
});
