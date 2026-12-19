// Second temps de la suppression du compte du professionnel (ticket 036, CA4 ; architecture, partie 5.5) : lancé à
// chaque passage de la tâche planifiée, **après** l'envoi des messages dus (le message d'annulation part d'abord).
// Règle d'échéance : `isAccountErasureDue` (`@rdv/domain`) ; effacement : `eraseDueAccountsForJob` (`@rdv/db`).
//
// Journal (CA8) : seulement des nombres (comptes effacés, comptes en échec). Jamais une adresse, un numéro, un nom,
// un identifiant ni le texte d'une erreur de la base.
//
// Un compte en échec n'empêche pas l'effacement des autres (`eraseDueAccountsForJob` continue) ; l'échec est
// signalé à la fin, par une erreur sans détail : le passage planifié la compte parmi ses échecs et se termine en
// erreur (code de sortie non nul). Le compte reste demandé et sera repris au passage suivant.
//
// Codes WhatsApp en attente (BUG-019) : rangés sous une empreinte calculée avec `BETTER_AUTH_SECRET` ; la tâche
// planifiée a donc besoin de la **même** variable que le site (`render.yaml`, bloc `rendo-recette-jobs`). Elle est
// vérifiée au démarrage de la tâche (`job-environment.ts`, BUG-022) : la clé locale de repli ne sert qu'aux tests.
import {
  type DbClient,
  type HashVerificationIdentifier,
  eraseDueAccountsForJob,
  verificationIdentifierHasher,
} from "@rdv/db";

export type EraseDeletedAccountsDeps = {
  db: DbClient;
  now: Date;
  log: (message: string) => void;
  /** Empreinte des identifiants de code (par défaut : la clé de `BETTER_AUTH_SECRET`, comme le site). */
  hashVerificationIdentifier?: HashVerificationIdentifier;
};

export async function eraseDeletedAccounts({
  db,
  now,
  log,
  hashVerificationIdentifier = verificationIdentifierHasher(process.env).hash,
}: EraseDeletedAccountsDeps): Promise<number> {
  const { erasedCount, failedCount } = await eraseDueAccountsForJob(db, now, hashVerificationIdentifier);
  if (erasedCount > 0) log(`Suppression de comptes : ${erasedCount} compte(s) effacé(s).`);
  if (failedCount > 0) {
    log(`Suppression de comptes : ${failedCount} compte(s) en échec, repris au passage suivant.`);
    throw new Error("Effacement incomplet.");
  }
  return erasedCount;
}
