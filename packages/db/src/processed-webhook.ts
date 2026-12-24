import { PROCESSED_WEBHOOK_RETENTION_MS } from "@rdv/domain";
import type { DbClient } from "./client";

/**
 * Purge quotidienne des événements de webhook déjà traités (BUG-031), WhatsApp et LiveKit : efface les lignes reçues
 * il y a 14 jours ou plus. Au-delà, le fournisseur ne renvoie plus l'événement, la trace ne sert plus à rien.
 * Renvoie le nombre de lignes effacées, jamais leur contenu.
 */
export async function deleteOldProcessedWebhooks(db: DbClient, now: Date): Promise<number> {
  const receivedAtLimit = new Date(now.getTime() - PROCESSED_WEBHOOK_RETENTION_MS);
  const { count } = await db.processedWebhook.deleteMany({ where: { receivedAt: { lte: receivedAtLimit } } });
  return count;
}
