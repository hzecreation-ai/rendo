// Second temps de la suppression du compte du professionnel (ticket 036, CA4 ; architecture, partie 5.5) : lancé à
// chaque passage de la tâche planifiée, **après** l'envoi des messages dus (le message d'annulation part d'abord).
// Règle d'échéance : `isAccountErasureDue` (`@rdv/domain`) ; effacement : `eraseDueAccountsForJob` (`@rdv/db`).
//
// Journal (CA8) : seulement le nombre de comptes effacés. Jamais une adresse, un numéro, un nom ni un identifiant.
import { type DbClient, eraseDueAccountsForJob } from "@rdv/db";

export type EraseDeletedAccountsDeps = {
  db: DbClient;
  now: Date;
  log: (message: string) => void;
};

export async function eraseDeletedAccounts({ db, now, log }: EraseDeletedAccountsDeps): Promise<number> {
  const erased = await eraseDueAccountsForJob(db, now);
  if (erased > 0) log(`Suppression de comptes : ${erased} compte(s) effacé(s).`);
  return erased;
}
