import { type PushSetup, createPushSetup } from "@rdv/integrations";
import { siteOrigin } from "../../seo/site";

/**
 * Notifications au professionnel (ticket 024) : clés VAPID et envoi, lus une seule fois par processus.
 *
 * - Clés `VAPID_PUBLIC_KEY` / `VAPID_PRIVATE_KEY` saisies par le porteur chez l'hébergeur (jamais dans le dépôt) ;
 *   absentes ou fausses → notifications non disponibles : l'entrée « Notifications » des Réglages n'apparaît pas,
 *   rien n'est envoyé, le reste du site marche comme avant (avis de l'architecte, partie 3.1 : pas de blocage du
 *   démarrage). Clés présentes mais fausses : **un** avertissement au journal, sans valeur.
 * - `PUSH_MODE=fake` (tests de bout en bout) : faux envoi, aucun appel réseau, notifications déposées dans
 *   `FAKE_PUSH_OUTBOX_DIR` si ce dossier est posé. Valeur inconnue : comme sans clés (aucune page ne plante), un
 *   avertissement `BAD_MODE` au journal, sans la valeur.
 */
const globalForPush = globalThis as unknown as { rdvPushSetup?: PushSetup };

export function getPushSetup(): PushSetup {
  if (!globalForPush.rdvPushSetup) {
    const setup = createPushSetup({
      mode: process.env.PUSH_MODE,
      publicKey: process.env.VAPID_PUBLIC_KEY,
      privateKey: process.env.VAPID_PRIVATE_KEY,
      siteOrigin: siteOrigin(process.env),
      fake: { outboxDirectory: process.env.FAKE_PUSH_OUTBOX_DIR || undefined },
    });
    if (!setup.vapid.ok && setup.vapid.problem !== "MISSING") {
      console.warn("Notifications désactivées : réglages VAPID refusés", { problem: setup.vapid.problem });
    }
    globalForPush.rdvPushSetup = setup;
  }
  return globalForPush.rdvPushSetup;
}

/** Clé publique à donner au navigateur, ou `null` si les notifications ne sont pas disponibles. */
export function readPushPublicKey(): string | null {
  return getPushSetup().publicKey;
}
