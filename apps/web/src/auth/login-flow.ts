import {
  EMAIL_ADDRESS_MAX_LENGTH,
  LOGIN_CODE_MAX_ATTEMPTS,
  PRO_LOGIN_RATE_LIMITS,
  type RateLimitDecision,
  type RateLimitRule,
  checkEmailAddress,
  isCompleteLoginCode,
  normalizeEmailAddress,
  normalizeLoginCode,
} from "@rdv/domain";

/**
 * Parcours de l'écran P1 (ticket 008) : saisie de l'adresse, envoi du code, saisie du code.
 * Ce module décide de l'état suivant de l'écran ; les services (base, envoi, connexion) lui sont fournis,
 * pour être testés sans base ni réseau (`login-flow.test.ts`). Les actions serveur de la page le branchent
 * sur les vrais services (`app/(app)/(produit)/pro/connexion/actions.ts`).
 */

/** Erreurs affichées sous un champ. */
export type LoginFieldError = "emptyEmail" | "invalidEmail" | "emptyCode" | "wrongCode";

/** Erreurs affichées en encadré. */
export type LoginBoxError =
  | "expiredCode"
  | "tooManyAttempts"
  | "tooManyRequests"
  | "sendFailed"
  | "generic"
  /** Ticket 036 : compte en cours de suppression (`proAccount.deletionInProgress`), après la preuve du code. */
  | "deletionInProgress";

export type LoginError = LoginFieldError | LoginBoxError;

export interface LoginFormState {
  step: "email" | "code";
  /** Adresse saisie (gardée pour être corrigée, ou rappelée à l'étape 2). */
  email: string;
  /** Code saisi, gardé à l'écran après un code faux pour être corrigé. */
  code: string;
  /** Codes faux déjà saisis pour le code en cours (affichage ; la vraie limite est tenue par le serveur). */
  failedAttempts: number;
  /** Le code en cours ne peut plus servir (expiré ou trop d'essais) : il faut en demander un nouveau. */
  isCodeBlocked: boolean;
  error?: LoginError;
  /** « Nous vous avons envoyé un nouveau code. » */
  notice?: "resent";
}

export const INITIAL_LOGIN_STATE: LoginFormState = {
  step: "email",
  email: "",
  code: "",
  failedAttempts: 0,
  isCodeBlocked: false,
};

export type LoginIntent = "send" | "resend" | "verify" | "change-email";

export function parseLoginIntent(value: unknown): LoginIntent {
  return value === "resend" || value === "verify" || value === "change-email" ? value : "send";
}

/** Résultat de la vérification d'un code par la bibliothèque de connexion. */
export type SignInResult =
  | { status: "SIGNED_IN"; userId: string }
  | { status: "WRONG_CODE" }
  | { status: "EXPIRED_CODE" }
  | { status: "TOO_MANY_ATTEMPTS" }
  /** Code juste, mais le compte est en cours de suppression : aucune session (ticket 036, CA3). */
  | { status: "DELETION_IN_PROGRESS" };

export interface LoginServices {
  /** Compte l'action pour la règle et le sujet donnés, et dit si elle est permise. */
  consumeRateLimit(rule: RateLimitRule, subject: string): Promise<RateLimitDecision>;
  /** Crée un nouveau code pour cette adresse (l'ancien ne sert plus) et le renvoie. */
  issueLoginCode(email: string): Promise<string>;
  /** Envoie l'e-mail du code ; lève une erreur si l'envoi échoue. */
  sendLoginCodeEmail(email: string, code: string): Promise<void>;
  /** Vérifie le code ; en cas de réussite, la session est ouverte (cookie posé). */
  signIn(email: string, code: string): Promise<SignInResult>;
  /** Adresse d'arrivée après connexion : P2 à la première connexion, l'agenda ensuite. */
  homePathFor(userId: string): Promise<string>;
}

export interface LoginRequest {
  intent: LoginIntent;
  email: string;
  code: string;
  /** Adresse IP du navigateur (pour la limitation de débit). */
  clientIp: string;
}

export type LoginOutcome = { kind: "state"; state: LoginFormState } | { kind: "redirect"; path: string };

const state = (value: LoginFormState): LoginOutcome => ({ kind: "state", state: value });

/** Décide de l'état suivant de l'écran P1, ou de la page où envoyer le professionnel connecté. */
export async function runLoginStep(
  previous: LoginFormState,
  request: LoginRequest,
  services: LoginServices,
): Promise<LoginOutcome> {
  switch (request.intent) {
    case "change-email":
      return state({ ...INITIAL_LOGIN_STATE, email: request.email || previous.email });
    case "send":
    case "resend":
      return sendCode(previous, request, services);
    case "verify":
      return verifyCode(previous, request, services);
  }
}

async function sendCode(
  previous: LoginFormState,
  request: LoginRequest,
  services: LoginServices,
): Promise<LoginOutcome> {
  const isResend = request.intent === "resend";
  const rawEmail = isResend ? previous.email || request.email : request.email;
  // Échec d'un nouvel envoi depuis l'étape 2 : on y reste, avec un encadré ; sinon retour à l'étape 1.
  const failure = (error: LoginError): LoginOutcome =>
    isResend
      ? state({ ...previous, step: "code", email: rawEmail, error, notice: undefined })
      : state({ ...INITIAL_LOGIN_STATE, email: rawEmail, error });

  const check = checkEmailAddress(rawEmail);
  if (check !== "VALID") {
    return state({
      ...INITIAL_LOGIN_STATE,
      email: rawEmail,
      error: check === "EMPTY" ? "emptyEmail" : "invalidEmail",
    });
  }
  const email = normalizeEmailAddress(rawEmail);

  const perIp = await services.consumeRateLimit(PRO_LOGIN_RATE_LIMITS.sendCodePerIp, request.clientIp);
  const perEmail = await services.consumeRateLimit(PRO_LOGIN_RATE_LIMITS.sendCodePerEmail, email);
  if (!perIp.isAllowed || !perEmail.isAllowed) return failure("tooManyRequests");

  try {
    const code = await services.issueLoginCode(email);
    await services.sendLoginCodeEmail(email, code);
  } catch {
    return failure("sendFailed");
  }

  return state({
    step: "code",
    email: rawEmail.trim(),
    code: "",
    failedAttempts: 0,
    isCodeBlocked: false,
    notice: isResend ? "resent" : undefined,
  });
}

async function verifyCode(
  previous: LoginFormState,
  request: LoginRequest,
  services: LoginServices,
): Promise<LoginOutcome> {
  const rawEmail = previous.email || request.email;
  const base: LoginFormState = {
    ...previous,
    step: "code",
    email: rawEmail,
    notice: undefined,
    error: undefined,
  };
  if (checkEmailAddress(rawEmail) !== "VALID") {
    return state({ ...INITIAL_LOGIN_STATE, email: rawEmail, error: "invalidEmail" });
  }
  const code = normalizeLoginCode(request.code);
  if (!isCompleteLoginCode(code)) {
    return state({ ...base, code, error: "emptyCode" });
  }

  const perIp = await services.consumeRateLimit(PRO_LOGIN_RATE_LIMITS.verifyCodePerIp, request.clientIp);
  if (!perIp.isAllowed) return state({ ...base, code, error: "tooManyRequests" });

  let result: SignInResult;
  try {
    result = await services.signIn(normalizeEmailAddress(rawEmail), code);
  } catch {
    return state({ ...base, code, error: "generic" });
  }

  switch (result.status) {
    case "SIGNED_IN":
      return { kind: "redirect", path: await services.homePathFor(result.userId) };
    case "WRONG_CODE": {
      const failedAttempts = previous.failedAttempts + 1;
      // Au 3ᵉ échec, le code ne peut plus servir : le dire tout de suite plutôt qu'au 4ᵉ essai (maquette P1).
      if (failedAttempts >= LOGIN_CODE_MAX_ATTEMPTS) {
        return state({ ...base, code: "", failedAttempts, isCodeBlocked: true, error: "tooManyAttempts" });
      }
      return state({ ...base, code, failedAttempts, error: "wrongCode" });
    }
    case "EXPIRED_CODE":
      return state({ ...base, code: "", isCodeBlocked: true, error: "expiredCode" });
    case "TOO_MANY_ATTEMPTS":
      return state({ ...base, code: "", isCodeBlocked: true, error: "tooManyAttempts" });
    case "DELETION_IN_PROGRESS":
      // Retour à l'étape 1, l'encadré au-dessus du champ (maquette `suppression-compte.md`, partie 2.3).
      return state({ ...INITIAL_LOGIN_STATE, email: rawEmail, error: "deletionInProgress" });
  }
}

/** Longueur gardée d'une adresse envoyée par le formulaire (un peu plus que la limite, pour dire « invalide »). */
export const LOGIN_EMAIL_INPUT_MAX_LENGTH = EMAIL_ADDRESS_MAX_LENGTH + 10;

/**
 * L'état précédent vient du navigateur : on n'en garde que des valeurs de la bonne forme. Il ne sert qu'à
 * l'affichage ; les vraies limites (essais, expiration, débit) sont tenues par le serveur. Commun à P1 et à C6 par
 * e-mail (ticket 027-d).
 */
export function sanitizeLoginState(value: unknown): LoginFormState {
  if (typeof value !== "object" || value === null) return INITIAL_LOGIN_STATE;
  const raw = value as Partial<Record<keyof LoginFormState, unknown>>;
  const failedAttempts = Number(raw.failedAttempts);
  return {
    step: raw.step === "code" ? "code" : "email",
    email: typeof raw.email === "string" ? raw.email.slice(0, LOGIN_EMAIL_INPUT_MAX_LENGTH) : "",
    code: "",
    failedAttempts:
      Number.isInteger(failedAttempts) && failedAttempts >= 0
        ? Math.min(failedAttempts, LOGIN_CODE_MAX_ATTEMPTS)
        : 0,
    isCodeBlocked: raw.isCodeBlocked === true,
  };
}
