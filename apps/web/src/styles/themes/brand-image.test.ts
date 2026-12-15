import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { BRAND_PREVIEW_COLORS } from "./brand-image";
import { parseTokenBlocks } from "./css-tokens";

// Ticket 033 : l'image d'aperçu du lien reprend les couleurs de l'identité du produit, sans en inventer.
describe("couleurs de l'image d'aperçu", () => {
  it("sont le prune et le crème de brand.css", () => {
    const css = readFileSync(path.join(import.meta.dirname, "brand.css"), "utf8");
    const brand = parseTokenBlocks(css).find(
      (block) => block.selector.split(",")[0]!.trim() === '[data-theme="brand"]',
    );
    expect(BRAND_PREVIEW_COLORS.background).toBe(brand?.tokens.get("--color-primary"));
    expect(BRAND_PREVIEW_COLORS.mark).toBe(brand?.tokens.get("--color-bg"));
  });
});
