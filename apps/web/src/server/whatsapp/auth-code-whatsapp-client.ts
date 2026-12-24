import { randomUUID } from "node:crypto";
import { type WhatsAppClient, createWhatsAppClient } from "@rdv/integrations";

const globalForWhatsApp = globalThis as typeof globalThis & { rdvAuthCodeWhatsApp?: WhatsAppClient };

/**
 * Client WhatsApp des codes de connexion, choisi par `WHATSAPP_MODE` comme celui des rappels (ticket 027-y) : le faux
 * si la variable est absente ou vaut `fake`, aucun appel réseau ; le vrai client de Meta avec `real`, `WHATSAPP_TOKEN`
 * et `WHATSAPP_PHONE_NUMBER_ID`. Créé au premier usage (jamais à l'affichage d'une page ni pendant la construction du
 * site), puis partagé par le processus. Mode inconnu ou réglage manquant : erreur qui nomme le réglage, rien n'est
 * gardé, aucun code n'est créé et aucun compteur n'est consommé.
 *
 * `FAKE_WHATSAPP_OUTBOX_DIR` (tests de bout en bout, ou poste de développement) : dossier où le faux dépose chaque
 * message, code compris ; jamais posé en recette ni en production.
 */
export function getAuthCodeWhatsAppClient(): WhatsAppClient {
  globalForWhatsApp.rdvAuthCodeWhatsApp ??= createWhatsAppClient({
    mode: process.env.WHATSAPP_MODE,
    accessToken: process.env.WHATSAPP_TOKEN,
    phoneNumberId: process.env.WHATSAPP_PHONE_NUMBER_ID,
    fake: {
      outboxDirectory: process.env.FAKE_WHATSAPP_OUTBOX_DIR || undefined,
      // Identifiants propres à ce processus : `UsageEvent.refId` ne reprend pas ceux d'un démarrage précédent.
      messageIdPrefix: `wamid.FAKE-${randomUUID()}-`,
    },
  });
  return globalForWhatsApp.rdvAuthCodeWhatsApp;
}
