// Lance `src/seed.ts` (TypeScript) sans étape de compilation, avec le chargeur de modules de Vite
// (déjà utilisé par Vitest). Les réglages locaux sont lus dans `.env.local` à la racine du dépôt ;
// une variable déjà posée (terminal, CI) garde la priorité.
import { existsSync } from "node:fs";
import path from "node:path";
import { createServer, createServerModuleRunner } from "vite";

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
  const { runSeed } = await runner.import(path.join(packageRoot, "src/seed.ts"));
  await runSeed();
  console.log("Jeu de démonstration chargé : trois professionnels (demo-salma, demo-karim, demo-yasmine).");
} finally {
  await runner.close();
  await server.close();
}
