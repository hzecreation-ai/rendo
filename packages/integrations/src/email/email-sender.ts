/**
 * Envoi d'e-mails (architecture, partie 8.3 ; ticket 008, CA3). Le reste du code ne connaît que cette
 * interface : `ResendEmailSender` (ticket 012-a) envoie vraiment ; en local et en test, c'est le faux
 * (`fake-email-sender.ts`) qui s'en charge, sans aucun appel réseau. Choix : `createEmailSender`.
 */

import type { Locale } from "@rdv/domain";

export interface EmailMessage {
  /** Adresse du destinataire. */
  to: string;
  /** Langue de l'objet et du corps : elle fixe le sens de lecture de la version HTML (ticket 012-b). */
  locale: Locale;
  /** Objet, déjà traduit. */
  subject: string;
  /** Corps en texte simple, déjà traduit (lignes séparées par `\n`). */
  text: string;
  /**
   * Clé d'idempotence facultative (ticket 059-d), 256 caractères au plus : deux envois du **même** message avec la même
   * clé, à moins de 24 heures, ne font partir qu'un e-mail. Même clé et message différent : envoi refusé. Sans clé,
   * chaque appel à `send` est un envoi à part (codes de connexion).
   */
  idempotencyKey?: string;
}

export interface EmailSender {
  /**
   * Envoie le message ; lève une `EmailSendError` si l'envoi échoue. Toute mise en œuvre refuse d'abord une adresse
   * qui ne peut pas recevoir de courrier (`isUndeliverableEmailAddress`, ticket 027-a).
   */
  send(message: EmailMessage): Promise<void>;
}

/**
 * Cause d'un envoi raté :
 * - `REJECTED` : demande refusée (adresse, clé, expéditeur…), inutile de réessayer telle quelle ;
 * - `QUOTA` : quota d'envoi du jour ou du mois épuisé ;
 * - `UNAVAILABLE` : service injoignable, trop lent, surchargé ou en panne ;
 * - `SANDBOX_RECIPIENT` : sans domaine vérifié, le service n'écrit qu'à l'adresse du titulaire du compte.
 */
export const EMAIL_SEND_ERROR_KINDS = ["REJECTED", "QUOTA", "UNAVAILABLE", "SANDBOX_RECIPIENT"] as const;
export type EmailSendErrorKind = (typeof EMAIL_SEND_ERROR_KINDS)[number];

/** L'e-mail n'a pas pu partir ; jamais montré tel quel à l'écran. */
export class EmailSendError extends Error {
  constructor(
    readonly kind: EmailSendErrorKind,
    message: string,
  ) {
    super(message);
    this.name = "EmailSendError";
  }
}

/**
 * Adresse qui ne peut recevoir aucun courrier : domaine en `.invalid` (RFC 2606). C'est le cas de l'adresse
 * provisoire d'un compte créé par son numéro WhatsApp (`u-<uuid>@rendo.invalid`, ticket 027-a) : aucun e-mail n'y
 * part jamais.
 */
export function isUndeliverableEmailAddress(to: string): boolean {
  return /\.invalid\.?$/i.test(to.trim());
}

/**
 * Adresse e-mail masquée pour les journaux : `n••••@example.com` (architecture, partie 5.4 : journaux sans
 * donnée personnelle complète). Le domaine est gardé : il aide à comprendre un problème d'envoi.
 */
export function maskEmailAddress(email: string): string {
  const at = email.lastIndexOf("@");
  if (at <= 0) return "•••";
  return `${email.slice(0, 1)}••••${email.slice(at)}`;
}
