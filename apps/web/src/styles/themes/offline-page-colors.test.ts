import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { parseTokenBlocks } from "./css-tokens";
import { OFFLINE_PAGE_COLORS } from "./offline-page-colors";

// Ticket 023 : la page « hors ligne » reprend les couleurs de l'identité du produit, sans en inventer.
function tokensOf(file: string, selector: string): Map<string, string> {
  const css = readFileSync(path.join(import.meta.dirname, file), "utf8");
  const block = parseTokenBlocks(css).find(
    (candidate) => candidate.selector.split(",")[0]!.trim() === selector,
  );
  if (!block) throw new Error(`bloc ${selector} introuvable dans ${file}`);
  return block.tokens;
}

describe("couleurs de la page « hors ligne » (ticket 023)", () => {
  it("sont celles de brand.css", () => {
    const brand = tokensOf("brand.css", '[data-theme="brand"]');
    expect(OFFLINE_PAGE_COLORS.background).toBe(brand.get("--color-bg"));
    expect(OFFLINE_PAGE_COLORS.text).toBe(brand.get("--color-text"));
    expect(OFFLINE_PAGE_COLORS.textMuted).toBe(brand.get("--color-text-muted"));
    expect(OFFLINE_PAGE_COLORS.primary).toBe(brand.get("--color-primary"));
    expect(OFFLINE_PAGE_COLORS.primaryHover).toBe(brand.get("--color-primary-hover"));
    expect(OFFLINE_PAGE_COLORS.onPrimary).toBe(brand.get("--color-on-primary"));
    expect(OFFLINE_PAGE_COLORS.border).toBe(brand.get("--color-border"));
    expect(OFFLINE_PAGE_COLORS.borderInput).toBe(brand.get("--color-border-input"));
    expect(OFFLINE_PAGE_COLORS.disabledBackground).toBe(brand.get("--color-disabled-bg"));
    expect(OFFLINE_PAGE_COLORS.disabledText).toBe(brand.get("--color-disabled-text"));
    expect(OFFLINE_PAGE_COLORS.focus).toBe(brand.get("--color-focus"));
  });

  it("l'encadré gris est celui de common.css, le logo celui de logo.css", () => {
    const common = tokensOf("common.css", "[data-theme]");
    expect(OFFLINE_PAGE_COLORS.noticeBackground).toBe(common.get("--color-cancelled-bg"));
    expect(OFFLINE_PAGE_COLORS.noticeBorder).toBe(common.get("--color-cancelled"));
    const logo = tokensOf("logo.css", ":root");
    expect(OFFLINE_PAGE_COLORS.logoMark).toBe(logo.get("--logo-mark"));
    expect(OFFLINE_PAGE_COLORS.logoText).toBe(logo.get("--logo-text"));
  });
});
