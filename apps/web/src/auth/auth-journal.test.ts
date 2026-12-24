import { inspect } from "node:util";
import { APIError } from "better-auth/api";
import { afterEach, describe, expect, it, vi } from "vitest";
import { DELETION_IN_PROGRESS_CODE } from "./auth";
import { describeAuthError, safeAuthHandler, writeAuthJournal } from "./auth-journal";

// BUG-043 : journal de Better Auth. Les formes d'arguments sont celles de Better Auth 1.7.30.

afterEach(() => {
  vi.restoreAllMocks();
});

const SECRET = "personne@example.com";

function captureJournal() {
  const lines: string[] = [];
  for (const method of ["log", "warn", "error"] as const) {
    vi.spyOn(console, method).mockImplementation((...values: unknown[]) => {
      lines.push(`${method} ${inspect(values, { depth: 10 })}`);
    });
  }
  return () => lines.join("\n");
}

/** Erreur imbriquée comme celles de Prisma avec le pilote `pg` : le code PostgreSQL est à trois niveaux. */
function databaseError(): Error {
  const cause = { originalCode: "23514", kind: "postgres", code: "23514", detail: `(${SECRET})` };
  const driverAdapterError = Object.assign(new Error(SECRET), { name: "DriverAdapterError", cause });
  return Object.assign(new Error(`refus ${SECRET}`), {
    name: "PrismaClientKnownRequestError",
    code: "P2039",
    meta: { modelName: "User", driverAdapterError },
  });
}

describe("writeAuthJournal", () => {
  it("message connu puis erreur imbriquée : étape, type et codes, rien d'autre", () => {
    const error = vi.spyOn(console, "error").mockImplementation(() => {});
    writeAuthJournal("error", "Unable to create OAuth user", databaseError());
    expect(error.mock.calls).toEqual([
      [
        "Connexion : erreur signalée par Better Auth",
        {
          event: "Unable to create OAuth user",
          name: "PrismaClientKnownRequestError",
          codes: ["P2039", "23514"],
        },
      ],
    ]);
  });

  it.each<[string, unknown[], string[]]>([
    ["message seul qui cite une valeur", [`Sign-up attempt for existing email: ${SECRET}`], []],
    ["erreur à la place du message", [databaseError()], ["PrismaClientKnownRequestError", "23514"]],
    ["nom de l'erreur, puis l'erreur", ["TypeError", new TypeError(SECRET)], ["TypeError"]],
    ["erreur rangée dans `cause`", ["x", new Error(SECRET, { cause: databaseError() })], ["P2039", "23514"]],
    ["objet de détails", ["OAuth provider not found", { name: SECRET, code: "123456" }], ["OAuth provider"]],
    ["texte à la place de l'erreur", ["State not found", SECRET], ["State not found"]],
    ["message seul, connu", ["Unable to get user info"], ["Unable to get user info"]],
    [
      "plusieurs échecs de connexion au serveur",
      ["x", new AggregateError([Object.assign(new Error(SECRET), { code: "ECONNREFUSED" })], SECRET)],
      ["AggregateError", "ECONNREFUSED"],
    ],
    [
      "erreur de Better Auth",
      [
        "INTERNAL_SERVER_ERROR",
        new APIError("INTERNAL_SERVER_ERROR", { message: SECRET, code: "FAILED_TO_CREATE_USER" }),
      ],
      ["APIError", "FAILED_TO_CREATE_USER", "httpStatus: 500"],
    ],
    [
      "Google refuse l'échange",
      [
        "Failed to validate authorization code",
        { error: "invalid_client", error_description: SECRET, status: 401, statusText: SECRET },
      ],
      ["Failed to validate authorization code", "httpStatus: 401", "oauthError: 'invalid_client'"],
    ],
    [
      "refus rangé dans `error`",
      ["x", Object.assign(new Error(SECRET), { status: 400, error: { error: "invalid_grant" } })],
      ["httpStatus: 400", "oauthError: 'invalid_grant'"],
    ],
    [
      "motif et statut inconnus",
      ["x", { error: SECRET, status: 123456 }],
      ["codes: []", "oauthError: 'non répertorié'"],
    ],
    ["rien", [undefined, null], ["message non répertorié"]],
  ])("%s : aucune donnée au journal, diagnostic gardé", (_, args, expected) => {
    const journal = captureJournal();
    writeAuthJournal("error", ...(args as [unknown, ...unknown[]]));
    expect(journal()).not.toContain(SECRET);
    expect(journal()).not.toContain("123456");
    for (const text of expected) expect(journal()).toContain(text);
  });

  it.each(["23514", "40P01", "22P02", "P0001", "XX000", "P2002", "ECONNREFUSED", "ERR_JWT_EXPIRED"])(
    "code reconnu : %s",
    (code) => {
      expect(describeAuthError([{ code }]).codes).toEqual([code]);
    },
  );

  it.each(["LIBRE", "MOT", "MOT_LIBRE", "ABCDE", "12345", "123456", "P20023", "ERR LIBRE"])(
    "mot ou nombre inconnu : %s n'est pas écrit",
    (code) => {
      expect(describeAuthError([{ code }]).codes).toEqual(["non répertorié"]);
    },
  );

  it("le code de Rendo pour une suppression en cours est dans la liste", () => {
    expect(describeAuthError([{ code: DELETION_IN_PROGRESS_CODE }]).codes).toEqual([
      DELETION_IN_PROGRESS_CODE,
    ]);
  });

  it("erreur qui se contient elle-même : pas de boucle sans fin", () => {
    const journal = captureJournal();
    const error = Object.assign(new Error("boucle"), { code: "P2002", cause: undefined as unknown });
    error.cause = error;
    writeAuthJournal("warn", "Unable to link account", error);
    expect(journal()).toContain("P2002");
    expect(journal()).toMatch(/^warn/);
  });
});

describe("safeAuthHandler", () => {
  const request = new Request("https://rendo.example/api/auth/callback/google");

  it("erreur non rattrapée : réponse 500 vide, type et codes au journal seulement", async () => {
    const journal = captureJournal();
    const response = await safeAuthHandler(async () => Promise.reject(databaseError()))(request);
    expect(response.status).toBe(500);
    expect(await response.text()).toBe("");
    expect(journal()).toContain("erreur non rattrapée");
    expect(journal()).toContain("23514");
    expect(journal()).not.toContain(SECRET);
  });

  it("réponse 500 de Better Auth : signalée ; redirection : rendue telle quelle, rien au journal", async () => {
    const journal = captureJournal();
    const redirect = new Response(null, { status: 302, headers: { location: "/pro" } });
    expect(await safeAuthHandler(async () => redirect)(request)).toBe(redirect);
    expect(journal()).toBe("");
    await safeAuthHandler(async () => new Response(null, { status: 500 }))(request);
    expect(journal()).toContain("status: 500");
  });
});
