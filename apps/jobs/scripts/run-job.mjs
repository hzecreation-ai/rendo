// Lance une tâche de `src/index.ts` (TypeScript) par son nom, sans étape de compilation, avec le chargeur de
// modules de Vite (déjà utilisé par Vitest et par `packages/db/scripts/seed.mjs`).
// Exemple : `node scripts/run-job.mjs daily-purge`.
//
// En local, les réglages sont lus dans `.env.local` à la racine du dépôt ; une variable déjà posée (terminal,
// Render) garde la priorité. En cas d'échec, le journal ne contient que le type et le message de l'erreur
// (jamais de jeton ni de donnée de client : les tâches n'en mettent pas dans leurs messages d'erreur).
import { existsSync } from "node:fs";
import path from "node:path";
import { createServer, createServerModuleRunner } from "vite";

const jobName = process.argv[2];
const packageRoot = path.resolve(import.meta.dirname, "..");
const envFile = path.resolve(packageRoot, "../../.env.local");
if (existsSync(envFile)) {
  process.loadEnvFile(envFile);
}

// Serveur Vite sans réseau (aucun port ouvert), seulement pour charger le TypeScript.
const server = await createServer({
  configFile: false,
  root: packageRoot,
  logLevel: "error",
  appType: "custom",
  server: { middlewareMode: true, hmr: false, ws: false },
});
const runner = createServerModuleRunner(server.environments.ssr, { hmr: false });
try {
  const { runJob } = await runner.import(path.join(packageRoot, "src/index.ts"));
  await runJob(jobName ?? "");
} catch (error) {
  const name = error instanceof Error ? error.name : "Erreur";
  const message = error instanceof Error ? error.message : String(error);
  console.error(`Échec de la tâche « ${jobName ?? ""} » : ${name} : ${message}`);
  process.exitCode = 1;
} finally {
  await runner.close();
  await server.close();
}
