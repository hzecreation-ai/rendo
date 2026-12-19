/**
 * Choix de l'envoi des notifications (ticket 024), selon les clés VAPID et `PUSH_MODE` :
 * - clés absentes ou fausses : **aucun envoi** (`null`) ; l'entrée « Notifications » des Réglages n'apparaît pas ;
 * - clés justes et `PUSH_MODE` absent : vrai envoi par `web-push` (recette et production) ;
 * - clés justes et `PUSH_MODE=fake` : le faux, aucun appel réseau (tests de bout en bout).
 *
 * Toute autre valeur de `PUSH_MODE` est refusée plutôt que devinée : aucun envoi, comme sans clés (problème
 * `BAD_MODE`, que l'appli signale au journal sans la valeur), et aucune page ne plante. Le paquet ne lit pas lui-même les variables
 * d'environnement : l'appli les passe.
 */
import { FakePushSender, type FakePushSenderOptions } from "./fake-push-sender";
import type { PushSender } from "./push-sender";
import { type VapidConfigResult, readVapidConfig } from "./vapid-keys";
import { WebPushSender } from "./web-push-sender";

export type PushMode = "real" | "fake";

/** Mode lu dans la configuration : absent = vrai envoi (les clés suffisent à l'activer) ; inconnu = `null`. */
export function readPushMode(value: string | undefined): PushMode | null {
  const mode = (value ?? "").trim();
  if (mode === "" || mode === "real") return "real";
  if (mode === "fake") return "fake";
  return null;
}

export interface PushSenderConfig {
  /** Valeur de `PUSH_MODE`. */
  mode?: string | undefined;
  /** Valeurs de `VAPID_PUBLIC_KEY` et `VAPID_PRIVATE_KEY`. */
  publicKey?: string | undefined;
  privateKey?: string | undefined;
  /** Adresse du site (`siteOrigin`), contact VAPID. */
  siteOrigin: string;
  /** Réglages du faux (mode `fake`). */
  fake?: FakePushSenderOptions;
}

export interface PushSetup {
  /** Envoi des notifications, ou `null` si elles ne sont pas disponibles. */
  sender: PushSender | null;
  /** Clé publique à donner au navigateur, ou `null`. */
  publicKey: string | null;
  /** Résultat de la lecture des clés (pour un avertissement au journal, sans valeur). */
  vapid: VapidConfigResult;
}

export function createPushSetup(config: PushSenderConfig): PushSetup {
  const mode = readPushMode(config.mode);
  if (mode === null) return { sender: null, publicKey: null, vapid: { ok: false, problem: "BAD_MODE" } };
  const vapid = readVapidConfig({
    publicKey: config.publicKey,
    privateKey: config.privateKey,
    subject: config.siteOrigin,
    isHttpsSubjectRequired: mode === "real",
  });
  if (!vapid.ok) return { sender: null, publicKey: null, vapid };
  const sender = mode === "fake" ? new FakePushSender(config.fake) : new WebPushSender(vapid.config);
  return { sender, publicKey: vapid.config.publicKey, vapid };
}
