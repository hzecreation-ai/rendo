import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { parseTokenBlocks } from "./css-tokens";
import { PREVIEW_IMAGE_PALETTES, type ProfessionalThemeSet } from "./preview-image-colors";

function themeTokens(themeSet: ProfessionalThemeSet): Map<string, string> {
  const css = readFileSync(path.join(import.meta.dirname, `${themeSet}.css`), "utf8");
  const block = parseTokenBlocks(css).find(
    (candidate) => candidate.selector.split(",")[0]!.trim() === `[data-theme="${themeSet}"]`,
  );
  if (!block) throw new Error(`bloc du thème ${themeSet} introuvable`);
  return block.tokens;
}

// Ticket 017, CA2 bis : l'image d'aperçu reprend les couleurs du thème, sans en inventer.
describe("couleurs de l'image d'aperçu d'un professionnel", () => {
  it.each(Object.keys(PREVIEW_IMAGE_PALETTES) as ProfessionalThemeSet[])(
    "%s : couleurs égales aux jetons du thème",
    (themeSet) => {
      const tokens = themeTokens(themeSet);
      const palette = PREVIEW_IMAGE_PALETTES[themeSet];
      expect(palette.background).toBe(tokens.get("--color-bg"));
      expect(palette.avatarBackground).toBe(tokens.get("--color-avatar-bg"));
      expect(palette.avatarText).toBe(tokens.get("--color-avatar-text"));
      expect(palette.slotBorder).toBe(tokens.get("--color-border-input"));
      expect(palette.slotBackground).toBe(tokens.get("--color-surface"));
      expect(palette.slotFilled).toBe(tokens.get("--color-primary"));
      expect(palette.siteText).toBe(tokens.get("--color-text-muted"));
    },
  );

  it("seul Nuit et safran a le filet safran, de la couleur `--color-accent`", () => {
    expect(PREVIEW_IMAGE_PALETTES["night-saffron"].topBand).toBe(
      themeTokens("night-saffron").get("--color-accent"),
    );
    expect(PREVIEW_IMAGE_PALETTES.clay.topBand).toBeNull();
    expect(PREVIEW_IMAGE_PALETTES.ink.topBand).toBeNull();
  });
});
