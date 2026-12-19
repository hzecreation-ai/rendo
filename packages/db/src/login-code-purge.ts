import type { DbClient } from "./client";

/**
 * Purge quotidienne des codes de connexion expirés (ticket 037 ; avis de l'architecte du 2026-12-19, partie 1.2).
 * Better Auth garde l'empreinte de chaque code dans `Verification` (valable 5 minutes) ; rien dans le projet ne
 * garantit qu'un code jamais utilisé soit effacé. La tâche planifiée efface donc chaque jour les lignes dont
 * l'échéance est passée : la page « Confidentialité » peut dire « effacée dans les 24 heures ». Les codes WhatsApp
 * de l'étape 9 passent par la même table.
 *
 * Renvoie le nombre de lignes effacées (jamais leur contenu : identifiant ou empreinte).
 */
export async function deleteExpiredVerifications(db: DbClient, now: Date): Promise<number> {
  const { count } = await db.verification.deleteMany({ where: { expiresAt: { lte: now } } });
  return count;
}
