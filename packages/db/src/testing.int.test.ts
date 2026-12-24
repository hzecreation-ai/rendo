// Base jetable des tests : rien ne reste sur le serveur partagé quand les migrations échouent (ticket 029-c).
import { execFileSync } from "node:child_process";
import { expect, it, vi } from "vitest";
import { createDbClient } from "./client";
import { createMigratedTestDatabase, testDatabaseUrl } from "./testing";

vi.mock("node:child_process", async (importOriginal) => ({
  ...(await importOriginal<typeof import("node:child_process")>()),
  execFileSync: vi.fn(),
}));

it("supprime la base qu'elle vient de créer quand les migrations échouent", async () => {
  const db = createDbClient(testDatabaseUrl);
  const countDatabases = async (name: string) =>
    (await db.$queryRaw<unknown[]>`SELECT 1 FROM pg_database WHERE datname = ${name}`).length;
  let databaseName = "";
  vi.mocked(execFileSync).mockImplementation((_file, _args, options) => {
    databaseName = new URL(options?.env?.DATABASE_URL ?? "").pathname.slice(1);
    throw new Error("migration interrompue");
  });
  try {
    await expect(createMigratedTestDatabase()).rejects.toThrow("migration interrompue");
    expect(databaseName).toMatch(/^rdv_test_run_/);
    expect(await countDatabases(databaseName)).toBe(0);
  } finally {
    await db.$disconnect();
  }
});
