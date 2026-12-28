import {
  claimSingleUseKey,
  deactivateSecondFactor,
  grantAdminAccess,
  markSecondFactorPending,
  recordAdminCodeRefused,
  resetSecondFactor,
} from "@rdv/db";
import { ADMIN_CODE_RATE_LIMITS, type RateLimitRule } from "@rdv/domain";
import { isAPIError } from "better-auth/api";
import { describeAuthError } from "../auth/auth-journal";
import { consumeRateLimit, rateLimitKey } from "../server/rate-limit";
import { type AdminAccount, type AdminAccountDependencies, findAdminAccount } from "./admin-account";

/**
 * Second facteur de l'administration (ticket 059-g ; ADR 010, partie 4) : mise en place et vérification, sans écran. Seul
 * endroit qui appelle le plugin « double vérification » de Better Auth. Chaque fonction revérifie elle-même que la
 * personne est l'administrateur (`NOT_FOUND` sinon : l'action répond alors « introuvable »).
 *
 * Jamais de code, de clé, de code de secours ni d'adresse dans un journal ou une erreur : une erreur inattendue est
 * résumée (type et codes) et rendue par `UNAVAILABLE`, accès refusé.
 */

export interface SecondFactorDependencies extends AdminAccountDependencies {
  /** Adresse IP du navigateur (`clientIpFrom`). */
  clientIp: string;
  rateLimitHashKey: string;
}

/** `APP` : code à 6 chiffres de l'application ; `BACKUP` : code de secours, utilisable une fois. */
export type SecondFactorMethod = "APP" | "BACKUP";

export type SecondFactorResult =
  | "VERIFIED"
  /** Rien de saisi : ne compte pas comme un essai. */
  | "EMPTY"
  /** Code faux, mal formé ou déjà utilisé : la réponse ne dit pas lequel. */
  | "WRONG_CODE"
  | "TOO_MANY_ATTEMPTS"
  /** Aucun second facteur en place (ou, pour la confirmation, aucune mise en place commencée). */
  | "NOT_SET_UP"
  | "SETUP_NOT_ALLOWED"
  | "NOT_FOUND"
  | "UNAVAILABLE";

export type SecondFactorSetup =
  | {
      status: "STARTED";
      /** Clé à recopier dans l'application (base32). */
      key: string;
      /** Lien `otpauth://`, qui contient la clé. */
      otpauthUri: string;
      backupCodes: string[];
    }
  | { status: "SETUP_NOT_ALLOWED" | "NOT_FOUND" | "UNAVAILABLE" };

/** Un code de l'application reste valable 90 secondes au plus : gardé plus longtemps, il ne peut plus resservir. */
const USED_CODE_KEPT_MS = 5 * 60 * 1000;

/** Nom sous lequel un code utilisé est gardé (empreinte) ; pas une limite de débit. */
const USED_CODE_KEY: RateLimitRule = { name: "admin-code-used", limit: 1, windowMs: USED_CODE_KEPT_MS };

const APP_CODE = /^\d{6}$/;
const BACKUP_CODE = /^([A-Za-z0-9]{5})-?([A-Za-z0-9]{5})$/;

/** Code sous la forme exacte attendue par Better Auth, ou `null`. Une seule écriture par code : « déjà utilisé » s'y fie. */
function normalizeCode(method: SecondFactorMethod, typed: string): string | null {
  const compact = typed.replace(/\s/g, "");
  if (method === "APP") return APP_CODE.test(compact) ? compact : null;
  const parts = BACKUP_CODE.exec(compact);
  return parts ? `${parts[1]}-${parts[2]}` : null;
}

function reportUnexpected(error: unknown): "UNAVAILABLE" {
  console.error(
    "Second facteur de l'administration : erreur inattendue, accès refusé.",
    describeAuthError([error]),
  );
  return "UNAVAILABLE";
}

/**
 * Compte l'essai. La limite du jour n'est touchée que si celles du quart d'heure acceptent : un essai refusé ne l'use
 * pas. Au premier refus d'une fenêtre seulement, une ligne au journal.
 */
async function isAttemptAllowed(deps: SecondFactorDependencies, userId: string, now: Date): Promise<boolean> {
  const { perAccount, perAccountDay, perIp } = ADMIN_CODE_RATE_LIMITS;
  const consume = async (rule: RateLimitRule, subject: string) => {
    const { isAllowed, count } = await consumeRateLimit(deps.db, deps.rateLimitHashKey, rule, subject, now);
    return { isAllowed, isFirstRefusal: count === rule.limit + 1 };
  };
  const decisions = [await consume(perAccount, userId), await consume(perIp, deps.clientIp)];
  if (decisions.every(({ isAllowed }) => isAllowed)) decisions.push(await consume(perAccountDay, userId));
  if (decisions.every(({ isAllowed }) => isAllowed)) return true;
  if (decisions.some(({ isFirstRefusal }) => isFirstRefusal)) await recordAdminCodeRefused(deps.db, userId);
  return false;
}

/** Vrai la première fois que ce code de l'application est présenté par ce compte. */
function claimAppCode(
  deps: SecondFactorDependencies,
  userId: string,
  code: string,
  now: Date,
): Promise<boolean> {
  return claimSingleUseKey(deps.db, {
    key: rateLimitKey(deps.rateLimitHashKey, USED_CODE_KEY, `${userId}:${code}`),
    now,
    expiresAt: new Date(now.getTime() + USED_CODE_KEPT_MS),
  });
}

/** Better Auth accepte-t-il ce code ? Toute panne est levée. La session en cours n'est jamais remplacée. */
async function isAcceptedByPlugin(
  deps: SecondFactorDependencies,
  method: SecondFactorMethod,
  code: string,
): Promise<boolean> {
  const request = { body: { code }, headers: deps.requestHeaders };
  try {
    if (method === "APP") await deps.auth.api.verifyTOTP(request);
    else await deps.auth.api.verifyBackupCode(request);
    return true;
  } catch (error) {
    if (isAPIError(error) && error.statusCode < 500) return false;
    throw error;
  }
}

/** Suite commune à la vérification et à la confirmation : limites, usage unique, code, accès et journal. */
async function checkCode(
  deps: SecondFactorDependencies,
  { userId, sessionId, secondFactorId }: AdminAccount & { secondFactorId: string },
  { method, code: typed }: { method: SecondFactorMethod; code: string },
  kind: "ACCESS_GRANTED" | "SECOND_FACTOR_SET_UP",
): Promise<SecondFactorResult> {
  if (typed.trim() === "") return "EMPTY";
  const now = new Date();
  if (!(await isAttemptAllowed(deps, userId, now))) return "TOO_MANY_ATTEMPTS";

  const code = normalizeCode(method, typed);
  // Un code de l'application est réservé **avant** d'être contrôlé : deux envois simultanés n'atteignent jamais tous deux
  // Better Auth. Un code de secours est retiré par Better Auth lui-même, en une seule requête.
  const isUsable = code !== null && (method === "BACKUP" || (await claimAppCode(deps, userId, code, now)));
  const outcome =
    code !== null && isUsable
      ? await openAccess(deps, method, code, { sessionId, userId, secondFactorId, verifiedAt: now, kind })
      : "WRONG_CODE";
  if (outcome === "WRONG_CODE") await recordAdminCodeRefused(deps.db, userId);
  return outcome;
}

/**
 * Contrôle le code, puis ouvre l'accès. Pendant une mise en place, Better Auth active le second facteur dès que le code
 * est juste : si l'accès échoue ensuite, il est remis en attente.
 */
async function openAccess(
  deps: SecondFactorDependencies,
  method: SecondFactorMethod,
  code: string,
  request: Parameters<typeof grantAdminAccess>[1],
): Promise<"VERIFIED" | "WRONG_CODE" | "NOT_FOUND" | "NOT_SET_UP"> {
  let isSettled = false;
  try {
    if (!(await isAcceptedByPlugin(deps, method, code))) {
      isSettled = true;
      return "WRONG_CODE";
    }
    const grant = await grantAdminAccess(deps.db, request);
    isSettled = grant === "GRANTED";
    if (grant === "GRANTED") return "VERIFIED";
    return grant === "SESSION_GONE" ? "NOT_FOUND" : "NOT_SET_UP";
  } finally {
    if (!isSettled && request.kind === "SECOND_FACTOR_SET_UP") {
      await deactivateSecondFactor(deps.db, request.secondFactorId);
    }
  }
}

/** Second facteur de ce compte dans l'état attendu, ou `null`. */
function withSecondFactor(
  account: AdminAccount,
  state: AdminAccount["secondFactor"],
): (AdminAccount & { secondFactorId: string }) | null {
  const { secondFactor, secondFactorId } = account;
  return secondFactor === state && secondFactorId !== null ? { ...account, secondFactorId } : null;
}

/** Vérifie un code et ouvre l'accès sur cette session. Une mise en place non confirmée ne compte pas. */
export async function verifySecondFactor(
  deps: SecondFactorDependencies,
  input: { method: SecondFactorMethod; code: string },
): Promise<SecondFactorResult> {
  try {
    const account = await findAdminAccount(deps);
    if (!account) return "NOT_FOUND";
    const active = withSecondFactor(account, "ACTIVE");
    if (!active) return "NOT_SET_UP";
    return await checkCode(deps, active, input, "ACCESS_GRANTED");
  } catch (error) {
    return reportUnexpected(error);
  }
}

/**
 * Commence la mise en place, seulement si `ADMIN_SETUP_ALLOWED` le permet. L'ancien second facteur et les accès ouverts
 * cessent aussitôt. La clé et les codes de secours ne sont rendus qu'ici : aucune fonction ne les relit.
 */
export async function startSecondFactorSetup(deps: SecondFactorDependencies): Promise<SecondFactorSetup> {
  try {
    const account = await findAdminAccount(deps);
    if (!account) return { status: "NOT_FOUND" };
    if (!deps.settings.isSetupAllowed) return { status: "SETUP_NOT_ALLOWED" };
    await resetSecondFactor(deps.db, account.userId);
    const enabled = await deps.auth.api.enableTwoFactor({
      body: { method: "totp" },
      headers: deps.requestHeaders,
    });
    await markSecondFactorPending(deps.db, account.userId);
    const otpauthUri = "totpURI" in enabled ? enabled.totpURI : null;
    const key = otpauthUri ? new URL(otpauthUri).searchParams.get("secret") : null;
    if (!("backupCodes" in enabled) || !otpauthUri || !key) return { status: "UNAVAILABLE" };
    console.warn("Second facteur de l'administration : mise en place commencée, l'ancien ne sert plus.");
    return { status: "STARTED", key, otpauthUri, backupCodes: enabled.backupCodes };
  } catch (error) {
    return { status: reportUnexpected(error) };
  }
}

/** Premier code de l'application après la mise en place : active le second facteur et ouvre l'accès. */
export async function confirmSecondFactorSetup(
  deps: SecondFactorDependencies,
  code: string,
): Promise<SecondFactorResult> {
  try {
    const account = await findAdminAccount(deps);
    if (!account) return "NOT_FOUND";
    if (!deps.settings.isSetupAllowed) return "SETUP_NOT_ALLOWED";
    const pending = withSecondFactor(account, "PENDING");
    if (!pending) return "NOT_SET_UP";
    return await checkCode(deps, pending, { method: "APP", code }, "SECOND_FACTOR_SET_UP");
  } catch (error) {
    return reportUnexpected(error);
  }
}
