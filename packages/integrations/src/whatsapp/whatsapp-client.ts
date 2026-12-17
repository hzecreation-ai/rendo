/**
 * Envoi de messages WhatsApp (ADR 004 ; architecture, partie 8.1 ; ticket 021-a, CA1). Le reste du code ne
 * connaît que cette interface : le vrai client (`cloud-api-whatsapp-client.ts`, WhatsApp Cloud API de Meta)
 * n'est branché qu'au ticket 021-z ; en local, en test et en recette, c'est le faux
 * (`fake-whatsapp-client.ts`) qui répond, sans aucun appel réseau.
 *
 * Seuls des **modèles** validés par Meta sont envoyés : le client n'a jamais écrit au numéro du produit.
 */
import type { Locale } from "@rdv/domain";

/** Bouton « lien » d'un modèle : seule la fin de l'adresse est variable (une variable au plus). */
export interface WhatsAppUrlButton {
  /**
   * Position du bouton parmi **tous** les boutons du modèle, en partant de 0 (dans `rappel_visio`, après
   * « Je confirme » et « J'annule », le bouton « Rejoindre la visio » est le n° 2).
   */
  index: number;
  /** Fin de l'adresse (le jeton du lien personnel) ; encodée par le client avant l'envoi. */
  value: string;
}

export interface WhatsAppTemplateMessage {
  /** Numéro du destinataire au format E.164 (`+2126…`). */
  to: string;
  /** Nom du modèle validé par Meta (`rappel_sur_place`, `code_connexion`…). */
  templateName: string;
  /** Langue du modèle : un modèle validé existe en `fr` et en `ar`. */
  language: Locale;
  /**
   * Variables du corps du message, déjà mises en forme : liste dans l'ordre (`{{1}}`, `{{2}}`…) ou valeurs
   * nommées (`{{professional_name}}`), selon la façon dont le modèle a été déclaré chez Meta.
   */
  bodyVariables: readonly string[] | Readonly<Record<string, string>>;
  /** Variable du bouton « lien », si le modèle en a un. */
  urlButton?: WhatsAppUrlButton;
}

export interface WhatsAppSendResult {
  /** Identifiant du message chez Meta (`wamid.…`), repris par les webhooks (`context.id`, statuts). */
  messageId: string;
}

export interface WhatsAppClient {
  /** Envoie un modèle ; lève une `WhatsAppSendError` si l'envoi est refusé ou impossible. */
  sendTemplate(message: WhatsAppTemplateMessage): Promise<WhatsAppSendResult>;
}

/**
 * Cause d'un envoi manqué, pour décider de la suite (architecture, partie 10) :
 * - `NOT_ON_WHATSAPP` : le numéro n'a pas WhatsApp (ou ne peut pas recevoir) ; inutile de réessayer ;
 * - `RATE_LIMITED` : limite d'envoi atteinte (débit, nombre de destinataires par 24 h) ; réessayer plus tard ;
 * - `REJECTED` : Meta refuse la demande (modèle inconnu ou non validé, variables fausses, compte bloqué,
 *   jeton invalide) ; inutile de réessayer sans correction ;
 * - `UNAVAILABLE` : panne, réponse illisible ou délai dépassé ; réessayer plus tard.
 */
export type WhatsAppSendErrorKind = "NOT_ON_WHATSAPP" | "RATE_LIMITED" | "REJECTED" | "UNAVAILABLE";

export const WHATSAPP_SEND_ERROR_KINDS: readonly WhatsAppSendErrorKind[] = [
  "NOT_ON_WHATSAPP",
  "RATE_LIMITED",
  "REJECTED",
  "UNAVAILABLE",
];

/** L'envoi a échoué ; jamais montré tel quel à l'écran, et son message ne contient aucun numéro. */
export class WhatsAppSendError extends Error {
  readonly kind: WhatsAppSendErrorKind;
  /** Code d'erreur de Meta, s'il y en a un (utile au journal et au diagnostic). */
  readonly metaCode: number | undefined;
  /** Vrai si l'on dépasse le délai d'attente (cas particulier de `UNAVAILABLE`). */
  readonly isTimeout: boolean;
  /**
   * Vrai si Meta a **peut-être** accepté le message malgré l'erreur (ticket 021-c) : délai dépassé, réponse
   * illisible, connexion coupée après l'envoi de la demande, panne sans code de Meta. Un tel envoi n'est jamais
   * refait automatiquement : le client recevrait deux fois le même message. Vrai par défaut pour un délai dépassé.
   */
  readonly isOutcomeUnknown: boolean;

  constructor(
    kind: WhatsAppSendErrorKind,
    message: string,
    options: { metaCode?: number; isTimeout?: boolean; isOutcomeUnknown?: boolean; cause?: unknown } = {},
  ) {
    super(message, options.cause === undefined ? undefined : { cause: options.cause });
    this.name = "WhatsAppSendError";
    this.kind = kind;
    this.metaCode = options.metaCode;
    this.isTimeout = options.isTimeout ?? false;
    this.isOutcomeUnknown = options.isOutcomeUnknown ?? this.isTimeout;
  }

  /** Vaut-il la peine de réessayer plus tard (limite ou panne) ? */
  get isRetryable(): boolean {
    return this.kind === "RATE_LIMITED" || this.kind === "UNAVAILABLE";
  }
}
