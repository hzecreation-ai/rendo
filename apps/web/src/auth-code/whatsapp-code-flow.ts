import {
  LOGIN_CODE_MAX_ATTEMPTS,
  isAuthCodeDeliveryId,
  type RateLimitDecision,
  type RateLimitRule,
  WA_AUTH_DAILY_CAP_SUBJECT,
  WA_AUTH_FOREIGN_DAILY_CAP_RULE,
  WHATSAPP_CODE_RATE_LIMITS,
  isClientPhoneInputEmpty,
  isCompleteLoginCode,
  isMoroccanE164,
  normalizeLoginCode,
  waAuthCapAlert,
  waAuthDailyCapRule,
} from "@rdv/domain";
import { WhatsAppSendError } from "@rdv/integrations";
import {
  type WhatsAppCodeBoxError,
  type WhatsAppCodeError,
  type WhatsAppCodeFormState,
  type WhatsAppCodeIntent,
  initialWhatsAppCodeState,
} from "./whatsapp-code-state";

export * from "./whatsapp-code-state";

/**
 * Parcours commun du **code reçu sur WhatsApp** (ticket 027-a ; avis de l'architecte du 2026-12-19, parties 7 et 10) :
 * saisie du numéro, envoi du code, saisie du code. Rien de propre à un écran : C6 (connexion du client) l'utilise
 * ici ; C7 « ajouter le numéro » (027-d, `attachProvenPhone`), P1, P2 et P9 (fiche 040) le reprennent avec leurs
 * propres services.
 *
 * Ce module décide de l'état suivant de l'écran ; les services (base, Better Auth, WhatsApp) lui sont fournis, pour
 * être testés sans base ni réseau (`whatsapp-code-flow.test.ts`).
 */

/** Résultat de la vérification d'un code par la bibliothèque de connexion. */
export type WhatsAppCodeVerifyResult =
  | { status: "SIGNED_IN"; userId: string }
  | { status: "WRONG_CODE" }
  | { status: "EXPIRED_CODE" }
  | { status: "TOO_MANY_ATTEMPTS" }
  | { status: "DELETION_IN_PROGRESS" };

export interface WhatsAppCodeServices {
  /** Compte l'action pour la règle et le sujet donnés ; `count` est le total de la fenêtre, action comprise. */
  consumeRateLimit(rule: RateLimitRule, subject: string): Promise<RateLimitDecision & { count: number }>;
  /** Plafond général des codes par 24 h (réglage `WA_AUTH_DAILY_CAP`). */
  dailyCap: number;
  /** Ligne d'alerte du journal quand le plafond général se remplit (aucun numéro). */
  logCapAlert(level: "80" | "100", cap: number): void;
  /**
   * Crée un nouveau code (l'ancien ne sert plus), l'envoie par WhatsApp et le compte (`UsageEvent` `WA_AUTH`) ; lève
   * une `WhatsAppSendError` si WhatsApp refuse l'envoi. Rend l'identifiant opaque de l'envoi (ticket 027-f), absent
   * s'il n'a pas pu être noté (le code est parti quand même).
   */
  sendCode(phoneE164: string): Promise<{ deliveryId?: string }>;
  /**
   * Vrai si le dernier code envoyé à ce numéro a échoué en 131026 (numéro sans WhatsApp) dans les 24 heures
   * (ticket 027-f, CA4) : « Recevoir un nouveau code » ne renvoie alors rien.
   */
  isLastCodeNotOnWhatsApp(phoneE164: string): Promise<boolean>;
  /** Vérifie le code ; en cas de réussite, le compte est ouvert ou créé et la session posée (cookie). */
  verifyCode(phoneE164: string, code: string): Promise<WhatsAppCodeVerifyResult>;
}

export interface WhatsAppCodeRequest {
  intent: WhatsAppCodeIntent;
  phone: string;
  code: string;
  /** Adresse IP du navigateur (limitation de débit). */
  clientIp: string;
}

export interface WhatsAppCodeOptions {
  /**
   * Règle du numéro de l'écran (C6 : `parseClientPhone`, numéro marocain ou étranger, ticket 015 ; P1 :
   * `parseProMobile`, mobile marocain seulement, ticket 040-b). `error` précise le refus quand l'écran a un message
   * à part ; sinon `invalidPhone`.
   */
  parsePhone(raw: string): { ok: true; e164: string } | { ok: false; error?: "notMoroccanMobile" };
  /** Numéro rappelé au second temps (« +212 6 12 34 56 78 »). */
  formatPhone(e164: string): string;
}

export type WhatsAppCodeOutcome =
  { kind: "state"; state: WhatsAppCodeFormState } | { kind: "signed-in"; userId: string };

/**
 * Ce que l'écran demande à son moteur (ticket 027-d) : C6 se connecte (`runWhatsAppCodeStep`), C7 ajoute un numéro
 * au compte ouvert (`attachProvenPhone`). L'écran, lui, est le même : un seul jeu d'états pour les deux.
 */
export interface WhatsAppCodeDriver {
  /**
   * Limites, contrôles et envoi : l'erreur à afficher, ou l'identifiant opaque de l'envoi (ticket 027-f ; absent s'il
   * n'a pas pu être noté). `isResend` : « Recevoir un nouveau code » depuis le second temps.
   */
  send(phoneE164: string, clientIp: string, isResend: boolean): Promise<WhatsAppCodeSendResult>;
  /** Vérifie le code. Une exception devient l'erreur générale. */
  verify(phoneE164: string, code: string, clientIp: string): Promise<WhatsAppCodeCheck>;
}

/** Réponse d'un moteur à l'envoi d'un code. */
export type WhatsAppCodeSendResult = { error: WhatsAppCodeBoxError | "phoneTaken" } | { deliveryId?: string };

/** Réponse d'un moteur à la vérification d'un code. */
export type WhatsAppCodeCheck =
  | { status: "DONE"; userId: string }
  | { status: "WRONG_CODE" }
  | { status: "EXPIRED_CODE" }
  | { status: "TOO_MANY_ATTEMPTS" }
  | { status: "DELETION_IN_PROGRESS" }
  | { status: "RATE_LIMITED" }
  /** Numéro prouvé par un autre compte entre l'envoi et la vérification (refus final de Better Auth, 027-d). */
  | { status: "PHONE_TAKEN" };

export type WhatsAppCodeStepOutcome =
  { kind: "state"; state: WhatsAppCodeFormState } | { kind: "done"; userId: string };

const state = (value: WhatsAppCodeFormState): WhatsAppCodeStepOutcome => ({ kind: "state", state: value });

/** Décide de l'état suivant de l'écran C6, ou dit que la personne est connectée. */
export async function runWhatsAppCodeStep(
  previous: WhatsAppCodeFormState,
  request: WhatsAppCodeRequest,
  services: WhatsAppCodeServices,
  options: WhatsAppCodeOptions,
): Promise<WhatsAppCodeOutcome> {
  const outcome = await runCodeStep(previous, request, signInDriver(services), options);
  return outcome.kind === "done" ? { kind: "signed-in", userId: outcome.userId } : outcome;
}

/** Moteur de la connexion par code WhatsApp (C6 ; P1 et P2 avec la fiche 040). */
function signInDriver(services: WhatsAppCodeServices): WhatsAppCodeDriver {
  return {
    async send(phoneE164, clientIp, isResend) {
      const limitError = await checkRequestLimits(phoneE164, clientIp, services);
      if (limitError) return { error: limitError };
      // Ticket 027-f, CA4 : le dernier code de ce numéro n'a pas pu être remis faute de WhatsApp : on le redit sans
      // rien renvoyer (ni code, ni compteur du plafond général). Placé après les limites par adresse IP et par
      // numéro, pour que cette lecture ne serve pas à sonder des numéros. Seul « Recevoir un nouveau code » est
      // concerné : « Changer de numéro » puis un nouvel envoi reste possible (WhatsApp installé entre-temps).
      if (isResend && (await services.isLastCodeNotOnWhatsApp(phoneE164))) return { error: "noWhatsApp" };
      const capError = await consumeDailyCaps(phoneE164, services);
      if (capError) return { error: capError };
      try {
        return await services.sendCode(phoneE164);
      } catch (error) {
        return { error: sendErrorOf(error) };
      }
    },
    async verify(phoneE164, code, clientIp) {
      const perIp = await services.consumeRateLimit(WHATSAPP_CODE_RATE_LIMITS.verifyCodePerIp, clientIp);
      if (!perIp.isAllowed) return { status: "RATE_LIMITED" };
      const result = await services.verifyCode(phoneE164, code);
      return result.status === "SIGNED_IN" ? { status: "DONE", userId: result.userId } : result;
    },
  };
}

/** État suivant de l'écran du code, quel que soit son moteur (connexion de C6, ajout du numéro de C7). */
export async function runCodeStep(
  previous: WhatsAppCodeFormState,
  request: WhatsAppCodeRequest,
  driver: WhatsAppCodeDriver,
  options: WhatsAppCodeOptions,
): Promise<WhatsAppCodeStepOutcome> {
  switch (request.intent) {
    case "change-phone":
      return state(initialWhatsAppCodeState(previous.phone || request.phone));
    case "send":
    case "resend":
      return sendCode(previous, request, driver, options);
    case "verify":
      return verifyCode(previous, request, driver, options);
  }
}

/**
 * Limites avant l'envoi (décision de l'architecte du 2026-12-19), dans cet ordre : adresse IP sur 15 min, puis sur
 * 24 h, numéro sur 15 min, puis sur 24 h (`checkRequestLimits`), puis part « étranger » (numéros non marocains
 * seulement) et plafond général (`consumeDailyCaps`). La première qui refuse arrête la suite : une demande refusée
 * ne consomme aucun compteur placé après elle (un numéro étranger refusé par sa part ne prend rien au plafond
 * général). L'alerte 80 % / 100 % ne regarde que le plafond général. Renvoie l'erreur à afficher, ou `null` si
 * l'envoi peut partir. Mêmes compteurs pour tous les écrans (C6, ajout du numéro, fiche 040) : la clé est le numéro,
 * pas l'écran. Un écran qui a un refus à lui (« numéro déjà pris » du 027-d, « pas de WhatsApp » du 027-f) le place
 * entre les deux moitiés : ce refus ne consomme alors rien des plafonds.
 */
export async function checkSendLimits(
  phoneE164: string,
  clientIp: string,
  services: Pick<WhatsAppCodeServices, "consumeRateLimit" | "dailyCap" | "logCapAlert">,
): Promise<"tooManyRequests" | "codesPaused" | null> {
  return (await checkRequestLimits(phoneE164, clientIp, services)) ?? consumeDailyCaps(phoneE164, services);
}

/**
 * Première moitié de `checkSendLimits` : limites par adresse IP et par numéro (15 min, puis 24 h). Séparée pour
 * qu'un écran puisse placer un refus à lui (« numéro déjà pris », ticket 027-d) entre elles et les plafonds : ce
 * refus ne consomme alors rien des plafonds, puisque le premier refus arrête la suite.
 */
export async function checkRequestLimits(
  phoneE164: string,
  clientIp: string,
  services: Pick<WhatsAppCodeServices, "consumeRateLimit">,
): Promise<"tooManyRequests" | null> {
  const rules = WHATSAPP_CODE_RATE_LIMITS;
  for (const [rule, subject] of [
    [rules.sendCodePerIp, clientIp],
    [rules.sendCodePerIpDay, clientIp],
    [rules.sendCodePerPhone, phoneE164],
    [rules.sendCodePerPhoneDay, phoneE164],
  ] as const) {
    if (!(await services.consumeRateLimit(rule, subject)).isAllowed) return "tooManyRequests";
  }
  return null;
}

/** Seconde moitié de `checkSendLimits` : part « étranger », puis plafond général (et son alerte). */
export async function consumeDailyCaps(
  phoneE164: string,
  services: Pick<WhatsAppCodeServices, "consumeRateLimit" | "dailyCap" | "logCapAlert">,
): Promise<"codesPaused" | null> {
  if (!isMoroccanE164(phoneE164)) {
    const foreign = await services.consumeRateLimit(
      WA_AUTH_FOREIGN_DAILY_CAP_RULE,
      WA_AUTH_DAILY_CAP_SUBJECT,
    );
    if (!foreign.isAllowed) return "codesPaused";
  }
  const cap = services.dailyCap;
  const general = await services.consumeRateLimit(waAuthDailyCapRule(cap), WA_AUTH_DAILY_CAP_SUBJECT);
  const alert = waAuthCapAlert(general.count, cap);
  if (alert) services.logCapAlert(alert, cap);
  return general.isAllowed ? null : "codesPaused";
}

/** Erreur à afficher pour un envoi refusé par WhatsApp (jamais le détail technique). */
export function sendErrorOf(error: unknown): "noWhatsApp" | "codesPaused" | "sendFailed" {
  if (error instanceof WhatsAppSendError) {
    if (error.kind === "NOT_ON_WHATSAPP") return "noWhatsApp";
    if (error.kind === "RATE_LIMITED") return "codesPaused";
  }
  return "sendFailed";
}

async function sendCode(
  previous: WhatsAppCodeFormState,
  request: WhatsAppCodeRequest,
  driver: WhatsAppCodeDriver,
  options: WhatsAppCodeOptions,
): Promise<WhatsAppCodeStepOutcome> {
  const isResend = request.intent === "resend";
  const rawPhone = isResend ? previous.phone || request.phone : request.phone;
  const toPhoneStep = (error: WhatsAppCodeError): WhatsAppCodeStepOutcome =>
    state({ ...initialWhatsAppCodeState(rawPhone), error });

  if (isClientPhoneInputEmpty(rawPhone)) return toPhoneStep("emptyPhone");
  const parsed = options.parsePhone(rawPhone);
  if (!parsed.ok) return toPhoneStep(parsed.error ?? "invalidPhone");
  const sentTo = options.formatPhone(parsed.e164);

  const sent = await driver.send(parsed.e164, request.clientIp, isResend);
  if ("error" in sent) {
    if (sent.error === "phoneTaken") return toPhoneStep("phoneTaken");
    // Échec d'un nouvel envoi depuis le second temps : on y reste, avec un encadré ; sinon retour au premier temps.
    return isResend
      ? state({ ...previous, step: "code", phone: rawPhone, sentTo, error: sent.error, notice: undefined })
      : toPhoneStep(sent.error);
  }
  const { deliveryId } = sent;

  return state({
    step: "code",
    phone: rawPhone.trim(),
    sentTo,
    code: "",
    failedAttempts: 0,
    isCodeBlocked: false,
    notice: isResend ? "resent" : undefined,
    ...(deliveryId ? { deliveryId } : {}),
  });
}

async function verifyCode(
  previous: WhatsAppCodeFormState,
  request: WhatsAppCodeRequest,
  driver: WhatsAppCodeDriver,
  options: WhatsAppCodeOptions,
): Promise<WhatsAppCodeStepOutcome> {
  const rawPhone = previous.phone || request.phone;
  const parsed = options.parsePhone(rawPhone);
  if (!parsed.ok) return state({ ...initialWhatsAppCodeState(rawPhone), error: "invalidPhone" });

  const base: WhatsAppCodeFormState = {
    ...previous,
    step: "code",
    phone: rawPhone,
    sentTo: options.formatPhone(parsed.e164),
    notice: undefined,
    error: undefined,
  };
  const code = normalizeLoginCode(request.code);
  if (!isCompleteLoginCode(code)) return state({ ...base, code, error: "emptyCode" });

  let result: WhatsAppCodeCheck;
  try {
    result = await driver.verify(parsed.e164, code, request.clientIp);
  } catch {
    return state({ ...base, code, error: "generic" });
  }

  switch (result.status) {
    case "DONE":
      return { kind: "done", userId: result.userId };
    case "RATE_LIMITED":
      return state({ ...base, code, error: "tooManyRequests" });
    case "WRONG_CODE": {
      const failedAttempts = previous.failedAttempts + 1;
      // Au 3ᵉ échec, le code ne peut plus servir : le dire tout de suite plutôt qu'au 4ᵉ essai (maquette C6, 4d).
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
      return state({ ...initialWhatsAppCodeState(rawPhone), error: "deletionInProgress" });
    case "PHONE_TAKEN":
      // Même message qu'avant l'envoi, sur le premier temps ; rien n'a été modifié (maquette C7, état 2d).
      return state({ ...initialWhatsAppCodeState(rawPhone), error: "phoneTaken" });
  }
}

/**
 * L'état précédent vient du navigateur : on n'en garde que des valeurs de la bonne forme. Il ne sert qu'à
 * l'affichage ; les vraies limites (essais, expiration, débit) sont tenues par le serveur.
 */
export function sanitizeWhatsAppCodeState(value: unknown, phoneMaxLength: number): WhatsAppCodeFormState {
  if (typeof value !== "object" || value === null) return initialWhatsAppCodeState();
  const raw = value as Partial<Record<keyof WhatsAppCodeFormState, unknown>>;
  const failedAttempts = Number(raw.failedAttempts);
  return {
    step: raw.step === "code" ? "code" : "phone",
    phone: typeof raw.phone === "string" ? raw.phone.slice(0, phoneMaxLength) : "",
    sentTo: "",
    code: "",
    failedAttempts:
      Number.isInteger(failedAttempts) && failedAttempts >= 0
        ? Math.min(failedAttempts, LOGIN_CODE_MAX_ATTEMPTS)
        : 0,
    isCodeBlocked: raw.isCodeBlocked === true,
    ...(isAuthCodeDeliveryId(raw.deliveryId) ? { deliveryId: raw.deliveryId } : {}),
  };
}
