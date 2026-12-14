import type { DbClient } from "./client";

/** Vrai si la base répond à une requête simple, faux sinon (sans jamais lever d'erreur). */
export async function isDatabaseReachable(db: DbClient): Promise<boolean> {
  try {
    await db.$queryRaw`SELECT 1`;
    return true;
  } catch {
    return false;
  }
}
