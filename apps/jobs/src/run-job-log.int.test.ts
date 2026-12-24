import { spawnSync } from "node:child_process";
import path from "node:path";
import { type DbClient, createDbClient } from "@rdv/db";
import {
  createMigratedTestDatabase,
  createTestProfessional,
  dropTestDatabase,
  testAppointmentData,
} from "@rdv/db/testing";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

// Ticket 029-d, CA4 : tout ce que `scripts/run-job.mjs` écrit au journal quand la base refuse une écriture. Vraies
// commandes, dans un processus à part, sur une base jetable. La panne est un déclencheur dont le détail cite la ligne
// refusée, comme PostgreSQL le fait lui-même : ce détail ne doit jamais arriver au journal.
const CLIENT_NAME = "Client Secret";
const CLIENT_PHONE = "+212612345678";
const LOGIN_EMAIL = "adresse.secrete@example.com";
const packageRoot = path.resolve(import.meta.dirname, "..");

let databaseUrl: string;
let db: DbClient;

/** La base refuse `event` sur `table`, en citant l'adresse, le nom et le numéro dans le détail de l'erreur. */
async function refuse(table: "Reminder" | "Verification", event: "UPDATE" | "DELETE"): Promise<void> {
  await db.$executeRawUnsafe(
    `CREATE TRIGGER test_refuse BEFORE ${event} ON "${table}" FOR EACH ROW EXECUTE FUNCTION test_refuse_row()`,
  );
}

beforeAll(async () => {
  databaseUrl = await createMigratedTestDatabase();
  db = createDbClient(databaseUrl);
  await db.$executeRawUnsafe(
    `CREATE FUNCTION test_refuse_row() RETURNS trigger LANGUAGE plpgsql AS $$ BEGIN ` +
      `RAISE EXCEPTION 'panne simulée' USING ERRCODE = '23514', ` +
      `DETAIL = 'Failing row contains (${LOGIN_EMAIL}, ${CLIENT_NAME}, ${CLIENT_PHONE}).'; END $$`,
  );

  const pro = await createTestProfessional(db);
  const client = await db.client.create({
    data: { professionalId: pro.id, displayName: CLIENT_NAME, phoneE164: CLIENT_PHONE },
  });
  const appointment = await db.appointment.create({
    data: testAppointmentData(pro.id, client.id, new Date(Date.now() + 2 * 3_600_000)),
  });
  await db.reminder.create({
    data: {
      appointmentId: appointment.id,
      kind: "DAY_BEFORE",
      templateName: "rappel_sur_place",
      locale: "fr",
      dueAt: new Date(Date.now() - 60_000),
    },
  });
  await db.verification.create({
    data: {
      identifier: `sign-in-otp-${LOGIN_EMAIL}`,
      value: "empreinte",
      expiresAt: new Date(Date.now() - 3 * 24 * 3_600_000),
    },
  });
  await refuse("Reminder", "UPDATE");
  await refuse("Verification", "DELETE");
}, 60_000);

afterAll(async () => {
  await db?.$disconnect();
  if (databaseUrl) await dropTestDatabase(databaseUrl);
});

describe("journal d'une tâche quand la base est en panne", () => {
  it.each(["scheduled", "send-reminders", "daily-purge"])(
    "%s : échec signalé, sans adresse, nom ni numéro",
    { timeout: 120_000 },
    (jobName) => {
      const { status, stdout, stderr } = spawnSync(process.execPath, ["scripts/run-job.mjs", jobName], {
        cwd: packageRoot,
        encoding: "utf8",
        env: {
          ...process.env,
          DATABASE_URL: databaseUrl,
          BETTER_AUTH_SECRET: "test-only-secret-not-used-anywhere-else-0123456789",
          WHATSAPP_MODE: "fake",
          SEARCH_INDEXING: "",
        },
      });
      const journal = stdout + stderr;
      // La panne a bien été atteinte, et elle est visible chez l'hébergeur.
      expect(status).toBe(1);
      expect(journal).toContain(`Échec de la tâche « ${jobName} »`);
      for (const secret of [LOGIN_EMAIL, CLIENT_NAME, CLIENT_PHONE, CLIENT_PHONE.slice(4)]) {
        expect(journal).not.toContain(secret);
      }
    },
  );
});
