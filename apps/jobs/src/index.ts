// Petits scripts lancés par la tâche planifiée (envoi des rappels dus, purge des jetons expirés).
// Assemble `domain`, `db`, `integrations` et `i18n` (architecture, partie 4).
//
// Chaque tâche a un nom, donné à `scripts/run-job.mjs` (voir `package.json`).
import { getDb } from "@rdv/db";
import { runDailyPurge } from "./daily-purge";

export { runDailyPurge, type DailyPurgeDeps, type DailyPurgeResult } from "./daily-purge";

/** Tâches lançables par leur nom. Ticket 021-b : purge quotidienne. Les rappels (021-c) viendront ici. */
export const JOBS: Record<string, () => Promise<unknown>> = {
  "daily-purge": () =>
    runDailyPurge({ db: getDb(), now: new Date(), log: (message) => console.log(message) }),
};

/** Lance une tâche par son nom, puis ferme la connexion à la base. */
export async function runJob(name: string): Promise<void> {
  const job = JOBS[name];
  if (!job) {
    throw new Error(`Tâche inconnue : « ${name} ». Tâches connues : ${Object.keys(JOBS).join(", ")}.`);
  }
  try {
    await job();
  } finally {
    await getDb().$disconnect();
  }
}
