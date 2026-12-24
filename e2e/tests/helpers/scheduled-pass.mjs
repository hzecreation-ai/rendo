// Un passage de la tâche planifiée pour les parcours complets (ticket 029-a), lancé par `all-on.ts` dans un processus
// Node court : le vrai `runScheduledPass` de `apps/jobs` (messages dus, puis effacement des comptes supprimés, puis
// purge entre 03:00 et 03:59), sur la base du cinquième serveur, à l'heure réelle.
//
// Seule différence avec `apps/jobs/scripts/run-job.mjs` : le faux WhatsApp dépose chaque message dans le dossier des
// tests. La base ne garde que l'empreinte des jetons : sans ce dépôt, aucun test ne pourrait suivre le lien du rappel.
// `.env.local` n'est pas lu : toutes les valeurs viennent de `all-on.ts`.
import { randomUUID } from "node:crypto";
import { createRequire } from "node:module";
import path from "node:path";
import { createServer, createServerModuleRunner } from "vite";

const repository = path.resolve(import.meta.dirname, "../../..");
const jobsRoot = path.join(repository, "apps/jobs");
// Pilote `pg` déjà installé pour `@rdv/db` (même chemin que `sql-runner.mjs`).
const databasePackage = path.join(repository, "packages/db/package.json");
const adapterEntry = createRequire(databasePackage).resolve("@prisma/adapter-pg");
const { Client } = createRequire(adapterEntry)("pg");

/** Verrou PostgreSQL commun : un seul passage à la fois, comme chez l'hébergeur, même si deux parcours en lancent un. */
const PASS_LOCK = 29_001;
const lock = new Client({ connectionString: process.env.DATABASE_URL });
await lock.connect();
await lock.query("SELECT pg_advisory_lock($1)", [PASS_LOCK]);

const server = await createServer({
  configFile: false,
  root: jobsRoot,
  logLevel: "error",
  appType: "custom",
  server: { middlewareMode: true, hmr: false, ws: false },
});
const runner = createServerModuleRunner(server.environments.ssr, { hmr: false });
try {
  const load = (file) => runner.import(path.join(repository, file));
  const { assertJobEnvironment, runScheduledPass } = await load("apps/jobs/src/index.ts");
  const { isVideoVisible } = await load("apps/jobs/src/feature-flags.ts");
  const { getDb } = await load("packages/db/src/index.ts");
  const { createWhatsAppClient } = await load("packages/integrations/src/index.ts");
  assertJobEnvironment("scheduled");
  try {
    await runScheduledPass({
      db: getDb(),
      whatsApp: createWhatsAppClient({
        mode: "fake",
        fake: {
          messageIdPrefix: `wamid.FAKE-${randomUUID()}-`,
          outboxDirectory: process.env.FAKE_WHATSAPP_OUTBOX_DIR,
        },
      }),
      clock: () => new Date(),
      log: (line) => console.log(line),
      isVideoVisible: isVideoVisible(),
    });
  } finally {
    await getDb().$disconnect();
  }
} catch (error) {
  console.error(error);
  process.exitCode = 1;
} finally {
  await runner.close();
  await server.close();
  await lock.end();
}
