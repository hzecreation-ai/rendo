/**
 * Journal de Better Auth (BUG-043). Better Auth passe à son journal un message, puis souvent l'objet d'erreur entier ;
 * une erreur de la base cite la ligne refusée. On n'écrit donc que des valeurs reconnues : un message fixe, l'étape si
 * elle figure dans la liste ci-dessous, le type de l'erreur et ses codes. Jamais le texte d'une erreur, ni un message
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
 * Codes reconnus : PostgreSQL (`23514`), Prisma (`P2002`), Node.js et les bibliothèques (`ECONNREFUSED`,
 * `ERR_JWT_EXPIRED`), Better Auth (`FORBIDDEN`). Un code de connexion (6 chiffres) ou un numéro n'y entre pas.
 */
const ERROR_CODE = /^(?:[0-9A-Z]{5}|[A-Z]+(?:_[A-Z]+)*)$/;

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
    if (typeof code === "string" && ERROR_CODE.test(code)) codes.add(code);
  }
  for (const key of NESTED_KEYS) collectCodes(fields[key], codes, depth + 1);
  return codes;
}

function errorName(error: unknown): string | undefined {
  const name = (error as { name?: unknown } | null | undefined)?.name;
  return typeof name === "string" && ERROR_NAME.test(name) ? name : undefined;
}

/** Ce qu'on garde d'une erreur : son type et ses codes. */
export function describeAuthError(values: readonly unknown[]): { name: string; codes: string[] } {
  const codes = new Set<string>();
  for (const value of values) collectCodes(value, codes);
  return { name: values.map(errorName).find((name) => name !== undefined) ?? "inconnue", codes: [...codes] };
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
