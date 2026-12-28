import { type DbClient, createDbClient, markSubscriptionNotice, reserveSubscriptionNotice } from "@rdv/db";
import { createMigratedTestDatabase, createTestProfessional, dropTestDatabase } from "@rdv/db/testing";
import { buildSubscriptionReminderEmail } from "@rdv/i18n";
import { type EmailSender, FakeEmailSender, sendSubscriptionEmail } from "@rdv/integrations";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

// Ticket 059-d : texte, réservation en base et envoi mis bout à bout, comme le feront la tâche (059-h) et le site
// (059-m, 059-n). Faux service d'e-mail, qui applique la clé d'idempotence comme Resend ; base jetable et migrée.
const NOW = new Date("2027-01-28T09:00:00Z");
const after = (minutes: number) => new Date(NOW.getTime() + minutes * 60_000);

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

/** Relance d'un nouveau professionnel ; `mark` se remplace pour simuler une panne avant l'écriture du résultat. */
async function reminderOfNewProfessional() {
  const { id: professionalId } = await createTestProfessional(db);
  const text = buildSubscriptionReminderEmail("ar", {
    period: "TRIAL",
    date: { year: 2027, month: 2, dayOfMonth: 4 },
    basicMonthlyPrice: "[prix]",
    basicYearlyPrice: "[prix]",
    videoMonthlyPrice: "[prix]",
    videoYearlyPrice: "[prix]",
    instructions: "[consignes de paiement]",
    contact: "[adresse de contact]",
    termsUrl: "[adresse des conditions]",
  });
  const send = (sender: EmailSender, at: Date, mark = markSubscriptionNotice, body = text.text) =>
    sendSubscriptionEmail({
      sender,
      message: { to: "nadia.tazi@example.com", locale: "ar", subject: text.subject, text: body },
      isAddressProven: true,
      tracking: {
        reserve: () =>
          reserveSubscriptionNotice(db, { professionalId, kind: "REMINDER_7", eventKey: "2027-02-04" }, at),
        mark: (claim, status) => mark(db, claim, status, at),
      },
      log: () => {},
    });
  const readRow = () => db.subscriptionNotice.findFirstOrThrow({ where: { professionalId } });
  return { professionalId, send, readRow };
}

const crashBeforeMark = () => Promise.reject(new Error("processus arrêté"));

describe("e-mail d'abonnement, de la réservation à l'envoi", () => {
  it("deux passages en même temps : un seul e-mail", async () => {
    const { send, readRow } = await reminderOfNewProfessional();
    const sender = new FakeEmailSender({ log: () => {} });
    const results = await Promise.all([send(sender, NOW), send(sender, NOW)]);
    expect(results.map((result) => result.status).sort()).toEqual(["SENT", "SKIPPED"]);
    expect(sender.sentMessages).toHaveLength(1);
    const row = await readRow();
    expect(row).toMatchObject({ status: "SENT", attempts: 1, sentAt: NOW });
    expect(sender.sentMessages[0]?.idempotencyKey).toBe(row.id);
  });

  it("échec, puis passage suivant : l'e-mail part une fois", async () => {
    const { send, readRow } = await reminderOfNewProfessional();
    expect(await send(new FakeEmailSender({ shouldFail: true }), NOW)).toEqual({
      status: "FAILED",
      cause: "UNAVAILABLE",
      isRecorded: true,
    });
    expect(await readRow()).toMatchObject({ status: "FAILED", attempts: 1, lastAttemptAt: NOW });
    const sender = new FakeEmailSender({ log: () => {} });
    expect(await send(sender, after(5))).toEqual({ status: "SENT", isRecorded: true });
    expect(await send(sender, after(10))).toEqual({ status: "SKIPPED", reason: "ALREADY_SENT" });
    expect(sender.sentMessages).toHaveLength(1);
    expect(await readRow()).toMatchObject({ status: "SENT", attempts: 2 });
  });

  it("panne après l'envoi, avant la marque : la reprise note « envoyé » sans second e-mail", async () => {
    const { send, readRow } = await reminderOfNewProfessional();
    const sender = new FakeEmailSender({ log: () => {} });
    expect(await send(sender, NOW, crashBeforeMark)).toEqual({ status: "SENT", isRecorded: false });
    expect(await readRow()).toMatchObject({ status: "PLANNED", lastAttemptAt: NOW, sentAt: null });
    expect(await send(sender, after(15))).toEqual({ status: "SENT", isRecorded: true });
    expect(sender.sentMessages).toHaveLength(1);
    expect(await readRow()).toMatchObject({ status: "SENT", attempts: 2 });
  });

  it("panne avant l'envoi : l'e-mail n'est pas perdu", async () => {
    const { send, readRow } = await reminderOfNewProfessional();
    await send(new FakeEmailSender({ shouldFail: true }), NOW, crashBeforeMark);
    expect(await readRow()).toMatchObject({ status: "PLANNED" });
    const sender = new FakeEmailSender({ log: () => {} });
    expect(await send(sender, after(15))).toEqual({ status: "SENT", isRecorded: true });
    expect(sender.sentMessages).toHaveLength(1);
  });

  it("panne trouvée après deux jours : aucun nouvel envoi, la ligne reste visible comme non partie", async () => {
    const { send, readRow } = await reminderOfNewProfessional();
    const sender = new FakeEmailSender({ log: () => {} });
    await send(sender, NOW, crashBeforeMark);
    expect(await send(sender, after(48 * 60))).toEqual({ status: "SKIPPED", reason: "OUTCOME_UNKNOWN" });
    expect(sender.sentMessages).toHaveLength(1);
    expect(await readRow()).toMatchObject({ status: "PLANNED", attempts: 1, lastAttemptAt: NOW });
  });

  it("contenu changé entre la panne et la reprise : pas de second e-mail, la ligne passe à « échec »", async () => {
    const { send, readRow } = await reminderOfNewProfessional();
    const sender = new FakeEmailSender({ log: () => {} });
    await send(sender, NOW, crashBeforeMark);
    expect(await send(sender, after(15), markSubscriptionNotice, "Autre prix")).toEqual({
      status: "FAILED",
      cause: "REJECTED",
      isRecorded: true,
    });
    expect(sender.sentMessages).toHaveLength(1);
    expect(await readRow()).toMatchObject({ status: "FAILED", attempts: 2 });
  });

  it("professionnel effacé pendant l'envoi, puis à la réservation : rien n'est levé, rien d'autre ne part", async () => {
    const { professionalId, send } = await reminderOfNewProfessional();
    const sender = new FakeEmailSender({ log: () => {} });
    const eraseThenMark: typeof markSubscriptionNotice = async (...args) => {
      await db.professional.delete({ where: { id: professionalId } });
      await markSubscriptionNotice(...args);
    };
    expect(await send(sender, NOW, eraseThenMark)).toEqual({ status: "SENT", isRecorded: true });
    expect(await send(sender, after(15))).toEqual({
      status: "FAILED",
      cause: "NOT_RESERVED",
      isRecorded: false,
    });
    expect(sender.sentMessages).toHaveLength(1);
    expect(await db.subscriptionNotice.count({ where: { professionalId } })).toBe(0);
  });
});
