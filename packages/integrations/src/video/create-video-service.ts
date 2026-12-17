/**
 * Choix du service de visio selon `LIVEKIT_MODE` (ticket 022-a ; même principe que `WHATSAPP_MODE`).
 * - `fake` ou absent (défaut en local et en test unitaire) : le faux, aucun appel réseau possible ;
 * - `real` : un vrai serveur LiveKit, qui exige `LIVEKIT_URL`, `LIVEKIT_API_KEY` et `LIVEKIT_API_SECRET` :
 *   le serveur local de développement pour les tests de bout en bout (`ws://localhost:7880`, clés publiques
 *   `devkey` / `secret`), puis LiveKit Cloud au ticket 022-z (clés saisies par le porteur).
 * Le paquet ne lit pas lui-même les variables d'environnement : l'appli (web ou tâche planifiée) les passe.
 */
import { FakeVideoService, type FakeVideoServiceOptions } from "./fake-video-service";
import { LiveKitVideoService } from "./livekit-video-service";
import type { VideoService } from "./video-service";

export type VideoServiceMode = "fake" | "real";

export interface VideoServiceConfig {
  /** Valeur de `LIVEKIT_MODE`. */
  mode?: string | undefined;
  /** Valeur de `LIVEKIT_URL` (mode `real` seulement). */
  serverUrl?: string | undefined;
  /** Valeur de `LIVEKIT_API_KEY` (mode `real` seulement). */
  apiKey?: string | undefined;
  /** Valeur de `LIVEKIT_API_SECRET` (mode `real` seulement). */
  apiSecret?: string | undefined;
  /** Réglages du faux (mode `fake`). */
  fake?: FakeVideoServiceOptions;
}

/** Mode lu dans la configuration ; toute valeur inconnue est refusée plutôt que devinée. */
export function readVideoServiceMode(value: string | undefined): VideoServiceMode {
  const mode = (value ?? "").trim();
  if (mode === "" || mode === "fake") return "fake";
  if (mode === "real") return "real";
  throw new Error(`LIVEKIT_MODE inconnu : « ${mode} » (valeurs possibles : fake, real).`);
}

export function createVideoService(config: VideoServiceConfig = {}): VideoService {
  if (readVideoServiceMode(config.mode) === "fake") return new FakeVideoService(config.fake);
  if (!config.serverUrl || !config.apiKey || !config.apiSecret) {
    throw new Error("LIVEKIT_MODE=real exige LIVEKIT_URL, LIVEKIT_API_KEY et LIVEKIT_API_SECRET.");
  }
  return new LiveKitVideoService({
    serverUrl: config.serverUrl,
    apiKey: config.apiKey,
    apiSecret: config.apiSecret,
  });
}
