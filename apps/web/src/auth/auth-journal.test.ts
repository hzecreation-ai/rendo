import { inspect } from "node:util";
import { APIError } from "better-auth/api";
import { afterEach, describe, expect, it, vi } from "vitest";
import { safeAuthHandler, writeAuthJournal } from "./auth-journal";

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
        new APIError("INTERNAL_SERVER_ERROR", { message: SECRET, code: "SOME_CODE" }),
      ],
      ["APIError", "SOME_CODE"],
    ],
    ["rien", [undefined, null], ["message non répertorié"]],
  ])("%s : aucune donnée au journal, diagnostic gardé", (_, args, expected) => {
    const journal = captureJournal();
    writeAuthJournal("error", ...(args as [unknown, ...unknown[]]));
    expect(journal()).not.toContain(SECRET);
    expect(journal()).not.toContain("123456");
    for (const text of expected) expect(journal()).toContain(text);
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
