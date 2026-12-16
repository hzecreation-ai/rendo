import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { BRAND_PREVIEW_COLORS } from "./brand-image";
import { parseTokenBlocks } from "./css-tokens";

// Tickets 033 et 017 (CA3) : l'image d'aperçu générique reprend les couleurs de l'identité du produit, sans en inventer.
describe("couleurs de l'image d'aperçu générique", () => {
  it("sont le crème, le prune, l'encre et le gris de brand.css", () => {
    const css = readFileSync(path.join(import.meta.dirname, "brand.css"), "utf8");
    const brand = parseTokenBlocks(css).find(
      (block) => block.selector.split(",")[0]!.trim() === '[data-theme="brand"]',
    );
    expect(BRAND_PREVIEW_COLORS.background).toBe(brand?.tokens.get("--color-bg"));
    expect(BRAND_PREVIEW_COLORS.mark).toBe(brand?.tokens.get("--color-primary"));
    expect(BRAND_PREVIEW_COLORS.name).toBe(brand?.tokens.get("--color-text"));
    expect(BRAND_PREVIEW_COLORS.siteText).toBe(brand?.tokens.get("--color-text-muted"));
  });
});
