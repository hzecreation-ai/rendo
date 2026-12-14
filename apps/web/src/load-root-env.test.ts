import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { loadEnvConfig } from "@next/env";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { loadRootEnv } from "./load-root-env";

// Ticket 001, correction après revue + QA : `.env.local` à la racine du dépôt doit être lu par `next dev`
// et `next start`, alors que Next.js a déjà chargé les fichiers d'environnement de `apps/web`.
const variable = "RDV_TEST_ROOT_ENV";

describe("loadRootEnv", () => {
  let repositoryRoot: string;
  let appDirectory: string;

  beforeEach(() => {
    repositoryRoot = mkdtempSync(path.join(tmpdir(), "rdv-root-env-"));
    appDirectory = mkdtempSync(path.join(tmpdir(), "rdv-app-env-"));
    delete process.env[variable];
  });

  afterEach(() => {
    delete process.env[variable];
    rmSync(repositoryRoot, { recursive: true, force: true });
    rmSync(appDirectory, { recursive: true, force: true });
  });

  it("lit .env.local de la racine même après le premier chargement de Next.js", () => {
    writeFileSync(path.join(repositoryRoot, ".env.local"), `${variable}=depuis-la-racine\n`);
    // Ce que fait Next.js avant de lire next.config.ts : charger l'environnement de l'application.
    loadEnvConfig(appDirectory, true, { info: () => {}, error: () => {} });

    loadRootEnv(repositoryRoot);

    expect(process.env[variable]).toBe("depuis-la-racine");
  });

  it("ne remplace pas une variable déjà posée (terminal, CI, hébergeur)", () => {
    writeFileSync(path.join(repositoryRoot, ".env.local"), `${variable}=depuis-le-fichier\n`);
    process.env[variable] = "depuis-le-terminal";

    loadRootEnv(repositoryRoot);

    expect(process.env[variable]).toBe("depuis-le-terminal");
  });

  it("ne fait rien, sans erreur, quand .env.local n'existe pas", () => {
    expect(() => loadRootEnv(repositoryRoot)).not.toThrow();
    expect(process.env[variable]).toBeUndefined();
  });
});
