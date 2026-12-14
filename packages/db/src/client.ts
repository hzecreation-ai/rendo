import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "./generated/prisma/client";

/** Délai maximal pour ouvrir une connexion : une base injoignable doit être signalée vite. */
const CONNECTION_TIMEOUT_MS = 3000;

export type DbClient = PrismaClient;

/** Crée un client Prisma relié à la base PostgreSQL donnée. */
export function createDbClient(databaseUrl: string): DbClient {
  const adapter = new PrismaPg({
    connectionString: databaseUrl,
    connectionTimeoutMillis: CONNECTION_TIMEOUT_MS,
  });
  return new PrismaClient({ adapter });
}

const globalForDb = globalThis as typeof globalThis & { rdvDbClient?: DbClient };

/**
 * Client partagé par toute l'application, créé au premier usage à partir de DATABASE_URL.
 * Gardé sur `globalThis` pour ne pas ouvrir une connexion de plus à chaque rechargement en développement.
 */
export function getDb(): DbClient {
  if (!globalForDb.rdvDbClient) {
    const databaseUrl = process.env.DATABASE_URL;
    if (!databaseUrl) {
      throw new Error("DATABASE_URL n'est pas définie (voir .env.example).");
    }
    globalForDb.rdvDbClient = createDbClient(databaseUrl);
  }
  return globalForDb.rdvDbClient;
}
