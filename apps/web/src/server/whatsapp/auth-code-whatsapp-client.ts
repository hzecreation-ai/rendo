import { randomUUID } from "node:crypto";
import { FakeWhatsAppClient, type WhatsAppClient } from "@rdv/integrations";

/**
 * Client WhatsApp des codes de connexion (ticket 027-a, CA1) : **toujours le faux** jusqu'au ticket 027-z, qui fera
 * valider le modèle `code_connexion` chez Meta et branchera le vrai client (`createWhatsAppClient` et
 * `WHATSAPP_MODE`). Aucun code ne part donc vraiment, même si `WHATSAPP_MODE=real` est posé pour les rappels.
 *
 * `FAKE_WHATSAPP_OUTBOX_DIR` (tests de bout en bout, ou poste de développement) : dossier où le faux dépose chaque
 * message, code compris ; jamais posé en recette ni en production. Créé au premier usage, partagé par le processus.
 */
const globalForWhatsApp = globalThis as typeof globalThis & { rdvAuthCodeWhatsApp?: WhatsAppClient };

export function getAuthCodeWhatsAppClient(): WhatsAppClient {
  globalForWhatsApp.rdvAuthCodeWhatsApp ??= new FakeWhatsAppClient({
    outboxDirectory: process.env.FAKE_WHATSAPP_OUTBOX_DIR || undefined,
    // Identifiants propres à ce processus : `UsageEvent.refId` ne reprend pas ceux d'un démarrage précédent.
    messageIdPrefix: `wamid.FAKE-${randomUUID()}-`,
  });
  return globalForWhatsApp.rdvAuthCodeWhatsApp;
}
