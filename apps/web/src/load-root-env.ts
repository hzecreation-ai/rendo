import { existsSync } from "node:fs";
import path from "node:path";

/**
 * Charge le fichier `.env.local` de la racine du dépôt (partagé avec `@rdv/db`, voir `.env.example`).
 *
 * On n'utilise pas `loadEnvConfig` de `@next/env` : Next.js l'a déjà appelé pour `apps/web` avant de lire
 * `next.config.ts`, et ce module garde son premier chargement en mémoire (un second appel ne lit rien) ;
 * le rechargement forcé, lui, efface de `process.env` les variables posées entre-temps.
 * `process.loadEnvFile` (Node.js) lit le fichier à chaque appel et ne remplace jamais une variable déjà
 * posée (terminal, CI, hébergeur), qui garde donc la priorité. Sans fichier, rien n'est fait.
 */
export function loadRootEnv(repositoryRoot: string): void {
  const envFile = path.join(repositoryRoot, ".env.local");
  if (existsSync(envFile)) {
    process.loadEnvFile(envFile);
  }
}
