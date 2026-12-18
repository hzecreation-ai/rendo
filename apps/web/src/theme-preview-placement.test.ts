import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

/**
 * Ticket 051 (avis de l'architecte du 2026-12-18 sur le 032-z ; ADR 007, complément du 2026-12-18) : garde-fous des
 * aperçus de thème.
 * - CA1 : `ThemePreviewScope` (et l'attribut `data-theme-preview`) est réservé au menu « Thème » (écran P10). Partout
 *   ailleurs, la règle « un seul `ThemeScope` par page » reste vraie, et le contrôle e2e `singleThemeOf`, qui ignore
 *   les aperçus, ne peut pas être contourné.
 * - CA2 : toute règle CSS `:root:has([data-theme…])` (fond de `<html>` qui suit le jeu de la page) exclut les
 *   aperçus par `:not(:where([data-theme-preview]))` ; sinon une miniature repeindrait la page.
 */
const SRC_DIR = import.meta.dirname;

/** Dossier de P10, composant lui-même : les seuls endroits où un aperçu de thème a sa place. */
const PREVIEW_DIR = "app/(app)/pro/(espace)/reglages/theme/";
const PREVIEW_COMPONENT = "components/theme-preview-scope.tsx";

function filesUnder(directory: string, extension: RegExp): string[] {
  return readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const fullPath = path.join(directory, entry.name);
    if (entry.isDirectory()) return entry.name === "node_modules" ? [] : filesUnder(fullPath, extension);
    return extension.test(entry.name) ? [fullPath] : [];
  });
}

const relative = (file: string) => path.relative(SRC_DIR, file).replaceAll(path.sep, "/");
const isTest = (file: string) => /\.test\.tsx?$/.test(file);

/** Fichiers de code (hors tests, P10 et composant) qui citent l'aperçu de thème. */
function previewUsesOutsideThemeMenu(files: Array<{ file: string; source: string }>): string[] {
  return files
    .filter(({ file }) => !isTest(file) && !file.startsWith(PREVIEW_DIR) && file !== PREVIEW_COMPONENT)
    .filter(({ source }) => /\bThemePreviewScope\b|data-theme-preview|theme-preview-scope/.test(source))
    .map(({ file }) => file);
}

/** Argument de chaque `:has(` du sélecteur (parenthèses équilibrées). */
function hasArguments(selector: string): string[] {
  const found: string[] = [];
  let start = selector.indexOf(":has(");
  while (start !== -1) {
    let depth = 0;
    let end = start + ":has".length;
    for (; end < selector.length; end++) {
      if (selector[end] === "(") depth++;
      else if (selector[end] === ")" && --depth === 0) break;
    }
    found.push(selector.slice(start + ":has(".length, end));
    start = selector.indexOf(":has(", start + 1);
  }
  return found;
}

/** Sélecteurs de la liste, séparés par les virgules de premier niveau. */
function splitSelectorList(list: string): string[] {
  const parts: string[] = [];
  let depth = 0;
  let current = "";
  for (const character of list) {
    if (character === "(" || character === "[") depth++;
    else if (character === ")" || character === "]") depth--;
    if (character === "," && depth === 0) {
      parts.push(current.trim());
      current = "";
    } else current += character;
  }
  parts.push(current.trim());
  return parts;
}

const PREVIEW_EXCLUSION = ":not(:where([data-theme-preview]))";

/**
 * Sélecteurs `:root:has([data-theme…])` d'une feuille de style, avec ou sans l'exclusion des aperçus.
 * `:root:has([data-theme…])` sans l'exclusion dans le même `:has(…)` est fautif.
 */
function rootThemeSelectors(css: string): Array<{ selector: string; excludesPreviews: boolean }> {
  const withoutComments = css.replace(/\/\*[\s\S]*?\*\//g, "");
  // Chaque prélude de règle : ce qui précède une accolade ouvrante, depuis la fin de la règle ou du bloc précédent.
  const preludes = withoutComments.match(/[^{};]+(?=\{)/g) ?? [];
  return preludes
    .flatMap(splitSelectorList)
    .filter((selector) => /:root\s*:has\(\s*\[data-theme(?![\w-])/.test(selector))
    .map((selector) => ({
      selector,
      excludesPreviews: hasArguments(selector)
        .filter((argument) => /^\s*\[data-theme(?![\w-])/.test(argument))
        .every((argument) => argument.replace(/\s+/g, "").includes(PREVIEW_EXCLUSION)),
    }));
}

describe("aperçus de thème réservés au menu « Thème » (051, CA1)", () => {
  const codeFiles = filesUnder(SRC_DIR, /\.(ts|tsx|js|jsx|mjs)$/).map((file) => ({
    file: relative(file),
    source: readFileSync(file, "utf8"),
  }));

  it("ThemePreviewScope et data-theme-preview n'apparaissent que dans P10 et dans le composant", () => {
    expect(previewUsesOutsideThemeMenu(codeFiles)).toEqual([]);
  });

  it("P10 s'en sert bien (le test ne passe pas à vide)", () => {
    const inThemeMenu = codeFiles.filter(
      ({ file, source }) => file.startsWith(PREVIEW_DIR) && /<ThemePreviewScope\b/.test(source),
    );
    expect(inThemeMenu.length).toBeGreaterThan(0);
  });

  it("refuse un aperçu posé sur une autre page, un import ou l'attribut écrit à la main", () => {
    expect(
      previewUsesOutsideThemeMenu([
        { file: "app/(app)/pro/(espace)/agenda/page.tsx", source: "<ThemePreviewScope theme={set}>" },
        { file: "components/x.tsx", source: 'import { A } from "./theme-preview-scope";' },
        { file: "app/(app)/[slug]/page.tsx", source: "<div data-theme-preview>" },
        { file: "app/(app)/pro/(espace)/reglages/theme/page.test.tsx", source: "<ThemePreviewScope />" },
        { file: "app/(app)/pro/(espace)/reglages/theme/theme-picker.tsx", source: "<ThemePreviewScope />" },
      ]),
    ).toEqual(["app/(app)/pro/(espace)/agenda/page.tsx", "components/x.tsx", "app/(app)/[slug]/page.tsx"]);
  });
});

describe("toute règle :root:has([data-theme…]) exclut les aperçus (051, CA2)", () => {
  const sheets = filesUnder(SRC_DIR, /\.css$/).map((file) => ({
    file: relative(file),
    selectors: rootThemeSelectors(readFileSync(file, "utf8")),
  }));

  it("aucune feuille de style n'a de sélecteur :root:has([data-theme…]) sans l'exclusion", () => {
    const faulty = sheets.flatMap(({ file, selectors }) =>
      selectors.filter((entry) => !entry.excludesPreviews).map(({ selector }) => `${file} : ${selector}`),
    );
    expect(faulty).toEqual([]);
  });

  it("les quatre jeux ont leur règle de fond de page (le test ne passe pas à vide)", () => {
    const found = sheets.flatMap(({ selectors }) => selectors.map(({ selector }) => selector));
    for (const theme of ["clay", "night-saffron", "ink", "brand"]) {
      expect(found).toContain(`:root:has([data-theme="${theme}"]${PREVIEW_EXCLUSION})`);
    }
  });

  it("refuse l'oubli de l'exclusion, même dans une liste ou une variante", () => {
    const check = (css: string) => rootThemeSelectors(css).map(({ excludesPreviews }) => excludesPreviews);
    expect(check(':root:has([data-theme="ink"]) { color: red; }')).toEqual([false]);
    expect(check(':root:has([data-theme="ink"]:lang(ar)) { color: red; }')).toEqual([false]);
    expect(check('[data-theme="ink"], :root:has([data-theme]) { color: red; }')).toEqual([false]);
    expect(check('@media (x) { :root:has( [data-theme="ink"] ) { color: red; } }')).toEqual([false]);
    expect(check(':root:has([data-theme="ink"]:not([data-theme-preview])) { color: red; }')).toEqual([false]);
    expect(check(':root:has([data-theme="ink"]:not(:where([data-theme-preview]))) { color: red; }')).toEqual([
      true,
    ]);
    // Rien d'autre n'est visé : le thème de la page, ou un `:has` sur un autre attribut.
    expect(check('[data-theme="ink"] { color: red; } :root:has([data-theme-preview]) {}')).toEqual([]);
  });
});
