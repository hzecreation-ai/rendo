import { describe, expect, it } from "vitest";
import { areSamplePagesEnabled } from "./sample-pages";

describe("pages d'exemple internes", () => {
  it("sont absentes en production", () => {
    expect(areSamplePagesEnabled({ NODE_ENV: "production" })).toBe(false);
    expect(areSamplePagesEnabled({ NODE_ENV: "production", ENABLE_SAMPLE_PAGES: "0" })).toBe(false);
    expect(areSamplePagesEnabled({})).toBe(false);
  });

  it("sont visibles en développement ou quand on les demande", () => {
    expect(areSamplePagesEnabled({ NODE_ENV: "development" })).toBe(true);
    expect(areSamplePagesEnabled({ NODE_ENV: "production", ENABLE_SAMPLE_PAGES: "1" })).toBe(true);
  });
});
