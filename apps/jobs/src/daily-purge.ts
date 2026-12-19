// Purge quotidienne : efface les liens personnels expirés (`AccessLink`, ticket 021-b, CA4), les compteurs de
// limitation de débit dont la fenêtre est finie (`RateLimitCounter`, ticket 008 ; décision du chef de projet du
// 2026-12-15) et les codes de connexion expirés (`Verification`, ticket 037 : la page « Confidentialité » dit que
// leur empreinte est effacée dans les 24 heures). Lancée par les passages de la tâche planifiée de 03:00 à 03:59 GMT
// (`scheduled-pass.ts`, ticket 021-c), ou à la main par `pnpm --filter @rdv/jobs job:purge`. Sans effet quand il n'y
// a plus rien à effacer.
//
// Journal (CA5 du 021-b) : seulement les nombres de lignes effacées. Jamais un jeton, un hash, un identifiant de
// rendez-vous, une adresse ni une donnée de client.
import {
  type DbClient,
  deleteExpiredAccessLinks,
  deleteExpiredRateLimitCounters,
  deleteExpiredVerifications,
} from "@rdv/db";

export type DailyPurgeDeps = {
  db: DbClient;
  now: Date;
  log: (message: string) => void;
};

export type DailyPurgeResult = {
  deletedAccessLinks: number;
  deletedRateLimitCounters: number;
  deletedLoginCodes: number;
};

export async function runDailyPurge({ db, now, log }: DailyPurgeDeps): Promise<DailyPurgeResult> {
  const deletedAccessLinks = await deleteExpiredAccessLinks(db, now);
  log(`Purge quotidienne : ${deletedAccessLinks} lien(s) personnel(s) expiré(s) effacé(s).`);
  const deletedRateLimitCounters = await deleteExpiredRateLimitCounters(db, now);
  log(`Purge quotidienne : ${deletedRateLimitCounters} compteur(s) de limitation de débit effacé(s).`);
  const deletedLoginCodes = await deleteExpiredVerifications(db, now);
  log(`Purge quotidienne : ${deletedLoginCodes} code(s) de connexion expiré(s) effacé(s).`);
  return { deletedAccessLinks, deletedRateLimitCounters, deletedLoginCodes };
}
