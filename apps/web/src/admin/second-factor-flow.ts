import { claimSingleUseKey, grantAdminAccess, recordAdminCodeRefused, resetSecondFactor } from "@rdv/db";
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

/** Compte l'essai dans toutes les limites ; au premier refus d'une fenêtre seulement, une ligne au journal. */
async function isAttemptAllowed(deps: SecondFactorDependencies, userId: string, now: Date): Promise<boolean> {
  const { perAccount, perAccountDay, perIp } = ADMIN_CODE_RATE_LIMITS;
  const consume = (rule: RateLimitRule, subject: string) =>
    consumeRateLimit(deps.db, deps.rateLimitHashKey, rule, subject, now).then((decision) => ({
      isAllowed: decision.isAllowed,
      isFirstRefusal: decision.count === rule.limit + 1,
    }));
  const decisions = [
    await consume(perAccount, userId),
    await consume(perAccountDay, userId),
    await consume(perIp, deps.clientIp),
  ];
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

/** Réponse de Better Auth à un code : en-têtes si le code est juste, `null` s'il est refusé. Toute panne est levée. */
async function verifyWithPlugin(
  deps: SecondFactorDependencies,
  method: SecondFactorMethod,
  code: string,
): Promise<Headers | null> {
  const request = { body: { code }, headers: deps.requestHeaders, returnHeaders: true } as const;
  try {
    const { headers } =
      method === "APP"
        ? await deps.auth.api.verifyTOTP(request)
        : await deps.auth.api.verifyBackupCode(request);
    return headers;
  } catch (error) {
    if (isAPIError(error) && error.statusCode < 500) return null;
    throw error;
  }
}

/**
 * Session en cours après la vérification. Au premier code juste, Better Auth **remplace** la session (constaté en
 * 1.7.30) : la nouvelle est lue par le cookie qu'il vient de poser, l'ancienne n'existe plus.
 */
async function sessionIdAfter(
  deps: SecondFactorDependencies,
  responseHeaders: Headers,
  account: AdminAccount,
): Promise<string> {
  const cookie = responseHeaders
    .getSetCookie()
    .map((setCookie) => setCookie.split(";")[0])
    .join("; ");
  const replaced = cookie ? await deps.auth.api.getSession({ headers: new Headers({ cookie }) }) : null;
  return replaced?.session.userId === account.userId ? replaced.session.id : account.sessionId;
}

/** Suite commune à la vérification et à la confirmation : limites, code, usage unique, accès et journal. */
async function checkCode(
  deps: SecondFactorDependencies,
  account: AdminAccount,
  { method, code: typed }: { method: SecondFactorMethod; code: string },
  kind: "ACCESS_GRANTED" | "SECOND_FACTOR_SET_UP",
): Promise<SecondFactorResult> {
  const { userId } = account;
  if (typed.trim() === "") return "EMPTY";
  const now = new Date();
  if (!(await isAttemptAllowed(deps, userId, now))) return "TOO_MANY_ATTEMPTS";

  const code = normalizeCode(method, typed);
  const responseHeaders = code === null ? null : await verifyWithPlugin(deps, method, code);
  // Un code de secours est retiré par Better Auth, en une seule requête ; un code de l'application, par nous.
  const isAccepted =
    code !== null &&
    responseHeaders !== null &&
    (method === "BACKUP" || (await claimAppCode(deps, userId, code, now)));
  if (!isAccepted) {
    await recordAdminCodeRefused(deps.db, userId);
    return "WRONG_CODE";
  }
  const sessionId = await sessionIdAfter(deps, responseHeaders, account);
  const isGranted = await grantAdminAccess(deps.db, { sessionId, userId, verifiedAt: now, kind });
  return isGranted ? "VERIFIED" : "NOT_FOUND";
}

/** Vérifie un code et ouvre l'accès sur cette session. Une mise en place non confirmée ne compte pas. */
export async function verifySecondFactor(
  deps: SecondFactorDependencies,
  input: { method: SecondFactorMethod; code: string },
): Promise<SecondFactorResult> {
  try {
    const account = await findAdminAccount(deps);
    if (!account) return "NOT_FOUND";
    if (account.secondFactor !== "ACTIVE") return "NOT_SET_UP";
    return await checkCode(deps, account, input, "ACCESS_GRANTED");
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
    if (account.secondFactor !== "PENDING") return "NOT_SET_UP";
    return await checkCode(deps, account, { method: "APP", code }, "SECOND_FACTOR_SET_UP");
  } catch (error) {
    return reportUnexpected(error);
  }
}
