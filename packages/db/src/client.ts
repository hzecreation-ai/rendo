import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "./generated/prisma/client";

/** Délai maximal pour ouvrir une connexion : une base injoignable doit être signalée vite. */
const CONNECTION_TIMEOUT_MS = 3000;

/**
 * Fuseau de chaque connexion (BUG-044). `@prisma/adapter-pg` envoie les dates en UTC **sans décalage** et ignore celui
 * des dates reçues : avec une base réglée sur un autre fuseau, les heures lues et écrites sont décalées.
 */
const UTC_SESSION_OPTION = "-c TimeZone=UTC";

export type DbClient = PrismaClient;

/**
 * Réglages de connexion : l'adresse donnée, plus UTC imposé à l'ouverture de chaque connexion. Le pilote `pg` ne garde
 * qu'une valeur d'`options`, et celle de l'adresse l'emporte : on la retire de l'adresse pour lui ajouter la nôtre.
 * Sans `options` dans l'adresse, `PGOPTIONS` reste lue, comme le fait `pg`. À la fin, UTC l'emporte sur un autre fuseau.
 */
function utcConnection(databaseUrl: string): { connectionString: string; options: string } {
  const queryStart = databaseUrl.indexOf("?");
  const params = new URLSearchParams(queryStart === -1 ? "" : databaseUrl.slice(queryStart + 1));
  const urlOptions = params.get("options");
  const options = [urlOptions ?? process.env.PGOPTIONS, UTC_SESSION_OPTION].filter(Boolean).join(" ");
  // Adresse laissée telle quelle quand elle n'a pas d'`options` (cas courant).
  if (urlOptions === null) return { connectionString: databaseUrl, options };
  params.delete("options");
  const query = params.toString();
  return { connectionString: databaseUrl.slice(0, queryStart) + (query && `?${query}`), options };
}

/** Crée un client Prisma relié à la base PostgreSQL donnée, dont toutes les connexions sont en UTC. */
export function createDbClient(databaseUrl: string): DbClient {
  const adapter = new PrismaPg({
    ...utcConnection(databaseUrl),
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
