/**
 * Choix du service d'e-mail selon `EMAIL_MODE` (ticket 012-a ; même principe que `WHATSAPP_MODE`).
 * - `fake` ou absent (défaut en local, en test et en recette) : le faux, aucun appel réseau possible ;
 * - `real` : Resend, posé seulement au ticket 012 ; il exige `RESEND_API_KEY` et `EMAIL_FROM`.
 * Le paquet ne lit pas lui-même les variables d'environnement : l'appli les passe.
 */
import type { EmailSender } from "./email-sender";
import { FakeEmailSender, type FakeEmailSenderOptions } from "./fake-email-sender";
import { ResendEmailSender } from "./resend-email-sender";

export type EmailMode = "fake" | "real";

export interface EmailSenderConfig {
  /** Valeur de `EMAIL_MODE`. */
  mode?: string | undefined;
  /** Valeur de `RESEND_API_KEY` (mode `real` seulement). */
  apiKey?: string | undefined;
  /** Valeur de `EMAIL_FROM`, par exemple `Nom <adresse@domaine>` (mode `real` seulement). */
  from?: string | undefined;
  /** Réglages du faux (mode `fake`). */
  fake?: FakeEmailSenderOptions;
}

/** Mode lu dans la configuration ; toute valeur inconnue est refusée plutôt que devinée. */
export function readEmailMode(value: string | undefined): EmailMode {
  const mode = (value ?? "").trim();
  if (mode === "" || mode === "fake") return "fake";
  if (mode === "real") return "real";
  // La valeur n'est pas recopiée : une clé collée dans le mauvais champ finirait dans le journal.
  throw new Error("EMAIL_MODE inconnu (valeurs possibles : fake, real).");
}

export function createEmailSender(config: EmailSenderConfig = {}): EmailSender {
  if (readEmailMode(config.mode) === "fake") return new FakeEmailSender(config.fake);
  const apiKey = config.apiKey?.trim() ?? "";
  const from = config.from?.trim() ?? "";
  const missing = [...(apiKey ? [] : ["RESEND_API_KEY"]), ...(from ? [] : ["EMAIL_FROM"])];
  if (missing.length > 0) throw new Error(`EMAIL_MODE=real exige ${missing.join(" et ")}.`);
  return new ResendEmailSender({ apiKey, from });
}
