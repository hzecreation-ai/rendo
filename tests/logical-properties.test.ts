import { readdirSync, readFileSync, statSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

// Ticket 007, CA3 : arabe de droite à gauche. Propriétés logiques seulement (début / fin) ; aucune marge,
// aucun retrait, aucun bord ni position à gauche / droite écrits en dur (docs/design/principes.md, partie 5).
const repositoryRoot = path.resolve(import.meta.dirname, "..");
const webSource = path.join(repositoryRoot, "apps/web/src");

/** Classes Tailwind physiques : `ml-2`, `pr-4`, `left-0`, `border-r`, `rounded-tl-lg`, `text-left`… `\p{L}` : « prévue » n'est pas `pr`. */
const PHYSICAL_TAILWIND_CLASS =
  /(?<![\w-])-?(?:m[lr]|p[lr]|scroll-m[lr]|scroll-p[lr]|left|right|border-[lr]|rounded-[lr]|rounded-[tb][lr]|text-left|text-right|float-left|float-right|clear-left|clear-right)(?:-|(?![\p{L}\w-]))/u;

/** Propriétés CSS physiques, en CSS (`margin-left`) ou en style React (`marginLeft`). */
const PHYSICAL_CSS_PROPERTY =
  /(?:\b(?:margin|padding|border|scroll-margin|scroll-padding)-(?:left|right)\b|(?:^|[\s;{])(?:left|right)\s*:|text-align\s*:\s*(?:left|right)|float\s*:\s*(?:left|right)|\b(?:margin|padding|border)(?:Left|Right)\b|textAlign\s*:\s*["'](?:left|right)["'])/;

function sourceFiles(directory: string): string[] {
  return readdirSync(directory).flatMap((entry) => {
    const fullPath = path.join(directory, entry);
    if (statSync(fullPath).isDirectory()) return sourceFiles(fullPath);
    return /\.(tsx?|css)$/.test(entry) && !/\.test\.tsx?$/.test(entry) ? [fullPath] : [];
  });
}

/** Lignes fautives d'un fichier (les commentaires CSS et JS d'une ligne sont ignorés). */
function physicalPropertyLines(content: string, isCss: boolean): string[] {
  return content
    .split("\n")
    .map((line) => line.replace(/\/\*.*?\*\//g, "").replace(/^\s*(\/\/|\*).*$/, ""))
    .filter((line) => {
      if (isCss) return PHYSICAL_CSS_PROPERTY.test(line);
      const classStrings = line.match(/(["'`])(?:(?!\1).)*\1/g) ?? [];
      return (
        classStrings.some((text) => text.split(/\s+/).some((token) => PHYSICAL_TAILWIND_CLASS.test(token))) ||
        PHYSICAL_CSS_PROPERTY.test(line)
      );
    })
    .map((line) => line.trim());
}

describe("propriétés logiques seulement (droite à gauche)", () => {
  it("aucun fichier de l'appli web n'écrit gauche / droite en dur", () => {
    const offenders = sourceFiles(webSource).flatMap((file) =>
      physicalPropertyLines(readFileSync(file, "utf8"), file.endsWith(".css")).map(
        (line) => `${path.relative(repositoryRoot, file)} : ${line}`,
      ),
    );
    expect(offenders).toEqual([]);
  });

  describe("contre-épreuve : la règle attrape bien les écritures physiques", () => {
    it.each([
      ['<div className="ml-2 p-4">', false],
      ['<div className="md:pr-4">', false],
      ['<div className="-mr-1">', false],
      ['<span className="absolute left-0">', false],
      ['<p className="text-right">', false],
      ['<div className="border-l-4">', false],
      ['<div className="rounded-tl-lg">', false],
      ["<div style={{ marginLeft: 8 }}>", false],
      [".x { margin-left: 4px; }", true],
      [".x { padding-right: 4px; }", true],
      [".x { left: 0; }", true],
      [".x { text-align: right; }", true],
      [".x { border-left: 1px solid; }", true],
    ])("%s", (code, isCss) => {
      expect(physicalPropertyLines(code, isCss)).toHaveLength(1);
    });

    it.each([
      ['<div className="ms-2 pe-4 start-0 text-start border-s-4 rounded-s-lg">', false],
      ['<div className="mx-auto px-4 my-2">', false],
      ['<div className="items-center rounded-lg font-semibold">', false],
      ["scheduled: (date) => `Ouverture prévue le ${date}.`,", false],
      [".x { margin-inline-start: 4px; inset-inline-end: 0; text-align: end; }", true],
      ["/* à gauche en français : margin-left interdit */", true],
    ])("laisse passer %s", (code, isCss) => {
      expect(physicalPropertyLines(code, isCss)).toEqual([]);
    });
  });
});
