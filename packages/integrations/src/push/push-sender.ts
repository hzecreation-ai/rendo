/**
 * Envoi des notifications au professionnel (Web Push ; ticket 024, CA1 ; ADR 009 ; avis de l'architecte du
 * 2026-12-19, partie 3). Le reste du code ne connaît que cette interface : le vrai envoi (`web-push-sender.ts`,
 * bibliothèque `web-push` 4.0.0) ou le faux (`fake-push-sender.ts`, aucun appel réseau).
 *
 * Le contenu est chiffré de bout en bout jusqu'à l'appareil (norme RFC 8291) : le service de notification du
 * navigateur (Google, Apple, Microsoft, Mozilla) ne voit que l'adresse d'abonnement, l'heure et la taille.
 */

/** Abonnement d'un appareil, tel que le navigateur le donne (`PushSubscription.toJSON()`). */
export interface PushTarget {
  /** Adresse du service de notification propre à cet appareil ; jamais écrite dans un journal. */
  endpoint: string;
  /** Clé publique de l'appareil (P-256, base64url). */
  p256dh: string;
  /** Secret d'authentification de l'appareil (16 octets, base64url). */
  auth: string;
}

/**
 * Contenu d'une notification, chiffré puis lu par le service worker (`/sw.js`). Rien d'autre : ni numéro, ni
 * identifiant de client, ni mode, ni métier (ADR 009).
 */
export interface PushMessage {
  title: string;
  body: string;
  /** Adresse ouverte à l'appui : `/pro/rendez-vous/{id}` (seules les adresses `/pro/…` sont suivies). */
  url: string;
  /** Étiquette : une nouvelle notification du même rendez-vous remplace la précédente sur l'écran. */
  tag: string;
  /** Langue du texte (`fr`, `ar`), pour le sens d'écriture de la notification. */
  lang: string;
}

/**
 * Résultat d'un envoi à un appareil :
 * - `SENT` : accepté par le service de notification ;
 * - `EXPIRED` : l'appareil n'est plus abonné (réponse 404 ou 410) ; l'abonnement doit être effacé (CA3) ;
 * - `FAILED` : autre échec (délai, panne, refus) ; noté au journal, rien d'autre.
 */
export type PushSendResult =
  { kind: "SENT" } | { kind: "EXPIRED"; statusCode: number } | { kind: "FAILED"; statusCode: number | null };

export interface PushSender {
  /** Envoie une notification à un appareil ; ne lève jamais d'erreur (le résultat dit ce qui s'est passé). */
  send(target: PushTarget, message: PushMessage, options: { topic: string }): Promise<PushSendResult>;
}

/** Durée pendant laquelle le service garde une notification pour un appareil hors réseau : 24 heures. */
export const PUSH_TTL_SEC = 24 * 60 * 60;

/** Délai d'attente d'un envoi : 5 secondes (architecte, partie 3.3). */
export const PUSH_TIMEOUT_MS = 5000;

/** Réponse du service de notification qui veut dire « cet appareil n'existe plus ». */
export function isExpiredPushStatus(statusCode: number | null | undefined): boolean {
  return statusCode === 404 || statusCode === 410;
}

/**
 * `topic` d'un envoi (norme RFC 8030) : l'identifiant du rendez-vous sans tirets (32 caractères au plus, alphabet
 * base64url). Une notification pas encore livrée est remplacée par la plus récente du même rendez-vous.
 */
export function pushTopicOf(appointmentId: string): string {
  return appointmentId.replace(/[^A-Za-z0-9_]/g, "").slice(0, 32);
}
