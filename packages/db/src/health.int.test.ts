import { afterAll, describe, expect, it } from "vitest";
import { createDbClient } from "./client";
import { isDatabaseReachable } from "./health";
import { testDatabaseUrl, unreachableDatabaseUrl } from "./testing";

// Test d'intégration : demande la base PostgreSQL locale (`docker compose up -d db`).
describe("isDatabaseReachable", () => {
  const reachable = createDbClient(testDatabaseUrl);
  const unreachable = createDbClient(unreachableDatabaseUrl);

  afterAll(async () => {
    await Promise.all([reachable.$disconnect(), unreachable.$disconnect()]);
  });

  it("répond vrai quand la base répond", async () => {
    await expect(isDatabaseReachable(reachable)).resolves.toBe(true);
  });

  it("répond faux, sans lever d'erreur, quand la base ne répond pas", async () => {
    await expect(isDatabaseReachable(unreachable)).resolves.toBe(false);
  });
});
