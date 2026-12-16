/**
 * Choix du client WhatsApp selon `WHATSAPP_MODE` (fiche parent 021, « Comment la fonction reste cachée »).
 * - `fake` ou absent (défaut en local, en test et en recette) : le faux, aucun appel réseau possible ;
 * - `real` : le vrai client de Meta, posé seulement au ticket 021-z ; il exige `WHATSAPP_TOKEN` et
 *   `WHATSAPP_PHONE_NUMBER_ID`.
 * Le paquet ne lit pas lui-même les variables d'environnement : l'appli (web ou tâche planifiée) les passe.
 */
import { CloudApiWhatsAppClient } from "./cloud-api-whatsapp-client";
import { FakeWhatsAppClient, type FakeWhatsAppClientOptions } from "./fake-whatsapp-client";
import type { WhatsAppClient } from "./whatsapp-client";

export type WhatsAppMode = "fake" | "real";

export interface WhatsAppClientConfig {
  /** Valeur de `WHATSAPP_MODE`. */
  mode?: string | undefined;
  /** Valeur de `WHATSAPP_TOKEN` (mode `real` seulement). */
  accessToken?: string | undefined;
  /** Valeur de `WHATSAPP_PHONE_NUMBER_ID` (mode `real` seulement). */
  phoneNumberId?: string | undefined;
  /** Réglages du faux (mode `fake`). */
  fake?: FakeWhatsAppClientOptions;
}

/** Mode lu dans la configuration ; toute valeur inconnue est refusée plutôt que devinée. */
export function readWhatsAppMode(value: string | undefined): WhatsAppMode {
  const mode = (value ?? "").trim();
  if (mode === "" || mode === "fake") return "fake";
  if (mode === "real") return "real";
  throw new Error(`WHATSAPP_MODE inconnu : « ${mode} » (valeurs possibles : fake, real).`);
}

export function createWhatsAppClient(config: WhatsAppClientConfig = {}): WhatsAppClient {
  if (readWhatsAppMode(config.mode) === "fake") return new FakeWhatsAppClient(config.fake);
  if (!config.accessToken || !config.phoneNumberId) {
    throw new Error("WHATSAPP_MODE=real exige WHATSAPP_TOKEN et WHATSAPP_PHONE_NUMBER_ID.");
  }
  return new CloudApiWhatsAppClient({ accessToken: config.accessToken, phoneNumberId: config.phoneNumberId });
}
