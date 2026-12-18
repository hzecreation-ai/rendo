import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { contrastRatio } from "./contrast";
import { extractThemeBlock, parseTokenBlocks } from "./css-tokens";
import { BROWSER_BAR_COLORS, THEME_SETS, type ThemeSet } from "./theme-sets";

const THEMES_DIR = import.meta.dirname;
const GLOBALS_CSS = path.join(THEMES_DIR, "../../app/globals.css");

/**
 * Liste de référence des jetons propres à chaque jeu : docs/design/themes.md, partie 3 (mise à jour le
 * 2026-12-14 ; ADR 007, « Complément du 2026-12-14 », point 3). À tenir à jour avec ce document.
 */
const THEME_TOKENS = [
  "--color-primary",
  "--color-on-primary",
  "--color-primary-hover",
  "--color-primary-soft",
  "--color-primary-text",
  "--color-accent",
  "--color-on-accent",
  "--color-text",
  "--color-text-muted",
  "--color-bg",
  "--color-surface",
  "--color-nav-bg",
  "--color-border-input",
  "--color-border",
  "--color-disabled-bg",
  "--color-disabled-text",
  "--color-focus",
  "--color-avatar-bg",
  "--color-avatar-text",
  "--color-today-bg",
  "--color-today-text",
  "--color-today-border",
  "--radius-control",
  "--radius-button",
  "--radius-slot",
  "--radius-tag",
  "--radius-card",
  "--radius-avatar",
  "--shadow-card",
  "--nav-active-mark",
  "--font-body",
  "--font-heading",
].sort();

/** Couleurs communes à tous les jeux : themes.md, partie 4, définies une seule fois dans `common.css`. */
const COMMON_TOKENS = [
  "--color-success",
  "--color-success-bg",
  "--color-pending",
  "--color-pending-bg",
  "--color-cancelled",
  "--color-cancelled-bg",
  "--color-danger",
  "--color-danger-bg",
  "--color-on-danger",
  "--color-danger-hover",
  "--color-bubble-bg",
  "--color-bubble-text",
  "--color-bubble-muted",
  "--color-bubble-border",
  // Salle de visio (maquette C5, planche 7 ; ticket 022-c).
  "--color-room-bg",
  "--color-room-tile",
  "--color-room-text",
  "--color-room-muted",
  "--color-room-button",
  "--color-room-button-border",
  "--color-room-raised",
  "--color-room-off",
  "--color-on-room-off",
  "--color-room-hangup",
  "--color-on-room-hangup",
  "--color-room-focus",
  "--color-room-level",
  "--color-room-scrim",
  "--color-room-panel",
  // Réseau de la salle (ticket 022-e).
  "--color-room-warning",
  "--color-room-warning-bg",
  "--color-room-veil",
].sort();

/** Police du système (ticket 032-b, CA10) : variable commune, pas un jeton de thème (themes.md, partie 3, inchangée). */
const SYSTEM_FONT_TOKEN = "--font-system";

/** Espaces de noms de Tailwind qui portent des jetons de thème (les tailles de texte sont communes). */
const THEMED_NAMESPACES = /^--(color|radius|shadow|font)-/;

function readCss(fileName: string): string {
  return readFileSync(path.join(THEMES_DIR, fileName), "utf8");
}

/**
 * Sélecteur du bloc principal d'un jeu : l'élément posé par `ThemeScope`, et `<html>` qui le contient (fond de
 * toute la page, ticket 032-b, CA12), sauf si l'élément n'est qu'un aperçu (menu « Thème », ticket 032-z).
 */
function mainSelectorOf(theme: ThemeSet): string {
  return `[data-theme="${theme}"], :root:has([data-theme="${theme}"]:not(:where([data-theme-preview])))`;
}

/** Jetons d'un jeu : ceux de son bloc principal (`[data-theme="…"]`), complétés par ses variantes (`:lang(ar)`). */
function tokensOf(theme: ThemeSet): {
  main: Map<string, string>;
  variants: Map<string, Map<string, string>>;
} {
  const blocks = parseTokenBlocks(readCss(`${theme}.css`));
  const mainSelector = mainSelectorOf(theme);
  const themeSelector = `[data-theme="${theme}"]`;
  const main = blocks.find((block) => block.selector.replace(/\s+/g, " ") === mainSelector);
  if (!main) throw new Error(`${theme}.css : bloc ${mainSelector} absent`);
  const variants = new Map<string, Map<string, string>>();
  for (const block of blocks) {
    if (block === main) continue;
    if (!block.selector.startsWith(themeSelector)) {
      throw new Error(`${theme}.css : sélecteur « ${block.selector} » hors du jeu ${theme}`);
    }
    variants.set(block.selector, block.tokens);
  }
  return { main: main.tokens, variants };
}

/** Valeurs résolues d'un jeu : couleurs communes puis couleurs du jeu ; `var(--x)` remplacé par la valeur de x. */
function resolvedColors(theme: ThemeSet): Map<string, string> {
  const common = parseTokenBlocks(readCss("common.css"))[0]!.tokens;
  const values = new Map([...common, ...tokensOf(theme).main]);
  const resolve = (value: string, depth = 0): string => {
    const reference = /^var\((--[\w-]+)\)$/.exec(value);
    if (!reference || depth > 5) return value;
    return resolve(values.get(reference[1]!) ?? value, depth + 1);
  };
  return new Map([...values].map(([name, value]) => [name, resolve(value)]));
}

describe("jetons des jeux de valeurs (CA5)", () => {
  it("la liste de @theme (globals.css) est exactement celle de référence, plus les couleurs communes", () => {
    const declared = [...parseTokenBlocks(extractThemeBlock(readFileSync(GLOBALS_CSS, "utf8")))[0]!.tokens]
      .filter(([name, value]) => THEMED_NAMESPACES.test(name) && value !== "initial")
      .map(([name]) => name)
      .sort();
    // `--nav-active-mark` n'est pas un espace de noms de Tailwind : il est lu par `var()` dans les composants.
    const expected = [
      ...THEME_TOKENS.filter((name) => name !== "--nav-active-mark"),
      ...COMMON_TOKENS,
    ].sort();
    expect(declared).toEqual(expected);
  });

  it("les couleurs communes et la police du système sont définies une seule fois, pour tous les jeux (common.css)", () => {
    const blocks = parseTokenBlocks(readCss("common.css"));
    expect(blocks.map((block) => block.selector)).toEqual(["[data-theme]"]);
    expect([...blocks[0]!.tokens.keys()].sort()).toEqual([...COMMON_TOKENS, SYSTEM_FONT_TOKEN].sort());
  });

  it("--font-system : la pile de secours des jeux, jamais redéfinie par un jeu (ticket 032-b, CA10)", () => {
    const systemFont = parseTokenBlocks(readCss("common.css"))[0]!.tokens.get(SYSTEM_FONT_TOKEN);
    expect(systemFont).toBe('system-ui, "Segoe UI", Tahoma, "Noto Sans Arabic", Arial, sans-serif');
    for (const theme of THEME_SETS) {
      const { main, variants } = tokensOf(theme);
      // La police de secours de chaque jeu finit par la même pile.
      expect(main.get("--font-body")!.endsWith(systemFont!), theme).toBe(true);
      expect(main.has(SYSTEM_FONT_TOKEN), theme).toBe(false);
      for (const tokens of variants.values()) expect(tokens.has(SYSTEM_FONT_TOKEN), theme).toBe(false);
    }
  });

  for (const theme of THEME_SETS) {
    it(`le jeu « ${theme} » définit exactement les jetons de référence`, () => {
      const { main, variants } = tokensOf(theme);
      expect([...main.keys()].sort()).toEqual(THEME_TOKENS);
      for (const [selector, tokens] of variants) {
        // Une variante (page en arabe) ne fait que changer la valeur d'un jeton déjà défini.
        for (const name of tokens.keys()) expect(THEME_TOKENS, `${selector} : ${name}`).toContain(name);
      }
      // Aucun jeu ne redéfinit une couleur commune.
      for (const name of COMMON_TOKENS) expect(main.has(name), `${theme} : ${name}`).toBe(false);
    });
  }

  it("chaque jeu pose aussi ses valeurs sur <html> (fond au-delà des bords, ticket 032-b, CA12)", () => {
    for (const theme of THEME_SETS) {
      const selectors = parseTokenBlocks(readCss(`${theme}.css`)).map((block) =>
        block.selector.replace(/\s+/g, " "),
      );
      expect(selectors, theme).toContain(mainSelectorOf(theme));
    }
    expect(readFileSync(GLOBALS_CSS, "utf8")).toMatch(/html \{[^}]*background-color: var\(--color-bg\);/);
  });

  it("chaque jeu a son fichier, importé par globals.css", () => {
    const globals = readFileSync(GLOBALS_CSS, "utf8");
    for (const theme of THEME_SETS) {
      expect(globals).toContain(`@import "../styles/themes/${theme}.css";`);
    }
  });

  it("dans les trois thèmes, boutons et titres reprennent les champs et le texte courant", () => {
    for (const theme of THEME_SETS.filter((set) => set !== "brand")) {
      const { main } = tokensOf(theme);
      expect(main.get("--radius-button"), theme).toBe(main.get("--radius-control"));
      expect(main.get("--font-heading"), theme).toBe("var(--font-body)");
    }
  });

  it("identité du produit : texte courant en police du système, titres Fraunces ou Noto Naskh Arabic", () => {
    const { main, variants } = tokensOf("brand");
    expect(main.get("--font-body")).not.toContain("var(--font-");
    expect(main.get("--font-heading")).toMatch(/^var\(--font-fraunces\),/);
    expect(variants.get('[data-theme="brand"]:lang(ar)')?.get("--font-heading")).toMatch(
      /^var\(--font-naskh-arabic\),/,
    );
    expect(main.get("--radius-button")).toBe("999px");
    expect(main.get("--radius-control")).toBe("12px");
  });

  it("la couleur de la barre du navigateur est le fond de page de chaque jeu", () => {
    for (const theme of THEME_SETS) {
      expect(BROWSER_BAR_COLORS[theme], theme).toBe(tokensOf(theme).main.get("--color-bg"));
    }
  });
});

/** Paires déclarées par le designer (themes.md, parties 3 et 4 ; principes.md, partie 4). */
const TEXT_PAIRS: Array<[foreground: string, background: string]> = [
  ["--color-text", "--color-bg"],
  ["--color-text", "--color-surface"],
  ["--color-text", "--color-nav-bg"],
  ["--color-text", "--color-primary-soft"],
  ["--color-text-muted", "--color-bg"],
  ["--color-text-muted", "--color-surface"],
  ["--color-text-muted", "--color-nav-bg"],
  ["--color-on-primary", "--color-primary"],
  ["--color-on-primary", "--color-primary-hover"],
  ["--color-primary-text", "--color-bg"],
  ["--color-primary-text", "--color-surface"],
  ["--color-primary-text", "--color-nav-bg"],
  ["--color-primary-text", "--color-primary-soft"],
  ["--color-on-accent", "--color-accent"],
  ["--color-avatar-text", "--color-avatar-bg"],
  ["--color-today-text", "--color-today-bg"],
  // Couleurs communes sur les fonds du jeu : erreur et messages (texte de la couleur normale).
  ["--color-danger", "--color-bg"],
  ["--color-danger", "--color-surface"],
  ["--color-text", "--color-danger-bg"],
  ["--color-text", "--color-success-bg"],
];

const NON_TEXT_PAIRS: Array<[foreground: string, background: string]> = [
  ["--color-border-input", "--color-bg"],
  ["--color-border-input", "--color-surface"],
  ["--color-border-input", "--color-nav-bg"],
  ["--color-focus", "--color-bg"],
  ["--color-focus", "--color-surface"],
  // Jour et créneau choisis (plein de la couleur principale) : élément d'interface.
  ["--color-primary", "--color-bg"],
  ["--color-primary", "--color-surface"],
];

/** Paires des couleurs communes seules, vérifiées une fois. */
const COMMON_TEXT_PAIRS: Array<[foreground: string, background: string]> = [
  ["--color-success", "--color-success-bg"],
  ["--color-pending", "--color-pending-bg"],
  ["--color-cancelled", "--color-cancelled-bg"],
  ["--color-danger", "--color-danger-bg"],
  ["--color-on-danger", "--color-danger"],
  ["--color-on-danger", "--color-danger-hover"],
  // Bulle de l'aperçu du message WhatsApp (ticket 018).
  ["--color-bubble-text", "--color-bubble-bg"],
  ["--color-bubble-muted", "--color-bubble-bg"],
  // Salle de visio (maquette C5, planche 7) : textes sur le fond, sur un bouton allumé, sur un bouton coupé.
  ["--color-room-text", "--color-room-bg"],
  ["--color-room-text", "--color-room-tile"],
  ["--color-room-muted", "--color-room-bg"],
  ["--color-room-muted", "--color-room-tile"],
  ["--color-room-text", "--color-room-button"],
  ["--color-room-text", "--color-room-raised"],
  ["--color-on-room-off", "--color-room-off"],
  // Bandeau « connexion faible » (ticket 022-e, planche 4a).
  ["--color-room-text", "--color-room-warning-bg"],
];

/** Salle de visio : bords, boutons et contour du focus (≥ 3:1, éléments d'interface). */
const COMMON_NON_TEXT_PAIRS: Array<[foreground: string, background: string]> = [
  ["--color-room-button-border", "--color-room-bg"],
  ["--color-room-hangup", "--color-room-bg"],
  ["--color-on-room-hangup", "--color-room-hangup"],
  ["--color-room-off", "--color-room-bg"],
  ["--color-room-focus", "--color-room-bg"],
  ["--color-room-focus", "--color-room-button"],
  ["--color-room-warning", "--color-room-warning-bg"],
  ["--color-room-warning", "--color-room-button"],
];

function failingPairs(
  colors: Map<string, string>,
  pairs: Array<[string, string]>,
  minimum: number,
  label: string,
): string[] {
  return pairs.flatMap(([foreground, background]) => {
    const ratio = contrastRatio(colors.get(foreground)!, colors.get(background)!);
    return ratio >= minimum ? [] : [`${label} : ${foreground} sur ${background} = ${ratio.toFixed(2)}:1`];
  });
}

describe("contrastes des jeux de valeurs (CA6, formule WCAG 2)", () => {
  it("la formule donne les valeurs connues", () => {
    expect(contrastRatio("#000000", "#ffffff")).toBeCloseTo(21, 5);
    expect(contrastRatio("#ffffff", "#ffffff")).toBeCloseTo(1, 5);
    // themes.md : terre cuite sous texte blanc 6,3:1 ; framboise sur blanc 6,9:1.
    expect(contrastRatio("#ffffff", "#a63d1f")).toBeCloseTo(6.3, 1);
    expect(contrastRatio("#b0144a", "#fff")).toBeCloseTo(6.9, 1);
  });

  it("les couleurs communes atteignent 4,5:1", () => {
    const common = new Map(parseTokenBlocks(readCss("common.css"))[0]!.tokens);
    expect(failingPairs(common, COMMON_TEXT_PAIRS, 4.5, "commun")).toEqual([]);
  });

  it("salle de visio : bords, boutons et focus atteignent 3:1 (ticket 022-c)", () => {
    const common = new Map(parseTokenBlocks(readCss("common.css"))[0]!.tokens);
    expect(failingPairs(common, COMMON_NON_TEXT_PAIRS, 3, "salle")).toEqual([]);
  });

  for (const theme of THEME_SETS) {
    it(`« ${theme} » : texte ≥ 4,5:1 ; bords, focus et choix ≥ 3:1`, () => {
      const colors = resolvedColors(theme);
      expect([
        ...failingPairs(colors, TEXT_PAIRS, 4.5, theme),
        ...failingPairs(colors, NON_TEXT_PAIRS, 3, theme),
      ]).toEqual([]);
    });
  }

  it("un échec nomme le jeu et la paire", () => {
    const colors = new Map([
      ["--color-text", "#777777"],
      ["--color-bg", "#ffffff"],
    ]);
    expect(failingPairs(colors, [["--color-text", "--color-bg"]], 4.5, "essai")).toEqual([
      "essai : --color-text sur --color-bg = 4.48:1",
    ]);
  });
});
