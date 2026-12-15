import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

/**
 * Garde-fou du ticket 032-a (CA7, ADR 007) : aucune couleur écrite en dur hors des fichiers de thème.
 * Un écran n'utilise que les noms de rôle (`bg-primary`, `text-text-muted`…) ; la palette par défaut de
 * Tailwind est vidée dans `globals.css`. Seuls `src/styles/themes/` et les tests peuvent écrire une couleur.
 */
const SOURCE_DIR = import.meta.dirname;
const ALLOWED_DIR = path.join(SOURCE_DIR, "styles", "themes");

const COLOR_PATTERNS: Array<[label: string, pattern: RegExp]> = [
  ["code hexadécimal", /(?<![\w&])#(?:[0-9a-f]{8}|[0-9a-f]{6}|[0-9a-f]{3,4})(?![\w-])/gi],
  ["fonction de couleur", /\b(?:rgba?|hsla?|hwb|lab|lch|oklab|oklch|color)\(/gi],
];

function sourceFiles(directory: string): string[] {
  return readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const fullPath = path.join(directory, entry.name);
    if (entry.isDirectory()) return fullPath === ALLOWED_DIR ? [] : sourceFiles(fullPath);
    if (!/\.(ts|tsx|css)$/.test(entry.name) || /\.test\.tsx?$/.test(entry.name)) return [];
    return [fullPath];
  });
}

function findHardcodedColors(source: string): string[] {
  return COLOR_PATTERNS.flatMap(([label, pattern]) =>
    [...source.matchAll(pattern)].map((match) => `${label} « ${match[0]} »`),
  );
}

describe("aucune couleur en dur hors des fichiers de thème (CA7)", () => {
  it("le garde-fou reconnaît les couleurs écrites en dur", () => {
    expect(findHardcodedColors('<div className="bg-[#a63d1f]" />')).toHaveLength(1);
    expect(findHardcodedColors("color: #fff;")).toHaveLength(1);
    expect(findHardcodedColors("box-shadow: 0 0 2px rgb(0 0 0 / 0.1);")).toHaveLength(1);
    expect(findHardcodedColors("background: oklch(0.7 0.1 40);")).toHaveLength(1);
    // Ancres, identifiants et numéros ne sont pas des couleurs.
    expect(findHardcodedColors('href="#sample-name" ; PR #14 ; `#add-slot`')).toEqual([]);
  });

  it("aucun fichier de src/ hors de styles/themes/ n'écrit de couleur", () => {
    const problems = sourceFiles(SOURCE_DIR).flatMap((file) =>
      findHardcodedColors(readFileSync(file, "utf8")).map(
        (problem) => `${path.relative(SOURCE_DIR, file)} : ${problem}`,
      ),
    );
    expect(problems).toEqual([]);
  });
});
