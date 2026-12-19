import { EMAIL_ADDRESS_MAX_LENGTH, LOGIN_CODE_MAX_ATTEMPTS } from "@rdv/domain";
import {
  type AttachProvenEmailError,
  type AttachProvenEmailServices,
  attachProvenEmail,
} from "../auth/attach-proven-email";
import {
  type AddEmailError,
  type AddEmailFormState,
  type AddEmailIntent,
  INITIAL_ADD_EMAIL_STATE,
} from "./add-email-state";

export * from "./add-email-state";

/**
 * Parcours du sous-écran « Ajouter votre adresse e-mail » de C7 (ticket 027-e ; maquette `c7-mes-rendez-vous.md`,
 * partie 2.4, planches 3a à 3d) : l'adresse, puis le code reçu à cette adresse. Le travail du code est fait par la
 * fonction partagée `attachProvenEmail` ; ce module ne décide que de l'état suivant de l'écran (testé sans base ni
 * réseau, `add-email-flow.test.ts`).
 */

export interface AddEmailRequest {
  intent: AddEmailIntent;
  email: string;
  code: string;
  /** Adresse IP du navigateur (limitation de débit). */
  clientIp: string;
}

export type AddEmailOutcome =
  | { kind: "state"; state: AddEmailFormState }
  /** Adresse ajoutée : retour à C7 avec le message vert. */
  | { kind: "added" }
  /** Le compte a déjà une adresse prouvée : retour à C7, sans message. */
  | { kind: "already-proven" }
  /** Plus de session : C6, puis retour ici. */
  | { kind: "signed-out" };

const state = (value: AddEmailFormState): AddEmailOutcome => ({ kind: "state", state: value });

/** Codes neutres de `attachProvenEmail` sans écran propre, traduits en erreur de l'écran. */
const SEND_ERRORS: Partial<Record<AttachProvenEmailError, AddEmailError>> = {
  EMAIL_EMPTY: "emptyEmail",
  EMAIL_INVALID: "invalidEmail",
  EMAIL_TAKEN: "emailTaken",
  RATE_LIMITED: "tooManyRequests",
  SEND_FAILED: "sendFailed",
};

/** Erreurs qui ramènent au premier temps : l'adresse elle-même est en cause. */
const EMAIL_STEP_ERRORS: readonly AddEmailError[] = ["emptyEmail", "invalidEmail", "emailTaken"];

/** Décide de l'état suivant du sous-écran, ou de la page où aller. */
export async function runAddEmailStep(
  previous: AddEmailFormState,
  request: AddEmailRequest,
  services: AttachProvenEmailServices,
): Promise<AddEmailOutcome> {
  switch (request.intent) {
    case "change-email":
      return state({ ...INITIAL_ADD_EMAIL_STATE, email: previous.email || request.email });
    case "send":
    case "resend":
      return sendCode(previous, request, services);
    case "verify":
      return verifyCode(previous, request, services);
  }
}

async function sendCode(
  previous: AddEmailFormState,
  request: AddEmailRequest,
  services: AttachProvenEmailServices,
): Promise<AddEmailOutcome> {
  const isResend = request.intent === "resend";
  const rawEmail = isResend ? previous.email || request.email : request.email;
  const result = await attachProvenEmail(
    { step: "send", email: rawEmail, clientIp: request.clientIp },
    services,
  );
  if (result.ok) {
    return state({
      step: "code",
      email: rawEmail.trim(),
      code: "",
      failedAttempts: 0,
      isCodeBlocked: false,
      notice: isResend ? "resent" : undefined,
    });
  }
  if (result.error === "NOT_SIGNED_IN") return { kind: "signed-out" };
  if (result.error === "ALREADY_PROVEN") return { kind: "already-proven" };
  const error = SEND_ERRORS[result.error] ?? "generic";
  // Échec d'un nouvel envoi depuis le second temps : on y reste, avec un encadré ; sinon retour au premier temps.
  if (isResend && !EMAIL_STEP_ERRORS.includes(error)) {
    return state({ ...previous, step: "code", email: rawEmail, error, notice: undefined });
  }
  return state({ ...INITIAL_ADD_EMAIL_STATE, email: rawEmail, error });
}

async function verifyCode(
  previous: AddEmailFormState,
  request: AddEmailRequest,
  services: AttachProvenEmailServices,
): Promise<AddEmailOutcome> {
  const rawEmail = previous.email || request.email;
  const base: AddEmailFormState = {
    ...previous,
    step: "code",
    email: rawEmail,
    notice: undefined,
    error: undefined,
  };
  const result = await attachProvenEmail(
    { step: "verify", email: rawEmail, code: request.code, clientIp: request.clientIp },
    services,
  );
  if (result.ok) return { kind: "added" };

  switch (result.error) {
    case "NOT_SIGNED_IN":
      return { kind: "signed-out" };
    case "ALREADY_PROVEN":
      return { kind: "already-proven" };
    case "EMAIL_EMPTY":
    case "EMAIL_INVALID":
    case "EMAIL_TAKEN":
      // Adresse prise après le code (course entre deux personnes) : même message qu'avant l'envoi, rien n'est modifié.
      return state({ ...INITIAL_ADD_EMAIL_STATE, email: rawEmail, error: SEND_ERRORS[result.error] });
    case "CODE_EMPTY":
      return state({ ...base, code: request.code.slice(0, 32), error: "emptyCode" });
    case "CODE_INVALID": {
      const failedAttempts = previous.failedAttempts + 1;
      // Au 3ᵉ échec, le code ne peut plus servir : le dire tout de suite plutôt qu'au 4ᵉ essai (comme P1 et C6).
      if (failedAttempts >= LOGIN_CODE_MAX_ATTEMPTS) {
        return state({ ...base, code: "", failedAttempts, isCodeBlocked: true, error: "tooManyAttempts" });
      }
      return state({ ...base, code: request.code.slice(0, 32), failedAttempts, error: "wrongCode" });
    }
    case "CODE_EXPIRED":
      return state({ ...base, code: "", isCodeBlocked: true, error: "expiredCode" });
    case "TOO_MANY_ATTEMPTS":
      return state({ ...base, code: "", isCodeBlocked: true, error: "tooManyAttempts" });
    case "RATE_LIMITED":
      return state({ ...base, code: request.code.slice(0, 32), error: "tooManyRequests" });
    case "SEND_FAILED":
    case "FAILED":
      return state({ ...base, code: request.code.slice(0, 32), error: "generic" });
  }
}

/**
 * L'état précédent vient du navigateur : on n'en garde que des valeurs de la bonne forme. Il ne sert qu'à
 * l'affichage ; les vraies limites (essais, expiration, débit) sont tenues par le serveur.
 */
export function sanitizeAddEmailState(value: unknown): AddEmailFormState {
  if (typeof value !== "object" || value === null) return INITIAL_ADD_EMAIL_STATE;
  const raw = value as Partial<Record<keyof AddEmailFormState, unknown>>;
  const failedAttempts = Number(raw.failedAttempts);
  return {
    step: raw.step === "code" ? "code" : "email",
    email: typeof raw.email === "string" ? raw.email.slice(0, EMAIL_ADDRESS_MAX_LENGTH + 10) : "",
    code: "",
    failedAttempts:
      Number.isInteger(failedAttempts) && failedAttempts >= 0
        ? Math.min(failedAttempts, LOGIN_CODE_MAX_ATTEMPTS)
        : 0,
    isCodeBlocked: raw.isCodeBlocked === true,
  };
}
