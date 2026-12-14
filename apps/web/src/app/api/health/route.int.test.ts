import { testDatabaseUrl, unreachableDatabaseUrl } from "@rdv/db/testing";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

// Test d'intégration : demande la base PostgreSQL locale (`docker compose up -d db`).
// Le client de base est créé au premier appel à partir de DATABASE_URL et gardé sur globalThis :
// chaque test repart d'un module et d'un client neufs.
async function callHealthRoute(databaseUrl: string | undefined): Promise<Response> {
  if (databaseUrl === undefined) {
    vi.stubEnv("DATABASE_URL", "");
  } else {
    vi.stubEnv("DATABASE_URL", databaseUrl);
  }
  const { GET } = await import("./route");
  return GET();
}

describe("GET /api/health", () => {
  beforeEach(() => {
    vi.resetModules();
    delete (globalThis as { rdvDbClient?: unknown }).rdvDbClient;
  });

  afterEach(async () => {
    const client = (globalThis as { rdvDbClient?: { $disconnect(): Promise<void> } }).rdvDbClient;
    await client?.$disconnect();
    delete (globalThis as { rdvDbClient?: unknown }).rdvDbClient;
    vi.unstubAllEnvs();
  });

  it("répond 200 et « ok » quand la base répond", async () => {
    const response = await callHealthRoute(testDatabaseUrl);
    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toEqual({ status: "ok" });
    expect(response.headers.get("Cache-Control")).toBe("no-store");
  });

  it("répond 503 et « error » quand la base ne répond pas", async () => {
    const response = await callHealthRoute(unreachableDatabaseUrl);
    expect(response.status).toBe(503);
    await expect(response.json()).resolves.toEqual({ status: "error" });
  });

  it("répond 503 quand DATABASE_URL n'est pas définie", async () => {
    const response = await callHealthRoute(undefined);
    expect(response.status).toBe(503);
    await expect(response.json()).resolves.toEqual({ status: "error" });
  });
});
