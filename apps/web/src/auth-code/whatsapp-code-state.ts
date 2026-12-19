/**
 * État de l'écran du code WhatsApp (ticket 027-a), sans aucune dépendance du serveur : lu par le composant du
 * navigateur (`whatsapp-code-form.tsx`) comme par le parcours (`whatsapp-code-flow.ts`).
 */

/**
 * Erreurs affichées sous un champ. `phoneTaken` : numéro déjà prouvé par un autre compte, quand on ajoute son numéro
 * (`attachProvenPhone`, ticket 027-d ; maquette C7, état 2d) ; jamais à la connexion.
 */
export type WhatsAppCodeFieldError =
  "emptyPhone" | "invalidPhone" | "emptyCode" | "wrongCode" | "phoneTaken" | WhatsAppCodeScreenError;

/**
 * Erreurs du numéro propres à un écran : `notMoroccanMobile` (règle du professionnel, `parseProMobile` ; P1 du
 * ticket 040-b et « Changer de numéro » de P9 du ticket 040-c) et `samePhone` (P9 seulement : c'est déjà le numéro du
 * compte). Jamais rendues sur C6 ; leur texte est facultatif pour les autres écrans (à défaut, celui de `invalidPhone`).
 */
export type WhatsAppCodeScreenError = "notMoroccanMobile" | "samePhone";

/** Erreurs affichées en encadré. */
export type WhatsAppCodeBoxError =
  | "expiredCode"
  | "tooManyAttempts"
  | "tooManyRequests"
  | "sendFailed"
  /**
   * Le numéro n'a pas WhatsApp (131026) : Meta refuse tout de suite l'envoi (027-a), le signale après coup par le
   * webhook (027-f, demande de l'état par l'écran), ou l'a signalé pour le dernier code de ce numéro (027-f, CA4).
   */
  | "noWhatsApp"
  /** Plafond général des codes atteint (ou limite d'envoi de Meta) : `authCode.error.codesPaused…` (S-072). */
  | "codesPaused"
  | "generic"
  /** Compte en cours de suppression (ticket 036, CA3), après la preuve du code. */
  | "deletionInProgress";

export type WhatsAppCodeError = WhatsAppCodeFieldError | WhatsAppCodeBoxError;

export const WHATSAPP_CODE_BOX_ERRORS: readonly WhatsAppCodeBoxError[] = [
  "expiredCode",
  "tooManyAttempts",
  "tooManyRequests",
  "sendFailed",
  "noWhatsApp",
  "codesPaused",
  "generic",
  "deletionInProgress",
];

export interface WhatsAppCodeFormState {
  step: "phone" | "code";
  /** Numéro tel que tapé (gardé pour être corrigé). */
  phone: string;
  /** Numéro au format international groupé (« +212 6 12 34 56 78 »), rappelé au second temps ; vide avant. */
  sentTo: string;
  /** Code saisi, gardé à l'écran après un code faux pour être corrigé. */
  code: string;
  /** Codes faux déjà saisis pour le code en cours (affichage ; la vraie limite est tenue par le serveur). */
  failedAttempts: number;
  /** Le code en cours ne peut plus servir (expiré ou trop d'essais) : il faut en demander un nouveau. */
  isCodeBlocked: boolean;
  error?: WhatsAppCodeError;
  /** « Nous vous avons envoyé un nouveau code. » */
  notice?: "resent";
  /**
   * Identifiant opaque du dernier envoi accepté par Meta (ticket 027-f, `AuthCodeMessage.id`) : l'écran s'en sert
   * pour demander l'état de l'envoi. Il ne donne accès qu'à cet état, jamais au numéro.
   */
  deliveryId?: string;
}

export function initialWhatsAppCodeState(phone = ""): WhatsAppCodeFormState {
  return { step: "phone", phone, sentTo: "", code: "", failedAttempts: 0, isCodeBlocked: false };
}

export type WhatsAppCodeIntent = "send" | "resend" | "verify" | "change-phone";

export function parseWhatsAppCodeIntent(value: unknown): WhatsAppCodeIntent {
  return value === "resend" || value === "verify" || value === "change-phone" ? value : "send";
}
