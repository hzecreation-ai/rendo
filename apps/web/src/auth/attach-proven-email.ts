import {
  PRO_LOGIN_RATE_LIMITS,
  type RateLimitDecision,
  type RateLimitRule,
  checkEmailAddress,
  isCompleteLoginCode,
  normalizeEmailAddress,
  normalizeLoginCode,
} from "@rdv/domain";
import { isUndeliverableEmailAddress } from "@rdv/integrations";

/**
 * Fonction partagée `attachProvenEmail` (ticket 027-e ; ADR 005, complément 2, points 4 et 5) : la personne
 * **connectée** ajoute une adresse e-mail à son compte, prouvée par un code reçu à cette adresse. Rien de propre à un
 * écran : C7 « Ajouter mon adresse e-mail » s'en sert ici, la fiche 040-b la reprendra telle quelle.
 *
 * Deux temps : `send` (contrôles, puis code envoyé à l'adresse), puis `verify` (le code ; l'adresse est alors posée,
 * en minuscules, et prouvée). Les services (base, Better Auth, e-mail) sont fournis, pour être testés sans base ni
 * réseau (`attach-proven-email.test.ts`) ; les vrais sont dans `attach-proven-email-services.ts`.
 *
 * Toutes les erreurs sont traduites en codes neutres, comme `attachProvenPhone` (027-d) : l'écran choisit son texte.
 * Une adresse prise ne dit jamais à qui elle appartient.
 */

export type AttachProvenEmailError =
  /** Adresse vide. */
  | "EMAIL_EMPTY"
  /** Adresse qui ne peut pas en être une, ou qui ne reçoit pas de courrier (`.invalid`). */
  | "EMAIL_INVALID"
  /** Adresse déjà portée par un autre compte (avant l'envoi : aucun code ne part ; ou refus après le code). */
  | "EMAIL_TAKEN"
  /** Le compte a déjà une adresse prouvée : la changer est hors de la première version. */
  | "ALREADY_PROVEN"
  /** Code incomplet (moins de 6 chiffres). */
  | "CODE_EMPTY"
  | "CODE_INVALID"
  | "CODE_EXPIRED"
  | "TOO_MANY_ATTEMPTS"
  | "RATE_LIMITED"
  | "SEND_FAILED"
  /** Plus de session (expirée, déconnectée ailleurs). */
  | "NOT_SIGNED_IN"
  /** Erreur imprévue (base, Better Auth) : rien n'est modifié. */
  | "FAILED";

export type AttachProvenEmailResult =
  | {
      ok: true;
      /** Adresse telle qu'elle est gardée (minuscules, sans espace autour). */
      email: string;
    }
  | { ok: false; error: AttachProvenEmailError };

export type AttachProvenEmailRequest =
  | { step: "send"; email: string; clientIp: string }
  | { step: "verify"; email: string; code: string; clientIp: string };

/** Résultat de `changeEmail` (Better Auth) traduit par les services. */
export type ChangeEmailResult =
  | { status: "CHANGED" }
  | { status: "WRONG_CODE" }
  | { status: "EXPIRED_CODE" }
  | { status: "TOO_MANY_ATTEMPTS" }
  | { status: "EMAIL_TAKEN" }
  | { status: "NOT_SIGNED_IN" };

export interface AttachProvenEmailServices {
  /** Compte l'action pour la règle et le sujet donnés, et dit si elle est permise. */
  consumeRateLimit(rule: RateLimitRule, subject: string): Promise<RateLimitDecision>;
  /** Le compte connecté : son identifiant et s'il a déjà une adresse prouvée ; `null` sans session. */
  getSignedInAccount(): Promise<{ userId: string; hasProvenEmail: boolean } | null>;
  /** L'adresse (en minuscules) est-elle portée par un autre compte que `userId` ? */
  isEmailTakenByAnother(email: string, userId: string): Promise<boolean>;
  /**
   * Crée le code qui prouvera cette adresse pour le compte connecté (l'ancien ne sert plus) et le rend, sans
   * l'envoyer ; `null` si Better Auth n'en a pas créé (adresse prise entre-temps).
   */
  issueCode(email: string): Promise<string | null>;
  /** Envoie l'e-mail du code ; lève une erreur si l'envoi échoue. */
  sendCodeEmail(email: string, code: string): Promise<void>;
  /** Vérifie le code et, s'il est bon, pose l'adresse prouvée sur le compte connecté. */
  changeEmail(email: string, code: string): Promise<ChangeEmailResult>;
}

const failure = (error: AttachProvenEmailError): AttachProvenEmailResult => ({ ok: false, error });

/** Contrôle de forme de l'adresse ; rend l'adresse gardée, ou l'erreur. */
function checkAddress(raw: string): { email: string } | { error: AttachProvenEmailError } {
  const check = checkEmailAddress(raw);
  if (check === "EMPTY") return { error: "EMAIL_EMPTY" };
  const email = normalizeEmailAddress(raw);
  if (check === "INVALID" || isUndeliverableEmailAddress(email)) return { error: "EMAIL_INVALID" };
  return { email };
}

/** Un temps du parcours « ajouter une adresse prouvée ». */
export async function attachProvenEmail(
  request: AttachProvenEmailRequest,
  services: AttachProvenEmailServices,
): Promise<AttachProvenEmailResult> {
  try {
    return request.step === "send" ? await sendCode(request, services) : await verifyCode(request, services);
  } catch {
    // Base ou Better Auth indisponibles : rien n'a été posé (la mise à jour est la dernière étape).
    return failure("FAILED");
  }
}

async function sendCode(
  request: Extract<AttachProvenEmailRequest, { step: "send" }>,
  services: AttachProvenEmailServices,
): Promise<AttachProvenEmailResult> {
  const address = checkAddress(request.email);
  if ("error" in address) return failure(address.error);
  const { email } = address;

  const account = await services.getSignedInAccount();
  if (!account) return failure("NOT_SIGNED_IN");
  if (account.hasProvenEmail) return failure("ALREADY_PROVEN");

  // Compteurs du ticket 008 (communs avec P1), avant le contrôle « déjà prise » : il ne sert pas à deviner les
  // adresses des autres (ADR 005, complément 2, point 4).
  const perIp = await services.consumeRateLimit(PRO_LOGIN_RATE_LIMITS.sendCodePerIp, request.clientIp);
  if (!perIp.isAllowed) return failure("RATE_LIMITED");
  const perEmail = await services.consumeRateLimit(PRO_LOGIN_RATE_LIMITS.sendCodePerEmail, email);
  if (!perEmail.isAllowed) return failure("RATE_LIMITED");

  // Better Auth répondrait « succès » sans envoyer de code : on le dit tout de suite, et aucun code ne part.
  if (await services.isEmailTakenByAnother(email, account.userId)) return failure("EMAIL_TAKEN");

  const code = await services.issueCode(email);
  if (code === null) return failure("EMAIL_TAKEN");
  try {
    await services.sendCodeEmail(email, code);
  } catch {
    return failure("SEND_FAILED");
  }
  return { ok: true, email };
}

async function verifyCode(
  request: Extract<AttachProvenEmailRequest, { step: "verify" }>,
  services: AttachProvenEmailServices,
): Promise<AttachProvenEmailResult> {
  const address = checkAddress(request.email);
  if ("error" in address) return failure(address.error);
  const { email } = address;

  const code = normalizeLoginCode(request.code);
  if (!isCompleteLoginCode(code)) return failure("CODE_EMPTY");

  // Une adresse prouvée entre les deux temps (autre onglet) n'est jamais remplacée.
  const account = await services.getSignedInAccount();
  if (!account) return failure("NOT_SIGNED_IN");
  if (account.hasProvenEmail) return failure("ALREADY_PROVEN");

  const perIp = await services.consumeRateLimit(PRO_LOGIN_RATE_LIMITS.verifyCodePerIp, request.clientIp);
  if (!perIp.isAllowed) return failure("RATE_LIMITED");

  const result = await services.changeEmail(email, code);
  switch (result.status) {
    case "CHANGED":
      return { ok: true, email };
    case "WRONG_CODE":
      return failure("CODE_INVALID");
    case "EXPIRED_CODE":
      return failure("CODE_EXPIRED");
    case "TOO_MANY_ATTEMPTS":
      return failure("TOO_MANY_ATTEMPTS");
    case "EMAIL_TAKEN":
      return failure("EMAIL_TAKEN");
    case "NOT_SIGNED_IN":
      return failure("NOT_SIGNED_IN");
  }
}
