// Purge quotidienne (ticket 021-b, CA4) : efface les liens personnels expirés (`AccessLink`). Lancée une fois par
// jour par la tâche planifiée (`render.yaml`), par `pnpm --filter @rdv/jobs job:purge`.
//
// Journal (CA5) : seulement le nombre de liens effacés. Jamais un jeton, un hash, un identifiant de rendez-vous
// ni une donnée de client.
import { type DbClient, deleteExpiredAccessLinks } from "@rdv/db";

export type DailyPurgeDeps = {
  db: DbClient;
  now: Date;
  log: (message: string) => void;
};

export type DailyPurgeResult = {
  deletedAccessLinks: number;
};

export async function runDailyPurge({ db, now, log }: DailyPurgeDeps): Promise<DailyPurgeResult> {
  const deletedAccessLinks = await deleteExpiredAccessLinks(db, now);
  log(`Purge quotidienne : ${deletedAccessLinks} lien(s) personnel(s) expiré(s) effacé(s).`);
  return { deletedAccessLinks };
}
