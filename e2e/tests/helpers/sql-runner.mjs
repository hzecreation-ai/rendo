// Exécuteur SQL des tests de bout en bout (BUG-002), lancé par `database.ts` dans un processus Node court.
// Lit la requête sur l'entrée standard et l'adresse de la base dans `E2E_RESOLVED_DATABASE_URL`, l'exécute par une
// connexion PostgreSQL directe, puis écrit sur la sortie standard le résultat de la dernière requête en JSON
// (`{ "rows": [...] }`). Une erreur SQL est écrite sur la sortie d'erreur et le processus sort avec le code 1.
//
// Remplace `prisma db execute`, qui démarre tout l'outil Prisma (et cherche une mise à jour en ligne) à chaque
// appel : 3 à 4 s par requête, bien plus quand la machine est chargée, contre quelques dixièmes de seconde ici.
//
// Le pilote `pg` est celui que le dépôt installe déjà pour `@rdv/db` (par `@prisma/adapter-pg`) : il est retrouvé
// à partir de ce paquet, sans nouvelle dépendance.
import { createRequire } from "node:module";
import path from "node:path";

const databasePackage = path.resolve(import.meta.dirname, "../../../packages/db/package.json");
const adapterEntry = createRequire(databasePackage).resolve("@prisma/adapter-pg");
const { Client } = createRequire(adapterEntry)("pg");

const connectionString = process.env.E2E_RESOLVED_DATABASE_URL;
if (!connectionString) {
  process.stderr.write("sql-runner : E2E_RESOLVED_DATABASE_URL n'est pas posée.\n");
  process.exit(1);
}

const chunks = [];
for await (const chunk of process.stdin) chunks.push(chunk);
const sql = Buffer.concat(chunks).toString("utf8");

const client = new Client({ connectionString });
try {
  await client.connect();
  // Plusieurs requêtes séparées par des points-virgules : `pg` rend alors un tableau de résultats.
  const result = await client.query(sql);
  const last = Array.isArray(result) ? result.at(-1) : result;
  process.stdout.write(JSON.stringify({ rows: last?.rows ?? [] }));
} catch (error) {
  // Base injoignable : `pg` lève une AggregateError au message vide, avec le code (ECONNREFUSED) à part.
  process.stderr.write(`sql-runner : ${(error instanceof Error && error.message) || error?.code || error}\n`);
  process.exitCode = 1;
} finally {
  await client.end().catch(() => {});
}
