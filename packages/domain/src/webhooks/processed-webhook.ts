/**
 * Durée de conservation de la trace d'un événement de webhook (`ProcessedWebhook`), pour WhatsApp comme pour
 * LiveKit (BUG-031, décision de l'architecte du 2026-12-24) : 14 jours. Meta renvoie un événement pendant 7 jours
 * au plus ; le double laisse une marge. Effacée ensuite par la purge quotidienne.
 */
export const PROCESSED_WEBHOOK_RETENTION_MS = 14 * 24 * 60 * 60 * 1000;
