import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createDbClient } from "./client";
import { seedDemoData } from "./demo-data";
import { assertDemoDataAllowed, runSeed } from "./seed";

// Aucune connexion ni écriture réelle : le client et le chargement sont remplacés.
vi.mock("./client", () => ({ createDbClient: vi.fn(() => ({ $disconnect: vi.fn() })) }));
vi.mock("./demo-data", () => ({ seedDemoData: vi.fn() }));

describe("garde du jeu de démonstration (ticket 028-a, CA6)", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.stubEnv("NODE_ENV", "test");
    vi.stubEnv("RENDER", undefined);
    vi.stubEnv("DEMO_DATA", undefined);
    vi.stubEnv("DATABASE_URL", "adresse-factice");
  });
  afterEach(() => vi.unstubAllEnvs());

  it.each([undefined, "", "true", " allowed "])(
    "chez Render avec DEMO_DATA = %s : refus avant toute connexion",
    async (value) => {
      vi.stubEnv("RENDER", "true");
      vi.stubEnv("DEMO_DATA", value);
      await expect(runSeed()).rejects.toThrow(/DEMO_DATA=allowed/);
      expect(createDbClient).not.toHaveBeenCalled();
      expect(seedDemoData).not.toHaveBeenCalled();
    },
  );

  it("chez Render avec DEMO_DATA=allowed : chargé", async () => {
    vi.stubEnv("RENDER", "true");
    vi.stubEnv("DEMO_DATA", "allowed");
    await runSeed();
    expect(seedDemoData).toHaveBeenCalledTimes(1);
  });

  it("hors de Render : chargé sans DEMO_DATA, comme avant", async () => {
    await runSeed();
    expect(seedDemoData).toHaveBeenCalledTimes(1);
  });

  it("NODE_ENV=production : toujours refusé, même avec DEMO_DATA=allowed", () => {
    expect(() =>
      assertDemoDataAllowed({ NODE_ENV: "production", RENDER: "true", DEMO_DATA: "allowed" }),
    ).toThrow(/jamais en production/);
  });
});
