import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { contrastRatio } from "./contrast";
import { parseTokenBlocks } from "./css-tokens";
import { THEME_SETS } from "./theme-sets";

/**
 * Couleurs et polices du logo de Rendo (BUG-005 ; docs/design/logo.md, « Dans l'espace du professionnel ») : propres
 * au logo, définies une seule fois hors des jeux de valeurs, jamais redéfinies par un thème.
 */
const THEMES_DIR = import.meta.dirname;
const WEB_SRC = path.join(THEMES_DIR, "../..");
const LOGO_TOKENS = { "--logo-mark": "#5b2a63", "--logo-text": "#2a1830" };

function readCss(fileName: string): string {
  return readFileSync(path.join(THEMES_DIR, fileName), "utf8");
}

/** Valeur d'un jeton du bloc principal d'un jeu (`[data-theme="…"], :root:has(…)`). */
function themeToken(theme: string, name: string): string {
  const main = parseTokenBlocks(readCss(`${theme}.css`)).find((block) =>
    block.selector.startsWith(`[data-theme="${theme}"],`),
  );
  const value = main?.tokens.get(name);
  if (!value) throw new Error(`${theme}.css : ${name} absent`);
  return value;
}

describe("logo de Rendo : ses propres couleurs (BUG-005)", () => {
  it("--logo-mark et --logo-text sont définis une seule fois, sur :root, avec les valeurs de logo.md", () => {
    const blocks = parseTokenBlocks(readCss("logo.css")).filter((block) => block.tokens.size > 0);
    expect(blocks.map((block) => block.selector)).toEqual([":root"]);
    expect(Object.fromEntries(blocks[0]!.tokens)).toEqual(LOGO_TOKENS);
  });

  it("aucun autre fichier de styles ne définit ni ne redéfinit une variable du logo", () => {
    const cssFiles = readdirSync(THEMES_DIR).filter((name) => name.endsWith(".css") && name !== "logo.css");
    cssFiles.push(path.relative(THEMES_DIR, path.join(WEB_SRC, "app/globals.css")));
    for (const file of cssFiles) {
      expect(readCss(file), file).not.toMatch(/--logo-[\w-]+\s*:/);
    }
  });

  it("logo.css est importé par globals.css", () => {
    expect(readFileSync(path.join(WEB_SRC, "app/globals.css"), "utf8")).toContain(
      '@import "../styles/themes/logo.css";',
    );
  });

  it("le nom est en Fraunces (français) ou Noto Naskh Arabic (arabe), jamais dans une police de thème", () => {
    const css = readCss("logo.css").replace(/\/\*[\s\S]*?\*\//g, "");
    const fontOf = (selector: string) =>
      new RegExp(`${selector.replace(/[.()]/g, "\\$&")}\\s*\\{[^}]*font-family:\\s*([^;]+);`).exec(css)?.[1];
    expect(fontOf(".product-logo")).toMatch(/^var\(--font-fraunces\),.*serif$/);
    expect(fontOf(".product-logo:lang(ar)")).toMatch(/^var\(--font-naskh-arabic\),.*serif$/);
    expect(css).not.toMatch(/--font-(heading|body|cairo|readex|plex)/);
  });

  // logo.md, tableau des contrastes : 7:1 au moins (lecture au soleil) sur tous les fonds où le logo est posé.
  for (const theme of THEME_SETS) {
    it(`« ${theme} » : symbole et nom à 7:1 au moins sur le menu, la barre du haut et le fond de page`, () => {
      for (const background of ["--color-nav-bg", "--color-surface", "--color-bg"]) {
        const backgroundColor = themeToken(theme, background);
        for (const [token, color] of Object.entries(LOGO_TOKENS)) {
          expect(contrastRatio(color, backgroundColor), `${token} sur ${background}`).toBeGreaterThanOrEqual(
            7,
          );
        }
      }
    });
  }
});

describe("composants du logo : jamais de valeur de thème (BUG-005)", () => {
  const LOGO_FILES = [
    "components/product-logo.tsx",
    "landing/logo-symbol.tsx",
    "app/(app)/pro/(espace)/setup-header.tsx",
  ];

  it("ni bg-primary, ni text-primary, ni font-heading dans le composant du logo et le symbole", () => {
    for (const file of LOGO_FILES.slice(0, 2)) {
      expect(readFileSync(path.join(WEB_SRC, file), "utf8"), file).not.toMatch(
        /\b(bg-primary|text-primary|font-heading)\b/,
      );
    }
  });

  it("l'arche provisoire a disparu du menu et de l'en-tête de la mise en route", () => {
    for (const file of ["app/(app)/pro/(espace)/menu-frame.tsx", LOGO_FILES[2]!]) {
      const source = readFileSync(path.join(WEB_SRC, file), "utf8");
      expect(source, file).toContain("<ProductLogo");
      expect(source, file).not.toContain("rounded-t-[0.7em]");
      expect(source, file).not.toMatch(/<bdi>Rendo<\/bdi>/);
    }
  });
});
