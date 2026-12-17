// Purge quotidienne : efface les liens personnels expirés (`AccessLink`, ticket 021-b, CA4) et les compteurs de
// limitation de débit dont la fenêtre est finie (`RateLimitCounter`, ticket 008 ; décision du chef de projet du
// 2026-12-15). Lancée par les passages de la tâche planifiée de 03:00 à 03:59 GMT (`scheduled-pass.ts`, ticket
// 021-c), ou à la main par `pnpm --filter @rdv/jobs job:purge`. Sans effet quand il n'y a plus rien à effacer.
//
// Journal (CA5 du 021-b) : seulement les nombres de lignes effacées. Jamais un jeton, un hash, un identifiant de
// rendez-vous ni une donnée de client.
import { type DbClient, deleteExpiredAccessLinks, deleteExpiredRateLimitCounters } from "@rdv/db";

export type DailyPurgeDeps = {
  db: DbClient;
  now: Date;
  log: (message: string) => void;
};

export type DailyPurgeResult = {
  deletedAccessLinks: number;
  deletedRateLimitCounters: number;
};

export async function runDailyPurge({ db, now, log }: DailyPurgeDeps): Promise<DailyPurgeResult> {
  const deletedAccessLinks = await deleteExpiredAccessLinks(db, now);
  log(`Purge quotidienne : ${deletedAccessLinks} lien(s) personnel(s) expiré(s) effacé(s).`);
  const deletedRateLimitCounters = await deleteExpiredRateLimitCounters(db, now);
  log(`Purge quotidienne : ${deletedRateLimitCounters} compteur(s) de limitation de débit effacé(s).`);
  return { deletedAccessLinks, deletedRateLimitCounters };
}
