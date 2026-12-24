import { BASE_ERROR_CODES } from "better-auth";

/**
 * Journal de Better Auth (BUG-043). Better Auth passe à son journal un message, puis souvent l'objet d'erreur entier ;
 * une erreur de la base cite la ligne refusée. On n'écrit donc que des valeurs reconnues : un message fixe, l'étape si
 * elle figure dans la liste ci-dessous, le type de l'erreur, ses codes et le motif d'un refus de Google, chacun reconnu
 * par une liste ou une forme fermée. Jamais le texte d'une erreur, ni un message
 * inconnu (certains contiennent une adresse).
 *
 * Formes constatées dans Better Auth 1.7.30 : message seul (parfois le texte de l'erreur) ; message puis erreur ;
 * message puis objet de détails ; erreur à la place du message (`getSession`).
 */

const JOURNAL_MESSAGE = "Connexion : erreur signalée par Better Auth";

/** Messages constants de Better Auth utiles au diagnostic. Tout autre message est remplacé par `UNLISTED_EVENT`. */
const KNOWN_EVENTS: ReadonlySet<string> = new Set([
  "Better auth was unable to query your database.\nError:",
  "Code not found",
  "Failed to create session",
  "Failed to create verification",
  "Failed to delete session from database",
  "Failed to parse state",
  "Failed to read session from database",
  "Failed to run background task:",
  "Failed to validate authorization code",
  "INTERNAL_SERVER_ERROR",
  "INVALID_CALLBACK_REQUEST",
  "No callback URL found",
  "OAuth account references a missing user. Repair the account before retrying authentication.",
  "OAuth id_token nonce binding required but no expected nonce was found in state",
  "OAuth issuer mismatch",
  "OAuth provider not found",
  "State not found",
  "Unable to create OAuth user",
  "Unable to derive provider account identity",
  "Unable to get user info",
  "Unable to link account",
  "Unable to get user info",
  "Unable to link account - untrusted provider",
  "Unable to run validateUserInfo: missing endpoint context",
  "account_not_linked",
  "getAccountFields failed",
  "unable_to_create_session",
  "unable_to_create_user",
  "unable_to_link_account",
]);

const UNLISTED_EVENT = "message non répertorié";

/** Erreur sortie de Better Auth sans être rattrapée (voir `safeAuthHandler`). */
const UNCAUGHT_EVENT = "erreur non rattrapée";

/** Nom d'une classe d'erreur (`PrismaClientKnownRequestError`, `TypeError`…). */
const ERROR_NAME = /^[A-Za-z]{0,60}Error$/;

/**
 * Codes de PostgreSQL (classe connue, puis trois caractères : `23514`, `40P01`, `22P02`), de Prisma (`P2002`) et des
 * bibliothèques de Node.js, reconnues à leur préfixe (`ERR_JWT_EXPIRED`, `UND_ERR_CONNECT_TIMEOUT`).
 */
const CODE_SHAPES = [
  /^(?:0[0-389ABFLPZ]|10|2[0-8BDF]|3[489BDF]|4[024]|5[34578]|72|F0|HV|P0|XX)[0-9P][0-9][0-9A-Z]$/,
  /^P\d{4}$/,
  /^(?:UND_)?ERR_[A-Z0-9_]{1,60}$/,
];

/** Les autres codes, un par un : un mot en majuscules inconnu peut être une donnée (BUG-047). */
const KNOWN_CODES: ReadonlySet<string> = new Set([
  // Réseau et certificats (Node.js).
  ...["EAI_AGAIN", "ECONNABORTED", "ECONNREFUSED", "ECONNRESET", "EHOSTUNREACH", "ENETUNREACH", "ENOTFOUND"],
  ...["EPIPE", "EPROTO", "ETIMEDOUT", "CERT_HAS_EXPIRED", "DEPTH_ZERO_SELF_SIGNED_CERT"],
  ...["SELF_SIGNED_CERT_IN_CHAIN", "UNABLE_TO_GET_ISSUER_CERT_LOCALLY", "UNABLE_TO_VERIFY_LEAF_SIGNATURE"],
  // Statuts d'une `APIError`.
  ...["BAD_GATEWAY", "BAD_REQUEST", "CONFLICT", "FORBIDDEN", "GATEWAY_TIMEOUT", "INTERNAL_SERVER_ERROR"],
  ...["NOT_FOUND", "SERVICE_UNAVAILABLE", "TOO_MANY_REQUESTS", "UNAUTHORIZED", "UNPROCESSABLE_ENTITY"],
  // Codes de Better Auth, de ses deux plugins et de Rendo (`DELETION_IN_PROGRESS_CODE`, `auth.ts`).
  ...Object.keys(BASE_ERROR_CODES),
  ...["INVALID_OTP", "OTP_EXPIRED", "OTP_NOT_FOUND", "TOO_MANY_ATTEMPTS", "UNEXPECTED_ERROR"],
  ...["INVALID_PHONE_NUMBER", "PHONE_NUMBER_CANNOT_BE_SET", "PHONE_NUMBER_EXIST"],
  "PHONE_NUMBER_PENDING_VERIFICATION",
  "ACCOUNT_DELETION_IN_PROGRESS",
]);

/** Un code a été reçu, mais il n'est pas dans nos listes. */
const UNLISTED = "non répertorié";

/**
 * Motifs de refus d'un fournisseur OAuth (BUG-047) : RFC 6749 (4.1.2.1 et 5.2), puis ceux que Google ajoute. Google
 * les donne dans `error` ; le texte libre à côté (`error_description`) n'est jamais écrit.
 */
const OAUTH_ERRORS: ReadonlySet<string> = new Set([
  ...["access_denied", "invalid_client", "invalid_grant", "invalid_request", "invalid_scope", "server_error"],
  ...[
    "temporarily_unavailable",
    "unauthorized_client",
    "unsupported_grant_type",
    "unsupported_response_type",
  ],
  ...["admin_policy_enforced", "deleted_client", "disabled_client", "org_internal", "redirect_uri_mismatch"],
]);

/** Champs d'une erreur Prisma, `pg`, Node.js ou Better Auth qui portent un code. */
const CODE_KEYS = ["code", "originalCode", "status"] as const;

/** Champs où une erreur en range une autre. */
const NESTED_KEYS = ["cause", "meta", "driverAdapterError", "body", "errors"] as const;

/** Profondeur maximale explorée : l'erreur PostgreSQL est rangée à trois niveaux sous l'erreur Prisma. */
const MAX_DEPTH = 6;

function collectCodes(value: unknown, codes: Set<string>, depth = 0): Set<string> {
  if (depth > MAX_DEPTH || value === null || typeof value !== "object") return codes;
  if (Array.isArray(value)) {
    for (const item of value) collectCodes(item, codes, depth + 1);
    return codes;
  }
  const fields = value as Record<string, unknown>;
  for (const key of CODE_KEYS) {
    const code = fields[key];
    if (typeof code !== "string" || code === "") continue;
    codes.add(KNOWN_CODES.has(code) || CODE_SHAPES.some((shape) => shape.test(code)) ? code : UNLISTED);
  }
  for (const key of NESTED_KEYS) collectCodes(fields[key], codes, depth + 1);
  return codes;
}

function errorName(error: unknown): string | undefined {
  const name = (error as { name?: unknown } | null | undefined)?.name;
  return typeof name === "string" && ERROR_NAME.test(name) ? name : undefined;
}

interface AuthErrorSummary {
  name: string;
  codes: string[];
  /** Statut HTTP de la réponse reçue ou à rendre. */
  httpStatus?: number;
  /** Motif donné par Google, ou « non répertorié ». */
  oauthError?: string;
}

/**
 * Refus d'un service extérieur : Better Auth passe alors un simple objet, avec le statut HTTP et la réponse du service
 * (`{ error, error_description, status, statusText }`), ou la range dans `error`.
 */
function readHttpRefusal(value: unknown): Pick<AuthErrorSummary, "httpStatus" | "oauthError"> {
  if (value === null || typeof value !== "object") return {};
  const { status, statusCode, error } = value as Record<string, unknown>;
  const httpStatus = [status, statusCode].find(
    (candidate): candidate is number =>
      Number.isInteger(candidate) && Number(candidate) >= 100 && Number(candidate) <= 599,
  );
  const reason = typeof error === "object" && error !== null ? (error as { error?: unknown }).error : error;
  return {
    ...(httpStatus === undefined ? {} : { httpStatus }),
    ...(typeof reason === "string" ? { oauthError: OAUTH_ERRORS.has(reason) ? reason : UNLISTED } : {}),
  };
}

/** Ce qu'on garde d'une erreur : son type, ses codes, le statut HTTP et le motif d'un refus de Google. */
export function describeAuthError(values: readonly unknown[]): AuthErrorSummary {
  const codes = new Set<string>();
  for (const value of values) collectCodes(value, codes);
  return {
    name: values.map(errorName).find((name) => name !== undefined) ?? "inconnue",
    codes: [...codes],
    ...values.map(readHttpRefusal).reduce((all, refusal) => ({ ...all, ...refusal }), {}),
  };
}

/** Option `logger.log` de Better Auth. Le niveau par défaut de Better Auth (« warn » et au-dessus) est gardé. */
export function writeAuthJournal(level: string, message: unknown, ...details: unknown[]): void {
  const text = typeof message === "string" ? message.trim() : "";
  const entry = {
    event: KNOWN_EVENTS.has(text) ? text : UNLISTED_EVENT,
    ...describeAuthError([message, ...details]),
  };
  if (level === "error") console.error(JOURNAL_MESSAGE, entry);
  else console.warn(JOURNAL_MESSAGE, entry);
}

/**
 * Entoure le `handler` de Better Auth. Une erreur qu'il ne rattrape pas (session refusée par la base, par exemple)
 * serait écrite en entier par son routeur, **sans passer par le journal ci-dessus**. Avec `onAPIError.throw`, elle
 * ressort ici : même réponse 500 vide qu'avant, et une ligne de journal sûre.
 */
export function safeAuthHandler(
  handler: (request: Request) => Promise<Response>,
): (request: Request) => Promise<Response> {
  return async (request) => {
    try {
      const response = await handler(request);
      if (response.status >= 500) {
        console.error(JOURNAL_MESSAGE, { event: "réponse en erreur", status: response.status });
      }
      return response;
    } catch (error) {
      console.error(JOURNAL_MESSAGE, { event: UNCAUGHT_EVENT, ...describeAuthError([error]) });
      return new Response(null, { status: 500 });
    }
  };
}
