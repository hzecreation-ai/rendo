/**
 * Envoi d'e-mails (architecture, partie 8.3 ; ticket 008, CA3). Le reste du code ne connaît que cette
 * interface : le vrai service (Resend) la mettra en œuvre au ticket 012 ; en local et en test, c'est le faux
 * (`fake-email-sender.ts`) qui s'en charge, sans aucun appel réseau.
 */

export interface EmailMessage {
  /** Adresse du destinataire. */
  to: string;
  /** Objet, déjà traduit. */
  subject: string;
  /** Corps en texte simple, déjà traduit (lignes séparées par `\n`). */
  text: string;
}

export interface EmailSender {
  /**
   * Envoie le message ; lève une `EmailSendError` si l'envoi échoue. Toute mise en œuvre refuse d'abord une adresse
   * qui ne peut pas recevoir de courrier (`isUndeliverableEmailAddress`, ticket 027-a).
   */
  send(message: EmailMessage): Promise<void>;
}

/** L'e-mail n'a pas pu partir (service injoignable, refus…) ; jamais montré tel quel à l'écran. */
export class EmailSendError extends Error {
  constructor(message: string, options?: { cause?: unknown }) {
    super(message, options);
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
