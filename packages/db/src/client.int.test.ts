// BUG-044 : les heures ne dépendent pas du fuseau réglé sur la base. Base jetable propre à ce fichier, dont le fuseau
// par défaut est changé par `ALTER DATABASE` : jamais le serveur, jamais une base partagée.
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { type DbClient, createDbClient } from "./client";
import {
  createMigratedTestDatabase,
  createTestProfessional,
  dropTestDatabase,
  testAppointmentData,
} from "./testing";

// Neuf heures d'écart toute l'année : `Africa/Casablanca` vaut UTC ou UTC+1 selon la date et la version des fuseaux
// de PostgreSQL, le test pourrait donc passer sans rien prouver.
const DATABASE_TIME_ZONE = "Asia/Tokyo";
const STARTS_AT = new Date("2026-12-24T10:00:00.000Z");

let databaseUrl: string;
let db: DbClient;
let appointmentId: string;

/** L'adresse de la base jetable, avec des réglages en plus. */
function urlWith(params: Record<string, string>): string {
  const url = new URL(databaseUrl);
  for (const [name, value] of Object.entries(params)) url.searchParams.set(name, value);
  return url.toString();
}

/** Réglage en vigueur dans une connexion ouverte par `createDbClient(url)`. */
async function readSettings(url: string, names: string[]): Promise<(string | undefined)[]> {
  const client = createDbClient(url);
  try {
    const values: (string | undefined)[] = [];
    for (const name of names) {
      const rows = await client.$queryRaw<{ value: string }[]>`SELECT current_setting(${name}) AS "value"`;
      values.push(rows[0]?.value);
    }
    return values;
  } finally {
    await client.$disconnect();
  }
}

beforeAll(async () => {
  databaseUrl = await createMigratedTestDatabase();
  const databaseName = new URL(databaseUrl).pathname.slice(1);
  const admin = createDbClient(databaseUrl);
  try {
    // Nom fabriqué par `createMigratedTestDatabase` : aucune donnée extérieure dans la requête.
    await admin.$executeRawUnsafe(`ALTER DATABASE "${databaseName}" SET TimeZone TO '${DATABASE_TIME_ZONE}'`);
  } finally {
    await admin.$disconnect();
  }

  // Connexion ouverte après le changement : elle reçoit le nouveau fuseau par défaut.
  db = createDbClient(databaseUrl);
  const professional = await createTestProfessional(db);
  const client = await db.client.create({
    data: { professionalId: professional.id, displayName: "Client test", phoneE164: "+212600000000" },
  });
  const appointment = await db.appointment.create({
    data: testAppointmentData(professional.id, client.id, STARTS_AT),
  });
  appointmentId = appointment.id;
});

afterEach(() => {
  vi.unstubAllEnvs();
});

afterAll(async () => {
  await db?.$disconnect();
  if (databaseUrl) await dropTestDatabase(databaseUrl);
});

describe("base dont le fuseau par défaut n'est pas UTC (BUG-044)", () => {
  it("le fuseau de la base est bien changé, et la connexion impose UTC", async () => {
    const rows = await db.$queryRaw<{ setting: string }[]>`
      SELECT unnest(setconfig) AS "setting" FROM pg_db_role_setting
      JOIN pg_database ON pg_database.oid = setdatabase WHERE datname = current_database()`;
    expect(rows).toEqual([{ setting: `TimeZone=${DATABASE_TIME_ZONE}` }]);
    expect(await readSettings(databaseUrl, ["TimeZone"])).toEqual(["UTC"]);
  });

  it("écriture : l'instant rangé est celui donné", async () => {
    const rows = await db.$queryRaw<{ seconds: number }[]>`
      SELECT extract(epoch FROM "startsAt")::float8 AS "seconds" FROM "Appointment"
      WHERE "id" = ${appointmentId}::uuid`;
    expect(rows).toEqual([{ seconds: STARTS_AT.getTime() / 1000 }]);
  });

  it("lecture : un instant écrit par un autre programme est rendu sans décalage, par Prisma et en SQL", async () => {
    await db.$executeRaw`
      UPDATE "Appointment" SET "startsAt" = '2026-12-24T09:30:00Z', "endsAt" = '2026-12-24T10:30:00Z'
      WHERE "id" = ${appointmentId}::uuid`;
    const expected = new Date("2026-12-24T09:30:00.000Z");
    const found = await db.appointment.findUniqueOrThrow({ where: { id: appointmentId } });
    expect(found.startsAt).toEqual(expected);
    const rows = await db.$queryRaw<{ startsAt: Date }[]>`
      SELECT "startsAt" FROM "Appointment" WHERE "id" = ${appointmentId}::uuid`;
    expect(rows).toEqual([{ startsAt: expected }]);
  });

  it("heure de la base (`now()`) et comparaison avec une date donnée : même horloge", async () => {
    const before = new Date(Date.now() - 5 * 60_000);
    const after = new Date(Date.now() + 5 * 60_000);
    const rows = await db.$queryRaw<{ now: Date; isBetween: boolean }[]>`
      SELECT now() AS "now", now() BETWEEN ${before}::timestamptz AND ${after}::timestamptz AS "isBetween"`;
    expect(rows[0]?.isBetween).toBe(true);
    expect(Math.abs((rows[0]?.now.getTime() ?? 0) - Date.now())).toBeLessThan(5 * 60_000);
  });
});

describe("réglages de l'adresse de connexion (BUG-044)", () => {
  it("les options et le nom d'application de l'adresse sont gardés ; UTC passe avant son fuseau", async () => {
    const url = urlWith({
      application_name: "essai bug 044",
      options: "-c statement_timeout=12345 -c TimeZone=Asia/Tokyo",
    });
    expect(await readSettings(url, ["TimeZone", "statement_timeout", "application_name"])).toEqual([
      "UTC",
      "12345ms",
      "essai bug 044",
    ]);
  });

  it("les options de PGOPTIONS sont gardées ; celles de l'adresse passent avant, comme avec le pilote seul", async () => {
    vi.stubEnv("PGOPTIONS", "-c statement_timeout=23456");
    expect(await readSettings(databaseUrl, ["TimeZone", "statement_timeout"])).toEqual(["UTC", "23456ms"]);
    const url = urlWith({ options: "-c lock_timeout=3456" });
    expect(await readSettings(url, ["TimeZone", "statement_timeout", "lock_timeout"])).toEqual([
      "UTC",
      "0",
      "3456ms",
    ]);
  });
});
