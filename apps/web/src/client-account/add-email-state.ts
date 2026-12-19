/**
 * État du sous-écran « Ajouter votre adresse e-mail » de C7 (ticket 027-e), sans aucune dépendance du serveur : lu par
 * le formulaire commun du navigateur (`auth-code/email-code-form.tsx`, ticket 055) comme par le parcours
 * (`add-email-flow.ts`).
 */

/** Erreurs affichées sous un champ (adresse ou code). */
export type AddEmailFieldError = "emptyEmail" | "invalidEmail" | "emailTaken" | "emptyCode" | "wrongCode";

/** Erreurs affichées en encadré. */
export type AddEmailBoxError =
  "expiredCode" | "tooManyAttempts" | "tooManyRequests" | "sendFailed" | "generic";

export type AddEmailError = AddEmailFieldError | AddEmailBoxError;

export const ADD_EMAIL_BOX_ERRORS: readonly AddEmailBoxError[] = [
  "expiredCode",
  "tooManyAttempts",
  "tooManyRequests",
  "sendFailed",
  "generic",
];

export interface AddEmailFormState {
  step: "email" | "code";
  /** Adresse telle que tapée (gardée pour être corrigée, ou rappelée au second temps). */
  email: string;
  /** Code saisi, gardé à l'écran après un code faux pour être corrigé. */
  code: string;
  /** Codes faux déjà saisis pour le code en cours (affichage ; la vraie limite est tenue par le serveur). */
  failedAttempts: number;
  /** Le code en cours ne peut plus servir (expiré ou trop d'essais) : il faut en demander un nouveau. */
  isCodeBlocked: boolean;
  error?: AddEmailError;
  /** « Nous vous avons envoyé un nouveau code. » */
  notice?: "resent";
}

export const INITIAL_ADD_EMAIL_STATE: AddEmailFormState = {
  step: "email",
  email: "",
  code: "",
  failedAttempts: 0,
  isCodeBlocked: false,
};

export type AddEmailIntent = "send" | "resend" | "verify" | "change-email";

export function parseAddEmailIntent(value: unknown): AddEmailIntent {
  return value === "resend" || value === "verify" || value === "change-email" ? value : "send";
}
