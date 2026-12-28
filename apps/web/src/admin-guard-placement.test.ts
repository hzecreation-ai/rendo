import { existsSync, readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import ts from "typescript";
import { describe, expect, it } from "vitest";

/**
 * Ticket 059-k, CA8 : chaque page et chaque action sous `/admin` appelle sa garde **en premier**, et `forAdmin`, qui ne
 * vérifie pas les droits, n'est appelée que là. Lecture de l'arbre du code, pas du texte : un appel en commentaire, dans
 * une condition ou après une lecture ne compte pas.
 */
const SRC_DIR = import.meta.dirname;
const APPS_DIR = path.resolve(SRC_DIR, "../..");

/** Gardes qui demandent un code récent. `requireAdminAccount` ne le demande pas : écran A1 seulement. */
const FULL_GUARDS = ["requireAdmin", "findAdminForWriting"];
const VERIFICATION_GUARD = "requireAdminAccount";

type SourceFile = { file: string; source: string };

function filesUnder(directory: string): string[] {
  return readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const fullPath = path.join(directory, entry.name);
    if (entry.isDirectory()) return /^(node_modules|\.next)$/.test(entry.name) ? [] : filesUnder(fullPath);
    return /\.(ts|tsx)$/.test(entry.name) && !/\.test\.tsx?$/.test(entry.name) ? [fullPath] : [];
  });
}

const isAdminFile = (file: string) => /^web\/src\/app\/(?:.*\/)?admin\//.test(file);
const isVerificationFile = (file: string) => /\/admin\/verification\//.test(file);

const parse = ({ file, source }: SourceFile) =>
  ts.createSourceFile(
    file,
    source,
    ts.ScriptTarget.Latest,
    true,
    file.endsWith("x") ? ts.ScriptKind.TSX : ts.ScriptKind.TS,
  );

/** Nom de la fonction attendue (`await garde(…)`) par la première instruction, ou `null`. */
function firstAwaitedCall(body: ts.ConciseBody | undefined): string | null {
  if (!body || !ts.isBlock(body)) return null;
  const [first] = body.statements;
  if (!first) return null;
  const expression = ts.isExpressionStatement(first)
    ? first.expression
    : ts.isVariableStatement(first)
      ? first.declarationList.declarations[0]?.initializer
      : undefined;
  if (!expression || !ts.isAwaitExpression(expression) || !ts.isCallExpression(expression.expression))
    return null;
  const { expression: callee } = expression.expression;
  return ts.isIdentifier(callee) ? callee.text : null;
}

const hasExport = (node: ts.Node) =>
  ts.canHaveModifiers(node) &&
  (ts.getModifiers(node)?.some(({ kind }) => kind === ts.SyntaxKind.ExportKeyword) ?? false);

/** Fonctions exportées d'un fichier et leur première attente ; une exportation illisible ici compte comme sans garde. */
function exportedFunctions(file: SourceFile): { name: string; guard: string | null }[] {
  return parse(file).statements.flatMap((statement) => {
    if (ts.isFunctionDeclaration(statement) && hasExport(statement)) {
      return [{ name: statement.name?.text ?? "default", guard: firstAwaitedCall(statement.body) }];
    }
    if (ts.isVariableStatement(statement) && hasExport(statement)) {
      return statement.declarationList.declarations.map(({ name, initializer }) => ({
        name: name.getText(),
        guard:
          initializer && (ts.isArrowFunction(initializer) || ts.isFunctionExpression(initializer))
            ? firstAwaitedCall(initializer.body)
            : null,
      }));
    }
    if (ts.isExportAssignment(statement) || (ts.isExportDeclaration(statement) && !statement.isTypeOnly)) {
      return [{ name: statement.getText(), guard: null }];
    }
    return [];
  });
}

/** Une page, une route ou un fichier d'actions : ce qu'un navigateur peut demander. */
function isEntryPoint(file: SourceFile): boolean {
  return /\/(page|route|default)\.tsx?$/.test(file.file) || hasServerDirective(parse(file).statements);
}

function hasServerDirective(statements: ts.NodeArray<ts.Statement>): boolean {
  const [first] = statements;
  return (
    first !== undefined &&
    ts.isExpressionStatement(first) &&
    ts.isStringLiteral(first.expression) &&
    first.expression.text === "use server"
  );
}

/** Action écrite dans une fonction (`"use server"` en tête de son corps) : interdite, ce test ne la verrait pas sinon. */
function hasInlineAction(file: SourceFile): boolean {
  let isFound = false;
  const visit = (node: ts.Node): void => {
    if (ts.isBlock(node) && hasServerDirective(node.statements)) isFound = true;
    ts.forEachChild(node, visit);
  };
  visit(parse(file));
  return isFound;
}

function unguarded(files: SourceFile[]): string[] {
  return files
    .filter(({ file }) => isAdminFile(file))
    .flatMap((file) => {
      if (hasInlineAction(file)) return [`${file.file} : action dans une fonction`];
      if (!isEntryPoint(file)) return [];
      const allowed = isVerificationFile(file.file) ? [...FULL_GUARDS, VERIFICATION_GUARD] : FULL_GUARDS;
      return exportedFunctions(file)
        .filter(({ guard }) => guard === null || !allowed.includes(guard))
        .map(({ name }) => `${file.file} : ${name}`);
    });
}

/** Fichiers qui citent `forAdmin` hors d'une page ou d'une action de l'administration. */
function misplacedAdminScope(files: SourceFile[]): string[] {
  return files
    .filter((file) => {
      let isUsed = false;
      const visit = (node: ts.Node): void => {
        if (ts.isIdentifier(node) && node.text === "forAdmin") isUsed = true;
        ts.forEachChild(node, visit);
      };
      if (file.source.includes("forAdmin")) visit(parse(file));
      return isUsed && !(isAdminFile(file.file) && isEntryPoint(file));
    })
    .map(({ file }) => file);
}

const codeFiles: SourceFile[] = filesUnder(APPS_DIR).map((fullPath) => ({
  file: path.relative(APPS_DIR, fullPath).replaceAll(path.sep, "/"),
  source: readFileSync(fullPath, "utf8"),
}));

describe("gardes de l'administration (059-k, CA8)", () => {
  it("chaque page et chaque action sous /admin appelle sa garde en premier", () => {
    expect(unguarded(codeFiles)).toEqual([]);
  });

  it("les pages et les actions sont bien trouvées (le test ne passe pas à vide)", () => {
    const names = codeFiles
      .filter((file) => isAdminFile(file.file) && isEntryPoint(file))
      .flatMap((file) => exportedFunctions(file).map(({ name }) => name));
    expect(names).toEqual(
      expect.arrayContaining([
        "AdminListPage",
        "AdminRecordPage",
        "AdminJournalPage",
        "AdminVerificationPage",
        "verifyCodeAction",
        "startSetupAction",
        "confirmSetupAction",
        "renewCodeAction",
        "AdminPaymentPage",
        "AdminVoidEntryPage",
        "previewPaymentAction",
        "recordPaymentAction",
        "voidEntryAction",
        "AdminExtendPage",
        "AdminSuspendPage",
        "AdminReactivatePage",
        "AdminActivateVideoPage",
        "previewExtensionAction",
        "extendAction",
        "suspendAction",
        "reactivateAction",
        "activateVideoAction",
      ]),
    );
  });

  it("`forAdmin` n'est utilisée que dans une page ou une action de l'administration", () => {
    expect(misplacedAdminScope(codeFiles)).toEqual([]);
    expect(codeFiles.some(({ file, source }) => isAdminFile(file) && source.includes("forAdmin("))).toBe(
      true,
    );
  });

  it("aucun `loading.tsx` : il ferait partir une réponse 200 avant la garde", () => {
    expect(codeFiles.filter(({ file }) => isAdminFile(file) && /\/loading\.tsx?$/.test(file))).toEqual([]);
    expect(existsSync(path.join(SRC_DIR, "app/(app)/(produit)/loading.tsx"))).toBe(false);
    expect(existsSync(path.join(SRC_DIR, "app/(app)/loading.tsx"))).toBe(false);
  });

  it("refuse les oublis et les contournements", () => {
    const page = "web/src/app/(app)/(produit)/admin/journal/page.tsx";
    const check = (source: string, file = page) => unguarded([{ file, source }]).length;
    expect(check('export default async function P() { await requireAdmin("READ"); return null; }')).toBe(0);
    expect(check('export const P = async () => { const a = await requireAdmin("READ"); return a; };')).toBe(
      0,
    );
    expect(check("export default async function P() { return null; }")).toBe(1);
    expect(check("export default async function P() { /* await requireAdmin() */ return null; }")).toBe(1);
    expect(check('export default async function P() { requireAdmin("READ"); return null; }')).toBe(1);
    expect(check('export default async function P() { await read(); await requireAdmin("READ"); }')).toBe(1);
    expect(check('export default async function P() { if (x) await requireAdmin("READ"); }')).toBe(1);
    expect(check('export { P as default } from "./autre";')).toBe(1);
    expect(check("export default withPage(P);")).toBe(1);
    // La garde sans code récent ne suffit que pour l'écran du code.
    const accountOnly = "export default async function P() { await requireAdminAccount(); }";
    expect(check(accountOnly)).toBe(1);
    expect(check(accountOnly, "web/src/app/(app)/(produit)/admin/verification/page.tsx")).toBe(0);
    // Actions : tout fichier « use server », et jamais dans une fonction.
    const action = '"use server"; export async function save() { await write(); }';
    expect(check(action, "web/src/app/(app)/(produit)/admin/actions.ts")).toBe(1);
    expect(check('function F() { async function save() { "use server"; await write(); } }')).toBe(1);
    // `forAdmin` ailleurs.
    const scope = "const rows = forAdmin(db);";
    expect(misplacedAdminScope([{ file: "web/src/admin/vue.ts", source: scope }])).toHaveLength(1);
    expect(misplacedAdminScope([{ file: "jobs/src/index.ts", source: scope }])).toHaveLength(1);
    expect(misplacedAdminScope([{ file: page, source: scope }])).toEqual([]);
  });
});
