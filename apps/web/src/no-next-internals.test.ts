import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

/**
 * Ticket 032-b, CA9 : aucun import d'un chemin interne de Next.js (`next/dist/…`), sans garantie de stabilité
 * d'une version à l'autre. La page « introuvable » provisoire du ticket 039 en importait un.
 */
const SOURCE_DIR = import.meta.dirname;

function sourceFiles(directory: string): string[] {
  return readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const fullPath = path.join(directory, entry.name);
    if (entry.isDirectory()) return sourceFiles(fullPath);
    return /\.(ts|tsx)$/.test(entry.name) && !/\.test\.tsx?$/.test(entry.name) ? [fullPath] : [];
  });
}

describe("aucun chemin interne de Next.js (CA9)", () => {
  it("aucun fichier de src/ n'importe next/dist/…", () => {
    const offenders = sourceFiles(SOURCE_DIR).filter((file) =>
      /from\s+["']next\/dist\/|import\(\s*["']next\/dist\/|require\(\s*["']next\/dist\//.test(
        readFileSync(file, "utf8"),
      ),
    );
    expect(offenders.map((file) => path.relative(SOURCE_DIR, file))).toEqual([]);
  });
});
